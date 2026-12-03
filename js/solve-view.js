/* תצוגת פתרונות: צעד עם חישוב כל כניסה, נוסח למבחן, עץ מקרים וטבלת סיכום. */
(function () {
  'use strict';
  const { h, tex, rich, M, matrixTex, solutionTex, freeRange, wrap } = window.UI;
  const LA = window.LA;
  const TYPE = { unique: 'פתרון יחיד', infinite: 'אינסוף פתרונות', none: 'אין פתרון' };

  const paren = (e, v) => {
    const t = e.tex(v);
    const simple = e.isConst() ? e.constVal().sign() >= 0 && e.constVal().isInt() : (e.den.isConst() && e.den.constVal().isOne() && e.num.c.filter(q => !q.isZero()).length === 1 && e.num.lead().sign() > 0);
    return simple ? t : `\\left(${t}\\right)`;
  };
  function colName(st, c) { const nv = LA.nVars(st); return st.aug && c === nv ? 'b' : `x_{${c + 1}}`; }
  function calcLines(step, v) {
    const st = step.before;
    if (step.op.type === 'swap') return `<div dir="rtl" style="text-align:right">השורות <span class="ltr">${tex(`R_{${step.op.i + 1}}`)}</span> ו־<span class="ltr">${tex(`R_{${step.op.j + 1}}`)}</span> מתחלפות. אף כניסה לא מחושבת מחדש.</div>`;
    return step.calc.map(k => {
      let t;
      if (k.kind === 'scale') t = `${paren(k.c, v)}\\cdot ${paren(k.old, v)}`;
      else if (k.kind === 'add') t = `${paren(k.old, v)} + ${paren(k.c, v)}\\cdot ${paren(k.src, v)}`;
      else t = `${paren(k.a, v)}\\cdot ${paren(k.old, v)} + ${paren(k.b, v)}\\cdot ${paren(k.src, v)}`;
      return `<div>${tex(`${colName(st, k.col)}:\\quad ${t} = ${k.res.tex(v)}`)}</div>`;
    }).join('');
  }

  /* מטרת פעולה: מה היא השיגה (לפעולות שהמשתמש בחר) */
  function purpose(before, after, op) {
    const a0 = LA.analyze(before), a1 = LA.analyze(after), nv = LA.nVars(before);
    if (op.type === 'swap') {
      const li = Math.min(a1.lead[op.i], a1.lead[op.j]), lb = Math.min(a0.lead[op.i], a0.lead[op.j]);
      const top = Math.min(op.i, op.j);
      if (a1.lead[top] < a0.lead[top]) return { ok: true, text: `ההחלפה הביאה לשורה ${top + 1} כניסה שונה מאפס מוקדם יותר, כך שאפשר להשתמש בה כציר.` };
      if (a1.lead[top] === a0.lead[top] && a1.lead[top] < nv) {
        const c = a1.lead[top], oldE = before.rows[top][c], newE = after.rows[top][c];
        if (!LA.rfNonzero(oldE, before).ok && LA.rfNonzero(newE, after).ok) return { ok: true, text: `הציר הקודם, \\(${oldE.tex(before.param || 'k')}\\), עלול להתאפס. עכשיו הציר בשורה ${top + 1} הוא \\(${newE.tex(after.param || 'k')}\\), שבוודאות שונה מאפס, ולכן אין צורך לפצל מקרים בשלב הזה.` };
        const one = e => e.isConst() && (e.constVal().isOne() || e.constVal().eq(-1));
        if (one(newE) && !one(oldE)) return { ok: true, text: `עכשיו הציר בשורה ${top + 1} הוא \\(${newE.tex()}\\). ציר 1 או −1 חוסך שברים באיפוס.` };
      }
      return { ok: li <= lb, text: 'ההחלפה חוקית ושומרת על קבוצת הפתרונות, אך לא קירבה את המטריצה לצורה מדורגת. כדאי לחשוב מה הציר הבא שצריך.' };
    }
    const i = op.i, rowB = before.rows[i], rowA = after.rows[i];
    const zeroed = []; rowB.forEach((e, c) => { if (!e.isZero() && rowA[c].isZero() && c < nv) zeroed.push(c); });
    if (a1.contra.includes(i) && !a0.contra.includes(i)) return { ok: true, bad: true, text: `התקבלה שורה מהצורה \\(0 = c\\) עם \\(c \\neq 0\\): סתירה. למערכת אין פתרון${after.fixed || after.nz.length ? ' במקרה הזה' : ''}.` };
    if (op.type === 'scale') {
      const lead = rowA.findIndex(e => !e.isZero());
      if (lead >= 0 && rowA[lead].isOne()) return { ok: true, text: `הכפל הפך את הכניסה המובילה בשורה ${i + 1} ל־1 (נרמול ציר). נוח להמשך האיפוס ולגאוס־ז'ורדן.` };
      return { ok: true, text: 'כפל שורה בקבוע שונה מאפס חוקי, אך לא יצר ציר 1. מקובל כדי לנקות שברים או סימנים.' };
    }
    if (zeroed.length) {
      const c = zeroed[0];
      const pivAbove = before.rows.some((row, r) => r !== i && row.findIndex(e => !e.isZero()) === c);
      return { ok: true, text: `נוצר אפס בשורה ${i + 1}, עמודה ${c + 1}${pivAbove ? ' (איפוס בעזרת שורת הציר)' : ''}. ${zeroed.length > 1 ? `נוצרו גם אפסים בעמודות ${zeroed.slice(1).map(x => x + 1).join(', ')}.` : ''}` };
    }
    return { ok: false, text: 'הפעולה חוקית, אבל לא נוצר אפס חדש בשורה שהשתנתה. ודאו שהמקדם הוא מינוס הכניסה חלקי הציר.' };
  }

  function stepCard(step, idx, v, opts = {}) {
    return h('section', { class: 'step' },
      h('h4', { html: `<span class="num">${idx + 1}</span> ${tex(LA.opTex(step.op, v))}` }),
      step.why ? h('p', { class: 'why', html: rich(step.why) }) : null,
      h('div', { class: 'cmp' },
        M(matrixTex(step.before, { analysis: null }), true),
        h('div', { class: 'arrow', html: tex(`\\xrightarrow{${LA.opTex(step.op, v)}}`) }),
        M(matrixTex(step.after, { changed: step.changed }), true)),
      opts.noCalc ? null : h('details', { open: opts.openCalc ? true : null }, h('summary', {}, 'חישוב הכניסות בשורה שהשתנתה'), h('div', { class: 'calc', html: calcLines(step, v) })));
  }

  function statusBlock(st) {
    const an = LA.analyze(st), v = st.param || 'k';
    if (!an.isREF) return h('div', { class: 'feedback info', html: rich(`המטריצה עדיין אינה מדורגת: ${an.reason}.`) });
    if (an.uncertain.length) { const u = an.uncertain[0]; return h('div', { class: 'feedback info', html: rich(`הכניסה המובילה בשורה ${u.r + 1} היא \\(${st.rows[u.r][u.c].tex(v)}\\), והיא עלולה להתאפס. הדרגה תלויה בערך של \\(${v}\\), ולכן צריך לפצל מקרים.`) }); }
    const nv = an.n;
    return h('div', { class: 'status' },
      h('div', {}, h('b', {}, 'דרגת A'), h('span', { html: tex(`\\operatorname{rank}(A) = ${an.rankA}`) })),
      st.aug ? h('div', {}, h('b', {}, 'דרגת המורחבת'), h('span', { html: tex(`\\operatorname{rank}(A^{*}) = ${an.rankAug}`) })) : null,
      h('div', {}, h('b', {}, 'נעלמים'), h('span', { html: tex(`n = ${nv}`) })),
      h('div', {}, h('b', {}, 'משתנים מובילים'), h('span', { html: tex(an.pivots.map(p => wrap('c-piv', `x_{${p.c + 1}}`)).join(',\\ ') || '\\text{—}') })),
      h('div', {}, h('b', {}, 'משתנים חופשיים'), h('span', { html: an.consistent ? tex(an.free.map(j => wrap('c-free', `x_{${j + 1}}`)).join(',\\ ') || '\\text{אין}') : 'לא רלוונטי (אין פתרון)' })),
      h('div', {}, h('b', {}, 'סוג הפתרון'), h('span', { class: an.type === 'none' ? 'c-bad' : '' }, TYPE[an.type] + (an.type === 'infinite' ? ` (${an.dof} דרגות חופש)` : ''))));
  }

  function conclusionTex(an) {
    if (an.type === 'none') return `\\operatorname{rank}(A) = ${an.rankA} < ${an.rankAug} = \\operatorname{rank}(A^{*}) \\ \\Rightarrow\\ \\text{אין פתרון}`;
    if (an.type === 'unique') return `\\operatorname{rank}(A) = \\operatorname{rank}(A^{*}) = ${an.rankA} = n \\ \\Rightarrow\\ \\text{פתרון יחיד}`;
    return `\\operatorname{rank}(A) = \\operatorname{rank}(A^{*}) = ${an.rankA} < ${an.n} = n \\ \\Rightarrow\\ ${an.n - an.rankA}\\ \\text{דרגות חופש}`;
  }

  /* נוסח למבחן: שרשרת מטריצות, מסקנה ותשובה */
  function examWriteup(start, steps, sol, cond) {
    const v = start.param || 'k';
    const box = h('div', { class: 'card' }, h('h3', {}, 'נוסח למבחן'));
    if (cond) box.append(h('p', { html: rich(`במקרה \\(${cond}\\):`) }));
    box.append(M(matrixTex(start, { analysis: null })));
    steps.forEach(s => box.append(M(`\\xrightarrow{${LA.opTex(s.op, v)}} ${matrixTex(s.after, { analysis: null })}`)));
    if (sol) {
      const an = sol.an;
      box.append(M(conclusionTex(an)));
      if (sol.type !== 'none') box.append(M(solutionTex(sol, v) + (sol.dirs.length ? `,\\quad ${freeRange(sol)}` : '')));
    }
    return box;
  }

  /* פתרון מלא: מספרי או עם חקירת פרמטר */
  function fullSolution(st, opts = {}) {
    const root = h('div', {});
    const v = st.param || 'k';
    if (!st.param || st.fixed) {
      const res = LA.run(st, { jordan: opts.jordan !== false, fractions: opts.fractions });
      const sol = res.split ? null : LA.solution(res.final);
      root.append(h('p', { class: 'note' }, `${res.steps.length} פעולות שורה. בכל פעולה מופיעה הסיבה לבחירה ומתחתיה החישוב של כל כניסה.`));
      res.steps.forEach((s, i) => root.append(stepCard(s, i, v)));
      if (sol) {
        root.append(h('h3', {}, 'ניתוח'), statusBlock(res.final), M(conclusionTex(sol.an)));
        if (sol.type !== 'none') root.append(h('p', {}, 'הפתרון הכללי, כווקטור עמודה ובפירוק לפי הפרמטרים:'), M(solutionTex(sol, v) + (sol.dirs.length ? `,\\quad ${freeRange(sol)}` : '')),
          h('p', { class: 'note', html: rich('בדיקה: הציבו את הווקטור הקבוע במערכת המקורית ואת כל וקטור כיוון במערכת ההומוגנית \\(Ax=0\\).') }));
        root.append(examWriteup(st, res.steps, sol));
      }
      return root;
    }
    const tree = LA.caseTree(st, { jordan: opts.jordan !== false, fractions: opts.fractions });
    root.append(h('p', { html: rich(`במטריצה יש פרמטר \\(${v}\\). בכל פעם שהציר הבא, או אגף ימין של שורת אפסים, הוא ביטוי שעלול להתאפס, עוצרים ומפצלים מקרים. כך לא מחלקים באפס בלי לשים לב.`) }));
    root.append(summaryTable(tree, v));
    root.append(h('h3', {}, 'הדרך המלאה'));
    root.append(treeView(tree, v, st));
    return root;
  }

  function treeView(node, v, start, depth = 0) {
    const box = h('div', { class: depth ? 'branch' : '' });
    if (node.label) box.append(h('h4', { html: `מקרה ${tex(node.label)}` }));
    if (node.unsupported) { box.append(h('p', { class: 'note' }, node.unsupported)); return box; }
    if (node.state.fixed && depth) box.append(h('p', { class: 'note', html: rich(`מציבים \\(${node.state.fixed.param} = ${node.state.fixed.value.tex()}\\) במטריצה שהגענו אליה עד כה:`) }), M(matrixTex(node.state)));
    if (node.steps.length) {
      const d = h('details', { open: depth < 2 ? true : null }, h('summary', {}, `פעולות שורה (${node.steps.length})`));
      node.steps.forEach((s, i) => d.append(stepCard(s, i, v)));
      box.append(d);
    }
    if (node.split) {
      const sp = node.split, e = node.final.rows[sp.row][sp.col];
      const info = LA.nonzeroInfo(sp.poly, node.final);
      box.append(h('div', { class: 'trap', html: rich(`<b>פיצול מקרים</b>${sp.kind === 'rhs' ? `בשורה ${sp.row + 1} כל המקדמים אפס, ואגף ימין הוא` : `הציר המתאים בעמודה ${sp.col + 1} (שורה ${sp.row + 1}) הוא`} \\(${e.tex(v)}\\). הוא מתאפס כאשר \\(${v} = ${info.roots.map(r => r.tex()).join(',\\ ') || '?'}\\)${info.rest ? ` או כאשר \\(${info.rest.tex(v)} = 0\\)` : ''}. ${sp.kind === 'rhs' ? 'כשאינו אפס יש סתירה; כשהוא אפס השורה מתאפסת.' : 'כשהוא שונה מאפס אפשר להמשיך לאפס בעזרתו. בכל ערך שמאפס אותו בודקים בנפרד.'}`) }));
      node.children.forEach(c => box.append(treeView(c, v, start, depth + 1)));
    } else if (node.sol) {
      box.append(statusBlock(node.final));
      if (node.sol.type !== 'none') box.append(M(solutionTex(node.sol, v) + (node.sol.dirs.length ? `,\\quad ${freeRange(node.sol)}` : '')));
    }
    return box;
  }

  function leafCond(lf, v) { return lf.state.fixed ? `${lf.state.fixed.param} = ${lf.state.fixed.value.tex()}` : (lf.cond || `${v} \\in \\mathbb{R}`); }
  function summaryTable(tree, v) {
    const L = LA.leaves(tree);
    const tb = h('table', { class: 'tb' }, h('thead', {}, h('tr', {}, h('th', {}, 'מקרה'), h('th', {}, 'דרגות'), h('th', {}, 'סוג'), h('th', {}, 'פתרון'))));
    const body = h('tbody');
    for (const lf of L) {
      if (lf.unsupported) { body.append(h('tr', {}, h('td', { html: tex(lf.label) }), h('td', { colspan: 3 }, lf.unsupported))); continue; }
      const an = lf.sol.an;
      body.append(h('tr', {},
        h('td', { html: tex(leafCond(lf, v)) }),
        h('td', { html: tex(lf.state.aug ? `${an.rankA},\\ ${an.rankAug}` : `${an.rankA}`) }),
        h('td', { class: lf.sol.type === 'none' ? 'c-bad' : '' }, TYPE[lf.sol.type]),
        h('td', { html: lf.sol.type === 'none' ? '—' : tex(solutionTex(lf.sol, v)) })));
    }
    tb.append(body);
    return h('div', {}, h('h3', {}, 'סיכום החקירה'), h('p', { class: 'note', html: rich('בעמודת הדרגות: \\(\\operatorname{rank}(A),\\ \\operatorname{rank}(A^{*})\\).') }), h('div', { class: 'tb-wrap' }, tb));
  }

  window.SV = { stepCard, statusBlock, examWriteup, fullSolution, summaryTable, purpose, calcLines, conclusionTex, TYPE, treeView };
})();
