/* מנוע הדירוג: פעולות שורה חוקיות, הנחות על הפרמטר, ניתוח דרגות, פתרון כללי וחקירת מקרים.
   כל החישוב מדויק: כניסות הן פונקציות רציונליות בפרמטר אחד (RF) עם מקדמים שבורים. */
(function (root) {
  'use strict';
  const { Q, Poly, RF, parseExpr, gcd } = root.LA || require('./algebra.js');

  /* ---------- מצב ---------- */
  // state = { rows: RF[][], aug: bool, param: 'k'|null, nz: Poly[] (גורמים שהונח שאינם אפס), fixed: {param, value:Q}|null }
  function makeState(rows, opts = {}) {
    return { rows: rows.map(r => r.map(RF.of)), aug: opts.aug !== false, param: opts.param || null, nz: opts.nz || [], fixed: opts.fixed || null };
  }
  const clone = st => ({ rows: st.rows.map(r => r.slice()), aug: st.aug, param: st.param, nz: st.nz.slice(), fixed: st.fixed });
  const nCols = st => st.rows[0].length;
  const nVars = st => nCols(st) - (st.aug ? 1 : 0);

  /* קלט טקסטואלי של מטריצה (מערך מחרוזות) → state. מזהה את הפרמטר */
  function parseMatrix(cells, opts = {}) {
    let param = opts.param || null;
    const rows = cells.map((r, i) => r.map((t, j) => {
      const { value, param: p } = parseExpr(t === '' || t == null ? '0' : t, param);
      if (p) param = p;
      if (!value.den.isConst()) throw new Error(`בכניסה (${i + 1},${j + 1}) יש פרמטר במכנה. הזינו מטריצה עם כניסות פולינומיות`);
      return value;
    }));
    return makeState(rows, { aug: opts.aug !== false, param });
  }

  /* ---------- הנחות: האם ביטוי בוודאות שונה מאפס? (מעל ℝ) ---------- */
  function reduceByAssumptions(p, nz) {
    for (const a of nz) {
      for (let g = Poly.gcd(p, a); g.deg > 0; g = Poly.gcd(p, a)) p = p.divmod(g).q;
    }
    return p;
  }
  // מחזיר {ok:true} או {ok:false, always:bool, roots:[Q], rest:Poly|null}
  function nonzeroInfo(poly, st) {
    if (poly.isZero()) return { ok: false, always: true, roots: [], rest: null };
    if (poly.isConst()) return { ok: true };
    const p = reduceByAssumptions(poly, st.nz);
    if (p.deg < 1) return { ok: true };
    if (p.realRootCount() === 0) return { ok: true };     // אין שורש ממשי, למשל k²+1
    const { roots, rest } = p.rationalRoots();
    const uniq = []; for (const r of roots) if (!uniq.some(u => u.eq(r))) uniq.push(r);
    uniq.sort((a, b) => a.cmp(b));
    return { ok: false, always: false, roots: uniq, rest: rest.deg >= 1 && rest.realRootCount() > 0 ? rest : null };
  }
  function rfNonzero(e, st) {
    const a = nonzeroInfo(e.num, st); if (!a.ok) return Object.assign(a, { part: 'num' });
    const b = nonzeroInfo(e.den, st); if (!b.ok) return Object.assign(b, { part: 'den' });
    return { ok: true };
  }
  const isZeroEntry = e => e.isZero();

  /* תנאי טקסטואלי להנחות: k ≠ 1, −2 */
  function assumptionsTex(st) {
    const v = st.param || 'k';
    if (st.fixed) return `${st.fixed.param} = ${st.fixed.value.tex()}`;
    const roots = [], others = [];
    for (const a of st.nz) {
      const { roots: rs, rest } = a.rationalRoots();
      rs.forEach(r => { if (!roots.some(u => u.eq(r))) roots.push(r); });
      if (rest.deg >= 1 && rest.realRootCount() > 0) others.push(`${rest.tex(v)} \\neq 0`);
    }
    roots.sort((a, b) => a.cmp(b));
    const parts = [];
    if (roots.length) parts.push(`${v} \\neq ${roots.map(r => r.tex()).join(',\\ ')}`);
    return parts.concat(others).join(',\\ ');
  }

  /* ---------- כתיב פעולות ---------- */
  const R = i => `R_{${i + 1}}`;
  function coefTex(c, v, lead) {
    // מחזיר מחרוזת כמו " + 3", " - \frac12", " + (k-1)" (ללא R). lead=true: ללא + בהתחלה
    if (c.isConst()) {
      const q = c.constVal(), neg = q.sign() < 0, a = neg ? q.neg() : q;
      const body = a.isOne() ? '' : a.tex();
      return (neg ? (lead ? '-' : ' - ') : (lead ? '' : ' + ')) + body;
    }
    if (c.den.isConst() && c.num.c.filter(x => !x.isZero()).length === 1) {
      const neg = c.num.lead().sign() < 0, body = (neg ? c.neg() : c).tex(v);
      return (neg ? (lead ? '-' : ' - ') : (lead ? '' : ' + ')) + body;
    }
    return (lead ? '' : ' + ') + `\\left(${c.tex(v)}\\right)`;
  }
  function opTex(op, v = 'k') {
    if (op.type === 'swap') return `${R(op.i)} \\leftrightarrow ${R(op.j)}`;
    if (op.type === 'scale') return `${R(op.i)} \\leftarrow ${coefTex(op.c, v, true)}${R(op.i)}`;
    if (op.type === 'add') return `${R(op.i)} \\leftarrow ${R(op.i)}${coefTex(op.c, v, false)}${R(op.j)}`;
    if (op.type === 'combo') return `${R(op.i)} \\leftarrow ${coefTex(op.a, v, true)}${R(op.i)}${coefTex(op.b, v, false)}${R(op.j)}`;
    return '';
  }
  function opText(op, v = 'k') {
    const t = c => { const s = c.toString(v); return /[+\-/ ]/.test(s.replace(/^-/, '')) ? `(${s})` : s; };
    const term = (c, j, lead) => {
      if (c.isConst() && c.constVal().sign() < 0) { const a = c.neg(); return `${lead ? '-' : ' - '}${a.isOne() ? '' : t(a)}R${j + 1}`; }
      return `${lead ? '' : ' + '}${c.isOne() ? '' : t(c)}R${j + 1}`;
    };
    if (op.type === 'swap') return `R${op.i + 1} ↔ R${op.j + 1}`;
    if (op.type === 'scale') return `R${op.i + 1} ← ${term(op.c, op.i, true)}`;
    if (op.type === 'add') return `R${op.i + 1} ← R${op.i + 1}${term(op.c, op.j, false)}`;
    return `R${op.i + 1} ← ${term(op.a, op.i, true)}${term(op.b, op.j, false)}`;
  }

  /* ---------- פענוח פעולה מטקסט ---------- */
  function splitTerms(s) {
    const out = []; let depth = 0, cur = '';
    for (let k = 0; k < s.length; k++) {
      const ch = s[k];
      if (ch === '(') depth++; else if (ch === ')') depth--;
      if ((ch === '+' || ch === '-') && depth === 0 && cur.trim() && !/[*/^(]$/.test(cur.trim())) { out.push(cur); cur = ch === '-' ? '-' : ''; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out.map(x => x.trim());
  }
  function parseOp(text, st) {
    const m = st.rows.length, v = st.param;
    let s = String(text).replace(/−/g, '-').replace(/[·×]/g, '*').replace(/\s+/g, '').replace(/r(?=\d)/g, 'R');
    let mm = /^R(\d+)(?:<->|↔|<=>|<>)R(\d+)$/.exec(s);
    if (mm) {
      const i = +mm[1] - 1, j = +mm[2] - 1;
      if (!(i >= 0 && i < m && j >= 0 && j < m)) throw new Error(`יש רק ${m} שורות`);
      return { type: 'swap', i, j };
    }
    mm = /^R(\d+)(?:←|<-|:=|=|->|→)(.+)$/.exec(s);
    if (!mm) throw new Error('לא זוהתה פעולה. כתבו למשל R2 ← R2 − 3R1, או R1 ↔ R2, או R3 ← 1/2R3');
    const i = +mm[1] - 1;
    if (!(i >= 0 && i < m)) throw new Error(`יש רק ${m} שורות`);
    const coefs = new Map();
    for (const term of splitTerms(mm[2])) {
      const t = /^(.*?)\*?R(\d+)(?:\/(.+))?$/.exec(term);
      if (!t) throw new Error(`האיבר "${term}" אינו כפולה של שורה. כל איבר צריך להיות מקדם כפול Rj`);
      const j = +t[2] - 1;
      if (!(j >= 0 && j < m)) throw new Error(`יש רק ${m} שורות`);
      let cs = t[1]; if (cs === '' || cs === '+') cs = '1'; else if (cs === '-') cs = '-1';
      let c = parseExpr(cs, v).value;
      if (t[3]) { const d = parseExpr(t[3], v).value; if (d.isZero()) throw new Error('חלוקה באפס'); c = c.div(d); }
      coefs.set(j, (coefs.get(j) || RF.ZERO).add(c));
    }
    for (const [j, c] of [...coefs]) if (c.isZero()) coefs.delete(j);
    const others = [...coefs.keys()].filter(j => j !== i);
    if (!coefs.has(i)) {
      const err = new Error(others.length
        ? `שורה ${i + 1} מוחלפת בצירוף שאינו כולל אותה. זו אינה פעולה אלמנטרית: המידע שבשורה ${i + 1} הולך לאיבוד, ומרחב הפתרונות עלול לגדול. מותר להוסיף לשורה כפולה של שורה אחרת, לא להחליף אותה`
        : 'הפעולה מאפסת את השורה כולה. כפל שורה באפס אינו פעולה אלמנטרית');
      err.illegal = true; throw err;
    }
    if (others.length > 1) { const e = new Error('בצעד אחד מותר לשלב שורה אחת נוספת. כאן יש שתיים, כלומר שתי פעולות. בצעו אותן בנפרד'); e.illegal = true; throw e; }
    const a = coefs.get(i);
    if (!others.length) return { type: 'scale', i, c: a };
    const j = others[0], b = coefs.get(j);
    return a.isOne() ? { type: 'add', i, j, c: b } : { type: 'combo', i, a, j, b };
  }

  /* ---------- ביצוע פעולה עם בדיקת חוקיות ---------- */
  function needMsg(what, info, v) {
    if (info.always) return { ok: false, error: `${what} הוא אפס. פעולה כזו אינה חוקית` };
    const roots = info.roots.map(r => r.tex());
    return { ok: false, needSplit: info, error: `${what} עלול להתאפס${roots.length ? ` (כאשר \\(${v} = ${roots.join(',\\ ')}\\))` : ''}. לפני שמשתמשים בו צריך לפצל מקרים` };
  }
  function applyOp(st, op) {
    const m = st.rows.length, v = st.param || 'k';
    const inRange = x => Number.isInteger(x) && x >= 0 && x < m;
    if (!inRange(op.i) || (op.j != null && !inRange(op.j))) return { ok: false, error: 'מספר שורה מחוץ לטווח' };
    if (op.type !== 'scale' && op.i === op.j) return { ok: false, illegal: true, error: 'מוסיפים לשורה כפולה של שורה אחרת, לא של עצמה. R_i ← R_i + cR_i הוא כפל ב־(1+c), שעלול להיות אפס' };
    const next = clone(st), row = st.rows[op.i], calc = [];
    if (op.type === 'swap') {
      [next.rows[op.i], next.rows[op.j]] = [st.rows[op.j], st.rows[op.i]];
      return { ok: true, state: next, changed: [op.i, op.j], calc };
    }
    if (op.type === 'scale') {
      const c = RF.of(op.c);
      if (c.isOne()) return { ok: false, error: 'כפל ב־1 אינו משנה דבר' };
      const info = rfNonzero(c, st); if (!info.ok) return needMsg(info.part === 'den' ? 'המכנה של המקדם' : 'המקדם', info, v);
      next.rows[op.i] = row.map((e, col) => { const res = e.mul(c); calc.push({ col, kind: 'scale', old: e, c, res }); return res; });
      return { ok: true, state: next, changed: [op.i], calc };
    }
    const src = st.rows[op.j];
    if (op.type === 'add') {
      const c = RF.of(op.c);
      const dInfo = nonzeroInfo(c.den, st); if (!dInfo.ok) return needMsg('המכנה של המקדם', dInfo, v);
      if (c.isZero()) return { ok: false, error: 'הוספת אפס פעמים שורה אינה משנה דבר' };
      next.rows[op.i] = row.map((e, col) => { const res = e.add(c.mul(src[col])); calc.push({ col, kind: 'add', old: e, src: src[col], c, res }); return res; });
      return { ok: true, state: next, changed: [op.i], calc };
    }
    if (op.type === 'combo') {
      const a = RF.of(op.a), b = RF.of(op.b);
      const info = rfNonzero(a, st); if (!info.ok) return needMsg(info.part === 'den' ? 'המכנה של המקדם' : `המקדם של \\(${R(op.i)}\\)`, info, v);
      const dInfo = nonzeroInfo(b.den, st); if (!dInfo.ok) return needMsg('המכנה של המקדם', dInfo, v);
      next.rows[op.i] = row.map((e, col) => { const res = a.mul(e).add(b.mul(src[col])); calc.push({ col, kind: 'combo', old: e, a, src: src[col], b, res }); return res; });
      return { ok: true, state: next, changed: [op.i], calc };
    }
    return { ok: false, error: 'סוג פעולה לא מוכר' };
  }

  /* ---------- הנחה / הצבה ---------- */
  function assume(st, poly) {
    const next = clone(st);
    const p = reduceByAssumptions(poly, st.nz);
    if (p.deg >= 1) next.nz = st.nz.concat([p.monic()]);
    return next;
  }
  function substitute(st, value) {
    value = Q.of(value);
    const rows = st.rows.map(r => r.map(e => {
      const x = e.eval(value);
      if (x == null) throw new Error('הצבה במכנה שמתאפס');
      return RF.of(x);
    }));
    return { rows, aug: st.aug, param: null, nz: [], fixed: { param: st.param, value } };
  }

  /* ---------- ניתוח: מדורגת? צירים, דרגות, משתנים חופשיים ---------- */
  function analyze(st) {
    const m = st.rows.length, nv = nVars(st), nc = nCols(st);
    const lead = st.rows.map(r => { const j = r.findIndex(e => !isZeroEntry(e)); return j < 0 ? nc : j; });
    let isREF = true, reason = '';
    for (let r = 1; r < m; r++) {
      if (lead[r] === nc) continue;
      if (lead[r] <= lead[r - 1]) { isREF = false; reason = lead[r - 1] === nc ? `שורת אפסים (שורה ${r}) נמצאת מעל שורה שאינה אפסים` : `הכניסה המובילה של שורה ${r + 1} אינה מימין לזו של שורה ${r}`; break; }
    }
    const pivots = [], uncertain = [];
    st.rows.forEach((row, r) => {
      const j = lead[r]; if (j === nc) return;
      const info = rfNonzero(row[j], st);
      if (!info.ok) uncertain.push({ r, c: j, info });
      pivots.push({ r, c: j, rhs: st.aug && j === nv });
    });
    const coefPivots = pivots.filter(p => !p.rhs);
    const contra = pivots.filter(p => p.rhs).map(p => p.r);
    const pivotCols = coefPivots.map(p => p.c);
    const free = []; for (let j = 0; j < nv; j++) if (!pivotCols.includes(j)) free.push(j);
    const res = { isREF, reason, lead, pivots: coefPivots, contra, free, uncertain, m, n: nv };
    if (isREF && !uncertain.length) {
      res.rankA = coefPivots.length;
      res.rankAug = st.aug ? coefPivots.length + (contra.length ? 1 : 0) : res.rankA;
      res.consistent = res.rankA === res.rankAug;
      res.type = !res.consistent ? 'none' : res.rankA === nv ? 'unique' : 'infinite';
      res.dof = res.consistent ? nv - res.rankA : null;
    }
    return res;
  }

  /* ---------- בחירת ציר ובניית צעדים אוטומטית ---------- */
  function pivotScore(e) {
    if (e.isConst()) {
      const q = e.constVal(), a = q.sign() < 0 ? q.neg() : q;
      if (a.isOne()) return q.sign() > 0 ? 0 : 1;
      return a.isInt() ? 2 + Math.min(Number(a.n), 1e6) / 1e6 : 4;
    }
    return 10 + e.num.deg + e.den.deg;
  }
  const intQ = e => e.isConst() && e.constVal().isInt();

  /* מבצע צעד אוטומטי אחד מהמצב הנוכחי. מחזיר {op, why, phase} או {split}, או {done:true} */
  function nextStep(st, opts = {}) {
    const m = st.rows.length, nv = nVars(st), v = st.param || 'k';
    let r = 0;
    // שלב א: הלוך (גאוס). עמודת אגף ימין מדורגת גם היא, כדי ששורות 0=c יתאחדו לשורה אחת
    const lastCol = st.aug ? nv + 1 : nv;
    for (let c = 0; c < lastCol && r < m; c++) {
      const cand = [];
      for (let i = r; i < m; i++) if (!isZeroEntry(st.rows[i][c])) cand.push(i);
      if (!cand.length) continue;                     // עמודה בלי ציר: משתנה חופשי
      const definite = cand.filter(i => rfNonzero(st.rows[i][c], st).ok);
      if (!definite.length) {
        const best = cand.slice().sort((a, b) => pivotScore(st.rows[a][c]) - pivotScore(st.rows[b][c]))[0];
        const e = st.rows[best][c];
        return { split: { poly: e.num, row: best, col: c, kind: c === nv && st.aug ? 'rhs' : 'pivot', info: nonzeroInfo(e.num, st) } };
      }
      const best = definite.slice().sort((a, b) => pivotScore(st.rows[a][c]) - pivotScore(st.rows[b][c]) || a - b)[0];
      const curOk = definite.includes(r);
      if (best !== r && (!curOk || pivotScore(st.rows[best][c]) < pivotScore(st.rows[r][c]))) {
        const pv = st.rows[best][c];
        return { op: { type: 'swap', i: r, j: best }, phase: 'forward', col: c,
          why: curOk ? `בעמודה ${c + 1} יש ציר נוח יותר בשורה ${best + 1} (${pv.isConst() ? pv.constVal().toString() : 'ביטוי'}), ולכן מחליפים. ציר 1 או −1 חוסך שברים`
            : `בשורה ${r + 1} הכניסה בעמודה ${c + 1} ${isZeroEntry(st.rows[r][c]) ? 'היא 0' : 'עלולה להתאפס'}, ולכן היא לא יכולה לשמש ציר. מחליפים עם שורה ${best + 1}, שבה הכניסה בוודאות שונה מאפס` };
      }
      const p = st.rows[r][c];
      for (let i = r + 1; i < m; i++) {
        const e = st.rows[i][c]; if (isZeroEntry(e)) continue;
        return { op: elimOp(i, r, e, p, opts), phase: 'forward', col: c, pivotRow: r,
          why: `מאפסים את הכניסה בשורה ${i + 1} מתחת לציר שבשורה ${r + 1}, עמודה ${c + 1}. שורת הציר לא משתנה, ולכן הפעולה הפיכה וקבוצת הפתרונות נשמרת` };
      }
      r++;
    }
    // בדיקת שורות אפס במקדמים עם אגף ימין שעלול להתאפס
    if (st.aug) {
      for (let i = 0; i < m; i++) {
        const row = st.rows[i];
        if (row.slice(0, nv).every(isZeroEntry) && !isZeroEntry(row[nv])) {
          const info = rfNonzero(row[nv], st);
          if (!info.ok) return { split: { poly: row[nv].num, row: i, col: nv, kind: 'rhs', info } };
        }
      }
    }
    if (!opts.jordan) return { done: true };
    // שלב ב: חזור (גאוס־ז'ורדן): נרמול צירים ואיפוס מעליהם, מהציר האחרון
    const an = analyze(st);
    if (an.contra.length) return { done: true };
    for (let k = an.pivots.length - 1; k >= 0; k--) {
      const { r: pr, c } = an.pivots[k], p = st.rows[pr][c];
      if (!p.isOne()) return { op: { type: 'scale', i: pr, c: RF.ONE.div(p) }, phase: 'backward', col: c, why: `מנרמלים את הציר בשורה ${pr + 1} ל־1. מותר, כי הציר שונה מאפס${p.isConst() ? '' : ' לפי ההנחה במקרה הזה'}` };
      for (let i = pr - 1; i >= 0; i--) {
        const e = st.rows[i][c]; if (isZeroEntry(e)) continue;
        return { op: { type: 'add', i, j: pr, c: e.neg() }, phase: 'backward', col: c, why: `מאפסים את הכניסה מעל הציר שבשורה ${pr + 1}, עמודה ${c + 1} (גאוס־ז'ורדן)` };
      }
    }
    return { done: true };
  }
  function elimOp(i, r, e, p, opts) {
    // R_i ← R_i − (e/p) R_r, או ללא שברים: R_i ← p·R_i − e·R_r
    if (p.isConst() && e.isConst()) {
      const pq = p.constVal(), eq = e.constVal();
      const ratio = eq.div(pq);
      if (ratio.isInt() || opts.fractions || !pq.isInt() || !eq.isInt()) return { type: 'add', i, j: r, c: RF.of(ratio.neg()) };
      const g = gcd(pq.n, eq.n); let a = new Q(pq.n / g), b = new Q(-eq.n / g);
      if (a.sign() < 0) { a = a.neg(); b = b.neg(); }
      return { type: 'combo', i, a: RF.of(a), j: r, b: RF.of(b) };
    }
    if (p.isConst()) return { type: 'add', i, j: r, c: e.div(p).neg() };
    if (opts.fractions) return { type: 'add', i, j: r, c: e.div(p).neg() };
    return { type: 'combo', i, a: p, j: r, b: e.neg() };   // p≠0 לפי ההנחה, ולכן כפל השורה ב־p חוקי
  }

  /* מריץ עד הסוף או עד פיצול. מחזיר {steps, final, split} */
  function run(st, opts = {}) {
    const steps = []; let cur = st;
    for (let guard = 0; guard < 400; guard++) {
      const nx = nextStep(cur, opts);
      if (nx.done) return { steps, final: cur, split: null };
      if (nx.split) return { steps, final: cur, split: nx.split };
      const res = applyOp(cur, nx.op);
      if (!res.ok) throw new Error('צעד אוטומטי לא חוקי: ' + res.error);
      steps.push({ op: nx.op, why: nx.why, phase: nx.phase, before: cur, after: res.state, changed: res.changed, calc: res.calc });
      cur = res.state;
    }
    throw new Error('יותר מדי צעדים');
  }

  /* ---------- פתרון כללי מתוך מטריצה מדורגת קנונית ---------- */
  const FREE_NAMES = ['t', 's', 'u', 'w', 'p', 'q', 'r'];
  function freeNames(count, param) { return FREE_NAMES.filter(n => n !== param).slice(0, count); }
  function solution(st) {
    // מצפה למצב אחרי run({jordan:true}) ללא פיצול
    const an = analyze(st);
    if (!an.isREF || an.uncertain.length) return null;
    if (an.type === 'none') return { type: 'none', an };
    const nv = an.n, names = freeNames(an.free.length, st.param);
    const part = Array(nv).fill(RF.ZERO);
    const dirs = an.free.map((f, k) => ({ name: names[k], col: f, vec: Array(nv).fill(RF.ZERO) }));
    dirs.forEach(d => { d.vec[d.col] = RF.ONE; });
    for (const { r, c } of an.pivots) {
      const row = st.rows[r], p = row[c];
      part[c] = st.aug ? row[nv].div(p) : RF.ZERO;
      dirs.forEach(d => { d.vec[c] = row[d.col].div(p).neg(); });
    }
    return { type: an.type, an, part, dirs };
  }

  /* ---------- חקירת מקרים מלאה ---------- */
  function caseTree(st, opts = {}) {
    const o = Object.assign({ jordan: true }, opts);
    let count = 0;
    function branch(cur, label, depth) {
      if (++count > 60 || depth > 8) return { label, state: cur, steps: [], unsupported: 'עץ המקרים גדול מדי' };
      const res = run(cur, o);
      const node = { label, state: cur, steps: res.steps, final: res.final };
      if (!res.split) {
        node.sol = solution(res.final);
        node.cond = assumptionsTex(res.final);
        return node;
      }
      const sp = res.split, v = cur.param || 'k';
      node.split = sp;
      const info = nonzeroInfo(sp.poly, res.final);
      node.children = [];
      const red = reduceByAssumptions(sp.poly, res.final.nz);
      node.children.push(branch(assume(res.final, sp.poly), `${red.factorTex(v)} \\neq 0`, depth + 1));
      for (const r of info.roots) node.children.push(branch(substitute(res.final, r), `${v} = ${r.tex()}`, depth + 1));
      if (info.rest) node.children.push({ label: `${info.rest.tex(v)} = 0`, unsupported: 'שורשים אי־רציונליים: המעבדה לא מציבה אותם. בדקו את המקרה הזה ידנית', state: res.final, steps: [] });
      return node;
    }
    return branch(st, null, 0);
  }
  function leaves(node, out = []) {
    if (node.children) node.children.forEach(c => leaves(c, out)); else out.push(node);
    return out;
  }
  /* סיכום: אילו ערכי פרמטר נותנים איזה סוג פתרון */
  function caseSummary(tree) {
    const L = leaves(tree), sum = { unique: [], infinite: [], none: [], unsupported: [] };
    for (const lf of L) {
      if (lf.unsupported) { sum.unsupported.push(lf); continue; }
      sum[lf.sol.type].push(lf);
    }
    return sum;
  }

  /* ---------- כלים מספריים לבדיקה ---------- */
  function toQ(st) { return st.rows.map(r => r.map(e => { if (!e.isConst()) throw new Error('המטריצה מכילה פרמטר'); return e.constVal(); })); }
  function rankQ(rows) {
    const a = rows.map(r => r.map(Q.of)); let rank = 0; const m = a.length, n = m ? a[0].length : 0;
    for (let c = 0; c < n && rank < m; c++) {
      const i = a.findIndex((row, k) => k >= rank && !row[c].isZero());
      if (i < 0) continue;
      [a[rank], a[i]] = [a[i], a[rank]];
      for (let k = rank + 1; k < m; k++) {
        if (a[k][c].isZero()) continue;
        const f = a[k][c].div(a[rank][c]);
        a[k] = a[k].map((x, j) => x.sub(f.mul(a[rank][j])));
      }
      rank++;
    }
    return rank;
  }
  // האם x פותר את המערכת המקורית (מספרית)
  function satisfies(st, x, homogeneous) {
    const rows = toQ(st), nv = nVars(st);
    return rows.every(r => {
      let s = Q.ZERO; for (let j = 0; j < nv; j++) s = s.add(r[j].mul(x[j]));
      return s.eq(homogeneous || !st.aug ? Q.ZERO : r[nv]);
    });
  }
  /* בדיקת פתרון כללי שהזין המשתמש: פתרון פרטי + כיוונים */
  function checkGeneral(st, part, dirs) {
    const rows = toQ(st), nv = nVars(st);
    const A = rows.map(r => r.slice(0, nv));
    const rA = rankQ(A), rAug = st.aug ? rankQ(rows) : rA;
    if (rA !== rAug) return { ok: false, msg: 'למערכת אין פתרון כלל' };
    if (part && !satisfies(st, part)) return { ok: false, msg: 'הווקטור הקבוע אינו פותר את המערכת. הציבו אותו במשוואות המקוריות ובדקו' };
    for (const [k, d] of dirs.entries()) if (!satisfies(st, d, true)) return { ok: false, msg: `וקטור הכיוון ה־${k + 1} אינו פותר את המערכת ההומוגנית. כל וקטור כיוון חייב לקיים Av=0` };
    if (dirs.length !== nv - rA) return { ok: false, msg: `מספר הפרמטרים צריך להיות n − rank(A) = ${nv} − ${rA} = ${nv - rA}, ולא ${dirs.length}` };
    if (dirs.length && rankQ(dirs) !== dirs.length) return { ok: false, msg: 'וקטורי הכיוון תלויים זה בזה, ולכן לא כל הפתרונות מתקבלים' };
    return { ok: true };
  }

  const api = { makeState, parseMatrix, parseOp, applyOp, analyze, nextStep, run, solution, caseTree, caseSummary, leaves,
    assume, substitute, nonzeroInfo, rfNonzero, opTex, opText, assumptionsTex, coefTex, nVars, toQ, rankQ, satisfies, checkGeneral, freeNames, clone };
  root.LA = Object.assign(root.LA || {}, api);
  if (typeof module !== 'undefined') module.exports = Object.assign({}, require('./algebra.js'), api);
})(typeof window !== 'undefined' ? window : globalThis);
