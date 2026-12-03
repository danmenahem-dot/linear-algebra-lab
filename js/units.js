/* יחידות הלימוד: תוכן "לימוד מלא", מעבדה חופשית ומפת הדרך לפי סדר הסילבוס. */
(function () {
  'use strict';
  const { h, tex, rich, M, matrixTex, feedback, legend, store } = window.UI;
  const LA = window.LA, SV = window.SV, Viz = window.Viz;

  /* ---------- רכיבי תוכן ---------- */
  const P = html => h('div', { html: rich(html) });
  const box = (cls, title, html) => h('div', { class: cls, html: rich(`<b>${title}</b>${html}`) });
  const defn = (t, x) => box('defn', `הגדרה · ${t}`, x), thm = (t, x) => box('thm', `משפט · ${t}`, x), trap = (t, x) => box('trap', `מלכודת · ${t}`, x), intu = (t, x) => box('intu', `אינטואיציה · ${t}`, x);

  /* דוגמה מודרכת: ניבוי של המשתמש ואז חשיפת הצעד, אחד בכל פעם */
  function stepper(cells, opts = {}) {
    const st = LA.parseMatrix(cells, { aug: opts.aug !== false });
    const v = st.param || 'k';
    const res = st.param ? null : LA.run(st, { jordan: opts.jordan !== false });
    const root = h('div', { class: 'card' });
    if (!res) { root.append(SV.fullSolution(st)); return root; }
    let shown = 0;
    const list = h('div', {});
    const fb = feedback();
    const guess = h('input', { class: 'inp math wide', type: 'text', placeholder: 'הפעולה שלכם, למשל R2 ← R2 − 3R1 (רשות)', 'aria-label': 'ניבוי הפעולה הבאה' });
    const nextBtn = h('button', { class: 'btn primary', type: 'button', onclick: reveal }, 'הצעד הבא');
    const allBtn = h('button', { class: 'btn', type: 'button', onclick() { while (shown < res.steps.length) reveal(true); } }, 'הצג הכול');
    function current() { return shown ? res.steps[shown - 1].after : st; }
    function reveal(silent) {
      if (shown >= res.steps.length) return;
      const s = res.steps[shown];
      if (!silent && guess.value.trim()) {
        try {
          const op = LA.parseOp(guess.value, current());
          const r = LA.applyOp(current(), op);
          if (!r.ok) fb.err(`הפעולה שלכם לא חוקית: ${r.error}`);
          else { const pp = SV.purpose(current(), r.state, op); fb[pp.ok ? 'ok' : 'info'](`הפעולה שלכם חוקית. ${pp.text} ${LA.opText(op, v) === LA.opText(s.op, v) ? 'זו גם הבחירה שלנו.' : 'הבחירה שלנו מוצגת למטה. גם דרך אחרת חוקית מובילה לאותה קבוצת פתרונות.'}`); }
        } catch (e) { fb.err(e.message); }
      } else fb.clear();
      guess.value = '';
      list.append(SV.stepCard(s, shown, v));
      shown++;
      if (shown >= res.steps.length) {
        nextBtn.disabled = true; allBtn.disabled = true; guess.disabled = true;
        const sol = LA.solution(res.final);
        list.append(h('h4', {}, 'מסקנה'), SV.statusBlock(res.final), M(SV.conclusionTex(sol.an)));
        if (sol.type !== 'none') list.append(M(UI.solutionTex(sol, v) + (sol.dirs.length ? `,\\quad ${UI.freeRange(sol)}` : '')));
        if (opts.exam !== false) list.append(SV.examWriteup(st, res.steps, sol));
      }
    }
    root.append(opts.title ? h('h4', {}, opts.title) : null, M(matrixTex(st)), h('p', { class: 'note' }, 'נסו לנבא את הפעולה הבאה לפני החשיפה. כל פעולה חוקית מתקבלת; אחרי החשיפה תראו את הבחירה שלנו ואת החישוב.'), list, fb.el, h('div', { class: 'row' }, guess, nextBtn, allBtn));
    return root;
  }

  /* מעבדת ישרים: שני ישרים עם מקדמים נשלטים, מקרים מנוונים */
  function linesLab() {
    const viz = Viz.lines2d();
    const vals = { a1: 1, b1: 1, c1: 4, a2: 2, b2: -1, c2: -1 };
    const read = h('div', {});
    const sliders = h('div', {});
    function upd() {
      const Qr = [[vals.a1, vals.b1, vals.c1], [vals.a2, vals.b2, vals.c2]].map(r => r.map(x => LA.Q.parse(String(x))));
      const sol = Viz.exactSolve(Qr);
      viz.update(Qr, { sol });
      const st = LA.makeState(Qr);
      const res = LA.run(st, { jordan: true });
      const s2 = LA.solution(res.final);
      read.innerHTML = '';
      read.append(M(`\\begin{cases} ${vals.a1}x_1 ${vals.b1 < 0 ? '-' : '+'} ${Math.abs(vals.b1)}x_2 = ${vals.c1} \\\\ ${vals.a2}x_1 ${vals.b2 < 0 ? '-' : '+'} ${Math.abs(vals.b2)}x_2 = ${vals.c2} \\end{cases} \\qquad ${matrixTex(st)}`), SV.statusBlock(res.final));
      if (s2.type !== 'none') read.append(M(UI.solutionTex(s2) + (s2.dirs.length ? `,\\ ${UI.freeRange(s2)}` : '')));
    }
    for (const [k, lab] of [['a1', 'a₁'], ['b1', 'b₁'], ['c1', 'c₁'], ['a2', 'a₂'], ['b2', 'b₂'], ['c2', 'c₂']]) {
      const out = h('span', { class: 'val' }, String(vals[k]));
      const number = h('input', {class:'inp',type:'number',step:'any',value:vals[k],'aria-label':`ערך מספרי ${lab}`,style:{width:'5em'}});
      const inp = h('input', { type:'range',min:-12,max:12,step:'any',value:vals[k],'aria-label':lab });
      const set = value => {
        const x=Number(value); if(value==='' || !Number.isFinite(x)) { number.setCustomValidity('הזינו מספר סופי'); return; }
        number.setCustomValidity(''); vals[k]=x; inp.min=Math.min(-12,x); inp.max=Math.max(12,x); inp.value=x; number.value=x; out.textContent=String(x); upd();
      };
      inp.addEventListener('input',()=>set(inp.value)); number.addEventListener('input',()=>set(number.value));
      sliders.append(h('div', { class:'slider', 'data-coefficient':k },h('span',{},lab),inp,out,number));
    }
    const presets = h('div', { class: 'row' }, h('span', { class: 'note' }, 'נסו:'),
      [['חיתוך', { a1: 1, b1: 1, c1: 4, a2: 2, b2: -1, c2: -1 }], ['מקבילים', { a1: 1, b1: 1, c1: 4, a2: 2, b2: 2, c2: 10 }], ['מתלכדים', { a1: 1, b1: 1, c1: 4, a2: 2, b2: 2, c2: 8 }], ['משוואה מנוונת 0=0', { a1: 1, b1: -1, c1: 1, a2: 0, b2: 0, c2: 0 }], ['0=3', { a1: 1, b1: -1, c1: 1, a2: 0, b2: 0, c2: 3 }]]
        .map(([t, p]) => h('button', { class: 'btn', type: 'button', onclick() { Object.assign(vals, p); sliders.querySelectorAll('[data-coefficient]').forEach(row => { const k=row.dataset.coefficient; row.querySelectorAll('input').forEach(inp=>{ inp.value=vals[k]; }); row.querySelector('.val').textContent=String(vals[k]); }); upd(); } }, t)));
    upd();
    return h('div', { class: 'split' }, h('div', {}, viz.el), h('div', {}, presets, sliders, read));
  }

  /* מישורים עם פרמטר: מחוון k עם הצמדה לערכים מיוחדים */
  function paramPlanes(cells) {
    const st = LA.parseMatrix(cells);
    const v = st.param;
    const tree = LA.caseTree(st), crit = [];
    LA.leaves(tree).forEach(l => { if (l.state.fixed && !crit.some(c => c.eq(l.state.fixed.value))) crit.push(l.state.fixed.value); });
    const viz = Viz.planes3d();
    const out = h('span', { class: 'val' });
    const info = h('div', {});
    let val = LA.Q.ONE.add(LA.Q.parse('0.5'));
    const set = q => {
      val = q; rng.min = Math.min(-4,q.toNumber()); rng.max = Math.max(4,q.toNumber()); rng.value = q.toNumber(); out.innerHTML = tex(`${v} = ${q.tex()}`);
      const rows = Viz.rowsAt(st, q); if (!rows) return;
      const sol = Viz.exactSolve(rows);
      viz.update(rows, { sol });
      info.innerHTML = '';
      info.append(M(matrixTex(LA.makeState(rows))), h('p', { html: rich(`ב־\\(${v} = ${q.tex()}\\): <b>${SV.TYPE[sol.type]}</b> (\\(\\operatorname{rank}(A) = ${sol.an.rankA},\\ \\operatorname{rank}(A^*) = ${sol.an.rankAug}\\)).`) }));
    };
    const rng = h('input', { type: 'range', min: -4, max: 4, step: 'any', 'aria-label': `ערך ${v}`, oninput() { const x = Math.round(+rng.value * 10) / 10; set(crit.find(c => Math.abs(c.toNumber() - x) < 0.051) || LA.Q.parse(x.toFixed(1))); } });
    const root = h('div', { class: 'split' }, viz.el, h('div', {},
      M(matrixTex(st)), h('div', { class: 'slider' }, h('span', { html: tex(v) }), rng, out),
      h('div', { class: 'row' }, h('span', { class: 'note' }, 'ערכים מיוחדים:'), crit.map(c => h('button', { class: 'btn', type: 'button', onclick() { set(c); }, html: tex(`${v} = ${c.tex()}`) }))),
      info, h('p', { class: 'note', html: rich('המחוון נצמד לערכים המיוחדים. שימו לב איך המישורים "נשברים" דווקא שם: ציר מתאפס, הדרגה יורדת והחיתוך משנה צורה.') })));
    set(val);
    return root;
  }

  /* פתרון מלא לפי קלט טקסט */
  function solveMode(defaultText) {
    const ta = h('textarea', { class: 'inp math', rows: 4, style: { width: '100%', direction: 'ltr' }, 'aria-label': 'מטריצה מורחבת, שורה בכל שורה' }, defaultText || '1 2 -1 | 3\n2 4 1 | 9\n3 6 0 | 12');
    const mode = h('select', { class: 'inp', 'aria-label': 'סגנון' }, h('option', { value: 'ff' }, 'בלי שברים כשאפשר'), h('option', { value: 'fr' }, 'עם שברים (חלוקה בציר)'));
    const fb = feedback(), out = h('div', {});
    function go() {
      try {
        const lines = ta.value.split('\n').map(l => l.trim()).filter(Boolean);
        const aug = lines.every(l => l.includes('|'));
        if (!aug && lines.some(l => l.includes('|'))) throw new Error('סמנו "|" בכל השורות, או באף שורה (מטריצה הומוגנית)');
        const cells = lines.map(l => l.replace('|', ' ').split(/[\s,]+/).filter(Boolean));
        if (cells.some(r => r.length !== cells[0].length)) throw new Error('בכל השורות צריך להיות אותו מספר כניסות');
        const st = LA.parseMatrix(cells, { aug });
        fb.clear(); out.innerHTML = '';
        out.append(SV.fullSolution(st, { fractions: mode.value === 'fr' }));
      } catch (e) { fb.err(e.message); }
    }
    return h('div', {}, h('div', { class: 'card' }, h('p', { html: rich('כתבו כל שורה של המטריצה המורחבת בשורה נפרדת, עם <span class="ltr">|</span> לפני אגף ימין. מותרים שברים ופרמטר באות אחת, למשל <span class="ltr">k 1 1 | 1</span>. בלי <span class="ltr">|</span> המטריצה נחשבת הומוגנית.') }), ta, h('div', { class: 'row' }, mode, h('button', { class: 'btn primary', type: 'button', onclick: go }, 'פתור עם כל השלבים')), fb.el), out);
  }

  /* ---------- היחידות ---------- */
  const UNITS = [
    {
      id: 'systems', title: 'מערכות משוואות ליניאריות', syl: '1', status: 'ready', blurb: 'משוואה ליניארית, פתרון וקבוצת פתרונות. תמונת השורות (ישרים ומישורים) ותמונת העמודות (צירוף של וקטורים).',
      learn: [
        ['למה צריך את זה', () => P('בניתוח סטטי של מסבך, במעגל חשמלי או בחלוקת עומסים, כל תנאי שיווי משקל הוא משוואה שבה הנעלמים מוכפלים בקבועים ומחוברים. כמה תנאים יחד יוצרים <b>מערכת</b>. השאלה היא תמיד אותה שאלה: אילו ערכים מקיימים את כל התנאים יחד, ובכמה דרכים.')],
        ['הגדרות', () => h('div', {},
          defn('משוואה ליניארית', 'משוואה מהצורה \\[a_1x_1 + a_2x_2 + \\cdots + a_nx_n = b\\] כאשר \\(a_1,\\dots,a_n, b\\) סקלרים (במעבדה: מספרים ממשיים) ו־\\(x_1,\\dots,x_n\\) נעלמים. כל נעלם מופיע בחזקה 1, מוכפל בקבוע בלבד, ובלי מכפלות בין נעלמים.'),
          defn('מערכת ופתרון', '<b>מערכת</b> היא כמה משוואות ליניאריות באותם נעלמים. <b>פתרון</b> הוא וקטור \\((s_1,\\dots,s_n)\\) שמקיים את <i>כל</i> המשוואות. <b>קבוצת הפתרונות</b> היא אוסף כל הפתרונות.'),
          trap('ליניאריות', '\\(xy=12\\) ו־\\(x^2+y=1\\) אינן ליניאריות. \\(\\sqrt{2}\\,x - \\pi y = 0\\) כן ליניארית, כי המקדמים יכולים להיות כל מספר.'))],
        ['תמונת השורות: כל משוואה היא ישר', () => h('div', {},
          P('במישור, \\(a_1x_1 + a_2x_2 = b\\) עם \\((a_1,a_2)\\neq(0,0)\\) היא ישר. פתרון של מערכת הוא נקודה שנמצאת על <b>כל</b> הישרים. שנו מקדמים וראו את שלושת המקרים האפשריים, וגם משוואות מנוונות.'),
          linesLab(),
          intu('למה אין "בדיוק 2"', 'שני ישרים שונים נחתכים לכל היותר בנקודה אחת. אם יש להם שתי נקודות משותפות, הם אותו ישר. זה המקרה הגאומטרי של משפט כללי: למערכת יש 0, 1 או אינסוף פתרונות. הוכחה מודרכת: <a href="#/proofs/two">במעבדת ההוכחות</a>.'))],
        ['תמונת העמודות: צירוף של וקטורים', () => h('div', {},
          P('אפשר לקרוא את אותה מערכת אחרת: \\[x_1\\begin{pmatrix}a_{11}\\\\a_{21}\\end{pmatrix} + x_2\\begin{pmatrix}a_{12}\\\\a_{22}\\end{pmatrix} = \\begin{pmatrix}b_1\\\\b_2\\end{pmatrix}\\] כלומר: באילו מקדמים צריך לצרף את עמודות \\(A\\) כדי להגיע ל־\\(b\\)? גררו את הווקטורים.'),
          Viz.columnPicture().el,
          intu('שתי התמונות', 'בתמונת השורות מחפשים נקודה משותפת לישרים. בתמונת העמודות מחפשים מתכון לצירוף וקטורים. זו אותה מערכת בדיוק. תמונת העמודות תחזור בפרישה ובתלות ליניארית.'))],
        ['דוגמה פתורה', () => h('div', {}, P('פותרים את \\(x_1 + x_2 = 4,\\ 2x_1 - x_2 = -1\\) במטריצה המורחבת. נסו לנבא כל צעד.'), stepper([['1', '1', '4'], ['2', '-1', '-1']]))],
        ['סיכום', () => h('div', {},
          box('thm', 'חייבים לזכור', 'לכל מערכת ליניארית יש 0, 1 או אינסוף פתרונות. פתרון חייב לקיים את כל המשוואות.'),
          box('intu', 'חשוב להבין', 'משוואה שהיא צירוף של אחרות לא מוסיפה אילוץ: הישר שלה עובר דרך נקודות החיתוך של האחרות.'),
          box('defn', 'עוזר לאינטואיציה', 'שני נעלמים: ישרים במישור. שלושה: מישורים במרחב. משוואה עם מקדמים שאינם כולם אפס מתארת ישר בשני נעלמים או מישור בשלושה. משוואה מנוונת היא 0=0 או סתירה. משוואה נוספת יכולה לצמצם את קבוצת הפתרונות, לא לשנות אותה, או ליצור סתירה.'))],
      ],
      free: () => h('div', {}, linesLab(), h('h3', {}, 'תמונת העמודות'), Viz.columnPicture().el),
    },
    {
      id: 'gauss', title: 'דירוג גאוס וגאוס־ז\'ורדן', syl: '1–2', status: 'ready', blurb: 'שלוש פעולות השורה, למה הן חוקיות, צורה מדורגת ומדורגת קנונית, ולוח עבודה לדירוג ידני עם בדיקה בכל צעד.',
      learn: [
        ['הרעיון', () => P('במקום לפתור את המערכת כמו שהיא, מחליפים אותה במערכת <b>שקולה</b>, עם אותם פתרונות, שקל לקרוא ממנה את הפתרון. עושים זאת בצעדים קטנים, וכל צעד <b>הפיך</b>. כך לא מאבדים פתרונות ולא מוסיפים פתרונות.')],
        ['שלוש הפעולות האלמנטריות', () => h('div', {},
          h('div', { class: 'tb-wrap' }, h('table', { class: 'tb' }, h('thead', {}, h('tr', {}, h('th', {}, 'פעולה'), h('th', {}, 'כתיב'), h('th', {}, 'תנאי'), h('th', {}, 'הפעולה ההפוכה'))),
            h('tbody', {}, [
              ['החלפת שורות', 'R_i \\leftrightarrow R_j', '—', 'R_i \\leftrightarrow R_j'],
              ['כפל שורה בקבוע', 'R_i \\leftarrow cR_i', 'c \\neq 0', 'R_i \\leftarrow \\tfrac{1}{c}R_i'],
              ['הוספת כפולה של שורה אחרת', 'R_i \\leftarrow R_i + cR_j', 'i \\neq j', 'R_i \\leftarrow R_i - cR_j'],
            ].map(([a, b, c, d]) => h('tr', {}, h('td', {}, a), h('td', { html: tex(b) }), h('td', { html: tex(c) }), h('td', { html: tex(d) })))))),
          thm('פעולות אלמנטריות שומרות על קבוצת הפתרונות', 'אם מערכת מתקבלת מאחרת בפעולה אלמנטרית, לשתיהן אותה קבוצת פתרונות. הוכחה מודרכת: <a href="#/proofs/rowop">מעבדת ההוכחות</a>.'),
          P('במעבדה מותר גם הצירוף \\(R_i \\leftarrow aR_i + bR_j\\) עם \\(a\\neq0\\) ו־\\(i\\neq j\\). זה כפל ב־\\(a\\) ואחריו הוספת כפולה, ולכן חוקי. הוא נוח כדי להימנע משברים.'),
          trap('החלפה בצירוף שאינו כולל את השורה', '\\(R_2 \\leftarrow R_1 + R_3\\) אינה פעולה אלמנטרית: המשוואה השנייה נמחקת ואי אפשר לשחזר אותה. לוח העבודה יזהה ויסביר.'),
          trap('שתי פעולות באותו צעד', 'אם כותבים \\(R_2 \\leftarrow R_2 - R_1\\) ו־\\(R_1 \\leftarrow R_1 - R_2\\) יחד, לא ברור באיזה \\(R_2\\) השנייה משתמשת, הישן או החדש. במעבדה מבצעים פעולה אחת בכל צעד.'))],
        ['צורה מדורגת וצורה קנונית', () => h('div', {},
          defn('מטריצה מדורגת', '(1) שורות האפסים נמצאות למטה. (2) הכניסה הראשונה שאינה אפס בכל שורה, <span class="c-piv">הציר</span>, נמצאת מימין לציר של השורה שמעליה. מכאן שמתחת לכל ציר יש אפסים.'),
          defn('מדורגת קנונית', 'מדורגת, ובנוסף כל ציר הוא 1 וכל שאר הכניסות בעמודה שלו הן 0. אליה מגיעים בשיטת גאוס־ז\'ורדן.'),
          M(`${matrixTex(LA.parseMatrix([['2', '1', '-1', '3'], ['0', '3', '1', '1'], ['0', '0', '0', '4']]))} \\qquad ${matrixTex(LA.parseMatrix([['1', '0', '2', '1'], ['0', '1', '-1', '3'], ['0', '0', '0', '0']]))}`),
          P('משמאל: מדורגת. הצירים בירוק, והשורה האחרונה \\(0=4\\) בצבע אדום כי היא סתירה. מימין: מדורגת קנונית, עם \\(x_3\\) חופשי בכתום.'),
          legend())],
        ['האלגוריתם', () => h('div', {}, P('<ol><li>מוצאים את העמודה השמאלית ביותר שאינה אפס (מתחת לשורות שכבר טופלו).</li><li>בוחרים בה ציר. אם צריך, מחליפים שורות. ציר 1 או −1 חוסך שברים.</li><li>מאפסים כל כניסה מתחת לציר: \\(R_i \\leftarrow R_i - \\frac{a_{ic}}{p}R_{\\text{ציר}}\\).</li><li>עוברים לשורה ולעמודה הבאות. כשאין עוד צירים, המטריצה מדורגת.</li><li>(ז\'ורדן) מלמטה למעלה: מנרמלים כל ציר ל־1 ומאפסים מעליו.</li></ol>'),
          intu('למה דווקא מתחת לציר', 'שורת הציר לא משתנה, ולכן היא "שומרת" את המידע. כל שורה אחרת מאבדת משתנה אחד, וכך המערכת נעשית משולשת.'))],
        ['דוגמה פתורה: ציר ראשון אפס', () => h('div', {}, P('בדוגמה הזו הכניסה \\(a_{11}\\) היא 0. נסו לנבא כל פעולה, ואחר כך השוו לחישוב של כל כניסה.'), stepper([['0', '1', '1', '1'], ['6', '2', '1', '-1'], ['-2', '2', '1', '7']]))],
        ['דוגמה: משתנה חופשי', () => stepper([['1', '2', '-1', '3'], ['2', '4', '1', '9'], ['3', '6', '0', '12']])],
      ],
      free: () => window.Workbench.workbench({ unit: 'gauss', preset: 'u3' }).el,
    },
    {
      id: 'rank', title: 'דרגה, משתנים חופשיים וסוגי פתרונות', syl: '1–2', status: 'ready', blurb: 'rank(A) לעומת rank(A*), משתנים מובילים וחופשיים, פתרון פרמטרי בכתיב וקטורי והמשפט על סוג הפתרון.',
      learn: [
        ['מה סופרים', () => h('div', {},
          defn('דרגה', 'הדרגה של מטריצה, \\(\\operatorname{rank}\\), היא מספר השורות שאינן אפסים <b>אחרי דירוג</b>, כלומר מספר הצירים. היא לא תלויה בדרך הדירוג: מקומות הצירים זהים בכל דרך חוקית.'),
          P('\\(\\operatorname{rank}(A)\\) סופרים במטריצת המקדמים, ו־\\(\\operatorname{rank}(A^*)\\) במטריצה המורחבת \\((A|b)\\). ההבדל ביניהן הוא לכל היותר 1, והוא קורה בדיוק כשיש שורה \\((0\\ \\cdots\\ 0\\ |\\ c)\\) עם \\(c \\neq 0\\).'),
          trap('ספירה לפני דירוג', 'במטריצה \\(\\begin{pmatrix}1&2\\\\2&4\\end{pmatrix}\\) אין שורת אפסים, ובכל זאת הדרגה היא 1. השורה השנייה היא פעמיים הראשונה, והיא מתאפסת בדירוג.'))],
        ['המשפט על סוג הפתרון', () => h('div', {},
          thm('קיום ויחידות', 'למערכת \\(Ax=b\\) עם \\(n\\) נעלמים:<br>• אם \\(\\operatorname{rank}(A) < \\operatorname{rank}(A^*)\\), אין פתרון.<br>• אם \\(\\operatorname{rank}(A) = \\operatorname{rank}(A^*) = n\\), יש פתרון יחיד.<br>• אם \\(\\operatorname{rank}(A) = \\operatorname{rank}(A^*) < n\\), יש אינסוף פתרונות, עם \\(n - \\operatorname{rank}(A)\\) פרמטרים חופשיים.'),
          intu('צירים הם אילוצים', 'כל ציר "קובע" משתנה אחד, <span class="c-piv">מוביל</span>, בעזרת המשתנים שמימינו. משתנה בלי ציר לא נקבע על ידי אף משוואה, ולכן הוא <span class="c-free">חופשי</span>: אפשר לבחור אותו כרצוננו. מכאן "דרגות חופש" \\(= n - \\operatorname{rank}(A)\\).'),
          P('הוכחה מודרכת לחלק הראשון: <a href="#/proofs/contra">מעבדת ההוכחות</a>.'),
          thm('חסם', '\\(\\operatorname{rank}(A) \\le \\min(m, n)\\): יש לכל היותר ציר אחד בכל שורה ובכל עמודה. לכן מערכת עם פחות משוואות מנעלמים אינה יכולה להיות בעלת פתרון יחיד.'))],
        ['כתיב הפתרון הכללי', () => h('div', {},
          P('מסמנים כל משתנה חופשי בפרמטר, מבטאים את המובילים בעזרתם, וכותבים את הפתרון כווקטור עמודה. אחר כך מפרקים: כל פרמטר כפול וקטור המקדמים שלו, ועוד וקטור האיברים הקבועים.'),
          M('\\begin{pmatrix}x_1\\\\x_2\\\\x_3\\\\x_4\\end{pmatrix} = \\begin{pmatrix}2t-5\\\\2-t\\\\t\\\\2\\end{pmatrix} = \\htmlClass{c-free}{t}\\begin{pmatrix}2\\\\-1\\\\1\\\\0\\end{pmatrix} + \\begin{pmatrix}-5\\\\2\\\\0\\\\2\\end{pmatrix},\\quad \\htmlClass{c-free}{t}\\in\\mathbb{R}'),
          P('הפירוק אינו הצבה של ערך ב־\\(t\\). זהו תיאור של <b>כל</b> המשפחה: הווקטור הקבוע הוא פתרון אחד, והווקטור שמוכפל ב־\\(t\\) פותר את המערכת ההומוגנית. בדקו כל רכיב: מקדם \\(t\\) ואיבר קבוע, עם שימת לב למינוסים ולאפסים.'))],
        ['דוגמה פתורה: שני פרמטרים', () => stepper([['1', '2', '0', '-1', '2'], ['2', '4', '1', '1', '7'], ['-1', '-2', '1', '4', '1']])],
      ],
      free: () => window.Workbench.workbench({ unit: 'rank', preset: 'inf' }).el,
    },
    {
      id: 'homog', title: 'מערכות הומוגניות ולא הומוגניות', syl: '1–2', status: 'ready', blurb: 'הפתרון הטריוויאלי, מתי יש פתרונות נוספים, והמבנה פתרון פרטי ועוד פתרון ההומוגנית.',
      learn: [
        ['הגדרה ותכונה ראשונה', () => h('div', {},
          defn('מערכת הומוגנית', '\\(Ax = 0\\): כל אגפי הימין אפס. \\(x=0\\), <b>הפתרון הטריוויאלי</b>, פותר תמיד, ולכן מערכת הומוגנית עקבית תמיד.'),
          thm('פתרון לא טריוויאלי', 'ל־\\(Ax=0\\) יש פתרון \\(x\\neq0\\) אם ורק אם \\(\\operatorname{rank}(A) < n\\). במקרה כזה יש אינסוף פתרונות (<a href="#/proofs/scaled">הוכחה</a>). בפרט, אם \\(n > m\\) תמיד יש פתרון לא טריוויאלי (<a href="#/proofs/morevars">הוכחה</a>).'))],
        ['המבנה של הפתרון הכללי', () => h('div', {}, UI.familyView(),
          thm('פרטי ועוד הומוגני', 'אם \\(x_p\\) פתרון של \\(Ax=b\\), אז כל הפתרונות הם בדיוק \\(x_p + x_h\\) כאשר \\(Ax_h = 0\\) (<a href="#/proofs/structure">הוכחה בשתי הכלות</a>).'),
          intu('גאומטרית', 'פתרונות ההומוגנית עוברים דרך הראשית. ממדם יכול להיות 0 (רק האפס), 1 (ישר), 2 (מישור), או יותר; בממד גבוה הציור הוא המחשה חלקית בלבד. פתרונות של \\(Ax=b\\) הם אותו עצם, <b>מוזז</b> ב־\\(x_p\\). כאשר יש דרגת חופש אחת בלבד, זו המשמעות של הכתיב \\(t\\,v + x_p\\).'),
          (() => {
            const viz = Viz.planes3d();
            const rows = (bb) => [[1, 1, 1, bb[0]], [1, -1, 2, bb[1]]].map(r => r.map(x => LA.Q.of(x)));
            const hom = h('button', { class: 'btn', type: 'button', 'aria-pressed': 'true' }, 'Ax = 0'), inh = h('button', { class: 'btn', type: 'button', 'aria-pressed': 'false' }, 'Ax = b');
            const show = (bb) => { const r = rows(bb); viz.update(r, { sol: Viz.exactSolve(r), ghost: bb[0] || bb[1] ? rows([0, 0]) : null }); hom.setAttribute('aria-pressed', String(!bb[0])); inh.setAttribute('aria-pressed', String(!!bb[0])); };
            hom.onclick = () => show([0, 0]); inh.onclick = () => show([3, 2]);
            const el = h('div', {}, h('div', { class: 'row' }, hom, inh, h('span', { class: 'note' }, 'שני מישורים; החיתוך הוא ישר. ב־Ax=b הוא מוזז, ומקביל לישר של Ax=0 (מקווקו).')), viz.el);
            setTimeout(() => show([0, 0]), 0);
            return el;
          })())],
        ['דוגמה פתורה', () => stepper([['1', '2', '0', '-1', '0'], ['2', '4', '1', '1', '0'], ['-1', '-2', '1', '4', '0']])],
      ],
      free: () => window.Workbench.workbench({ unit: 'homog', preset: 'h4' }).el,
    },
    {
      id: 'param', title: 'חקירת מערכות עם פרמטרים', syl: '2', status: 'ready', blurb: 'דירוג כשהמקדמים תלויים בפרמטר: מתי מותר לחלק, איך מפצלים מקרים, ואיך נראה כל מקרה במרחב.',
      learn: [
        ['מה השאלה', () => P('מערכת עם פרמטר היא <b>משפחה</b> של מערכות, אחת לכל ערך. ברוב הערכים התמונה זהה. בערכים בודדים ציר מתאפס, הדרגה משתנה וסוג הפתרון משתנה. המשימה היא למצוא את הערכים האלה ולבדוק כל אחד.')],
        ['מה מותר לעשות', () => h('div', {},
          h('div', { class: 'tb-wrap' }, h('table', { class: 'tb' }, h('thead', {}, h('tr', {}, h('th', {}, 'פעולה'), h('th', {}, 'מותר?'))), h('tbody', {}, [
            ['R_2 \\leftarrow R_2 - kR_1', 'תמיד. הוספת כפולה חוקית לכל מקדם, גם אפס.'],
            ['R_2 \\leftarrow (k-1)R_2', 'רק כש־\\(k\\neq1\\). ב־\\(k=1\\) זה כפל באפס.'],
            ['R_2 \\leftarrow R_2 - \\tfrac{1}{k}R_1', 'רק כש־\\(k \\neq 0\\), בגלל המכנה.'],
            ['R_2 \\leftarrow (k^2+1)R_2', 'תמיד מעל \\(\\mathbb{R}\\): \\(k^2+1 > 0\\).'],
          ].map(([a, b]) => h('tr', {}, h('td', { html: tex(a) }), h('td', { html: rich(b) })))))),
          trap('לחלק ולשכוח', 'מחלקים ב־\\(k-1\\) ומקבלים נוסחה יפה, אבל המקרה \\(k=1\\) נעלם מהפתרון. נוסחה מצומצמת לא מחליפה בדיקה של הערך החריג.'))],
        ['השיטה בארבעה צעדים', () => P('<ol><li>מדרגים בפעולות שחוקיות <b>לכל</b> ערך: החלפות, הוספת כפולות, וכפל רק בקבוע מספרי שונה מאפס. ציר מספרי עדיף על ציר עם פרמטר.</li><li>כשהציר הבא הוא ביטוי בפרמטר, מוצאים מתי הוא מתאפס ו<b>מפצלים</b>.</li><li><b>מקרה כללי</b> (הביטוי שונה מאפס): ממשיכים, ומשווים \\(\\operatorname{rank}(A)\\), \\(\\operatorname{rank}(A^*)\\) ו־\\(n\\).</li><li><b>כל ערך מיוחד</b>: מציבים במטריצה שהגענו אליה, מדרגים עד הסוף וקובעים את סוג הפתרון.</li></ol>בסוף כותבים טבלה: ערכים, ולכל אחד סוג הפתרון והפתרון עצמו.')],
        ['דוגמה פתורה מלאה', () => h('div', { class: 'card' }, SV.fullSolution(LA.parseMatrix([['k', '1', '1', '1'], ['1', 'k', '1', 'k'], ['1', '1', 'k', 'k^2']])))],
        ['במרחב: מה קורה בערכים המיוחדים', () => paramPlanes([['k', '1', '1', '1'], ['1', 'k', '1', 'k'], ['1', '1', 'k', 'k^2']])],
        ['דוגמה שנייה: פרמטר במקדם ובאגף ימין', () => h('div', { class: 'card' }, SV.fullSolution(LA.parseMatrix([['1', '2', '-1', '2'], ['2', '5', '1', '7'], ['1', '3', 'a^2-4', 'a+3']])))],
      ],
      free: () => h('div', {}, window.Workbench.workbench({ unit: 'param', preset: 'k3' }).el),
    },
  ];
  /* מפת הדרך: לפי סדר הסילבוס (מכפלה סקלרית שייכת לסעיף 8, יחד עם מרחב וקטורי) */
  const ROADMAP = [
    ['matops', 'פעולות על מטריצות וכפל מטריצות', '3'], ['inverse', 'מטריצות הפיכות', '4'], ['det', 'דטרמיננטות וכלל קרמר', '5–6'], ['complex', 'מספרים מרוכבים', '7'],
    ['vspace', 'מרחבים וקטוריים ותת־מרחבים', '8'], ['inner', 'מכפלה סקלרית, נורמות ואורתוגונליות', '8'], ['span', 'צירופים ליניאריים ופרישה', '9'],
    ['indep', 'תלות ואי־תלות ליניארית', '10'], ['basis', 'בסיס וממד', '10 (סעיף שני)'], ['sumint', 'סכום וחיתוך של תת־מרחבים', '11'], ['eigen', 'ערכים עצמיים, וקטורים עצמיים ולכסון', '12'],
  ].map(([id, title, syl]) => ({ id, title, syl, status: 'soon', blurb: 'בבנייה. הוא ייבנה לפי סדר הסילבוס, אחרי שהמודולים הנוכחיים ייבדקו.' }));

  window.Units = { UNITS, ROADMAP, stepper, solveMode, linesLab, paramPlanes };
})();
