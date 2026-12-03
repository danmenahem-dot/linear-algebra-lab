/* מאגר תרגילים בחמש רמות: מחוללים עם תשובות מחושבות במנוע, בדיקה שמזהה טעויות נפוצות,
   תרגול מודרך (פתרון נחשף רק אחרי ניסיון) וסימולציית מבחן. */
(function () {
  'use strict';
  const { h, tex, rich, M, matrixTex, feedback, hintLadder, logMistake, logAttempt, store, parseVector } = window.UI;
  const LA = window.LA, SV = window.SV;
  const { Q, RF } = LA;
  const TYPE = SV.TYPE;

  /* ---------- אקראיות עם זרע ---------- */
  function rng(seed) { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; }
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pickOne = (r, arr) => arr[Math.floor(r() * arr.length)];
  const nz = (r, a, b) => { let v = 0; while (!v) v = ri(r, a, b); return v; };

  /* מטריצה מספרית שלמה [U|c] עם מבנה נתון, מעורבבת בפעולות שורה שלמות הפיכות */
  function genNumeric(r, { m, n, rank, type, maxAbs = 9, pivots, mixOps }) {
    for (let tries = 0; tries < 300; tries++) {
      const pc = pivots || (() => { const cols = [...Array(n).keys()]; const out = []; while (out.length < rank) { const c = cols.splice(ri(r, 0, cols.length - 1), 1)[0]; out.push(c); } return out.sort((a, b) => a - b); })();
      const U = Array.from({ length: m }, () => Array(n).fill(0));
      pc.forEach((c, i) => { U[i][c] = pickOne(r, [1, 1, -1, 2]); for (let j = c + 1; j < n; j++) if (!pc.includes(j) || r() < 0.5) U[i][j] = pc.includes(j) ? 0 : ri(r, -3, 3); });
      const x = Array.from({ length: n }, () => ri(r, -4, 4));
      const c = U.map(row => row.reduce((s, a, j) => s + a * x[j], 0));
      if (type === 'none') c[rank] = nz(r, -4, 4);
      let A = U.map((row, i) => row.concat([c[i]]));
      const ops = mixOps || m * 2 + 1;
      for (let k = 0; k < ops; k++) {
        const i = ri(r, 0, m - 1); let j = ri(r, 0, m - 1); if (i === j) j = (j + 1) % m;
        if (r() < 0.25) [A[i], A[j]] = [A[j], A[i]];
        else { const f = nz(r, -2, 2); A[i] = A[i].map((v, t) => v + f * A[j][t]); }
      }
      if (A.some(row => row.some(v => Math.abs(v) > maxAbs))) continue;
      if (A.some(row => row.slice(0, n).every(v => v === 0))) continue;     // לא חושפים שורת אפסים או סתירה מוכנה
      return A.map(row => row.map(String));
    }
    return null;
  }

  /* ---------- סוגי תרגילים ---------- */
  function analyzeCells(cells, aug = true) {
    const st = LA.parseMatrix(cells, { aug });
    const res = LA.run(st, { jordan: true });
    return { st, sol: LA.solution(res.final) };
  }
  const sysTex = (cells, aug = true) => matrixTex(LA.parseMatrix(cells, { aug }), { analysis: null });
  function equationsTex(cells) {
    const st = LA.parseMatrix(cells), nv = LA.nVars(st), v = st.param || 'k';
    const lines = st.rows.map(row => {
      let s = '';
      row.slice(0, nv).forEach((e, j) => {
        if (e.isZero()) return;
        const neg = e.isConst() && e.constVal().sign() < 0, a = neg ? e.neg() : e;
        const coef = a.isOne() ? '' : a.isConst() ? a.tex(v) : `\\left(${a.tex(v)}\\right)`;
        s += (s ? (neg ? ' - ' : ' + ') : (neg ? '-' : '')) + coef + `x_{${j + 1}}`;
      });
      return `${s || '0'} &= ${row[nv].tex(v)}`;
    });
    return `\\begin{cases} \\begin{aligned} ${lines.join(' \\\\ ')} \\end{aligned} \\end{cases}`;
  }

  function solveExercise(cells, meta) {
    const { st, sol } = analyzeCells(cells);
    const nv = LA.nVars(st);
    return Object.assign({
      kind: 'solve', st, sol,
      prompt: `${meta.lead || 'פתרו את המערכת בשיטת גאוס. קבעו את סוג הפתרון ורשמו אותו כווקטור עמודה.'}\\[${equationsTex(cells)}\\]`,
      hints: [
        'כתבו את המטריצה המורחבת \\((A|b)\\) ובחרו ציר בעמודה הראשונה. ציר 1 או −1 חוסך שברים.',
        () => { const nx = LA.nextStep(st, { jordan: true }); return nx.op ? `פעולה ראשונה אפשרית: \\(${LA.opTex(nx.op)}\\). ${nx.why}` : 'המטריצה כבר מדורגת.'; },
        `אחרי הדירוג השוו את \\(\\operatorname{rank}(A)\\) ל־\\(\\operatorname{rank}(A^{*})\\) ול־\\(n = ${nv}\\).`,
        sol.type === 'infinite' ? `יש ${sol.dirs.length} משתנים חופשיים. סמנו אותם בפרמטרים ובטאו את המשתנים המובילים באמצעותם.` : sol.type === 'none' ? 'חפשו שורה מהצורה \\(0 = c\\) עם \\(c \\neq 0\\).' : 'הציבו לאחור מהשורה האחרונה כלפי מעלה.',
      ],
      answerUI: answerSolve(st, sol),
      solution: () => SV.fullSolution(st),
    }, meta);
  }
  function rankExercise(cells, meta) {
    const { st, sol } = analyzeCells(cells);
    return Object.assign({
      kind: 'rank', st, sol,
      prompt: `${meta.lead || 'נתונה המטריצה המורחבת של מערכת. מצאו את הדרגות ואת סוג הפתרון.'}\\[${sysTex(cells)}\\]`,
      hints: [
        'דרגה נקבעת רק ממטריצה מדורגת: מספר השורות שאינן אפסים אחרי הדירוג. אם המטריצה אינה מדורגת, דרגו קודם.',
        '\\(\\operatorname{rank}(A)\\) סופרים בלי עמודת אגף ימין, ו־\\(\\operatorname{rank}(A^{*})\\) סופרים איתה. שורה \\(0\\,0\\,0\\,|\\,c\\) עם \\(c\\neq 0\\) נספרת רק ב־\\(A^{*}\\).',
        'מספר המשתנים החופשיים הוא \\(n - \\operatorname{rank}(A)\\), וזה רלוונטי רק כשהמערכת עקבית.',
      ],
      answerUI: answerRank(st, sol),
      solution: () => SV.fullSolution(st),
    }, meta);
  }
  function paramExercise(cells, meta) {
    const st = LA.parseMatrix(cells);
    const tree = LA.caseTree(st), sum = LA.caseSummary(tree);
    const vals = list => list.filter(l => l.state.fixed).map(l => l.state.fixed.value);
    const v = st.param;
    return Object.assign({
      kind: 'param', st, tree,
      ans: { none: vals(sum.none), inf: vals(sum.infinite), genericType: (sum.unique.find(l => !l.state.fixed) || sum.infinite.find(l => !l.state.fixed) || sum.none.find(l => !l.state.fixed) || {}).sol?.type },
      prompt: `${meta.lead || `חקרו את המערכת לפי ערכי הפרמטר \\(${v}\\): לאילו ערכים יש פתרון יחיד, אינסוף פתרונות, או אין פתרון?`}\\[${equationsTex(cells)}\\]`,
      hints: [
        'דרגו כרגיל, אבל לפני כל חלוקה או כפל בביטוי שתלוי בפרמטר, שאלו: האם הוא יכול להיות אפס?',
        () => { const nx = LA.nextStep(st, { jordan: false }); return nx.op ? `התחלה אפשרית: \\(${LA.opTex(nx.op, v)}\\). ${nx.why}` : 'הציר הראשון כבר תלוי בפרמטר: פצלו מקרים.'; },
        () => { const L = LA.leaves(tree).filter(l => l.state.fixed); return L.length ? `הערכים המיוחדים הם הערכים שמאפסים ציר: \\(${[...new Set(L.map(l => l.state.fixed.value.tex()))].map(x => `${v} = ${x}`).join(',\\ ')}\\). בכל אחד הציבו ובדקו בנפרד.` : 'אין ערך שמאפס ציר.'; },
        'במקרה הכללי (ציר שונה מאפס) השוו \\(\\operatorname{rank}(A)\\) ל־\\(\\operatorname{rank}(A^{*})\\) ול־\\(n\\).',
      ],
      answerUI: answerParam(st),
      solution: () => SV.fullSolution(st),
    }, meta);
  }
  function opExercise(cells, target, meta) {
    const st = LA.parseMatrix(cells);
    const [ti, tc] = target;
    return Object.assign({
      kind: 'op', st,
      prompt: `${meta.lead || ''} כתבו פעולת שורה אלמנטרית אחת שמאפסת את הכניסה בשורה ${ti + 1}, עמודה ${tc + 1}, בלי לשנות את שורת הציר.\\[${sysTex(cells)}\\]`,
      hints: [
        `הכניסה היא \\(${st.rows[ti][tc].tex()}\\). איזו שורה מכילה ציר באותה עמודה?`,
        'הכלל: \\(R_i \\leftarrow R_i - \\frac{a_{ic}}{a_{pc}}R_p\\), כאשר \\(a_{pc}\\) הוא הציר.',
      ],
      answerUI: answerOp(st, ti, tc),
      solution: () => { const p = st.rows.findIndex((row, i) => i !== ti && !row[tc].isZero() && row.slice(0, tc).every(e => e.isZero())); const pr = p < 0 ? 0 : p; const op = { type: 'add', i: ti, j: pr, c: st.rows[ti][tc].div(st.rows[pr][tc]).neg() }; const res = LA.applyOp(st, op); return h('div', {}, SV.stepCard({ op, before: st, after: res.state, changed: res.changed, calc: res.calc, why: 'שורת הציר נשארת כמו שהיא, ולכן הפעולה הפיכה ואינה משנה את קבוצת הפתרונות.' }, 0, 'k', { openCalc: true })); },
    }, meta);
  }
  function mcqExercise(item, meta) {
    return Object.assign({ kind: 'mcq', prompt: item.q, item, hints: item.hints || [], answerUI: answerMcq(item), solution: () => h('div', { html: rich(item.full) }) }, meta);
  }

  /* ---------- ממשקי תשובה: כל אחד מחזיר {el, check() → {ok, msg, diag}} ---------- */
  const sel = (opts, label) => h('select', { class: 'inp', 'aria-label': label }, h('option', { value: '' }, 'בחרו…'), opts.map(([v, t]) => h('option', { value: v }, t)));
  const numIn = (label, w = '4em') => h('input', { class: 'inp math', type: 'text', 'aria-label': label, style: { width: w }, autocomplete: 'off' });
  function answerSolve(st, sol) {
    const nv = LA.nVars(st);
    const tSel = sel([['unique', TYPE.unique], ['infinite', TYPE.infinite], ['none', TYPE.none]], 'סוג הפתרון');
    const part = h('input', { class: 'inp math wide', type: 'text', placeholder: Array.from({ length: nv }, (_, j) => `x${j + 1}`).join(', '), 'aria-label': 'וקטור' });
    const dirs = h('textarea', { class: 'inp math wide', rows: 3, placeholder: 'וקטור כיוון לכל פרמטר, בשורה נפרדת: 2, -1, 1', 'aria-label': 'וקטורי כיוון' });
    const partRow = h('div', { class: 'row' }, h('span', {}, 'וקטור הפתרון (או הווקטור הקבוע):'), part);
    const dirRow = h('div', {}, h('div', {}, 'וקטורי הכיוון (המקדמים של הפרמטרים):'), dirs);
    const sync = () => { partRow.hidden = tSel.value === 'none' || !tSel.value; dirRow.hidden = tSel.value !== 'infinite'; };
    tSel.addEventListener('change', sync); sync();
    return {
      el: h('div', {}, h('div', { class: 'row' }, h('span', {}, 'סוג הפתרון:'), tSel), partRow, dirRow,
        h('p', { class: 'note', html: rich('רכיבים מופרדים בפסיקים, שברים כמו <span class="ltr">3/4</span>. בפתרון כללי מתקבל כל פירוק נכון, למשל \\(t(2,-1,1)^T + (-5,2,0)^T\\) כ־<span class="ltr">-5, 2, 0</span> ו־<span class="ltr">2, -1, 1</span>.') })),
      check() {
        const t = tSel.value;
        if (!t) return { ok: false, msg: 'בחרו קודם את סוג הפתרון.' };
        if (t !== sol.type) {
          const diag = sol.type === 'none' ? 'בדירוג מתקבלת שורה \\(0 = c\\) עם \\(c\\neq0\\). בדקו את חישוב אגף ימין.'
            : sol.type === 'infinite' && t === 'unique' ? `\\(\\operatorname{rank}(A) = ${sol.an.rankA} < ${nv} = n\\): יש משתנה חופשי, ולכן הפתרון אינו יחיד.`
            : sol.type === 'unique' && t === 'infinite' ? 'יש ציר בכל עמודת מקדמים, ולכן אין משתנה חופשי. ייתכן שנשארה שורה לא מאופסת או שנפלה טעות חשבון.'
            : t === 'none' ? 'לא אמורה להתקבל סתירה. בדקו מחדש את עמודת אגף ימין בכל פעולה.' : 'בדקו את הדרגות.';
          return { ok: false, msg: `סוג הפתרון שגוי. ${diag}`, diag: 'type' };
        }
        if (t === 'none') return { ok: true, msg: `נכון: \\(\\operatorname{rank}(A) = ${sol.an.rankA} < ${sol.an.rankAug} = \\operatorname{rank}(A^{*})\\).` };
        let p; try { p = parseVector(part.value, nv); } catch (e) { return { ok: false, msg: e.message }; }
        if (t === 'unique') {
          if (LA.satisfies(st, p)) return { ok: true, msg: 'נכון. הצבה במשוואות המקוריות מאשרת את הפתרון.' };
          const bad = LA.toQ(st).findIndex(r => { let s = Q.ZERO; for (let j = 0; j < nv; j++) s = s.add(r[j].mul(p[j])); return !s.eq(r[nv]); });
          return { ok: false, msg: `הווקטור לא מקיים את משוואה ${bad + 1}. הציבו ובדקו איפה נפלה הטעות. לרוב זה מינוס או אגף ימין שלא עודכן.`, diag: 'substitution' };
        }
        let D; try { D = dirs.value.split('\n').map(x => x.trim()).filter(Boolean).map(line => parseVector(line, nv)); } catch (e) { return { ok: false, msg: 'וקטורי הכיוון: ' + e.message }; }
        const chk = LA.checkGeneral(st, p, D);
        return chk.ok ? { ok: true, msg: 'נכון. הווקטור הקבוע פותר את המערכת, כל וקטור כיוון פותר את ההומוגנית, ומספרם הוא \\(n - \\operatorname{rank}(A)\\).' } : { ok: false, msg: chk.msg, diag: 'general' };
      },
    };
  }
  function answerRank(st, sol) {
    const a = numIn('דרגת A'), b = numIn('דרגת המורחבת'), f = numIn('מספר משתנים חופשיים');
    const tSel = sel([['unique', TYPE.unique], ['infinite', TYPE.infinite], ['none', TYPE.none]], 'סוג הפתרון');
    const an = sol.an, nv = LA.nVars(st);
    const nonzeroRows = st.rows.filter(r => r.some(e => !e.isZero())).length;
    return {
      el: h('div', {}, h('div', { class: 'row' }, h('span', { html: tex('\\operatorname{rank}(A) =') }), a, h('span', { html: tex('\\operatorname{rank}(A^{*}) =') }), b),
        h('div', { class: 'row' }, h('span', {}, 'סוג הפתרון:'), tSel, h('span', {}, 'משתנים חופשיים (אם יש פתרון):'), f)),
      check() {
        const ra = +a.value, rb = +b.value;
        if (a.value === '' || b.value === '' || !tSel.value) return { ok: false, msg: 'מלאו את שתי הדרגות ואת סוג הפתרון.' };
        if (ra === an.rankAug && rb === an.rankA && ra !== rb) return { ok: false, msg: 'החלפתם בין \\(\\operatorname{rank}(A)\\) ל־\\(\\operatorname{rank}(A^{*})\\). המורחבת כוללת גם את עמודת אגף ימין, ולכן דרגתה לא קטנה מזו של \\(A\\).', diag: 'swap-ranks' };
        if (ra !== an.rankA || rb !== an.rankAug) {
          const diag = (ra === nonzeroRows || rb === nonzeroRows) && nonzeroRows !== an.rankAug ? 'נראה שספרתם שורות שאינן אפס לפני הדירוג. דרגה קוראים רק אחרי דירוג.' : 'דרגו עד הסוף וספרו שורות שאינן אפסים.';
          return { ok: false, msg: `לפחות אחת הדרגות שגויה. ${diag}`, diag: 'rank' };
        }
        if (tSel.value !== sol.type) return { ok: false, msg: `הדרגות נכונות, אבל המסקנה לא: ${SV.conclusionTex ? `\\(${SV.conclusionTex(an)}\\)` : ''}`, diag: 'type' };
        if (sol.type !== 'none' && f.value !== '' && +f.value !== nv - an.rankA) return { ok: false, msg: `מספר המשתנים החופשיים הוא \\(n - \\operatorname{rank}(A) = ${nv} - ${an.rankA}\\).`, diag: 'dof' };
        return { ok: true, msg: `נכון: \\(${SV.conclusionTex(an)}\\).` };
      },
    };
  }
  function parseValueSet(text, v) {
    const t = String(text).trim();
    if (!t || /^(אין|none|-|—|∅)$/i.test(t)) return [];
    const vals = t.split(/[,;]/).map(x => x.trim().replace(new RegExp(`^${v}\\s*=`), '')).filter(Boolean).map(x => { const e = LA.parseExpr(x).value; if (!e.isConst()) throw new Error(`"${x}" אינו מספר`); return e.constVal(); });
    return vals.filter((x, i) => vals.findIndex(y => y.eq(x)) === i);   // קבוצה: "2, 2" ו־"4/2" הם ערך אחד
  }
  function answerParam(st) {
    const v = st.param;
    const none = h('input', { class: 'inp math', type: 'text', placeholder: 'למשל -2 (או: אין)', 'aria-label': 'ערכים ללא פתרון' });
    const inf = h('input', { class: 'inp math', type: 'text', placeholder: 'למשל 1 (או: אין)', 'aria-label': 'ערכים עם אינסוף פתרונות' });
    let ex = null;
    const ui = {
      el: h('div', {},
        h('div', { class: 'row' }, h('span', { html: rich(`ערכי \\(${v}\\) שבהם <b>אין פתרון</b>:`) }), none),
        h('div', { class: 'row' }, h('span', { html: rich(`ערכי \\(${v}\\) שבהם יש <b>אינסוף פתרונות</b>:`) }), inf),
        h('p', { class: 'note', html: rich('בשאר הערכים, לפי מה שתמצאו, יש פתרון יחיד. מפרידים ערכים בפסיקים.') })),
      bind(e) { ex = e; },
      check() {
        let N, I; try { N = parseValueSet(none.value, v); I = parseValueSet(inf.value, v); } catch (e) { return { ok: false, msg: e.message }; }
        const same = (A, B) => A.length === B.length && A.every(a => B.some(b => b.eq(a)));
        const A = ex.ans;
        const missing = A.none.concat(A.inf).filter(x => !N.concat(I).some(y => y.eq(x)));
        const extra = N.concat(I).filter(x => !A.none.concat(A.inf).some(y => y.eq(x)));
        if (same(N, A.none) && same(I, A.inf)) return { ok: true, msg: 'נכון. כל הערכים המיוחדים זוהו וסווגו.' };
        if (missing.length) return { ok: false, msg: `פספסתם ערך מיוחד: \\(${v} = ${missing[0].tex()}\\). זה סימן שחילקתם או כפלתם בביטוי שמתאפס שם בלי לפצל מקרים.`, diag: 'missed-case' };
        if (extra.length) return { ok: false, msg: `בערך \\(${v} = ${extra[0].tex()}\\) שום ציר לא מתאפס, ולכן הוא שייך למקרה הכללי. הציבו אותו במטריצה המדורגת ובדקו.`, diag: 'extra-case' };
        return { ok: false, msg: 'זיהיתם את הערכים המיוחדים, אבל סיווגתם לפחות אחד מהם הפוך. בכל ערך הציבו בשורה האחרונה: \\(0=0\\) נותן אינסוף, ו־\\(0=c\\neq0\\) נותן סתירה.', diag: 'swapped-case' };
      },
    };
    return ui;
  }
  function answerOp(st, ti, tc) {
    const inp = h('input', { class: 'inp math wide', type: 'text', placeholder: 'R2 ← R2 − 3R1', 'aria-label': 'פעולת שורה' });
    return {
      el: h('div', { class: 'row' }, inp),
      check() {
        let op; try { op = LA.parseOp(inp.value, st); } catch (e) { return { ok: false, msg: e.message, diag: e.illegal ? 'illegal-op' : 'syntax' }; }
        const res = LA.applyOp(st, op);
        if (!res.ok) return { ok: false, msg: res.error, diag: 'illegal-op' };
        if (op.type === 'swap') return { ok: false, msg: 'החלפה מזיזה את הכניסה, אבל לא מאפסת אותה במקומה. כאן צריך להוסיף כפולה של שורת הציר.', diag: 'op' };
        if (!res.state.rows[ti][tc].isZero()) {
          if (op.i !== ti) return { ok: false, msg: `שיניתם את שורה ${op.i + 1}, אבל צריך לשנות את שורה ${ti + 1}, שבה נמצאת הכניסה.`, diag: 'op' };
          return { ok: false, msg: `אחרי הפעולה הכניסה היא \\(${res.state.rows[ti][tc].tex()}\\) ולא 0. בדקו את המקדם: מינוס הכניסה חלקי הציר.`, diag: 'op' };
        }
        return { ok: true, msg: `נכון: \\(${LA.opTex(op)}\\). הכניסה התאפסה, ושורת הציר לא השתנתה.` };
      },
    };
  }
  function answerMcq(item) {
    let chosen = null;
    const box = h('div', {});
    item.options.forEach((o, k) => box.append(h('button', { class: 'btn choice', type: 'button', 'aria-pressed': 'false', html: rich(o.t), onclick(e) { chosen = k; box.querySelectorAll('.choice').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); } })));
    return {
      el: box,
      check() {
        if (chosen == null) return { ok: false, msg: 'בחרו תשובה.' };
        const o = item.options[chosen];
        box.querySelectorAll('.choice').forEach((b, k) => { b.classList.toggle('wrong', k === chosen && !o.ok); b.classList.toggle('right', k === chosen && o.ok); });
        return { ok: !!o.ok, msg: o.why, diag: o.ok ? null : 'concept' };
      },
    };
  }

  /* ---------- מאגר שאלות מושגיות ---------- */
  const MCQ = {
    systems: [
      { q: 'איזו מהמשוואות הבאות ליניארית בנעלמים \\(x, y\\)?', options: [
        { t: '\\(xy = 12\\)', why: 'מכפלת שני נעלמים היא איבר מדרגה 2. במשוואה ליניארית כל נעלם מופיע בחזקה 1, מוכפל בקבוע בלבד, ובלי מכפלות של נעלמים.' },
        { t: '\\(4x - y = 7\\)', ok: true, why: 'כל נעלם מוכפל בקבוע ומופיע בחזקה 1. זו משוואה ליניארית. הגרף שלה הוא ישר במישור.' },
        { t: '\\(x^2 + y = 1\\)', why: 'האיבר \\(x^2\\) אינו ליניארי.' },
        { t: '\\(\\frac{1}{x} + y = 3\\)', why: 'הנעלם מופיע במכנה, וזה \\(x^{-1}\\), לא חזקה 1.' }] },
      { q: 'במערכת \\(x + y = 4,\\ 2x + 2y = 10\\), כמה פתרונות יש?', options: [
        { t: 'פתרון יחיד', why: 'השוו את המשוואה השנייה לפעמיים הראשונה: \\(2x+2y=8\\neq10\\). אגפי שמאל פרופורציונליים ואגפי ימין לא. הישרים מקבילים ושונים.' },
        { t: 'אינסוף פתרונות', why: 'אינסוף פתרונות היו מתקבלים אילו גם אגף ימין היה כפול 2, כלומר 8.' },
        { t: 'אין פתרון', ok: true, why: '\\(R_2 \\leftarrow R_2 - 2R_1\\) נותן \\(0 = 2\\), סתירה. מבחינה גאומטרית אלה שני ישרים מקבילים.' }] },
      { q: 'מערכת ליניארית ממשית עם שני פתרונות שונים. כמה פתרונות יש לה בסך הכול?', options: [
        { t: 'בדיוק שניים', why: 'אם \\(x_1, x_2\\) פתרונות, גם \\(x_1 + t(x_2 - x_1)\\) פתרון לכל \\(t\\). במעבדת ההוכחות יש הוכחה מודרכת לכך.' },
        { t: 'אינסוף', ok: true, why: 'לכל \\(t\\) ממשי \\(A(x_1 + t(x_2-x_1)) = b + t(b-b) = b\\). למערכת ליניארית יש 0, 1 או אינסוף פתרונות.' },
        { t: 'תלוי במספר המשוואות', why: 'הטיעון \\(x_1 + t(x_2-x_1)\\) תקף בכל גודל של מערכת.' }] },
    ],
    gauss: [
      { q: 'איזו מהפעולות הבאות <b>אינה</b> פעולה אלמנטרית חוקית?', options: [
        { t: '\\(R_2 \\leftarrow R_2 - 3R_1\\)', why: 'זו הוספת כפולה של שורה אחרת. היא חוקית והפיכה: \\(R_2 \\leftarrow R_2 + 3R_1\\) מחזירה.' },
        { t: '\\(R_1 \\leftrightarrow R_3\\)', why: 'החלפת שורות חוקית: סדר המשוואות לא משנה את קבוצת הפתרונות.' },
        { t: '\\(R_2 \\leftarrow R_1 + R_3\\)', ok: true, why: 'שורה 2 נמחקת ומוחלפת בצירוף של שורות אחרות. המשוואה המקורית אבדה, ולא ניתן לשחזר אותה. קבוצת הפתרונות עלולה לגדול.' },
        { t: '\\(R_3 \\leftarrow -\\tfrac12 R_3\\)', why: 'כפל בקבוע שונה מאפס חוקי. הפעולה ההפוכה היא כפל ב־\\(-2\\).' }] },
      { q: 'למה מותר לבצע \\(R_i \\leftarrow R_i + cR_j\\) כש־\\(i \\neq j\\), גם כש־\\(c=0\\)?', options: [
        { t: 'כי \\(R_j\\) לא משתנה, ולכן אפשר לחזור: \\(R_i \\leftarrow R_i - cR_j\\)', ok: true, why: 'בדיוק: הפעולה הפיכה, ולכן כל פתרון של המערכת החדשה פותר את הישנה ולהפך. כש־\\(c=0\\) היא פשוט לא משנה דבר.' },
        { t: 'כי \\(c\\) תמיד שונה מאפס', why: 'אין דרישה כזו בהוספת כפולה. הדרישה \\(c\\neq0\\) היא רק בכפל שורה בקבוע.' },
        { t: 'כי כך מקבלים ציר 1', why: 'ציר 1 קשור לנרמול, לא לחוקיות.' }] },
      { q: 'בדירוג קיבלתם שורה \\((0\\ 0\\ 0\\ |\\ 0)\\). מה המסקנה?', options: [
        { t: 'אין פתרון', why: '\\(0=0\\) נכון תמיד. סתירה היא רק \\(0 = c\\) עם \\(c \\neq 0\\).' },
        { t: 'המשוואה הייתה צירוף של האחרות, ואפשר להשמיט אותה', ok: true, why: 'השורה התאפסה כי המשוואה נובעת מהאחרות. היא לא מוסיפה אילוץ, והדרגה קטנה מהמספר המקורי של המשוואות.' },
        { t: 'יש בוודאות אינסוף פתרונות', why: 'לא בהכרח. אם נשארו \\(n\\) צירים בשורות האחרות, הפתרון עדיין יחיד. מה שקובע הוא \\(\\operatorname{rank}(A)\\) לעומת \\(n\\).' }] },
    ],
    rank: [
      { q: 'מערכת עם 3 משוואות ו־5 נעלמים. האם ייתכן פתרון יחיד?', options: [
        { t: 'כן, אם המשוואות בלתי תלויות', why: 'גם אז \\(\\operatorname{rank}(A) \\le 3 < 5\\), ולכן יש לפחות שני משתנים חופשיים.' },
        { t: 'לא', ok: true, why: '\\(\\operatorname{rank}(A) \\le \\min(m,n) = 3 < 5 = n\\). אם יש פתרון, יש בו לפחות \\(5-3=2\\) דרגות חופש. ייתכן גם שאין פתרון בכלל.' },
        { t: 'תלוי באגף ימין', why: 'אגף ימין קובע רק אם יש פתרון, לא את מספר המשתנים החופשיים.' }] },
      { q: 'מתי למערכת \\(Ax=b\\) יש פתרון?', options: [
        { t: 'כש־\\(\\operatorname{rank}(A) = n\\)', why: 'זה תנאי ליחידות, בתנאי שיש פתרון. הוא לא מבטיח קיום, למשל במערכת עם יותר משוואות מנעלמים.' },
        { t: 'כש־\\(\\operatorname{rank}(A) = \\operatorname{rank}(A^{*})\\)', ok: true, why: 'זה הקריטריון לעקביות: אין שורה \\(0=c\\) עם \\(c\\neq0\\). זה תנאי הכרחי ומספיק.' },
        { t: 'כש־\\(m = n\\)', why: 'למערכת ריבועית יכולים להיות 0, 1 או אינסוף פתרונות.' }] },
    ],
    homog: [
      { q: 'למערכת הומוגנית \\(Ax=0\\):', options: [
        { t: 'ייתכן שאין פתרון', why: '\\(x=0\\) תמיד פותר. מערכת הומוגנית עקבית תמיד.' },
        { t: 'תמיד יש לפחות פתרון אחד', ok: true, why: 'הפתרון הטריוויאלי \\(x = 0\\). השאלה היא רק אם יש גם פתרונות אחרים, וזה קורה כש־\\(\\operatorname{rank}(A) < n\\).' },
        { t: 'תמיד יש אינסוף פתרונות', why: 'אם \\(\\operatorname{rank}(A) = n\\), הפתרון היחיד הוא \\(x=0\\).' }] },
      { q: 'אם \\(x_p\\) פתרון של \\(Ax=b\\) ו־\\(x_h\\) פתרון של \\(Ax=0\\), אז \\(x_p + x_h\\):', options: [
        { t: 'פותר את \\(Ax=b\\)', ok: true, why: '\\(A(x_p+x_h) = Ax_p + Ax_h = b + 0 = b\\). זו הסיבה שהפתרון הכללי הוא פתרון פרטי ועוד הפתרון הכללי של ההומוגנית.' },
        { t: 'פותר את \\(Ax = 0\\)', why: '\\(A(x_p + x_h) = b\\), ואינו 0 אם \\(b\\neq0\\).' },
        { t: 'פותר את \\(Ax = 2b\\)', why: 'זה היה נכון לסכום של שני פתרונות של \\(Ax=b\\).' }] },
    ],
    param: [
      { q: 'בדירוג קיבלתם ציר \\(k-1\\). מה נכון לעשות?', options: [
        { t: 'לחלק את השורה ב־\\(k-1\\) ולהמשיך', why: 'זו הטעות הנפוצה: ב־\\(k=1\\) מחלקים באפס, והמקרה הזה נעלם מהפתרון.' },
        { t: 'לפצל: \\(k \\neq 1\\) (ממשיכים כרגיל) ו־\\(k = 1\\) (מציבים ובודקים בנפרד)', ok: true, why: 'בדיוק. ב־\\(k\\neq1\\) הציר שונה מאפס ומותר להשתמש בו. ב־\\(k=1\\) מציבים במטריצה ומדרגים מחדש.' },
        { t: 'להציב \\(k=0\\) כדי לפשט', why: 'הצבת ערך אחד בודקת מקרה אחד, ולא את כל הערכים.' }] },
      { q: 'בשורה האחרונה התקבל \\((0\\ 0\\ (k-2)(k+1)\\ |\\ k-2)\\). מה קורה ב־\\(k=2\\)?', options: [
        { t: 'אין פתרון', why: 'ב־\\(k=2\\) גם אגף ימין מתאפס: \\(0 = 0\\). אין כאן סתירה.' },
        { t: 'השורה מתאפסת כולה, ולכן הדרגה יורדת וייתכנו אינסוף פתרונות', ok: true, why: 'נכון: \\(0=0\\). אם הדרגה קטנה מ־\\(n\\) ושאר השורות עקביות, יש אינסוף פתרונות.' },
        { t: 'פתרון יחיד', why: 'הציר בעמודה השלישית מתאפס, ולכן חסר ציר.' }] },
    ],
  };

  /* ---------- מחוללים לפי יחידה ורמה ---------- */
  // מודולים בקבצים נפרדים נרשמים כאן: {gen(r, level, meta), label, mcq}
  const EXTRA = {};
  function register(unit, spec) { EXTRA[unit] = spec; if (spec.mcq) MCQ[unit] = spec.mcq; }
  function generate(unit, level, seed) {
    const r = rng(seed * 7919 + level * 104729 + unit.length * 31);
    const meta = { unit, level, seed };
    const mcq = () => mcqExercise(MCQ[unit][seed % MCQ[unit].length], meta);
    const num = (spec, kind) => { for (let k = 0; k < 20; k++) { const c = genNumeric(r, spec); if (c) return kind === 'rank' ? rankExercise(c, meta) : solveExercise(c, meta); } return mcq(); };
    if (unit === 'systems') {
      if (level === 1) return mcq();
      if (level === 2) return num({ m: 2, n: 2, rank: 2, type: 'unique' });
      if (level === 3) return num({ m: 2, n: 2, rank: 1, type: pickOne(r, ['none', 'unique']) === 'none' ? 'none' : 'infinite' });
      if (level === 4) return num({ m: 3, n: 2, rank: 2, type: pickOne(r, ['unique', 'none']) });
      return mcqExercise(MCQ.systems[2], meta);
    }
    if (unit === 'gauss') {
      if (level === 1) {
        const cells = genNumeric(r, { m: 3, n: 3, rank: 3, type: 'unique', mixOps: 3 }) || [['1', '2', '1', '3'], ['3', '1', '2', '5'], ['2', '2', '1', '4']];
        const st = LA.parseMatrix(cells);
        // מוודאים ציר שונה מאפס ב־(1,1) וכניסה שונה מאפס ב־(2,1)
        if (st.rows[0][0].isZero() || st.rows[1][0].isZero()) return opExercise([['1', '2', '1', '3'], ['3', '1', '2', '5'], ['2', '2', '1', '4']], [1, 0], meta);
        return opExercise(cells, [1, 0], meta);
      }
      if (level === 2) return num({ m: 3, n: 3, rank: 3, type: 'unique' });
      if (level === 3) return num({ m: 3, n: 3, rank: 3, type: 'unique', maxAbs: 12, mixOps: 8 });
      if (level === 4) return num({ m: 3, n: 4, rank: 3, type: 'infinite' });
      return num({ m: 4, n: 4, rank: 3, type: pickOne(r, ['infinite', 'none']) });
    }
    if (unit === 'rank') {
      if (level === 1) return mcq();
      if (level === 2) return num({ m: 3, n: 3, rank: pickOne(r, [2, 3]), type: 'infinite', mixOps: 4 }, 'rank');
      if (level === 3) return num({ m: 3, n: 4, rank: 2, type: pickOne(r, ['infinite', 'none']) }, 'rank');
      if (level === 4) return num({ m: 3, n: 4, rank: 2, type: 'infinite' });
      return num({ m: 4, n: 5, rank: 3, type: pickOne(r, ['infinite', 'none']) }, 'rank');
    }
    if (unit === 'homog') {
      if (level === 1) return mcqExercise(MCQ.homog[0], meta);
      const hom = c => c.map(row => row.slice(0, -1).concat(['0']));
      if (level === 2) { const c = genNumeric(r, { m: 3, n: 3, rank: 2, type: 'infinite' }); if (c) return solveExercise(hom(c), Object.assign({ lead: 'פתרו את המערכת ההומוגנית ורשמו את הפתרון הכללי.' }, meta)); }
      if (level === 3) { const c = genNumeric(r, { m: 2, n: 4, rank: 2, type: 'infinite' }); if (c) return solveExercise(hom(c), Object.assign({ lead: 'יש כאן פחות משוואות מנעלמים. פתרו את המערכת ההומוגנית.' }, meta)); }
      if (level === 4) return num({ m: 3, n: 4, rank: 2, type: 'infinite' });
      return mcqExercise(MCQ.homog[1], meta);
    }
    if (unit === 'param') return genParam(r, level, meta);
    if (EXTRA[unit]) return EXTRA[unit].gen(r, level, meta);
    return mcq();
  }

  /* מערכות עם פרמטר: מבנה משולש עם גורמים (k−r), מעורבב בפעולות שלמות. התשובות מחושבות במנוע */
  function genParam(r, level, meta) {
    const k = pickOne(r, ['k', 'k', 'a', 'm']);
    const P = (root, coef = 1) => { const s = root === 0 ? `${k}` : `(${k}${root > 0 ? '-' : '+'}${Math.abs(root)})`; return coef === 1 ? s : `${coef}${s}`; };
    for (let tries = 0; tries < 50; tries++) {
      const r1 = nz(r, -3, 3); let r2 = nz(r, -3, 3); if (r2 === r1) r2 = r1 + 1;
      const a = ri(r, -2, 2), b = ri(r, -2, 2), c = ri(r, -3, 3), d = ri(r, -2, 2), e = ri(r, -3, 3), g = nz(r, -3, 3);
      let U;
      if (level === 1) U = [['1', `${a}`, `${c}`], ['0', P(r1), level === 1 && r() < 0.5 ? P(r1) : `${g}`]];
      else if (level === 2) U = [['1', `${a}`, `${b}`, `${c}`], ['0', '1', `${d}`, `${e}`], ['0', '0', P(r1), `${g}`]];
      else if (level === 3) U = [['1', `${a}`, `${b}`, `${c}`], ['0', '1', `${d}`, `${e}`], ['0', '0', `${P(r1)}*${P(r2)}`, P(r1)]];
      else if (level === 4) U = [['1', `${a}`, `${b}`, `${c}`], ['0', P(r1), `${d}`, `${e}`], ['0', '0', P(r2), `${g}*${P(r1)}`]];
      else U = [['1', `${a}`, `${b}`, `${c}`], ['0', '1', `${d}`, `${e}`], ['0', '0', `${P(r1)}*${P(r2)}`, `${P(r2)}`], ['0', '0', '0', `${k}^2-${r1 * r1}`]];
      // ערבוב: הוספת כפולות שלמות של שורות (ובשלב 5 גם כפולה של הפרמטר)
      let st = LA.parseMatrix(U, { param: k });
      const m = st.rows.length;
      const ops = level <= 2 ? m : m + 2;
      for (let t = 0; t < ops; t++) {
        const i = ri(r, 1, m - 1), j = ri(r, 0, i - 1);
        const cf = level === 5 && t === 0 ? LA.parseExpr(k, k).value : RF.of(nz(r, -2, 2));
        st = LA.applyOp(st, { type: 'add', i, j, c: cf }).state;
      }
      if (r() < 0.5) st = LA.applyOp(st, { type: 'swap', i: 0, j: m - 1 }).state;
      const cells = st.rows.map(row => row.map(x => x.toString(k)));
      const tooBig = cells.some(row => row.some(x => x.length > 16 || /\d{3}/.test(x)));
      if (tooBig) continue;
      try {
        const ex = paramExercise(cells, meta);
        if (!ex.ans.none.length && !ex.ans.inf.length) continue;
        if (LA.caseSummary(ex.tree).unsupported.length) continue;
        ex.answerUI.bind(ex);
        return ex;
      } catch (err) { continue; }
    }
    return mcqExercise(MCQ.param[0], meta);
  }

  /* ---------- תרגול מודרך: שאלה אחת, פתרון אחרי ניסיון ---------- */
  function practicePanel(unit, opts = {}) {
    const root = h('div', {});
    let level = store.get(`lvl.${unit}`, 1), seed = store.get(`seed.${unit}`, 1);
    const lvlRow = h('div', { class: 'row', role: 'group', 'aria-label': 'רמת קושי' });
    const box = h('div', {});
    function lvlBtns() {
      lvlRow.innerHTML = '';
      lvlRow.append(h('span', {}, 'רמה:'));
      for (let L = 1; L <= 5; L++) lvlRow.append(h('button', { class: 'btn', type: 'button', 'aria-pressed': L === level ? 'true' : 'false', onclick() { level = L; store.set(`lvl.${unit}`, L); lvlBtns(); show(); } }, h('span', { class: `lvl l${L}` }, String(L))));
      lvlRow.append(h('button', { class: 'btn', type: 'button', onclick() { seed++; store.set(`seed.${unit}`, seed); show(); } }, 'שאלה חדשה'));
    }
    function show() {
      box.innerHTML = '';
      const ex = generate(unit, level, seed);
      box.append(exerciseCard(ex, { mode: 'guided' }));
    }
    lvlBtns(); show();
    window.UI.live.practice = { root, unit, set(L, s) { level = L; seed = s; store.set(`lvl.${unit}`, L); store.set(`seed.${unit}`, s); lvlBtns(); show(); }, get seed() { return seed; } };
    root.append(h('p', { class: 'note' }, 'רמה 1: זיהוי ומושגים. רמה 2: חישוב ישיר. רמה 3: מקרה עם מלכודת. רמה 4: משתנים חופשיים או שברים. רמה 5: שילוב והעברה. כל שאלה נבנית מחדש, והתשובה נבדקת בחישוב מדויק.'), lvlRow, box);
    return root;
  }

  function exerciseCard(ex, opts = {}) {
    const fb = feedback();
    const card = h('div', { class: 'card' });
    let attempts = 0, solved = false;
    const solBox = h('div', {});
    const solBtn = h('button', { class: 'btn', type: 'button', disabled: opts.mode === 'guided' ? true : null, title: 'נפתח אחרי ניסיון ראשון' }, 'פתרון מלא');
    solBtn.addEventListener('click', () => { solBox.innerHTML = ''; solBox.append(ex.solution()); solBtn.disabled = true; logAttempt({ kind: 'reveal', unit: ex.unit, level: ex.level, attempts }); });
    const hints = opts.mode === 'exam' ? null : hintLadder(ex.hints || [], { onLevel: n => logAttempt({ kind: 'hint', unit: ex.unit, level: ex.level, n }) });
    const checkBtn = h('button', { class: 'btn primary', type: 'button', onclick() {
      const res = ex.answerUI.check();
      attempts++;
      if (opts.mode === 'guided') { solBtn.disabled = false; solBtn.title = ''; }
      if (res.ok) { fb.ok(res.msg); solved = true; } else fb.no(res.msg);
      logAttempt({ kind: 'check', unit: ex.unit, level: ex.level, ok: !!res.ok, diag: res.diag || null, hints: hints ? hints.level : 0 });
      if (!res.ok && res.diag) logMistake({ unit: ex.unit, level: ex.level, kind: res.diag, text: ex.prompt.replace(/\\\[[\s\S]*\\\]/, '').slice(0, 140), why: res.msg });
      opts.onCheck && opts.onCheck(res);
    } }, 'בדיקה');
    card.append(
      h('div', { class: 'row' }, h('span', { class: `lvl l${ex.level}` }, `רמה ${ex.level}`), opts.title ? h('b', {}, opts.title) : null),
      h('div', { html: rich(ex.prompt) }),
      ex.answerUI.el,
      h('div', { class: 'row' }, opts.mode === 'exam' ? null : checkBtn, opts.mode === 'exam' ? null : solBtn),
      opts.mode === 'exam' ? null : fb.el,
      hints ? h('details', {}, h('summary', {}, 'רמזים מדורגים'), hints.el) : null,
      opts.mode === 'guided' ? h('p', { class: 'note' }, 'הפתרון המלא נפתח אחרי שבדקתם תשובה לפחות פעם אחת.') : null,
      solBox);
    if (opts.mode !== 'exam') window.UI.live.exercise = { card, ex, hints, get attempts() { return attempts; }, get solved() { return solved; }, get solutionOpen() { return solBox.childElementCount > 0; } };
    card.ex = ex; card.check = () => ex.answerUI.check(); card.reveal = () => { solBox.innerHTML = ''; solBox.append(ex.solution()); };
    return card;
  }

  /* ---------- סימולציית מבחן ---------- */
  // זמן מבחן תקין: מספר שלם בטווח 5–180; קלט ריק או לא מספרי חוזר ל־45
  const examMinutes = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && String(v).trim() !== '' ? Math.min(180, Math.max(5, n)) : 45; };
  function examView(root) {
    const units = [['systems', 'מערכות'], ['gauss', 'גאוס'], ['rank', 'דרגות'], ['homog', 'הומוגניות'], ['param', 'פרמטרים']].concat(Object.entries(EXTRA).map(([id, s]) => [id, s.label]));
    const chosen = new Set(['gauss', 'rank', 'param']);
    let minutes = 45, timer = null;
    root.append(h('h1', {}, 'סימולציית מבחן'),
      h('div', { class: 'card', html: rich('ארבע שאלות ברמות 2 עד 5, עם שעון ובלי רמזים. הבדיקה והפתרונות נפתחים בסוף. משך ברירת המחדל הוא 45 דקות, כאורך חלק אחד בבחינה לפי הסילבוס (עמ׳ 4, תשפ״ו). <b>המבנה אינו מבחן רשמי</b>, ומועדי הבחינה וכללי חומר העזר לא אומתו.') }));
    const setup = h('div', { class: 'card' }, h('b', {}, 'נושאים:'),
      h('div', { class: 'row' }, units.map(([id, name]) => h('label', { class: 'row', style: { margin: 0 } }, h('input', { type: 'checkbox', checked: chosen.has(id) ? true : null, onchange(e) { e.target.checked ? chosen.add(id) : chosen.delete(id); } }), name))),
      h('div', { class: 'row' }, 'זמן (דקות):', h('input', { class: 'inp', type: 'number', min: 5, max: 180, value: minutes, style: { width: '5em' }, oninput(e) { minutes = examMinutes(e.target.value); } })),
      h('button', { class: 'btn primary', type: 'button', onclick: begin }, 'התחלת מבחן'));
    root.append(setup);
    const area = h('div', {});
    root.append(area);
    function begin() {
      if (!chosen.size) return;
      setup.hidden = true;
      const seed = Date.now() % 100000;
      const list = [...chosen];
      const cards = [2, 3, 4, 5].map((lvl, i) => exerciseCard(generate(list[i % list.length], lvl, seed + i), { mode: 'exam', title: `שאלה ${i + 1}` }));
      const clock = h('span', { class: 'timer' });
      let left = minutes * 60;
      const done = h('button', { class: 'btn primary', type: 'button', onclick: finish }, 'הגשה');
      const tick = () => { const mm = Math.floor(left / 60), ss = left % 60; clock.textContent = `${mm}:${String(ss).padStart(2, '0')}`; if (left-- <= 0) finish(); };
      timer = setInterval(() => { if (!root.isConnected) { clearInterval(timer); return; } tick(); }, 1000); tick();
      area.append(h('div', { class: 'card tight row sticky', style: { zIndex: 4 } }, 'זמן שנותר:', clock, done), cards);
      function finish() {
        clearInterval(timer); done.disabled = true;
        let score = 0;
        const rows = cards.map((c, i) => { const res = c.check(); if (res.ok) score++; c.append(h('div', { class: `feedback ${res.ok ? 'ok' : 'no'}`, html: rich(res.msg) })); c.reveal(); if (!res.ok && res.diag) logMistake({ unit: c.ex.unit, level: c.ex.level, kind: res.diag, text: 'סימולציית מבחן', why: res.msg }); return h('tr', {}, h('td', {}, `שאלה ${i + 1}`), h('td', {}, res.ok ? '✓' : '✗')); });
        area.prepend(h('div', { class: 'card' }, h('h3', {}, `תוצאה: ${score} מתוך ${cards.length}`), h('table', { class: 'tb' }, h('tbody', {}, rows)), h('p', { class: 'note' }, 'הציון כאן הוא תרגול ואינו מדד שליטה. עברו על הפתרונות המלאים שנפתחו למטה.')));
        logAttempt({ kind: 'exam', score, of: cards.length });
      }
    }
  }

  function mistakesView(root) {
    const arr = store.get('mistakes', []).slice().reverse();
    root.append(h('h1', {}, 'מחברת טעויות'), h('p', { class: 'note' }, 'נשמרת רק בדפדפן הזה. כל רשומה כוללת את האבחנה ואת ההסבר שניתן. חזרה על טעות דומה היא סימן לנושא שכדאי לחזק.'));
    if (!arr.length) { root.append(h('p', {}, 'עדיין אין רשומות.')); return; }
    const byKind = {}; arr.forEach(m => { byKind[m.kind] = (byKind[m.kind] || 0) + 1; });
    const NAMES = { 'illegal-op': 'פעולת שורה לא חוקית', type: 'סוג פתרון', rank: 'חישוב דרגה', 'swap-ranks': 'בלבול בין rank(A) ל־rank(A*)', 'missed-case': 'פספוס מקרה בפרמטר', 'extra-case': 'מקרה מיותר בפרמטר', 'swapped-case': 'סיווג הפוך של מקרה', substitution: 'טעות חשבון (הצבה נכשלה)', general: 'פתרון כללי לא מלא', concept: 'מושג', op: 'בחירת פעולה', dof: 'דרגות חופש', syntax: 'כתיב' };
    root.append(h('div', { class: 'status' }, Object.entries(byKind).map(([k, n]) => h('div', {}, h('b', {}, NAMES[k] || k), String(n)))));
    root.append(h('ul', { class: 'mist' }, arr.slice(0, 80).map(m => h('li', {}, h('span', { class: 'note' }, `${new Date(m.t).toLocaleString('he-IL')} · ${NAMES[m.kind] || m.kind}${m.level ? ` · רמה ${m.level}` : ''}`), h('div', { html: UI.safe(m.why || '') })))));
    root.append(h('button', { class: 'btn warn', type: 'button', onclick() { if (confirm('למחוק את כל רשומות מחברת הטעויות בדפדפן הזה?')) { store.set('mistakes', []); location.reload(); } } }, 'מחיקת המחברת'));
  }

  window.Practice = { generate, practicePanel, exerciseCard, examView, mistakesView, MCQ, genNumeric, rng, equationsTex, examMinutes, register, mcqExercise, ri, nz, pickOne };
})();
