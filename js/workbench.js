/* לוח הדירוג: הזנת מטריצה, פעולות שורה ידניות עם בדיקת חוקיות, לפני/אחרי, חישוב כניסות, מטרה,
   Undo/Redo, היסטוריה, פיצול מקרים לפרמטר, רמז לצעד הבא, ניתוח דרגות והדמיה. */
(function () {
  'use strict';
  const { h, tex, rich, M, matrixTex, solutionTex, freeRange, feedback, legend, store, logMistake, logAttempt } = window.UI;
  const LA = window.LA, SV = window.SV, Viz = window.Viz;

  const PRESETS = [
    { id: 'u3', name: 'מערכת 3×3 עם פתרון יחיד (ציר ראשון 0)', cells: [['0', '1', '1', '1'], ['6', '2', '1', '-1'], ['-2', '2', '1', '7']] },
    { id: 'inf', name: 'מערכת עם משתנה חופשי', cells: [['1', '2', '-1', '3'], ['2', '4', '1', '9'], ['3', '6', '0', '12']] },
    { id: 'none', name: 'מערכת ללא פתרון', cells: [['1', '-1', '2', '1'], ['2', '1', '1', '3'], ['3', '0', '3', '5']] },
    { id: 'l2', name: 'שני ישרים במישור', cells: [['1', '1', '4'], ['2', '-1', '-1']] },
    { id: 'k3', name: 'פרמטר k על האלכסון', cells: [['k', '1', '1', '1'], ['1', 'k', '1', 'k'], ['1', '1', 'k', 'k^2']] },
    { id: 'a2', name: 'פרמטר a במקדם ובאגף ימין', cells: [['1', '2', '-1', '2'], ['2', '5', '1', '7'], ['1', '3', 'a^2-4', 'a+3']] },
    { id: 'h4', name: 'הומוגנית 3×4', cells: [['1', '2', '0', '-1', '0'], ['2', '4', '1', '1', '0'], ['-1', '-2', '1', '4', '0']] },
    { id: 'frac', name: 'שברים: 3×3', cells: [['2', '3', '-1', '1/2'], ['1/3', '1', '2', '0'], ['4', '-2', '1', '3']] },
  ];

  function workbench(opts = {}) {
    const root = h('div', { class: 'wb' });
    const fb = feedback();
    let original = null;                 // מצב ההתחלה
    let branches = [];                   // [{label, nodes:[{state, step?}], ptr}]
    let active = 0;
    let paramValue = LA.Q.ONE;
    const cur = () => branches[active].nodes[branches[active].ptr].state;
    const br = () => branches[active];
    const sessions = window.LabSessions.local;
    const scope = opts.taskId ? `task:${opts.taskId}` : `free:${opts.unit || 'gauss'}`;
    let sessionId = null, saveError = '', restoring = false;
    const saveNotice = h('p', { class: 'note', role: 'status', 'aria-live': 'polite' });
    const savedSelect = h('select', { class: 'inp', 'aria-label': 'עבודה שמורה', onchange() {
      if (savedSelect.value) restoreSession(savedSelect.value);
    } });
    function persist() {
      if (!sessionId || restoring) return;
      try {
        const ok = sessions.save(scope, sessionId, { original, branches, active, paramValue, solShown,
          editor: { cells: readCells(true), aug }, taskId: opts.taskId || null },
          `${original.rows.length}×${LA.nVars(original)} · ${original.rows[0].map(e=>e.toString(original.param || 'k')).join(', ')}`);
        saveError = ok === false ? 'השמירה נכשלה. השאירו את הלשונית פתוחה עד שיתפנה מקום אחסון.' : '';
      } catch (e) { saveError = `לא נשמר: ${e.message}`; }
      saveNotice.textContent = saveError || (UI.testMode ? 'סביבת בדיקה: אין כתיבה לנתוני הלמידה.' : 'העבודה נשמרת אוטומטית בדפדפן הזה.');
    }
    function restoreSession(id) {
      const found = sessions.load(scope, id); if (!found) return false;
      const v = found.value;
      if (!v.original || !v.branches?.length || !v.branches[v.active]?.nodes[v.branches[v.active].ptr]) throw new Error('מצב שמור לא תקין; לא בוצע איפוס.');
      restoring = true;
      original = v.original; branches = v.branches; active = v.active; paramValue = v.paramValue;
      solShown = !!v.solShown; sessionId = found.id; aug = v.editor?.aug ?? original.aug;
      buildEditor(v.editor?.cells || original.rows.map(r=>r.map(e=>e.toString(original.param || 'k'))));
      restoring = false; render(); return true;
    }

    /* ---------- עורך מטריצה ---------- */
    let m = 3, n = 3, aug = true;
    const editor = h('div', { class: 'card tight' });
    let gridCells = [];
    function buildEditor(cells) {
      editor.innerHTML = '';
      if (cells) { m = cells.length; n = cells[0].length - (aug ? 1 : 0); }
      const grid = h('div', { class: 'mgrid', style: { gridTemplateColumns: `repeat(${n + (aug ? 1 : 0)}, auto)` } });
      gridCells = [];
      for (let i = 0; i < m; i++) {
        const row = [];
        for (let j = 0; j < n + (aug ? 1 : 0); j++) {
          const isAug = aug && j === n;
          const inp = h('input', { type: 'text', inputmode: 'text', value: cells && cells[i] && cells[i][j] != null ? cells[i][j] : '0', class: isAug ? 'augc' : '', 'aria-label': isAug ? `אגף ימין, שורה ${i + 1}` : `כניסה שורה ${i + 1} עמודה ${j + 1}`, autocomplete: 'off', spellcheck: 'false' });
          inp.addEventListener('focus', () => inp.select());
          const wrapEl = isAug ? h('div', { class: 'bar' }, inp) : inp;
          grid.append(wrapEl); row.push(inp);
        }
        gridCells.push(row);
      }
      const stepper = (label, get, set, min, max) => h('label', { class: 'row', style: { margin: 0 } }, label,
        h('button', { class: 'btn', type: 'button', 'aria-label': `הקטנת ${label}`, onclick() { if (get() > min) { set(get() - 1); buildEditor(readCells(true)); } } }, '−'),
        h('b', {}, String(get())),
        h('button', { class: 'btn', type: 'button', 'aria-label': `הגדלת ${label}`, onclick() { if (get() < max) { set(get() + 1); buildEditor(readCells(true)); } } }, '+'));
      const sel = h('select', { class: 'inp', 'aria-label': 'דוגמה מוכנה', onchange() { const p = PRESETS.find(x => x.id === sel.value); if (p) { aug = !p.hom; buildEditor(p.cells); load(); } } },
        h('option', { value: '' }, 'בחרו דוגמה…'), PRESETS.map(p => h('option', { value: p.id }, p.name)));
      editor.append(
        h('div', { class: 'row' }, h('b', {}, 'הזנת מטריצה'), sel),
        h('div', { class: 'row' }, stepper('משוואות', () => m, v => { m = v; }, 1, 6), stepper('נעלמים', () => n, v => { n = v; }, 1, 6),
          h('label', { class: 'row', style: { margin: 0 } }, h('input', { type: 'checkbox', checked: aug ? true : null, onchange(e) { const c = readCells(true); aug = e.target.checked; buildEditor(c.map(r => (aug ? r.concat(['0']) : r.slice(0, n)))); } }), 'מטריצה מורחבת (A|b)')),
        h('div', { style: { overflowX: 'auto', padding: '4px 0' } }, grid),
        h('p', { class: 'note', html: rich('מותר להזין שלמים, שברים (<span class="ltr">3/4</span>), עשרוניים ופרמטר באות אחת, למשל <span class="ltr">k</span>, <span class="ltr">2k-1</span>, <span class="ltr">k^2</span>, <span class="ltr">(k+1)(k-2)</span>.') }),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: load }, 'טען למעבדה'), h('button', { class: 'btn', type: 'button', onclick() { buildEditor(null); } }, 'נקה')));
    }
    function readCells(lenient) {
      return gridCells.map(r => r.map(inp => inp.value.trim() || (lenient ? '0' : '0')));
    }
    function load() {
      try {
        const st = LA.parseMatrix(readCells(), { aug });
        const id = sessions.identity(scope, st, opts.taskId);
        if (!restoreSession(id)) start(st);
        fb.clear();
      } catch (e) { fb.err(e.message); }
    }
    function start(st) {
      sessionId = sessions.identity(scope, st, opts.taskId);
      original = st;
      branches = [{ label: null, nodes: [{ state: st }], ptr: 0 }];
      active = 0;
      paramValue = LA.Q.ONE;
      solShown = false;
      render();
      logAttempt({ kind: 'wb-load', unit: opts.unit || 'gauss' });
    }

    /* ---------- פעולות ---------- */
    let opType = 'add';
    const selI = h('select', { class: 'inp', 'aria-label': 'שורת יעד' }), selJ = h('select', { class: 'inp', 'aria-label': 'שורת מקור' });
    const inC = h('input', { class: 'inp math', type: 'text', value: '-1', 'aria-label': 'מקדם', style: { width: '6.5em' } });
    const inA = h('input', { class: 'inp math', type: 'text', value: '1', 'aria-label': 'מקדם שורת היעד', style: { width: '5.5em' } });
    const txt = h('input', { class: 'inp math wide', type: 'text', placeholder: 'R2 ← R2 − 3R1', 'aria-label': 'פעולה בכתיב חופשי', autocomplete: 'off', spellcheck: 'false' });
    const preview = h('div', { class: 'eq' });
    const opRow = h('div', { class: 'row' });
    const typeBtns = h('div', { class: 'optypes', role: 'group', 'aria-label': 'סוג פעולה' });
    const TYPES = [['swap', 'החלפת שורות'], ['scale', 'כפל שורה בקבוע'], ['add', 'הוספת כפולה של שורה'], ['combo', 'צירוף aRᵢ + bRⱼ']];
    function fillSelects() {
      const mm = cur().rows.length;
      for (const [sel, def] of [[selI, Math.min(1, mm - 1)], [selJ, 0]]) {
        const old = sel.value; sel.innerHTML = '';
        for (let i = 0; i < mm; i++) sel.append(h('option', { value: i }, `R${i + 1}`));
        sel.value = old !== '' && +old < mm ? old : def;
      }
    }
    function buildOpUI() {
      typeBtns.innerHTML = '';
      TYPES.forEach(([t, name]) => typeBtns.append(h('button', { class: 'btn', type: 'button', 'aria-pressed': opType === t ? 'true' : 'false', onclick() { opType = t; buildOpUI(); } }, name)));
      opRow.innerHTML = '';
      const lab = t => h('span', { class: 'note' }, t);
      if (opType === 'swap') opRow.append(selI, lab('↔'), selJ);
      else if (opType === 'scale') opRow.append(lab('שורה'), selI, lab('כפול'), inC);
      else if (opType === 'add') opRow.append(lab('לשורה'), selI, lab('מוסיפים'), inC, lab('כפול'), selJ);
      else opRow.append(lab('שורה'), selI, lab('← a ='), inA, lab('כפול עצמה, ועוד b ='), inC, lab('כפול'), selJ);
      updatePreview();
    }
    function formOp() {
      const v = cur().param;
      const i = +selI.value, j = +selJ.value;
      if (opType === 'swap') return { type: 'swap', i, j };
      const c = LA.parseExpr(inC.value || '0', v).value;
      if (opType === 'scale') return { type: 'scale', i, c };
      if (opType === 'add') return { type: 'add', i, j, c };
      const a = LA.parseExpr(inA.value || '1', v).value;
      return a.isOne() ? { type: 'add', i, j, c } : { type: 'combo', i, a, j, b: c };
    }
    function updatePreview() {
      try { preview.innerHTML = tex(LA.opTex(formOp(), cur().param || 'k'), true); } catch (e) { preview.innerHTML = `<span class="note">${UI.esc(e.message)}</span>`; }
    }
    [selI, selJ, inC, inA].forEach(el => el.addEventListener('input', updatePreview));
    txt.addEventListener('keydown', e => { if (e.key === 'Enter') doText(); });
    function doText() {
      try { const op = LA.parseOp(txt.value, cur()); perform(op, txt.value); }
      catch (e) { fb.err(e.message); if (e.illegal) logMistake({ unit: opts.unit || 'gauss', kind: 'illegal-op', text: txt.value, why: e.message }); }
    }
    function perform(op, typed) {
      const st = cur(), res = LA.applyOp(st, op);
      if (!res.ok) {
        fb.err(res.error);
        if (res.needSplit) showSplit(res.needSplit, op);
        else if (res.illegal) logMistake({ unit: opts.unit || 'gauss', kind: 'illegal-op', text: typed || LA.opText(op, st.param || 'k'), why: res.error });
        return;
      }
      const step = { op, before: st, after: res.state, changed: res.changed, calc: res.calc };
      step.purpose = SV.purpose(st, res.state, op);
      const b = br();
      b.nodes = b.nodes.slice(0, b.ptr + 1).concat([{ state: res.state, step }]);
      b.ptr++;
      fb.clear();
      txt.value = '';
      solShown = false;
      render();
    }

    /* ---------- פיצול מקרים ---------- */
    const splitBox = h('div', {});
    function showSplit(info, op) {
      const st = cur(), v = st.param || 'k';
      splitBox.innerHTML = '';
      const poly = info.poly || null;
      splitBox.append(h('div', { class: 'trap' }, h('b', {}, 'פיצול מקרים'),
        h('p', { html: rich(`כדי לבצע את הפעולה צריך להניח שהביטוי שונה מאפס. את הערכים ${info.roots.map(r => `\\(${v} = ${r.tex()}\\)`).join(', ')} בודקים בנפרד, כל אחד בענף משלו.`) }),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', type: 'button', onclick() { doSplit(info, op); } }, 'פצל וחזור לענף הכללי'),
          h('button', { class: 'btn', type: 'button', onclick() { splitBox.innerHTML = ''; } }, 'ביטול'))));
    }
    function doSplit(info, op) {
      const st = cur(), v = st.param || 'k';
      // הביטוי שאת אי־התאפסותו מניחים: מכפלת הגורמים (k−r)
      let poly = LA.Poly.const(1);
      info.roots.forEach(r => { poly = poly.mul(new LA.Poly([r.neg(), LA.Q.ONE])); });
      if (info.rest) poly = poly.mul(info.rest);
      const generic = LA.assume(st, poly);
      const label0 = br().label;
      const mk = (state, label) => ({ label, nodes: [{ state }], ptr: 0, parent: label0 });
      const newBranches = [mk(generic, LA.assumptionsTex(generic))];
      info.roots.forEach(r => newBranches.push(mk(LA.substitute(st, r), `${v} = ${r.tex()}`)));
      // הענף הנוכחי נשמר כהיסטוריה; הענפים החדשים מתווספים אחריו
      branches.splice(active + 1, 0, ...newBranches);
      branches[active].closed = true;
      active = active + 1;
      splitBox.innerHTML = '';
      fb.info(`נוצרו ${newBranches.length} ענפים. עובדים עכשיו בענף \\(${newBranches[0].label}\\). את ענפי הערכים המיוחדים פותחים מרשימת המקרים.`);
      if (op) { const res = LA.applyOp(cur(), op); if (res.ok) { perform(op); return; } }
      render();
    }
    // פיצול יזום: המשתמש בוחר ביטוי
    const splitInp = h('input', { class: 'inp math', type: 'text', placeholder: 'k-1', 'aria-label': 'ביטוי לפיצול', style: { width: '7em' } });
    function userSplit() {
      const st = cur();
      try {
        const e = LA.parseExpr(splitInp.value, st.param).value;
        if (!e.hasParam()) throw new Error(`הביטוי לא תלוי ב־${st.param || 'פרמטר'}`);
        const info = LA.nonzeroInfo(e.num, st);
        if (info.ok) throw new Error('לפי ההנחות בענף הזה הביטוי כבר בוודאות שונה מאפס, ואין מה לפצל');
        doSplit(info, null);
      } catch (err) { fb.err(err.message); }
    }

    /* ---------- תצוגה ---------- */
    const view = h('div', {});
    let solShown = false, treeCache = null;
    const viz = Viz.forSystem();
    function render() {
      UI.revision=(UI.revision || 0)+1;
      fillSelects(); buildOpUI();
      const st = cur(), v = st.param || 'k', b = br();
      const node = b.nodes[b.ptr], an = LA.analyze(st);
      view.innerHTML = '';
      // ענפים
      if (branches.length > 1) {
        view.append(h('div', { class: 'card tight' }, h('b', {}, 'מקרים (ענפים)'),
          h('div', { class: 'tabs' }, branches.map((x, k) => h('button', { type: 'button', 'aria-current': k === active ? 'true' : null, onclick() { active = k; solShown = false; render(); }, html: (x.label ? tex(x.label) : 'לפני הפיצול') + (x.closed ? ' <span class="note">(הסתיים)</span>' : '') })))));
      }
      const condTex = LA.assumptionsTex(st);
      const left = h('div', {});
      left.append(
        h('div', { class: 'row' }, h('h3', { style: { margin: 0 } }, `מצב נוכחי · צעד ${b.ptr} מתוך ${b.nodes.length - 1}`), condTex ? h('span', { class: 'pill', html: tex(condTex) }) : null),
        node.step ? h('div', { class: 'cmp' }, M(matrixTex(node.step.before, { analysis: null })), h('div', { class: 'arrow', html: tex(`\\xrightarrow{${LA.opTex(node.step.op, v)}}`) }), M(matrixTex(st, { changed: node.step.changed })))
          : M(matrixTex(st)),
        legend());
      if (node.step) {
        const p = node.step.purpose;
        left.append(h('div', { class: `feedback ${p.bad ? 'no' : p.ok ? 'ok' : 'info'}`, html: rich(`<b>מה הפעולה השיגה:</b> ${p.text}`) }),
          h('details', { open: true }, h('summary', {}, 'חישוב הכניסות שהשתנו'), h('div', { class: 'calc', html: SV.calcLines(node.step, v) })));
      }
      left.append(SV.statusBlock(st));
      if (an.isREF && !an.uncertain.length) {
        const isRREF = an.pivots.every(p => st.rows[p.r][p.c].isOne() && st.rows.every((row, r) => r === p.r || row[p.c].isZero()));
        left.append(h('p', { class: 'note', html: rich(an.type === 'none' ? 'התקבלה סתירה. אין צורך להמשיך לדרג בענף הזה.' : isRREF ? 'המטריצה בצורה מדורגת קנונית: אפשר לקרוא ממנה את הפתרון.' : 'המטריצה מדורגת. אפשר להציב לאחור, או להמשיך לגאוס־ז\'ורדן: לנרמל צירים ל־1 ולאפס מעליהם.') }));
        if (an.type !== 'none') {
          const solBox = h('div', {});
          const btn = h('button', { class: 'btn', type: 'button', onclick() { solShown = !solShown; render(); } }, solShown ? 'הסתר פתרון' : 'הצג פתרון כללי');
          left.append(btn, solBox);
          if (solShown) {
            const res = LA.run(st, { jordan: true });
            const sol = res.split ? null : LA.solution(res.final);
            if (sol) solBox.append(M(solutionTex(sol, v) + (sol.dirs.length ? `,\\quad ${freeRange(sol)}` : '')));
            else solBox.append(h('p', { class: 'note' }, 'בהמשך הדרך יש עוד ביטוי שעלול להתאפס. צריך לפצל מקרים.'));
          }
        }
      }
      // פעולות
      const ops = h('div', { class: 'card' },
        h('h3', { style: { marginTop: 0 } }, 'פעולת שורה'),
        typeBtns, opRow, preview,
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick() { try { perform(formOp()); } catch (e) { fb.err(e.message); } } }, 'בצע'),
          h('button', { class: 'btn', type: 'button', disabled: b.ptr === 0 ? true : null, onclick() { b.ptr--; solShown = false; fb.clear(); render(); }, title: 'Ctrl+Z' }, 'ביטול (Undo)'),
          h('button', { class: 'btn', type: 'button', disabled: b.ptr >= b.nodes.length - 1 ? true : null, onclick() { b.ptr++; solShown = false; fb.clear(); render(); }, title: 'Ctrl+Y' }, 'שחזור (Redo)')),
        h('div', { class: 'row' }, h('span', { class: 'note' }, 'או כתבו:'), txt, h('button', { class: 'btn', type: 'button', onclick: doText }, 'בצע')),
        fb.el, splitBox,
        h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', onclick: hint }, 'רמז: מה הצעד הבא?'),
          st.param && !st.fixed ? [h('span', { class: 'note' }, 'פיצול יזום לפי'), splitInp, h('button', { class: 'btn', type: 'button', onclick: userSplit }, 'פצל')] : null),
        hintBox);
      left.append(ops);
      // צד: הדמיה והיסטוריה
      const right = h('div', { class: 'sticky' });
      const vcard = h('div', { class: 'card tight' }, h('b', {}, 'הדמיה'), viz.el);
      if (st.param && !st.fixed && st.aug && LA.nVars(st) <= 3 && LA.nVars(st) >= 2) vcard.append(paramSlider(st));
      right.append(vcard);
      viz.update(st, cur() === original ? null : (st.fixed ? LA.substitute(original, st.fixed.value) : original), paramValue);
      const hist = h('ol', { class: 'hist' });
      b.nodes.forEach((nd, k) => hist.append(h('li', { 'aria-current': k === b.ptr ? 'true' : null, class: k > b.ptr ? 'future' : '', tabindex: 0, onclick() { b.ptr = k; solShown = false; render(); }, html: k === 0 ? (b.label ? `התחלת הענף ${tex(b.label)}` : 'המטריצה המקורית') : tex(LA.opTex(nd.step.op, v)) })));
      right.append(h('div', { class: 'card tight' }, h('b', {}, 'היסטוריה'), h('p', { class: 'note' }, 'לחיצה על שורה מחזירה לאותו שלב. פעולה חדשה מוחקת את השלבים שאחריה.'), hist));
      view.append(h('div', { class: 'split' }, left, right));
      persist();
      savedSelect.innerHTML = '';
      try { sessions.list(scope).forEach(x=>savedSelect.append(h('option', {value:x.id},x.title))); savedSelect.value = sessionId; }
      catch (e) { saveNotice.textContent = e.message; }
    }
    function paramSlider(st) {
      const v = st.param;
      if (!treeCache || treeCache.src !== original) { let t = null; try { t = LA.caseTree(original.param ? original : st); } catch (e) { t = null; } treeCache = { src: original, tree: t }; }
      const tree = treeCache.tree;
      const crit = [];
      if (tree) LA.leaves(tree).forEach(l => { if (l.state && l.state.fixed && !crit.some(c => c.eq(l.state.fixed.value))) crit.push(l.state.fixed.value); });
      const out = h('span', { class: 'val' });
      const rng = h('input', { type: 'range', min: Math.min(-5,paramValue.toNumber()), max: Math.max(5,paramValue.toNumber()), step: 'any', value: paramValue.toNumber(), 'aria-label': `ערך ${v} בהדמיה` });
      const setV = q => { paramValue = q; rng.min = Math.min(-5,q.toNumber()); rng.max = Math.max(5,q.toNumber()); rng.value = q.toNumber(); out.innerHTML = tex(`${v} = ${q.tex()}`); viz.update(cur(), original === cur() ? null : original, q); persist(); };
      rng.addEventListener('input', () => { let x = Math.round(parseFloat(rng.value) * 10) / 10; const near = crit.find(c => Math.abs(c.toNumber() - x) < 0.051); setV(near || LA.Q.parse(x.toFixed(1))); });
      out.innerHTML = tex(`${v} = ${paramValue.tex()}`);
      return h('div', {}, h('div', { class: 'slider' }, h('span', { html: tex(v) }), rng, out),
        crit.length ? h('div', { class: 'row' }, h('span', { class: 'note' }, 'ערכים מיוחדים:'), crit.map(c => h('button', { class: 'btn', type: 'button', onclick() { setV(c); }, html: tex(`${v} = ${c.tex()}`) }))) : null,
        h('p', { class: 'note', html: rich(`ההדמיה מציבה ערך מספרי של \\(${v}\\). המטריצה בלוח נשארת כללית.`) }));
    }
    const hintBox = h('div', {});
    function hint() {
      const st = cur(), v = st.param || 'k';
      const nx = LA.nextStep(st, { jordan: true });
      hintBox.innerHTML = '';
      if (nx.done) { hintBox.append(h('div', { class: 'feedback ok', html: rich(LA.analyze(st).type === 'none' ? 'יש סתירה, ולכן הענף הסתיים.' : 'המטריצה כבר מדורגת קנונית. קראו ממנה את הפתרון.') })); return; }
      if (nx.split) { const info = LA.nonzeroInfo(nx.split.poly, st); hintBox.append(h('div', { class: 'feedback info', html: rich(`הציר הבא הוא ביטוי בפרמטר שעלול להתאפס (\\(${v} = ${info.roots.map(r => r.tex()).join(',\\ ')}\\)). פצלו מקרים לפני שמשתמשים בו.`) })); return; }
      const lvl1 = h('div', { class: 'feedback info', html: rich(nx.phase === 'forward' ? `רמז 1: מתמקדים בעמודה ${nx.col + 1}. ${nx.op.type === 'swap' ? 'האם יש בה ציר נוח?' : 'מה צריך לאפס מתחת לציר?'}` : `רמז 1: המטריצה מדורגת. עכשיו עובדים מלמטה למעלה בעמודה ${nx.col + 1}.`) });
      const more = h('button', { class: 'btn', type: 'button', onclick() { more.replaceWith(h('div', { class: 'feedback info', html: rich(`רמז 2: \\(${LA.opTex(nx.op, v)}\\). ${nx.why}`) })); } }, 'רמז 2: הפעולה עצמה');
      hintBox.append(lvl1, more);
    }

    document.addEventListener('keydown', function onKey(e) {
      if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }   // המעבדה נסגרה: משחררים את המאזין ואת ההיסטוריה שלה
      if (!(e.ctrlKey || e.metaKey) || /input|select|textarea/i.test(e.target.tagName)) return;
      const b = br();
      if (e.key === 'z' && b.ptr > 0) { b.ptr--; render(); e.preventDefault(); }
      if (e.key === 'y' && b.ptr < b.nodes.length - 1) { b.ptr++; render(); e.preventDefault(); }
    });

    const firstPreset = PRESETS.find(p => p.id === (opts.preset || 'u3'));
    aug = !firstPreset.hom;
    buildEditor(opts.cells || firstPreset.cells);
    root.append(h('div', { class: 'row' }, h('label', {}, 'עבודה שמורה ', savedSelect),
      h('button', { class: 'btn', type: 'button', onclick() {
        if (branches.length > 0 && !window.confirm('לאפס את העבודה הנוכחית ואת היסטוריית הדירוג שלה? העבודות האחרות יישמרו.')) return;
        aug = original.aug; buildEditor(original.rows.map(r=>r.map(x=>x.toString(original.param || 'k')))); start(original);
      } }, 'איפוס העבודה הנוכחית')), saveNotice,
      h('details', { open: opts.editorOpen ? true : null }, h('summary', {}, 'הזנת מטריצה משלכם או בחירת דוגמה'), editor), view);
    editor.addEventListener('input', persist);
    try {
      if (!restoreSession()) start(LA.parseMatrix(opts.cells || firstPreset.cells, { aug: opts.aug !== false }));
    } catch (e) { fb.err(e.message); saveNotice.textContent = 'השמירה הקיימת נשמרה ללא שינוי. לא ניתן לטעון אותה.'; }
    window.UI.live.board = { root, cur, branch: br, branches: () => branches, active: () => active, original: () => original, taskId: () => sessionId };
    return { el: root, load: (cells, a = true) => { aug = a; buildEditor(cells); load(); } };
  }

  window.Workbench = { workbench, PRESETS };
})();
