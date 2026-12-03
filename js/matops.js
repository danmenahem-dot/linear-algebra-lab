/* מודול 6: פעולות על מטריצות וסוגי מטריצות (סילבוס סעיף 3; מצגת שיעור 3, עמ׳ 2–18).
   נטען אחרי units.js ולפני main.js: מוסיף יחידה, מוריד אותה ממפת הדרך, רושם מחולל תרגילים והוכחה. */
(function () {
  'use strict';
  const { h, tex, rich, M, feedback, wrap } = window.UI;
  const LA = window.LA, { Q } = LA;
  const Pr = window.Practice;

  /* ---------- חשבון מטריצות מדויק (מערכים של Q) ---------- */
  const Mx = {
    of: rows => rows.map(r => r.map(x => (x instanceof Q ? x : Q.parse(String(x))))),
    shape: A => [A.length, A[0].length],
    add: (A, B) => A.map((r, i) => r.map((x, j) => x.add(B[i][j]))),
    sub: (A, B) => A.map((r, i) => r.map((x, j) => x.sub(B[i][j]))),
    scale: (c, A) => A.map(r => r.map(x => x.mul(c))),
    T: A => A[0].map((_, j) => A.map(r => r[j])),
    mul: (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, t) => s.add(x.mul(B[t][j])), Q.ZERO))),
    trace: A => A.reduce((s, r, i) => s.add(r[i]), Q.ZERO),
    eq: (A, B) => A.length === B.length && A[0].length === B[0].length && A.every((r, i) => r.every((x, j) => x.eq(B[i][j]))),
    sameShape: (A, B) => A.length === B.length && A[0].length === B[0].length,
    canMul: (A, B) => A[0].length === B.length,
    id: n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i === j ? Q.ONE : Q.ZERO))),
    text: A => A.map(r => r.map(String).join(' ')).join('\n'),
    tex(A, cls) { return `\\begin{pmatrix} ${A.map((r, i) => r.map((x, j) => wrap(cls ? cls(i, j) : '', x.tex())).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`; },
    dim: A => `${A.length}\\times${A[0].length}`,
    // טקסט → מטריצה: שורה בכל קו (או ;), כניסות מופרדות ברווח או בפסיק
    parse(text, name = 'המטריצה') {
      const rows = String(text).trim().split(/\n|;/).map(l => l.trim()).filter(Boolean).map(l => l.replace(/[()[\]]/g, '').split(/[\s,]+/).filter(Boolean));
      if (!rows.length) throw new Error(`${name} ריקה`);
      if (rows.some(r => r.length !== rows[0].length)) throw new Error(`ב${name} יש שורות באורכים שונים. בכל שורה צריך אותו מספר כניסות`);
      return rows.map(r => r.map(e => { const v = LA.parseExpr(e).value; if (!v.isConst()) throw new Error(`"${e}" אינו מספר`); return v.constVal(); }));
    },
  };
  // תכונות של מטריצה, עם נימוק קצר לכל אחת
  function classify(A) {
    const [m, n] = Mx.shape(A), sq = m === n, out = [];
    const all = f => A.every((r, i) => r.every((x, j) => f(x, i, j)));
    out.push([`מסדר \\(${m}\\times${n}\\)`, true, sq ? 'ריבועית: מספר השורות שווה למספר העמודות' : 'לא ריבועית: איברי האלכסון הראשי הם aᵢᵢ עד הקטן מבין מספר השורות והעמודות. במסגרת הקורס עקבה, משולשיות וסימטריה נבדקות כאן לריבועיות בלבד.']);
    out.push(['מטריצת האפס', all(x => x.isZero()), 'כל הכניסות אפס']);
    if (!sq) return out;
    const diag = all((x, i, j) => i === j || x.isZero());
    out.push(['משולשת עליונה', all((x, i, j) => i <= j || x.isZero()), 'כל הכניסות מתחת לאלכסון הראשי (\\(i>j\\)) הן אפס']);
    out.push(['משולשת תחתונה', all((x, i, j) => i >= j || x.isZero()), 'כל הכניסות מעל לאלכסון הראשי (\\(i<j\\)) הן אפס']);
    out.push(['אלכסונית', diag, 'כל הכניסות מחוץ לאלכסון הראשי הן אפס']);
    out.push(['סקלרית', diag && A.every((r, i) => r[i].eq(A[0][0])), 'אלכסונית, וכל כניסות האלכסון שוות']);
    out.push(['מטריצת היחידה', diag && A.every((r, i) => r[i].isOne()), 'אלכסונית עם 1 בכל כניסות האלכסון']);
    out.push(['סימטרית', all((x, i, j) => x.eq(A[j][i])), '\\(A^T = A\\), כלומר \\(a_{ij}=a_{ji}\\)']);
    out.push(['אנטי־סימטרית', all((x, i, j) => x.eq(A[j][i].neg())), '\\(A^T = -A\\). בפרט \\(a_{ii} = -a_{ii}\\), ולכן האלכסון אפס']);
    out.push([`עקבה \\(\\operatorname{tr}(A) = ${Mx.trace(A).tex()}\\)`, true, 'סכום כניסות האלכסון הראשי']);
    return out;
  }

  /* ---------- רכיבי תוכן ---------- */
  const P = x => h('div', { html: rich(x) });
  const box = (cls, title, x) => h('div', { class: cls, html: rich(`<b>${title}</b>${x}`) });
  const defn = (t, x) => box('defn', `הגדרה · ${t}`, x), thm = (t, x) => box('thm', `תכונה · ${t}`, x), trap = (t, x) => box('trap', `מלכודת · ${t}`, x), intu = (t, x) => box('intu', `אינטואיציה · ${t}`, x);
  const area = (label, value, rows = 3) => h('textarea', { class: 'inp math', rows, dir: 'ltr', spellcheck: 'false', 'aria-label': label, style: { width: '12em' } }, value);

  /* חוקר כניסות: לחיצה על c_ij מדגישה את שורה i של A ואת עמודה j של B ומראה את החישוב */
  function entryExplorer(A, B) {
    const C = Mx.mul(A, B), out = h('div', {}), pick = h('div', { class: 'row', role: 'group', 'aria-label': 'בחירת כניסה במכפלה' });
    function show(i, j) {
      const terms = A[i].map((x, t) => `${x.sign() < 0 ? `(${x.tex()})` : x.tex()}\\cdot${B[t][j].sign() < 0 ? `(${B[t][j].tex()})` : B[t][j].tex()}`).join(' + ');
      out.innerHTML = '';
      out.append(M(`${Mx.tex(A, (r) => (r === i ? 'c-piv' : ''))}${Mx.tex(B, (r, c) => (c === j ? 'c-free' : ''))} = ${Mx.tex(C, (r, c) => (r === i && c === j ? 'c-cst' : ''))}`),
        M(`c_{${i + 1}${j + 1}} = \\htmlClass{c-piv}{\\text{שורה } ${i + 1}}\\cdot\\htmlClass{c-free}{\\text{עמודה } ${j + 1}} = ${terms} = ${C[i][j].tex()}`));
      pick.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ij === `${i},${j}`)));
    }
    C.forEach((r, i) => r.forEach((_, j) => pick.append(h('button', { class: 'btn', type: 'button', 'data-ij': `${i},${j}`, html: tex(`c_{${i + 1}${j + 1}}`), onclick() { show(i, j); } }))));
    show(0, 0);
    return h('div', { class: 'card' }, h('p', { class: 'note' }, 'בחרו כניסה במכפלה. בירוק השורה מ־A, בכתום העמודה מ־B.'), pick, out);
  }

  /* מסווג: מזינים מטריצה ומקבלים אילו סוגים היא, עם נימוק */
  function classifier(start = '0 2 -3\n-2 0 4\n3 -4 0') {
    const inp = area('מטריצה לסיווג', start), fb = feedback(), list = h('div', {});
    const run = () => {
      list.innerHTML = ''; fb.clear();
      let A; try { A = Mx.parse(inp.value); } catch (e) { fb.err(e.message); return; }
      list.append(M(`A = ${Mx.tex(A)}`), h('ul', {}, classify(A).map(([name, yes, why]) => h('li', { html: rich(`${yes ? '✓' : '✗'} <b>${name}</b>: ${why}`) }))));
      list.append(M(`A^T = ${Mx.tex(Mx.T(A))}`));
    };
    inp.addEventListener('input', run); setTimeout(run, 0);
    return h('div', { class: 'card' }, h('div', { class: 'row' }, inp, h('span', { class: 'note' }, 'שורה בכל קו, כניסות מופרדות ברווח. שברים כמו 1/2.')), fb.el, list);
  }

  /* מטריצה אלמנטרית: אותה פעולה על I נותנת E; EA = פעולת שורה, AE = פעולת עמודה */
  function elementaryLab() {
    const A = Mx.of([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
    const ops = [['swap', 'החלפה R1 ↔ R2'], ['scale', 'כפל R3 ב־2'], ['add', 'R2 ← R2 − 4R1']];
    const out = h('div', {}), row = h('div', { class: 'row', role: 'group', 'aria-label': 'בחירת פעולה אלמנטרית' });
    function E(kind) {
      const I = Mx.id(3).map(r => r.slice());
      if (kind === 'swap') [I[0], I[1]] = [I[1], I[0]];
      if (kind === 'scale') I[2] = I[2].map(x => x.mul(2));
      if (kind === 'add') I[1] = I[1].map((x, j) => x.sub(Mx.id(3)[0][j].mul(4)));
      return I;
    }
    function show(kind) {
      const e = E(kind); out.innerHTML = '';
      out.append(M(`E = ${Mx.tex(e)}`),
        h('p', {}, 'כפל משמאל: פעולת השורה עצמה על A.'), M(`EA = ${Mx.tex(e)}${Mx.tex(A)} = ${Mx.tex(Mx.mul(e, A))}`),
        h('p', {}, 'כפל מימין: פעולה על העמודות. בהוספת כפולה כיוון האינדקסים מתהפך: E שמוסיפה c פעמים שורה j לשורה i מוסיפה בכפל AE את c פעמים עמודה i לעמודה j. השוו את התוצאה בפועל.'), M(`AE = ${Mx.tex(A)}${Mx.tex(e)} = ${Mx.tex(Mx.mul(A, e))}`));
      row.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
    }
    ops.forEach(([k, t]) => row.append(h('button', { class: 'btn', type: 'button', 'data-k': k, onclick() { show(k); } }, t)));
    show('swap');
    return h('div', { class: 'card' }, row, out);
  }

  /* מחשבון: A, B, סקלר → כל הפעולות, ופעולה לא מוגדרת מוסברת */
  function calculator() {
    const a = area('מטריצה A', '1 2\n3 4'), b = area('מטריצה B', '0 1\n1 0'), al = h('input', { class: 'inp math', value: '2', 'aria-label': 'סקלר α', style: { width: '4em' } });
    const fb = feedback(), res = h('div', {});
    const OPS = [
      ['A + B', (A, B) => (Mx.sameShape(A, B) ? Mx.add(A, B) : `חיבור מוגדר רק לאותו סדר: \\(${Mx.dim(A)}\\) מול \\(${Mx.dim(B)}\\)`)],
      ['A − B', (A, B) => (Mx.sameShape(A, B) ? Mx.sub(A, B) : `חיסור מוגדר רק לאותו סדר: \\(${Mx.dim(A)}\\) מול \\(${Mx.dim(B)}\\)`)],
      ['αA', (A, B, c) => Mx.scale(c, A)],
      ['AB', (A, B) => (Mx.canMul(A, B) ? Mx.mul(A, B) : `\\(AB\\) מוגדר רק כשמספר העמודות של A (${A[0].length}) שווה למספר השורות של B (${B.length})`)],
      ['BA', (A, B) => (Mx.canMul(B, A) ? Mx.mul(B, A) : `\\(BA\\) מוגדר רק כשמספר העמודות של B (${B[0].length}) שווה למספר השורות של A (${A.length})`)],
      ['Aᵀ', A => Mx.T(A)],
      ['A²', A => (A.length === A[0].length ? Mx.mul(A, A) : 'חזקה מוגדרת רק למטריצה ריבועית')],
      ['tr(A)', A => (A.length === A[0].length ? Mx.trace(A) : 'עקבה מוגדרת רק למטריצה ריבועית')],
    ];
    function run(name, fn) {
      fb.clear(); res.innerHTML = '';
      let A, B, c;
      try { A = Mx.parse(a.value, 'מטריצה A'); B = Mx.parse(b.value, 'מטריצה B'); c = LA.parseExpr(al.value).value.constVal(); } catch (e) { fb.err(e.message); return; }
      const r = fn(A, B, c), lhs = name.replace('ᵀ', '^T').replace('α', `${c.tex()}\\,`).replace('²', '^2').replace('−', '-');
      if (typeof r === 'string') { fb.no(`לא מוגדר. ${r}.`); return; }
      res.append(M(r instanceof Q ? `${lhs} = ${r.tex()}` : `${lhs} = ${Mx.tex(r)}`));
      if (name === 'AB' || name === 'BA') res.append(entryExplorer(name === 'AB' ? A : B, name === 'AB' ? B : A));
    }
    return h('div', {},
      h('div', { class: 'row' }, h('label', {}, 'A ', a), h('label', {}, 'B ', b), h('label', {}, 'α ', al)),
      h('div', { class: 'row' }, OPS.map(([n, f]) => h('button', { class: 'btn', type: 'button', onclick() { run(n, f); } }, n))),
      fb.el, res,
      h('h3', {}, 'סיווג מטריצה'), classifier());
  }

  /* ---------- תוכן היחידה ---------- */
  const A0 = Mx.of([[1, -2, 0], [3, 1, 2]]), B0 = Mx.of([[2, 1], [0, -1], [4, 3]]);
  const UNIT = {
    id: 'matops', title: 'פעולות על מטריצות וסוגי מטריצות', syl: '3', status: 'ready',
    blurb: 'חיבור, כפל בסקלר, כפל מטריצות (שורה כפול עמודה), שחלוף, עקבה, סוגי מטריצות ומטריצות אלמנטריות.',
    learn: [
      ['מטריצה, סדר ושוויון', () => h('div', {},
        defn('מטריצה', 'מטריצה מסדר \\(m\\times n\\) מעל שדה \\(F\\) היא טבלה של \\(m\\) שורות ו־\\(n\\) עמודות, שכניסותיה ב־\\(F\\). הכניסה בשורה \\(i\\) ובעמודה \\(j\\) מסומנת \\(a_{ij}\\): קודם שורה, אחר כך עמודה.'),
        M(`A = ${Mx.tex(A0)},\\qquad A \\text{ מסדר } 2\\times3,\\quad a_{12} = -2,\\ a_{23} = 2`),
        defn('שוויון מטריצות', '\\(A = B\\) אם ורק אם הן <b>מאותו סדר</b> ו־\\(a_{ij} = b_{ij}\\) לכל \\(i, j\\). מטריצות מסדרים שונים אינן שוות, גם אם הן "מכילות אותם מספרים".'),
        trap('סדר הכניסות', '\\(\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix} \\neq \\begin{pmatrix}2&1\\\\3&4\\end{pmatrix}\\): אותם מספרים, מקומות שונים. וגם \\(\\begin{pmatrix}1&2&3\\end{pmatrix}\\neq\\begin{pmatrix}1\\\\2\\\\3\\end{pmatrix}\\): סדר \\(1\\times3\\) מול \\(3\\times1\\).'))],
      ['חיבור וכפל בסקלר', () => h('div', {},
        defn('חיבור', 'מוגדר רק למטריצות מאותו סדר: \\((A\\pm B)_{ij} = a_{ij}\\pm b_{ij}\\). מחברים כניסה־כניסה.'),
        defn('כפל בסקלר', '\\((\\alpha A)_{ij} = \\alpha\\, a_{ij}\\): כל כניסה מוכפלת.'),
        thm('חוקי חישוב', '\\(A+B=B+A\\), \\((A+B)+C=A+(B+C)\\), \\(A+0=A\\), \\(A+(-A)=0\\), \\(\\alpha(\\beta A)=(\\alpha\\beta)A\\), \\((\\alpha+\\beta)A=\\alpha A+\\beta A\\), \\(\\alpha(A+B)=\\alpha A+\\alpha B\\). כל אחד נובע מהחוק המתאים במספרים, כניסה־כניסה.'),
        P('דוגמה: מבודדים מטריצה לא ידועה כמו במשוואה רגילה. אם \\(A + 2X = C\\), אז \\(X = \\tfrac12(C - A)\\):'),
        M('A = \\begin{pmatrix}1&0\\\\2&-1\\end{pmatrix},\\ C = \\begin{pmatrix}5&4\\\\0&3\\end{pmatrix} \\ \\Rightarrow\\ C - A = \\begin{pmatrix}4&4\\\\-2&4\\end{pmatrix} \\ \\Rightarrow\\ X = \\begin{pmatrix}2&2\\\\-1&2\\end{pmatrix}'),
        trap('סדרים שונים', '\\(\\begin{pmatrix}1&2\\end{pmatrix} + \\begin{pmatrix}1\\\\2\\end{pmatrix}\\) <b>אינו מוגדר</b>. לא משלימים באפסים ולא "מסובבים".'))],
      ['כפל מטריצות: שורה כפול עמודה', () => h('div', {},
        defn('מכפלת שורה בעמודה', '\\((a_1,\\dots,a_n)\\cdot\\begin{pmatrix}b_1\\\\\\vdots\\\\b_n\\end{pmatrix} = \\sum_{t=1}^{n} a_t b_t\\). מוגדרת רק כשהאורכים שווים.'),
        defn('כפל מטריצות', '\\(A_{m\\times n}B_{n\\times k} = C_{m\\times k}\\), כאשר \\(c_{ij}\\) הוא מכפלת <b>שורה \\(i\\) של A</b> ב<b>עמודה \\(j\\) של B</b>: \\(c_{ij} = \\sum_{t=1}^{n} a_{it}b_{tj}\\).'),
        intu('כלל הממדים', '\\((m\\times \\underline{n})(\\underline{n}\\times k) = m\\times k\\). המספרים הפנימיים חייבים להיות שווים, והחיצוניים נותנים את הסדר של התוצאה.'),
        entryExplorer(A0, B0),
        P('בכל הזהויות הבאות מניחים שהממדים מאפשרים את הפעולות; אין כאן הנחה שמטריצות כלליות מתחלפות בכפל.'),
        thm('תכונות', '\\((AB)C = A(BC)\\), \\(A(B+C) = AB + AC\\), \\((A+B)C = AC + BC\\), \\(I_mA = AI_n = A\\).'),
        trap('אין חילופיות', 'בדרך כלל \\(AB\\neq BA\\). לפעמים רק אחד מהם מוגדר, ולפעמים שניהם מוגדרים ושונים. לכן \\((A+B)^2 = A^2 + AB + BA + B^2\\), וזה שווה ל־\\(A^2+2AB+B^2\\) רק כש־\\(AB=BA\\).'),
        trap('אין "חוק הצמצום"', 'ייתכן \\(AB = 0\\) עם \\(A\\neq0\\) ו־\\(B\\neq0\\):'),
        M('\\begin{pmatrix}2&-2\\\\1&-1\\end{pmatrix}\\begin{pmatrix}1&3\\\\1&3\\end{pmatrix} = \\begin{pmatrix}0&0\\\\0&0\\end{pmatrix}'))],
      ['מערכת משוואות ככפל מטריצות', () => h('div', {},
        P('כפל מטריצה בווקטור עמודה הוא בדיוק אגף שמאל של מערכת: שורה \\(i\\) של \\(A\\) כפול \\(x\\) היא \\(a_{i1}x_1+\\cdots+a_{in}x_n\\).'),
        M('\\begin{cases} x_1 + 2x_2 - x_3 = 4\\\\ 3x_1 - x_2 = 1 \\end{cases} \\iff \\begin{pmatrix}1&2&-1\\\\3&-1&0\\end{pmatrix}\\begin{pmatrix}x_1\\\\x_2\\\\x_3\\end{pmatrix} = \\begin{pmatrix}4\\\\1\\end{pmatrix}'),
        intu('קשר ליחידות הקודמות', 'המטריצה המורחבת \\((A|b)\\) היא אותה מערכת. מעכשיו אפשר לכתוב "פתרון" בקיצור: וקטור \\(x\\) עם \\(Ax = b\\). הוכחות כמו <a href="#/proofs/structure">פרטי ועוד הומוגני</a> משתמשות בדיוק בחוק הפילוג \\(A(u+v) = Au + Av\\).'))],
      ['סוגי מטריצות, עקבה ושחלוף', () => h('div', {},
        P('בדוגמאות ובמחשבון כאן עובדים מעל הממשיים. הסיווגים הריבועיים שלהלן מניחים מטריצה ריבועית; שחלוף ואלכסון ראשי קיימים גם במלבנית. בפרט, הטענה שאלכסון של אנטי־סימטרית הוא אפס משתמשת בכך ש־2 אינו אפס בשדה.'),
        h('div', { class: 'tb-wrap' }, h('table', { class: 'tb' }, h('thead', {}, h('tr', {}, h('th', {}, 'סוג'), h('th', {}, 'תנאי'))), h('tbody', {}, [
          ['ריבועית', '\\(m = n\\). אלכסון ראשי: \\(a_{ii}\\); אלכסון משני: \\(a_{i,n-i+1}\\)'],
          ['משולשת עליונה / תחתונה', '\\(a_{ij}=0\\) לכל \\(i>j\\) / לכל \\(i<j\\)'],
          ['אלכסונית', '\\(a_{ij}=0\\) לכל \\(i\\neq j\\)'], ['סקלרית', 'אלכסונית עם \\(a_{11}=\\cdots=a_{nn}\\)'], ['היחידה \\(I_n\\)', 'אלכסונית עם 1 באלכסון'],
          ['סימטרית', '\\(A^T = A\\)'], ['אנטי־סימטרית', '\\(A^T = -A\\) (ולכן אלכסון אפס)'],
        ].map(([a, b]) => h('tr', {}, h('td', { html: rich(a) }), h('td', { html: rich(b) })))))),
        defn('עקבה', '\\(\\operatorname{tr}(A) = a_{11}+\\cdots+a_{nn}\\), רק למטריצה ריבועית.'),
        defn('שחלוף', '\\(A^T\\) מסדר \\(n\\times m\\), עם \\((A^T)_{ij} = a_{ji}\\): השורות הופכות לעמודות.'),
        thm('תכונות השחלוף', '\\((A^T)^T = A\\), \\((A+B)^T = A^T + B^T\\), \\((\\alpha A)^T = \\alpha A^T\\), ו־\\((AB)^T = B^TA^T\\): <b>הסדר מתהפך</b> (<a href="#/proofs/transpose-product">הוכחה מודרכת</a>).'),
        thm('מטריצות אלכסוניות', 'מכפלה של שתי אלכסוניות היא אלכסונית, והאלכסון שלה הוא מכפלת האלכסונים כניסה־כניסה. לכל חזקה שלמה לא־שלילית k, החזקה D^k מתקבלת מהעלאת כניסות האלכסון בחזקת k; בחזקה אפס מקבלים I לפי הגדרת חזקה אפס, גם כשכניסה היא אפס. חזקות שליליות דורשות שכל כניסות האלכסון שונות מאפס.'),
        classifier())],
      ['מטריצות אלמנטריות', () => h('div', {},
        defn('מטריצה אלמנטרית', 'מטריצה \\(E\\) שמתקבלת מ־\\(I_n\\) בפעולת שורה אלמנטרית <b>אחת</b>.'),
        thm('כפל משמאל = פעולת שורה', 'אם \\(E\\) התקבלה מ־\\(I\\) בפעולה מסוימת, אז \\(EA\\) היא התוצאה של אותה פעולה על השורות של \\(A\\). כפל מימין פועל על העמודות, אך צריך לגזור את האינדקסים: אם E מייצגת הוספת c פעמים שורה j לשורה i, אז בכפל AE דווקא עמודה j מקבלת c פעמים עמודה i. כפל שורה i בקבוע מתאים לכפל עמודה i; והחלפת שורות i,j מתאימה להחלפת עמודות i,j. בכל מקרה נדרשת התאמת ממדים.'),
        elementaryLab(),
        intu('למה זה חשוב', 'דירוג גאוס הוא רצף של כפלים משמאל: \\(E_k\\cdots E_2E_1A\\). זה הבסיס לחישוב מטריצה הפכית ביחידה הבאה.'))],
    ],
    free: () => calculator(),
    solve: () => productSolver(),
  };

  /* ---------- פתרון מלא: מכפלה עם כל החישובים ---------- */
  function productSolver() {
    const a = area('מטריצה A', '1 -2 0\n3 1 2'), b = area('מטריצה B', '2 1\n0 -1\n4 3'), fb = feedback(), out = h('div', {});
    const go = () => {
      fb.clear(); out.innerHTML = '';
      let A, B; try { A = Mx.parse(a.value, 'מטריצה A'); B = Mx.parse(b.value, 'מטריצה B'); } catch (e) { fb.err(e.message); return; }
      out.append(productWorking(A, B));
    };
    return h('div', { class: 'card' }, P('מזינים \\(A\\) ו־\\(B\\) ומקבלים את \\(AB\\) עם בדיקת הממדים ואת החישוב של כל כניסה.'),
      h('div', { class: 'row' }, h('label', {}, 'A ', a), h('label', {}, 'B ', b), h('button', { class: 'btn primary', type: 'button', onclick: go }, 'חשב AB')), fb.el, out);
  }
  function productWorking(A, B, label = 'AB') {
    const box = h('div', {});
    if (!Mx.canMul(A, B)) { box.append(P(`<b>בדיקת ממדים:</b> \\(${Mx.dim(A)}\\) כפול \\(${Mx.dim(B)}\\). המספרים הפנימיים ${A[0].length} ו־${B.length} שונים, ולכן \\(${label}\\) <b>לא מוגדרת</b>.`)); return box; }
    const C = Mx.mul(A, B);
    box.append(P(`<b>בדיקת ממדים:</b> \\((${A.length}\\times\\underline{${A[0].length}})(\\underline{${B.length}}\\times${B[0].length})\\): הפנימיים שווים, והתוצאה מסדר \\(${Mx.dim(C)}\\).`));
    C.forEach((r, i) => r.forEach((_, j) => box.append(M(`c_{${i + 1}${j + 1}} = ${A[i].map((x, t) => `(${x.tex()})(${B[t][j].tex()})`).join(' + ')} = ${C[i][j].tex()}`))));
    box.append(M(`${label} = ${Mx.tex(C)}`));
    return box;
  }

  /* ---------- תרגול ---------- */
  const rndM = (r, m, n, a = 3) => Array.from({ length: m }, () => Array.from({ length: n }, () => Q.of(Pr.ri(r, -a, a))));
  function matrixAnswer(ex) {
    const inp = area('מטריצת תשובה', '', 3);
    const word = ex.undefWord || 'לא מוגדר';
    inp.placeholder = `שורה בכל קו, למשל:\n1 2\n3 4\nאו: ${word}`;
    const und = t => /לא\s*(מוגדר|הפיכה)|undefined|singular/i.test(t);
    return {
      el: h('div', { class: 'row' }, inp, h('span', { class: 'note' }, `שורה בכל קו, כניסות ברווח. ${ex.undefNote || 'אם הפעולה לא מוגדרת, כתבו "לא מוגדר".'}`)),
      check() {
        const t = inp.value.trim();
        if (!t) return { ok: false, msg: `כתבו מטריצה, או "${word}".` };
        if (!ex.ans) return und(t) ? { ok: true, msg: `נכון: ${ex.whyUndef}` } : { ok: false, msg: `${ex.undefMsg || 'הפעולה לא מוגדרת.'} ${ex.whyUndef}`, diag: ex.undefDiag || 'mat-dims' };
        if (und(t)) return { ok: false, msg: ex.definedMsg || `הפעולה מוגדרת: \\(${ex.dimsTex}\\). בדקו שוב את כלל הממדים.`, diag: ex.undefDiag || 'mat-dims' };
        let X; try { X = Mx.parse(t, 'התשובה'); } catch (e) { return { ok: false, msg: e.message }; }
        if (Mx.eq(X, ex.ans)) return { ok: true, msg: 'נכון.' };
        for (const alt of ex.alts || []) if (alt.M && Mx.eq(X, alt.M)) return { ok: false, msg: alt.msg, diag: alt.diag };
        if (!Mx.sameShape(X, ex.ans)) return { ok: false, msg: `סדר התשובה \\(${Mx.dim(X)}\\), אבל התוצאה צריכה להיות מסדר \\(${Mx.dim(ex.ans)}\\).`, diag: 'mat-dims' };
        let wi = 0, wj = 0; X.some((r, i) => r.some((x, j) => (!x.eq(ex.ans[i][j]) ? ((wi = i), (wj = j), true) : false)));
        return { ok: false, msg: `הכניסה בשורה ${wi + 1}, עמודה ${wj + 1} שגויה. ${ex.entryHint ? ex.entryHint(wi, wj) : 'חשבו אותה שוב.'}`, diag: 'mat-arith' };
      },
    };
  }
  function entryAnswer(ex) {
    const inp = h('input', { class: 'inp math', type: 'text', 'aria-label': 'ערך הכניסה', style: { width: '6em' }, autocomplete: 'off' });
    return {
      el: h('div', { class: 'row' }, h('span', { html: tex(`c_{${ex.i + 1}${ex.j + 1}} =`) }), inp),
      check() {
        let v; try { v = LA.parseExpr(inp.value).value; if (!v.isConst()) throw new Error('הזינו מספר'); v = v.constVal(); } catch (e) { return { ok: false, msg: e.message || 'הזינו מספר' }; }
        if (v.eq(ex.ans)) return { ok: true, msg: `נכון: שורה ${ex.i + 1} של A כפול עמודה ${ex.j + 1} של B.` };
        if (ex.swapped && v.eq(ex.swapped)) return { ok: false, msg: `זו הכניסה \\(c_{${ex.j + 1}${ex.i + 1}}\\). האינדקס הראשון הוא השורה של A, והשני הוא העמודה של B.`, diag: 'mat-index' };
        return { ok: false, msg: `לא. כפלו את שורה ${ex.i + 1} של A בעמודה ${ex.j + 1} של B, איבר־איבר, וסכמו.`, diag: 'mat-arith' };
      },
    };
  }
  const entryHint = (A, B) => (i, j) => `זו מכפלת שורה ${i + 1} של \\(A\\) בעמודה ${j + 1} של \\(B\\): \\(${A[i].map((x, t) => `(${x.tex()})(${B[t][j].tex()})`).join(' + ')}\\).`;
  function mk(meta, o) { const ex = Object.assign({ unit: 'matops' }, meta, o); ex.answerUI = o.kind === 'entry' ? entryAnswer(ex) : matrixAnswer(ex); return ex; }

  function gen(r, level, meta) {
    if (level === 1) return Pr.mcqExercise(MCQ[meta.seed % MCQ.length], meta);
    if (level === 2) {
      const m = Pr.ri(r, 2, 3), n = Pr.ri(r, 2, 4), k = Pr.ri(r, 2, 3), A = rndM(r, m, n), B = rndM(r, n, k), C = Mx.mul(A, B);
      const i = Pr.ri(r, 0, m - 1), j = Pr.ri(r, 0, k - 1);
      return mk(meta, { kind: 'entry', i, j, ans: C[i][j], swapped: j < m && i < k && !C[j][i].eq(C[i][j]) ? C[j][i] : null,
        prompt: `נתון \\(C = AB\\). חשבו את הכניסה \\(c_{${i + 1}${j + 1}}\\) בלי לחשב את כל המכפלה.\\[A = ${Mx.tex(A)},\\quad B = ${Mx.tex(B)}\\]`,
        hints: ['\\(c_{ij}\\): שורה \\(i\\) של A כפול עמודה \\(j\\) של B.', `שורה ${i + 1} של A היא \\(${Mx.tex([A[i]])}\\), ועמודה ${j + 1} של B היא \\(${Mx.tex(B.map(row => [row[j]]))}\\).`],
        solution: () => M(`c_{${i + 1}${j + 1}} = ${A[i].map((x, t) => `(${x.tex()})(${B[t][j].tex()})`).join(' + ')} = ${C[i][j].tex()}`) });
    }
    if (level === 3) {
      const m = Pr.ri(r, 2, 3), n = Pr.ri(r, 2, 3), k = Pr.ri(r, 2, 3);
      const undef = r() < 0.3, A = rndM(r, m, n), B = rndM(r, undef ? n + 1 : n, k);
      const ans = undef ? null : Mx.mul(A, B);
      const alts = [];
      if (!undef && Mx.canMul(B, A)) alts.push({ M: Mx.mul(B, A), msg: 'חישבתם \\(BA\\) ולא \\(AB\\). בכפל מטריצות הסדר קובע: השורות באות מהשמאלית והעמודות מהימנית.', diag: 'mat-order' });
      if (!undef && Mx.sameShape(A, B)) alts.push({ M: A.map((row, i) => row.map((x, j) => x.mul(B[i][j]))), msg: 'כפלתם כניסה־כניסה. כפל מטריצות הוא שורה כפול עמודה, עם סכום.', diag: 'mat-entrywise' });
      return mk(meta, { kind: 'matrix', ans, alts, entryHint: undef ? null : entryHint(A, B),
        dimsTex: `(${Mx.dim(A)})(${Mx.dim(B)})`, whyUndef: `\\(A\\) מסדר \\(${Mx.dim(A)}\\) ו־\\(B\\) מסדר \\(${Mx.dim(B)}\\): מספר העמודות של A (${n}) שונה ממספר השורות של B (${B.length}).`,
        prompt: `חשבו את \\(AB\\), או כתבו שהמכפלה לא מוגדרת.\\[A = ${Mx.tex(A)},\\quad B = ${Mx.tex(B)}\\]`,
        hints: ['בדקו קודם ממדים: \\((m\\times n)(n\\times k)\\).', 'כל כניסה \\(c_{ij}\\) היא שורה \\(i\\) של A כפול עמודה \\(j\\) של B.'],
        solution: () => productWorking(A, B) });
    }
    if (level === 4) {
      const m = Pr.ri(r, 2, 3), n = Pr.ri(r, 2, 3), al = Pr.pickOne(r, [2, -1, 3, -2]);
      const X = rndM(r, m, n), A = rndM(r, m, n), C = Mx.add(A, Mx.scale(Q.of(al), X));
      return mk(meta, { kind: 'matrix', ans: X,
        alts: [{ M: Mx.sub(C, A), msg: `שכחתם לחלק ב־\\(${al}\\): \\(${al}X = C - A\\), ולכן \\(X = \\tfrac{1}{${al}}(C-A)\\).`, diag: 'mat-scalar' },
          { M: Mx.scale(new Q(1n, BigInt(al)), Mx.add(C, A)), msg: 'העברתם את \\(A\\) לאגף השני בלי להחליף סימן: \\(X = \\tfrac{1}{\\alpha}(C - A)\\).', diag: 'mat-sign' }],
        prompt: `מצאו מטריצה \\(X\\) המקיימת \\(A + (${al})X = C\\).\\[A = ${Mx.tex(A)},\\quad C = ${Mx.tex(C)}\\]`,
        hints: ['פותרים כמו משוואה במספרים: מעבירים את \\(A\\), ואחר כך מחלקים בסקלר.', `\\(X = \\tfrac{1}{${al}}(C - A)\\). חשבו כניסה־כניסה.`],
        solution: () => h('div', {}, M(`(${al})X = C - A = ${Mx.tex(Mx.sub(C, A))}`), M(`X = \\tfrac{1}{${al}}(C - A) = ${Mx.tex(X)}`), P('בדיקה: מציבים \\(X\\) ומקבלים \\(C\\).')) });
    }
    // רמה 5: שחלוף של מכפלה, כולל המלכודת A^T B^T
    const m = Pr.ri(r, 2, 3), n = Pr.ri(r, 2, 3), k = Pr.ri(r, 2, 3), A = rndM(r, m, n), B = rndM(r, n, k), AB = Mx.mul(A, B), ans = Mx.T(AB);
    const alts = [{ M: AB, msg: 'זו \\(AB\\) עצמה. נשאר לשחלף: השורות הופכות לעמודות.', diag: 'mat-transpose' }];
    if (Mx.canMul(Mx.T(A), Mx.T(B))) alts.push({ M: Mx.mul(Mx.T(A), Mx.T(B)), msg: 'חישבתם \\(A^TB^T\\). בשחלוף של מכפלה הסדר מתהפך: \\((AB)^T = B^TA^T\\).', diag: 'mat-order' });
    return mk(meta, { kind: 'matrix', ans, alts, entryHint: (i, j) => `הכניסה \\((i,j)\\) של \\((AB)^T\\) היא הכניסה \\((j,i)\\) של \\(AB\\): שורה ${j + 1} של A כפול עמודה ${i + 1} של B.`,
      prompt: `חשבו את \\((AB)^T\\).\\[A = ${Mx.tex(A)},\\quad B = ${Mx.tex(B)}\\]`,
      hints: ['אפשר לחשב \\(AB\\) ואז לשחלף, או לחשב \\(B^TA^T\\) ישירות.', 'זהירות: \\((AB)^T = B^TA^T\\), לא \\(A^TB^T\\).'],
      solution: () => h('div', {}, productWorking(A, B), M(`(AB)^T = ${Mx.tex(ans)} = B^TA^T`)) });
  }

  // שאלות מושגיות (נוסחו למעבדה; המספרים אינם מהמצגת)
  const MCQ = [
    { q: 'איזו מהמטריצות הבאות אנטי־סימטרית?', options: [
      { t: '\\(\\begin{pmatrix}0&5\\\\5&0\\end{pmatrix}\\)', why: 'כאן \\(a_{12}=a_{21}\\), ולכן היא סימטרית. באנטי־סימטרית \\(a_{12} = -a_{21}\\).' },
      { t: '\\(\\begin{pmatrix}0&-3\\\\3&0\\end{pmatrix}\\)', ok: true, why: '\\(A^T = \\begin{pmatrix}0&3\\\\-3&0\\end{pmatrix} = -A\\), והאלכסון אפס.' },
      { t: '\\(\\begin{pmatrix}1&-3\\\\3&1\\end{pmatrix}\\)', why: 'האלכסון אינו אפס: \\(a_{11} = -a_{11}\\) מחייב \\(a_{11} = 0\\).' }] },
    { q: 'לכל מטריצות ריבועיות \\(A, B, C\\) מאותו סדר, \\((ABC)^T\\) שווה ל:', options: [
      { t: '\\(A^TB^TC^T\\)', why: 'הסדר מתהפך בשחלוף של מכפלה. נכון רק במקרים מיוחדים.' },
      { t: '\\(C^TB^TA^T\\)', ok: true, why: '\\((ABC)^T = C^T(AB)^T = C^TB^TA^T\\), בשימוש חוזר ב־\\((XY)^T = Y^TX^T\\).' },
      { t: '\\(B^TA^TC^T\\)', why: 'כל הגורמים מתהפכים, לא רק שניים.' }] },
    { q: '\\(A\\) מסדר \\(2\\times3\\) ו־\\(B\\) מסדר \\(3\\times4\\). מה נכון?', options: [
      { t: '\\(AB\\) ו־\\(BA\\) מוגדרות', why: '\\(BA\\): \\((3\\times4)(2\\times3)\\), והפנימיים 4 ו־2 שונים.' },
      { t: 'רק \\(AB\\) מוגדרת, והיא מסדר \\(2\\times4\\)', ok: true, why: '\\((2\\times\\underline{3})(\\underline{3}\\times4) = 2\\times4\\). ב־\\(BA\\) הפנימיים אינם שווים.' },
      { t: 'רק \\(BA\\) מוגדרת', why: 'הפוך: בודקים עמודות של השמאלית מול שורות של הימנית.' }] },
    { q: 'נתון \\(AB = 0\\) ו־\\(A \\neq 0\\). מה אפשר להסיק?', options: [
      { t: '\\(B = 0\\)', why: 'לא בהכרח: \\(\\begin{pmatrix}2&-2\\\\1&-1\\end{pmatrix}\\begin{pmatrix}1&3\\\\1&3\\end{pmatrix} = 0\\) ושתיהן שונות מאפס.' },
      { t: 'לא ניתן להסיק ש־\\(B = 0\\)', ok: true, why: 'במטריצות אין חוק צמצום כללי. נחזור לזה כשנלמד מטריצות הפיכות: אם \\(A\\) הפיכה, אז כן \\(B=0\\).' },
      { t: '\\(BA = 0\\)', why: 'גם זה לא נובע. בדוגמה למעלה \\(BA \\neq 0\\).' }] },
    { q: 'מתי \\((A+B)^2 = A^2 + 2AB + B^2\\) למטריצות ריבועיות?', options: [
      { t: 'תמיד', why: '\\((A+B)^2 = A^2 + AB + BA + B^2\\). השוויון דורש \\(BA = AB\\).' },
      { t: 'בדיוק כש־\\(AB = BA\\)', ok: true, why: 'מפתחים: \\(A^2+AB+BA+B^2\\). זה שווה ל־\\(A^2+2AB+B^2\\) אם ורק אם \\(BA = AB\\).' },
      { t: 'אף פעם', why: 'כש־\\(B = I\\), למשל, \\(AB = BA\\) והשוויון מתקיים.' }] },
    { q: 'מטריצה \\(3\\times3\\) עם \\(a_{ij} = i + j\\) היא:', options: [
      { t: 'סימטרית', ok: true, why: '\\(a_{ji} = j + i = a_{ij}\\).' },
      { t: 'אנטי־סימטרית', why: 'אז היה צריך \\(a_{ji} = -a_{ij}\\), ו־\\(a_{11}=2\\neq0\\).' },
      { t: 'משולשת עליונה', why: 'למשל \\(a_{21} = 3 \\neq 0\\).' }] },
  ];

  /* ---------- הוכחה מודרכת ---------- */
  window.Proofs.PROOFS.push({
    id: 'transpose-product', unit: 'matops', title: 'שחלוף של מכפלה: \\((AB)^T = B^TA^T\\)',
    statement: 'תהי \\(A\\) מסדר \\(m\\times n\\) ו־\\(B\\) מסדר \\(n\\times k\\). הוכיחו: \\((AB)^T = B^TA^T\\).',
    givens: [
      { t: '\\(A\\) מסדר \\(m\\times n\\), \\(B\\) מסדר \\(n\\times k\\)', ok: true },
      { t: '\\(c_{ij} = \\sum_{t=1}^{n} a_{it}b_{tj}\\) עבור \\(C = AB\\)', ok: true },
      { t: '\\(A\\) ו־\\(B\\) ריבועיות', ok: false, why: 'לא נתון ולא נחוץ. הטענה נכונה לכל זוג שהמכפלה שלו מוגדרת.' },
      { t: '\\(AB = BA\\)', ok: false, why: 'לא נתון. אילו היה נתון, לא היה צורך בהיפוך הסדר.' }],
    goal: [
      { t: 'שתי המטריצות מאותו סדר, ולכל \\(i,j\\): \\(((AB)^T)_{ij} = (B^TA^T)_{ij}\\)', ok: true, why: 'נכון: זו הגדרת שוויון מטריצות.' },
      { t: '\\(\\operatorname{tr}((AB)^T) = \\operatorname{tr}(B^TA^T)\\)', why: 'שוויון עקבות חלש משוויון מטריצות, ואף לא מוגדר כשהן לא ריבועיות.' }],
    strategy: 'direct', strategyWhy: 'מחשבים כניסה כללית של כל צד לפי ההגדרות ומראים שהן שוות.',
    tool: [
      { t: 'הגדרת כפל: \\((XY)_{ij} = \\sum_t x_{it}y_{tj}\\), והגדרת שחלוף: \\((X^T)_{ij} = x_{ji}\\)', ok: true, why: 'אלה שתי ההגדרות היחידות שמופיעות בטענה.' },
      { t: 'חוק הפילוג', why: 'אין כאן סכום של מטריצות.' }],
    chain: [
      'סדרים: \\(AB\\) מסדר \\(m\\times k\\), ולכן \\((AB)^T\\) מסדר \\(k\\times m\\). \\(B^T\\) מסדר \\(k\\times n\\) ו־\\(A^T\\) מסדר \\(n\\times m\\), ולכן גם \\(B^TA^T\\) מסדר \\(k\\times m\\).',
      'צד שמאל: \\(((AB)^T)_{ij} = (AB)_{ji} = \\sum_{t=1}^{n} a_{jt}b_{ti}\\).',
      'צד ימין: \\((B^TA^T)_{ij} = \\sum_{t=1}^{n} (B^T)_{it}(A^T)_{tj} = \\sum_{t=1}^{n} b_{ti}a_{jt}\\).',
      'כפל מספרים חילופי, ולכן \\(b_{ti}a_{jt} = a_{jt}b_{ti}\\). הסכומים שווים לכל \\(i,j\\), ולכן המטריצות שוות.'],
    distractors: [
      { t: '\\((AB)^T = A^TB^T\\) כי שחלוף "נכנס" לכל גורם.', why: 'זו הטעות שהמשפט מתקן. ל־\\(A^TB^T\\) אפילו אין בהכרח סדר מתאים.' },
      { t: 'בודקים על \\(A = B = I\\) ומקבלים שוויון.', why: 'דוגמה אחת אינה הוכחה.' }],
    condition: 'אין תנאי מעבר להגדרת המכפלה. הסדר ההפוך הכרחי: כש־\\(A\\) מסדר \\(2\\times3\\) ו־\\(B\\) מסדר \\(3\\times4\\), הביטוי \\(A^TB^T\\) הוא \\((3\\times2)(4\\times3)\\), ואינו מוגדר כלל.',
  });

  /* ---------- רישום ---------- */
  window.Units.UNITS.push(UNIT);
  const ri = window.Units.ROADMAP.findIndex(u => u.id === 'matops'); if (ri >= 0) window.Units.ROADMAP.splice(ri, 1);
  Pr.register('matops', { gen, label: 'מטריצות', mcq: MCQ });
  window.MatOps = { Mx, classify, productWorking, matrixAnswer, area, rndM };
})();
