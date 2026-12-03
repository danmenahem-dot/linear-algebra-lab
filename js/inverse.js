/* מודול 7: מטריצה הפיכה (סילבוס סעיף 4; מצגת שיעור 4, עמ׳ 1–9).
   נטען אחרי matops.js ולפני main.js. משתמש בחשבון המטריצות של MatOps ובמנוע הדירוג. */
(function () {
  'use strict';
  const { h, tex, rich, M, feedback } = window.UI;
  const LA = window.LA, { Q } = LA, SV = window.SV;
  const Pr = window.Practice, { Mx, matrixAnswer, area, rndM } = window.MatOps;

  /* ---------- חשבון ---------- */
  // גאוס־ז'ורדן על [A | I] במנוע. מחזיר את הצעדים, ואם A סינגולרית, עוצר בצעד שבו נוצרה שורת אפסים בצד שמאל
  function invertSteps(A) {
    const n = A.length, rows = A.map((r, i) => r.concat(A.map((_, j) => (i === j ? Q.ONE : Q.ZERO))).map(String));
    const st = LA.parseMatrix(rows, { aug: false }), res = LA.run(st, { jordan: true });
    const zeroLeft = s => s.rows.findIndex(r => r.slice(0, n).every(e => e.isZero()));
    const steps = [];
    if (zeroLeft(st) >= 0) return { steps, singular: true, zeroRow: zeroLeft(st), start: st };
    for (const s of res.steps) { steps.push(s); if (zeroLeft(s.after) >= 0) return { steps, singular: true, zeroRow: zeroLeft(s.after), start: st }; }
    const fin = res.final.rows, inv = fin.map(r => r.slice(n).map(e => e.constVal()));
    const leftIsI = fin.every((r, i) => r.slice(0, n).every((e, j) => (i === j ? e.isOne() : e.isZero())));
    return leftIsI ? { steps, singular: false, inv, start: st } : { steps, singular: true, zeroRow: n - 1, start: st };
  }
  const inv = A => { const r = invertSteps(A); return r.singular ? null : r.inv; };
  const rank = A => LA.rankQ(A);
  // מטריצה שלמה עם הפכית שלמה: פעולות הוספה והחלפה על I (דטרמיננטה ±1)
  function unimodular(r, n, ops = n + 2) {
    let A = Mx.id(n).map(row => row.slice());
    for (let k = 0; k < ops; k++) {
      const i = Pr.ri(r, 0, n - 1); let j = Pr.ri(r, 0, n - 1); if (i === j) j = (j + 1) % n;
      if (r() < 0.2) [A[i], A[j]] = [A[j], A[i]];
      else { const f = Pr.nz(r, -2, 2); A[i] = A[i].map((x, t) => x.add(A[j][t].mul(f))); }
    }
    return A;
  }
  const small = (A, lim = 9) => A.every(row => row.every(x => Math.abs(x.toNumber()) <= lim && x.d === 1n));

  /* ---------- תצוגה: דירוג [A | I] צעד־צעד ---------- */
  const augTex = (rows, n, opts = {}) => `\\left(\\begin{array}{${'c'.repeat(n)}|${'c'.repeat(rows[0].length - n)}} ${rows.map((r, i) => r.map((e, j) => {
    const t = e.tex(); const cls = opts.bad === i && j < n ? 'c-bad' : opts.changed && opts.changed.includes(i) ? 'c-chg' : j >= n ? 'c-cst' : '';
    return cls ? `\\htmlClass{${cls}}{${t}}` : t;
  }).join(' & ')).join(' \\\\ ')} \\end{array}\\right)`;
  function inverseWorking(A, opts = {}) {
    const n = A.length, out = h('div', {});
    if (A.length !== A[0].length) { out.append(h('p', { html: rich(`\\(A\\) מסדר \\(${Mx.dim(A)}\\) אינה ריבועית. הפיכות מוגדרת רק למטריצות ריבועיות.`) })); return out; }
    const R = invertSteps(A);
    out.append(h('p', { html: rich('כותבים את \\((A\\,|\\,I)\\) ומדרגים קנונית. אותן פעולות שהופכות את \\(A\\) ל־\\(I\\) הופכות את \\(I\\) ל־\\(A^{-1}\\).') }), M(augTex(R.start.rows, n)));
    R.steps.forEach((s, k) => out.append(h('div', { class: 'step' },
      h('div', { class: 'note' }, `צעד ${k + 1}`), M(`\\xrightarrow{${LA.opTex(s.op)}}\\ ${augTex(s.after.rows, n, { changed: s.changed, bad: R.singular && k === R.steps.length - 1 ? R.zeroRow : -1 })}`))));
    if (R.singular) {
      out.append(h('div', { class: 'feedback no', html: rich(`בצד שמאל נוצרה שורת אפסים (שורה ${R.zeroRow + 1}). לכן \\(\\operatorname{rank}(A) = ${rank(A)} < ${n}\\), ואי אפשר להגיע ל־\\(I\\): <b>\\(A\\) אינה הפיכה</b> (סינגולרית).`) }));
      return out;
    }
    out.append(M(`A^{-1} = ${Mx.tex(R.inv)}`));
    if (opts.verify !== false) out.append(h('p', { html: rich('בדיקה: מכפילים ומקבלים את היחידה.') }), M(`AA^{-1} = ${Mx.tex(A)}${Mx.tex(R.inv)} = ${Mx.tex(Mx.mul(A, R.inv))}`));
    return out;
  }

  /* מחשבון הפכית, ואופציונלית פתרון Ax = b */
  function inverseLab(start = '1 2 0\n0 1 -1\n2 3 1', bStart = '1\n0\n2') {
    const a = area('מטריצה A', start), b = area('וקטור b (רשות)', bStart, 3), fb = feedback(), out = h('div', {});
    b.style.width = '5em';
    const go = () => {
      fb.clear(); out.innerHTML = '';
      let A; try { A = Mx.parse(a.value, 'מטריצה A'); } catch (e) { fb.err(e.message); return; }
      out.append(inverseWorking(A));
      const Ai = A.length === A[0].length ? inv(A) : null;
      if (Ai && b.value.trim()) {
        let B; try { B = Mx.parse(b.value, 'הווקטור b'); } catch (e) { fb.err(e.message); return; }
        if (B.length !== A.length || B[0].length !== 1) { fb.err(`b צריך להיות עמודה באורך ${A.length}`); return; }
        out.append(h('h4', {}, 'פתרון Ax = b'), M(`x = A^{-1}b = ${Mx.tex(Ai)}${Mx.tex(B)} = ${Mx.tex(Mx.mul(Ai, B))}`), h('p', { class: 'note' }, 'הפתרון יחיד: כל פתרון x מקיים x = A⁻¹(Ax) = A⁻¹b.'));
      }
    };
    setTimeout(go, 0);
    return h('div', { class: 'card' }, h('div', { class: 'row' }, h('label', {}, 'A ', a), h('label', {}, 'b ', b), h('button', { class: 'btn primary', type: 'button', onclick: go }, 'חשב')), h('p', { class: 'note' }, 'שורה בכל קו, כניסות ברווח. שברים כמו 1/2.'), fb.el, out);
  }

  /* מטריצות אלמנטריות של הדירוג: E_k ⋯ E_1 = A⁻¹ */
  function elementaryFactors(A) {
    const R = invertSteps(A), n = A.length, out = h('div', {});
    const Es = R.steps.map(s => { const st = LA.makeState(Mx.id(n), { aug: false }); return LA.applyOp(st, s.op).state.rows.map(r => r.map(x => x.constVal())); });
    Es.forEach((E, k) => out.append(M(`E_{${k + 1}} = ${Mx.tex(E)}\\quad (${LA.opTex(R.steps[k].op)})`)));
    const prod = Es.reduce((P, E) => Mx.mul(E, P), Mx.id(n));
    out.append(M(`E_{${Es.length}}\\cdots E_1 = ${Mx.tex(prod)} = A^{-1}`));
    return out;
  }

  const P = x => h('div', { html: rich(x) });
  const box = (cls, title, x) => h('div', { class: cls, html: rich(`<b>${title}</b>${x}`) });
  const defn = (t, x) => box('defn', `הגדרה · ${t}`, x), thm = (t, x) => box('thm', `משפט · ${t}`, x), trap = (t, x) => box('trap', `מלכודת · ${t}`, x), intu = (t, x) => box('intu', `אינטואיציה · ${t}`, x);

  const UNIT = {
    id: 'inverse', title: 'מטריצות הפיכות', syl: '4', status: 'ready',
    blurb: 'מתי יש הפכית, איך מוצאים אותה בגאוס על (A|I), תכונות, מטריצות אלמנטריות ופתרון x = A⁻¹b.',
    learn: [
      ['הגדרה: הפיכה וסינגולרית', () => h('div', {},
        defn('מטריצה הפיכה', 'מטריצה ריבועית \\(A\\) מסדר \\(n\\) נקראת <b>הפיכה</b> (רגולרית) אם קיימת \\(B\\) מסדר \\(n\\) עם \\(AB = BA = I\\). מסמנים \\(B = A^{-1}\\). מטריצה שאינה הפיכה נקראת <b>סינגולרית</b>.'),
        thm('יחידות ההפכית', 'אם ל־\\(A\\) יש הפכית, היא יחידה (<a href="#/proofs/inverse-unique">הוכחה מודרכת</a>).'),
        P('<b>דוגמה:</b> האם \\(A=\\begin{pmatrix}2&-1\\\\-4&2\\end{pmatrix}\\) הפיכה? מחפשים \\(B=\\begin{pmatrix}x&y\\\\z&w\\end{pmatrix}\\) עם \\(AB = I\\). העמודה הראשונה נותנת:'),
        M('\\begin{cases}2x - z = 1\\\\ -4x + 2z = 0\\end{cases}'),
        P('המשוואה השנייה היא \\(-2\\) כפול אגף שמאל של הראשונה, אבל אגף ימין שלה הוא \\(0\\neq -2\\). זו סתירה, ולכן אין \\(B\\), ו־\\(A\\) סינגולרית. שימו לב: השורה השנייה של \\(A\\) היא כפולה של הראשונה.'),
        trap('רק ריבועיות', 'הפיכות מוגדרת רק למטריצות ריבועיות. למטריצה \\(2\\times3\\) לא שואלים אם היא הפיכה.'))],
      ['משפט: הפיכה אם ורק אם rank(A) = n', () => h('div', {},
        thm('קריטריון הדרגה', 'מטריצה ריבועית \\(A\\) מסדר \\(n\\) הפיכה <b>אם ורק אם</b> \\(\\operatorname{rank}(A) = n\\).'),
        intu('למה', 'לחפש \\(A^{-1}\\) פירושו לפתור \\(n\\) מערכות \\(Ax = e_j\\), אחת לכל עמודה של \\(I\\). אם יש ציר בכל עמודה, כל מערכת פתירה ביחידות. אם \\(\\operatorname{rank}(A)<n\\), בדירוג נוצרת שורת אפסים משמאל, ולפחות אחת המערכות מקבלת \\(0 = 1\\).'),
        thm('מה עוד שקול', 'ל־\\(A\\) ריבועית, הטענות הבאות שקולות: \\(A\\) הפיכה; \\(\\operatorname{rank}(A)=n\\); ל־\\(Ax=0\\) יש רק הפתרון הטריוויאלי; ל־\\(Ax=b\\) יש פתרון יחיד לכל \\(b\\); \\(A\\) שקולת שורות ל־\\(I\\). ביחידת הדטרמיננטות יתווסף לרשימה \\(\\det A \\neq 0\\).'),
        P('קשר ליחידת <a href="#/rank/learn">הדרגות</a>: שם \\(\\operatorname{rank}(A)=n\\) היה התנאי לפתרון יחיד. כאן אותו תנאי אומר שיש הפכית.'))],
      ['תכונות ההפכית', () => h('div', {},
        h('div', { class: 'tb-wrap' }, h('table', { class: 'tb' }, h('thead', {}, h('tr', {}, h('th', {}, 'תכונה'), h('th', {}, 'למה'))), h('tbody', {}, [
          ['(A^{-1})^{-1} = A', 'ההגדרה סימטרית: \\(AA^{-1} = A^{-1}A = I\\).'],
          ['(AB)^{-1} = B^{-1}A^{-1}', '\\((AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1} = AA^{-1} = I\\). <a href="#/proofs/inverse-product">הוכחה מודרכת</a>.'],
          ['(A^T)^{-1} = (A^{-1})^T', 'משחלפים את \\(AA^{-1} = I\\): \\((A^{-1})^TA^T = I^T = I\\).'],
          ['(kA)^{-1} = \\tfrac1k A^{-1},\\ k\\neq0', '\\((kA)(\\tfrac1k A^{-1}) = I\\).'],
          ['(A^m)^{-1} = (A^{-1})^m', 'כמו מכפלה, \\(m\\) פעמים.'],
          ['A = A^T \\Rightarrow (A^{-1})^T = A^{-1}', 'מהתכונה של השחלוף: \\((A^{-1})^T = (A^T)^{-1} = A^{-1}\\).'],
        ].map(([a, b]) => h('tr', {}, h('td', { html: tex(a) }), h('td', { html: rich(b) })))))),
        thm('צמצום', 'אם \\(A\\) הפיכה ו־\\(AB = AC\\), אז \\(B = C\\): כופלים משמאל ב־\\(A^{-1}\\). בלי הפיכות זה לא נכון (ראו "אין חוק צמצום" ביחידת <a href="#/matops/learn/2">פעולות על מטריצות</a>).'),
        trap('סכום', '\\((A+B)^{-1}\\) <b>אינו</b> \\(A^{-1}+B^{-1}\\). למשל \\(A = B = I\\): \\((2I)^{-1} = \\tfrac12 I\\), אבל \\(I + I = 2I\\). ייתכן גם ש־\\(A\\) ו־\\(B\\) הפיכות ו־\\(A+B\\) לא, למשל \\(B = -A\\).'))],
      ['חישוב ההפכית בגאוס: (A|I)', () => h('div', {},
        P('השיטה: כותבים \\((A\\,|\\,I)\\) ומדרגים קנונית. אם משמאל מתקבלת \\(I\\), מימין מתקבלת \\(A^{-1}\\). אם משמאל נוצרת שורת אפסים, \\(A\\) אינה הפיכה.'),
        intu('למה זה עובד', 'כל פעולת שורה היא כפל משמאל במטריצה אלמנטרית. אם \\(E_k\\cdots E_1A = I\\), אז \\(E_k\\cdots E_1 = A^{-1}\\). אותן פעולות על \\(I\\) מחשבות בדיוק את המכפלה הזו.'),
        h('div', { class: 'card' }, inverseWorking(Mx.of([[1, 0, 2], [2, 1, 3], [0, 1, -1]]))),
        h('h3', {}, 'דוגמה סינגולרית'),
        h('div', { class: 'card' }, inverseWorking(Mx.of([[1, 2, -1], [2, 1, 1], [3, 3, 0]]))))],
      ['מטריצות אלמנטריות', () => h('div', {},
        thm('הפיכה = מכפלת אלמנטריות', 'מטריצה ריבועית \\(A\\) הפיכה אם ורק אם היא מכפלה של מטריצות אלמנטריות. כל מטריצה אלמנטרית הפיכה, וההפכית שלה אלמנטרית: הפעולה ההפוכה.'),
        P('הכיוון "הפיכה ⇒ מכפלה": אם \\(E_k\\cdots E_1A = I\\), אז \\(A^{-1} = E_k\\cdots E_1\\), ולכן \\(A = E_1^{-1}E_2^{-1}\\cdots E_k^{-1}\\). כל גורם אלמנטרי.'),
        thm('שקילות שורות', '\\(A\\) ו־\\(B\\) מאותו סדר שקולות שורה אם ורק אם קיימת \\(P\\) הפיכה עם \\(A = PB\\).'),
        P('הדירוג של \\(A = \\begin{pmatrix}1&2\\\\3&5\\end{pmatrix}\\), כמכפלה של מטריצות אלמנטריות:'),
        h('div', { class: 'card' }, elementaryFactors(Mx.of([[1, 2], [3, 5]]))))],
      ['פתרון מערכות: x = A⁻¹b', () => h('div', {},
        thm('פתרון יחיד', 'אם \\(A\\) הפיכה, ל־\\(Ax=b\\) יש פתרון יחיד, \\(x = A^{-1}b\\): כופלים משמאל ב־\\(A^{-1}\\). בפרט, ל־\\(Ax=0\\) יש רק \\(x=0\\).'),
        trap('הצד הנכון', '\\(x = A^{-1}b\\), לא \\(bA^{-1}\\). המכפלה \\(bA^{-1}\\) אפילו אינה מוגדרת כש־\\(b\\) עמודה.'),
        P('<b>שימוש: משוואה כמו \\(Ax = 2x\\).</b> מעבירים אגף: \\((A - 2I)x = 0\\). אם \\(A - 2I\\) הפיכה, הפתרון היחיד הוא \\(x = 0\\). אם לא, יש אינסוף פתרונות. זה הרעיון שיחזור בערכים עצמיים.'),
        inverseLab())],
    ],
    free: () => inverseLab('2 1\n5 3', '1\n2'),
    solve: () => inverseLab(),
  };

  /* ---------- תרגול ---------- */
  function invertibleAnswer(ex) {
    const sel = h('select', { class: 'inp', 'aria-label': 'הפיכות' }, h('option', { value: '' }, 'בחרו…'), h('option', { value: 'yes' }, 'הפיכה'), h('option', { value: 'no' }, 'לא הפיכה'));
    const rk = h('input', { class: 'inp math', type: 'text', 'aria-label': 'דרגה', style: { width: '4em' }, autocomplete: 'off' });
    return {
      el: h('div', { class: 'row' }, h('span', {}, 'A:'), sel, h('span', { html: tex('\\operatorname{rank}(A) =') }), rk),
      check() {
        if (!sel.value || rk.value.trim() === '') return { ok: false, msg: 'בחרו הפיכה או לא, ומלאו את הדרגה.' };
        if (+rk.value !== ex.rank) return { ok: false, msg: 'הדרגה שגויה. דרגו את A עד הסוף וספרו שורות שאינן אפסים.', diag: 'rank' };
        const yes = sel.value === 'yes';
        if (yes !== (ex.rank === ex.n)) return { ok: false, msg: `הדרגה נכונה, אבל המסקנה לא: \\(A\\) הפיכה בדיוק כש־\\(\\operatorname{rank}(A) = n = ${ex.n}\\).`, diag: 'inv-criterion' };
        return { ok: true, msg: `נכון: \\(\\operatorname{rank}(A) = ${ex.rank}${ex.rank === ex.n ? ' = n' : ' < n'}\\), ולכן \\(A\\) ${ex.rank === ex.n ? 'הפיכה' : 'אינה הפיכה'}.` };
      },
    };
  }
  const mk = (meta, o) => { const ex = Object.assign({ unit: 'inverse', undefWord: 'לא הפיכה', undefNote: 'אם אין הפכית, כתבו "לא הפיכה".', undefMsg: 'המטריצה אינה הפיכה.', undefDiag: 'inv-criterion' }, meta, o); ex.answerUI = o.kind === 'invq' ? invertibleAnswer(ex) : matrixAnswer(ex); return ex; };
  const invAlts = (A, Ai) => {
    const alts = [];
    if (!Mx.eq(Mx.T(Ai), Ai)) alts.push({ M: Mx.T(Ai), msg: 'זו ההפכית <b>משוחלפת</b>. בדקו את הסדר של השורות והעמודות בצד ימין.', diag: 'inv-transpose' });
    const E = A.every(r => r.every(x => !x.isZero())) && A.map(r => r.map(x => Q.ONE.div(x)));
    if (E && !alts.some(a => Mx.eq(a.M, E))) alts.push({ M: E, msg: 'הפכתם כל כניסה בנפרד. ההפכית של מטריצה אינה מטריצת ההופכיים של הכניסות: צריך \\(AA^{-1} = I\\).', diag: 'inv-entrywise' });
    return alts;
  };
  function gen(r, level, meta) {
    if (level === 1) return Pr.mcqExercise(MCQ[meta.seed % MCQ.length], meta);
    if (level === 2) {
      const n = Pr.ri(r, 2, 3); let A = unimodular(r, n);
      if (r() < 0.5) { A = A.map(x => x.slice()); A[n - 1] = A[0].map((x, j) => x.mul(Pr.nz(r, -2, 2)).add(n > 2 ? A[1][j] : Q.ZERO)); }
      if (!small(A)) A = n === 2 ? Mx.of([[1, 2], [2, 4]]) : Mx.of([[1, 0, 1], [0, 1, 1], [1, 1, 2]]);
      return mk(meta, { kind: 'invq', n, rank: rank(A),
        prompt: `האם המטריצה הפיכה? מצאו גם את הדרגה שלה.\\[A = ${Mx.tex(A)}\\]`,
        hints: ['דרגו את \\(A\\) וספרו צירים.', `\\(A\\) הפיכה אם ורק אם \\(\\operatorname{rank}(A) = ${n}\\).`],
        solution: () => inverseWorking(A, { verify: false }) });
    }
    if (level === 3 || level === 4) {
      const n = level === 3 ? 2 : 3; let A, tries = 0;
      do { A = unimodular(r, n, n + 2 + tries % 3); tries++; } while ((!small(A) || !small(inv(A))) && tries < 30);
      const singular = level === 4 && r() < 0.3;
      if (singular) { A = A.map(x => x.slice()); A[2] = A[0].map((x, j) => x.add(A[1][j])); }
      const Ai = singular ? null : inv(A);
      return mk(meta, { kind: 'matrix', ans: Ai, alts: Ai ? invAlts(A, Ai) : [],
        whyUndef: `\\(\\operatorname{rank}(A) = ${rank(A)} < ${n}\\): בדירוג \\((A|I)\\) נוצרת משמאל שורת אפסים.`,
        definedMsg: `\\(A\\) כן הפיכה: \\(\\operatorname{rank}(A) = ${n}\\). דרגו את \\((A|I)\\) עד הסוף.`,
        entryHint: () => 'בדקו את החישוב בעמודה הזו של צד ימין, ואמתו בסוף ש־\\(AA^{-1} = I\\).',
        prompt: `מצאו את \\(A^{-1}\\), או כתבו שאינה הפיכה.\\[A = ${Mx.tex(A)}\\]`,
        hints: ['כתבו \\((A\\,|\\,I)\\) ודרגו קנונית.', 'אם משמאל נוצרת שורת אפסים, אין הפכית. אחרת, הצד הימני בסוף הוא \\(A^{-1}\\).'],
        solution: () => inverseWorking(A) });
    }
    // רמה 5: (AB)^{-1} מתוך A^{-1} ו־B^{-1}
    let A, B, tries = 0;
    do { A = unimodular(r, 2, 3 + tries % 2); B = unimodular(r, 2, 3); tries++; } while ((!small(inv(A), 6) || !small(inv(B), 6) || Mx.eq(Mx.mul(inv(B), inv(A)), Mx.mul(inv(A), inv(B)))) && tries < 40);
    const Ai = inv(A), Bi = inv(B), ans = Mx.mul(Bi, Ai);
    return mk(meta, { kind: 'matrix', ans,
      alts: [{ M: Mx.mul(Ai, Bi), msg: 'חישבתם \\(A^{-1}B^{-1}\\). בהפכית של מכפלה הסדר מתהפך: \\((AB)^{-1} = B^{-1}A^{-1}\\).', diag: 'inv-order' },
        { M: Mx.mul(A, B), msg: 'זו \\(AB\\) עצמה, לא ההפכית שלה.', diag: 'inv-order' }],
      definedMsg: '\\(A\\) ו־\\(B\\) הפיכות, ולכן גם \\(AB\\) הפיכה.',
      prompt: `נתונות ההפכיות \\(A^{-1}\\) ו־\\(B^{-1}\\). חשבו את \\((AB)^{-1}\\) בלי לחשב את \\(A\\) ו־\\(B\\).\\[A^{-1} = ${Mx.tex(Ai)},\\quad B^{-1} = ${Mx.tex(Bi)}\\]`,
      hints: ['איזו תכונה מבטאת את \\((AB)^{-1}\\) בעזרת \\(A^{-1}\\) ו־\\(B^{-1}\\)?', '\\((AB)^{-1} = B^{-1}A^{-1}\\): הסדר מתהפך.'],
      solution: () => h('div', {}, M(`(AB)^{-1} = B^{-1}A^{-1} = ${Mx.tex(Bi)}${Mx.tex(Ai)} = ${Mx.tex(ans)}`), P('לעומת זאת \\(A^{-1}B^{-1}\\) נותן כאן מטריצה אחרת.')) });
  }

  const MCQ = [
    { q: '\\(A\\) מטריצה \\(4\\times4\\) עם \\(\\operatorname{rank}(A) = 3\\). מה נכון?', options: [
      { t: '\\(A\\) הפיכה', why: 'הפיכות דורשת \\(\\operatorname{rank}(A) = n = 4\\).' },
      { t: '\\(A\\) סינגולרית, ול־\\(Ax=0\\) יש פתרון לא טריוויאלי', ok: true, why: '\\(\\operatorname{rank}(A) < 4\\): יש משתנה חופשי, ובדירוג \\((A|I)\\) נוצרת שורת אפסים משמאל.' },
      { t: 'אי אפשר לדעת בלי לחשב את \\(A^{-1}\\)', why: 'הדרגה מספיקה: הפיכה אם ורק אם \\(\\operatorname{rank}(A) = n\\).' }] },
    { q: '\\(A, B\\) הפיכות מאותו סדר. \\((AB)^{-1}\\) שווה ל:', options: [
      { t: '\\(A^{-1}B^{-1}\\)', why: '\\((AB)(A^{-1}B^{-1})\\) אינו בהכרח \\(I\\), כי אי אפשר לצמצם \\(BA^{-1}\\).' },
      { t: '\\(B^{-1}A^{-1}\\)', ok: true, why: '\\((AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1} = I\\).' },
      { t: '\\((BA)^{-1}\\)', why: 'זו \\(A^{-1}B^{-1}\\), ובדרך כלל היא שונה.' }] },
    { q: '\\(A\\) הפיכה ו־\\(AB = AC\\). מה נובע?', options: [
      { t: '\\(B = C\\)', ok: true, why: 'כופלים משמאל ב־\\(A^{-1}\\): \\(A^{-1}AB = A^{-1}AC\\), כלומר \\(B = C\\).' },
      { t: 'כלום, כי אין חוק צמצום במטריצות', why: 'בלי הפיכות זה נכון. כאן \\(A\\) הפיכה, ולכן מותר לכפול ב־\\(A^{-1}\\).' },
      { t: '\\(BA = CA\\)', why: 'לא בהכרח. ההפכית מאפשרת לצמצם רק מאותו צד.' }] },
    { q: 'מה ההפכית של המטריצה האלמנטרית של \\(R_2 \\leftarrow R_2 - 3R_1\\)?', options: [
      { t: 'המטריצה של \\(R_2 \\leftarrow R_2 + 3R_1\\)', ok: true, why: 'הפעולה ההפוכה מחזירה את \\(R_2\\). גם ההפכית אלמנטרית.' },
      { t: 'המטריצה של \\(R_2 \\leftarrow -\\tfrac13 R_2\\)', why: 'זו פעולה מסוג אחר: כפל בקבוע.' },
      { t: 'היא אינה הפיכה', why: 'כל פעולה אלמנטרית הפיכה, ולכן כל מטריצה אלמנטרית הפיכה.' }] },
    { q: '\\(A\\) ו־\\(B\\) הפיכות. האם \\(A + B\\) בהכרח הפיכה?', options: [
      { t: 'כן, ו־\\((A+B)^{-1} = A^{-1} + B^{-1}\\)', why: 'עם \\(A=B=I\\): \\((2I)^{-1} = \\tfrac12I \\neq 2I\\).' },
      { t: 'לא: למשל \\(B = -A\\) נותן \\(A + B = 0\\)', ok: true, why: 'סכום של הפיכות יכול להיות סינגולרי. אין נוסחה כללית להפכית של סכום.' },
      { t: 'כן, אם הן מאותו סדר', why: 'הדוגמה \\(B=-A\\) מאותו סדר ובכל זאת \\(A+B=0\\).' }] },
    { q: '\\(A\\) מסדר \\(n\\) הפיכה. כמה פתרונות יש ל־\\(Ax = 0\\)?', options: [
      { t: 'אינסוף', why: 'אינסוף פתרונות דורש \\(\\operatorname{rank}(A) < n\\).' },
      { t: 'רק \\(x = 0\\)', ok: true, why: '\\(x = A^{-1}0 = 0\\).' },
      { t: 'אין פתרונות', why: 'מערכת הומוגנית תמיד פתירה: \\(x = 0\\).' }] },
  ];

  /* ---------- הוכחות מודרכות ---------- */
  window.Proofs.PROOFS.push({
    id: 'inverse-unique', unit: 'inverse', title: 'ההפכית יחידה',
    statement: 'תהי \\(A\\) ריבועית, ונניח ש־\\(B\\) ו־\\(C\\) מקיימות \\(AB = BA = I\\) ו־\\(AC = CA = I\\). הוכיחו: \\(B = C\\).',
    givens: [
      { t: '\\(AB = BA = I\\)', ok: true }, { t: '\\(AC = CA = I\\)', ok: true },
      { t: '\\(\\operatorname{rank}(A) = n\\)', ok: false, why: 'נכון שזה נובע, אבל זה לא נתון ולא נחוץ להוכחה.' },
      { t: '\\(B \\neq C\\)', ok: false, why: 'זה לא נתון. בהוכחה ישירה לא מניחים את השלילה.' }],
    goal: [{ t: '\\(B = C\\)', ok: true, why: 'נכון: שוויון של שתי מטריצות.' }, { t: '\\(BC = I\\)', why: 'זה לא מה שנשאל.' }],
    strategy: 'direct', strategyWhy: 'מחשבים ביטוי אחד בשתי דרכים: \\(B\\,A\\,C\\).',
    tool: [{ t: 'אסוציאטיביות: \\((BA)C = B(AC)\\)', ok: true, why: 'זה הכלי: מקבצים את אותה מכפלה פעם משמאל ופעם מימין.' }, { t: 'חילופיות: \\(BA = AB\\)', why: 'חילופיות כללית לא קיימת. כאן היא נתונה רק עבור \\(A\\) עם ההפכית שלה.' }],
    chain: ['\\(B = BI\\), כי \\(I\\) היא היחידה.', '\\(BI = B(AC)\\), כי \\(AC = I\\).', '\\(B(AC) = (BA)C\\), מאסוציאטיביות.', '\\((BA)C = IC = C\\), כי \\(BA = I\\). לכן \\(B = C\\).'],
    distractors: [{ t: '\\(AB = AC\\), ולכן מצמצמים את \\(A\\) ומקבלים \\(B = C\\).', why: 'צמצום דורש לכפול ב־\\(A^{-1}\\), כלומר להניח שיש הפכית יחידה. זה מעגלי.' }],
    condition: 'צריך את שני השוויונות: \\(BA = I\\) משמש בצעד האחרון ו־\\(AC = I\\) בצעד השני. בזכות היחידות מותר לכתוב \\(A^{-1}\\): "ההפכית".',
  }, {
    id: 'inverse-product', unit: 'inverse', title: 'הפכית של מכפלה: \\((AB)^{-1} = B^{-1}A^{-1}\\)',
    statement: 'יהיו \\(A, B\\) הפיכות מאותו סדר. הוכיחו ש־\\(AB\\) הפיכה ו־\\((AB)^{-1} = B^{-1}A^{-1}\\).',
    givens: [{ t: '\\(A\\) הפיכה: \\(AA^{-1} = A^{-1}A = I\\)', ok: true }, { t: '\\(B\\) הפיכה: \\(BB^{-1} = B^{-1}B = I\\)', ok: true }, { t: '\\(AB = BA\\)', ok: false, why: 'לא נתון. בדיוק בגלל זה הסדר מתהפך.' }],
    goal: [{ t: '\\((AB)(B^{-1}A^{-1}) = I\\) וגם \\((B^{-1}A^{-1})(AB) = I\\)', ok: true, why: 'נכון: לפי ההגדרה צריך את שני הצדדים.' }, { t: '\\(AB = I\\)', why: 'לא נטען ש־\\(AB\\) היא היחידה.' }],
    strategy: 'direct', strategyWhy: 'מציגים מועמד, \\(B^{-1}A^{-1}\\), ובודקים שהוא מקיים את ההגדרה.',
    tool: [{ t: 'הגדרת הפכית ואסוציאטיביות', ok: true, why: 'בודקים את ההגדרה, ומקבצים מחדש בעזרת אסוציאטיביות.' }, { t: 'קריטריון הדרגה', why: 'אפשרי, אבל לא נותן את הנוסחה.' }],
    chain: ['\\((AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1}\\), מאסוציאטיביות.', '\\(= AIA^{-1} = AA^{-1} = I\\).', 'באותו אופן \\((B^{-1}A^{-1})(AB) = B^{-1}(A^{-1}A)B = B^{-1}B = I\\).', 'לכן \\(AB\\) הפיכה, ומיחידות ההפכית \\((AB)^{-1} = B^{-1}A^{-1}\\).'],
    distractors: [{ t: '\\((AB)(A^{-1}B^{-1}) = AA^{-1}BB^{-1} = I\\)', why: 'כדי להגיע ל־\\(AA^{-1}\\) צריך להחליף את סדר \\(B\\) ו־\\(A^{-1}\\), וזה לא מותר.' }],
    condition: 'שתיהן חייבות להיות הפיכות. ואם \\(AB\\) הפיכה ו־\\(A, B\\) ריבועיות, אז כל אחת מהן הפיכה. כך מסיקים שמכפלה עם גורם סינגולרי היא סינגולרית.',
  });

  /* ---------- רישום ---------- */
  window.Units.UNITS.push(UNIT);
  const ri = window.Units.ROADMAP.findIndex(u => u.id === 'inverse'); if (ri >= 0) window.Units.ROADMAP.splice(ri, 1);
  Pr.register('inverse', { gen, label: 'הפיכות', mcq: MCQ });
  window.Inverse = { invertSteps, inv, unimodular, inverseWorking };
})();
