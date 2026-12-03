/* WebMCP: כלים שמורה AI בדפדפן (למשל ChatGPT במצב Work) יכול לקרוא, לפי https://webmachinelearning.github.io/webmcp/
   נטען אחרון. בלי document.modelContext הקובץ לא עושה כלום. שלוש רמות:
   1. תמיד (כשסוכן מחובר): מה שמוצג על המסך — יחידה, תרגיל, לוח הדירוג, רמז. קריאה בלבד.
   2. רק אחרי הסכמה: תשובות שהוזנו, מחברת הטעויות וההתקדמות (מ־localStorage). קריאה בלבד.
   3. רק אחרי הסכמה נפרדת: מעבר בין יחידות ויצירת תרגיל. משנה רק את התצוגה, לא מוחק נתונים.
   ההסכמות נשמרות ב־sessionStorage בלבד, ולכן מתאפסות כשסוגרים את הלשונית. */
(function () {
  'use strict';
  const UI = window.UI, { live, store, h } = UI, LA = window.LA;
  const MODES = ['learn', 'guided', 'solve', 'free'];
  const documentId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const json = o => JSON.stringify(o, null, 1);
  const fresh = k => (live[k] && (live[k].card || live[k].root).isConnected ? live[k] : null);
  const untex = s => String(s || '').replace(/<[^>]+>/g, '');   // משמיט HTML, משאיר LaTeX שהמורה קורא
  const unitsList = () => window.Units.UNITS.map(u => ({ id: u.id, title: u.title, syllabus: u.syl, learnSections: u.learn.map(x => x[0]) }));
  const matText = (st, v) => st.rows.map(r => r.map(e => e.toString(v)));

  function context() {
    const [, id = '', mode = '', arg = ''] = location.hash.split('/');
    const u = window.Units.UNITS.find(x => x.id === id);
    return {
      page: u ? 'unit' : id || 'home', unit: u ? { id: u.id, title: u.title, syllabus: u.syl } : null,
      mode: fresh('proof') ? fresh('proof').mode : id === 'exam' ? 'exam' : u ? mode || 'learn' : null, learnSection: u && (mode || 'learn') === 'learn' ? { index: +arg || 0, title: u.learn[+arg || 0]?.[0] || null } : null,
      hasExercise: !!fresh('exercise'), hasBoard: !!fresh('board'), units: unitsList(),
    };
  }
  function exercise() {
    const x = fresh('exercise'); if (!x) return { exercise: null, note: 'אין תרגיל מוצג. פתחו "תרגול מודרך" ביחידה.' };
    const { ex } = x;
    return { unit: ex.unit, level: ex.level, kind: ex.kind, promptLatex: untex(ex.prompt), hintsShown: x.hints ? x.hints.level : 0, hintsTotal: (ex.hints || []).length,
      checks: x.attempts, solved: x.solved, fullSolutionOpen: x.solutionOpen };
  }
  function board() {
    const b = fresh('board'); if (!b) return { board: null, note: 'אין לוח דירוג מוצג. פתחו "מעבדה חופשית" ביחידת גאוס.' };
    const st = b.cur(), v = st.param || 'k', br = b.branch(), an = LA.analyze(st);
    return { augmented: st.aug, parameter: st.param, assumptions: LA.assumptionsTex(st) || null,
      original: matText(b.original(), v), current: matText(st, v), stepIndex: br.ptr,
      history: br.nodes.slice(1).map((nd, k) => ({ step: k + 1, op: LA.opText(nd.step.op, v), undone: k + 1 > br.ptr })),
      branches: b.branches().map((x, k) => ({ label: x.label, active: k === b.active() })),
      // לפני שהמטריצה מדורגת אלה רק האיברים המובילים בכל שורה, לא צירים
      analysis: { isEchelon: an.isREF, solutionType: an.isREF ? an.type || null : null, [an.isREF ? 'pivots' : 'leadingEntries']: an.pivots.map(p => ({ row: p.r + 1, col: p.c + 1 })) } };
  }
  function hint({ level = 1 } = {}) {
    if (!Number.isInteger(level) || level < 1 || level > 5) return {error:'רמת רמז חייבת להיות מספר שלם בין 1 ל־5.'};
    const proof = fresh('proof');
    if (location.hash.split('/')[1] === 'exam' || proof?.mode === 'exam') return {blocked:true,hint:null,note:'במצב מבחן אין רמזים או פתרונות.'};
    if(proof?.hint) return proof.hint(level);
    const x = fresh('exercise'), b = fresh('board'), [, , mode] = location.hash.split('/');
    if (b && (mode === 'free' || !x)) {
      const st = b.cur(), v = st.param || 'k', nx = LA.nextStep(st, { jordan: true });
      if (nx.done) return { for: 'board', hint: LA.analyze(st).type === 'none' ? 'יש סתירה: הענף הסתיים.' : 'המטריצה מדורגת קנונית. קוראים ממנה את הפתרון.' };
      if (nx.split) return { for: 'board', hint: 'הציר הבא הוא ביטוי בפרמטר שעלול להתאפס. צריך לפצל מקרים לפני שמחלקים בו.' };
      return { for: 'board', level: level >= 2 ? 2 : 1, hint: level >= 2 ? `${LA.opText(nx.op, v)}. ${untex(nx.why)}` : `מתמקדים בעמודה ${nx.col + 1}${nx.phase === 'forward' ? ' (שלב הדירוג)' : ' (שלב ז׳ורדן, מלמטה למעלה)'}.` };
    }
    if (!x) return { hint: null, note: 'אין תרגיל או לוח מוצגים.' };
    const hs = x.ex.hints || [], i = Math.min(hs.length - 1, Math.max(x.hints ? x.hints.level : 0, level - 1));
    if (i < 0) return { for: 'exercise', hint: null, note: 'לתרגיל הזה אין רמזים.' };
    const t = hs[i];
    return { for: 'exercise', hintNumber: i + 1, of: hs.length, alreadyShownToStudent: x.hints ? x.hints.level : 0, hintLatex: untex(typeof t === 'function' ? t() : t) };
  }
  function answers() {
    const x = fresh('exercise');
    const fields = x ? [...x.ex.answerUI.el.querySelectorAll('input,textarea,select')].map(f => ({ field: f.getAttribute('aria-label') || f.name || f.type, value: f.type === 'checkbox' ? f.checked : f.value })) : [];
    const choice = x && x.ex.kind === 'mcq' ? [...x.ex.answerUI.el.querySelectorAll('.choice')].findIndex(c => c.getAttribute('aria-pressed') === 'true' || c.classList.contains('sel')) : -1;
    return { currentExercise: x ? { fields, mcqChoiceIndex: choice >= 0 ? choice : null, checks: x.attempts, solved: x.solved } : null,
      recentMistakes: store.get('mistakes', []).slice(-25).reverse().map(m => ({ time: m.t, unit: m.unit, level: m.level, kind: m.kind, text: untex(m.text), feedback: untex(m.why) })) };
  }
  function progress() {
    const per = {};
    for (const e of store.get('log', [])) {
      if (!e.unit) continue;
      const p = (per[e.unit] = per[e.unit] || { checks: 0, correct: 0, hints: 0, fullSolutionsOpened: 0, last: null });
      if (e.kind === 'check') { p.checks++; if (e.ok) p.correct++; } else if (e.kind === 'hint') p.hints++; else if (e.kind === 'reveal') p.fullSolutionsOpened++;
      p.last = e.t;
    }
    return { note: 'נתוני פעילות במעבדה בדפדפן הזה בלבד. אין בהם הערכת שליטה, והם אינם יומן הלמידה של הקורס.', perUnit: per,
      lastPlace: store.get('last', null), mistakesLogged: store.get('mistakes', []).length };
  }
  async function openUnit({ unit, mode = 'learn', section }) {
    if(typeof unit!=='string' || (section != null && (!Number.isInteger(section) || section<0))) return {ok:false,error:'מזהה יחידה ומספר סעיף לא תקינים.'};
    const u = window.Units.UNITS.find(x => x.id === unit);
    if (!u) return { ok: false, error: `אין יחידה בשם ${unit}`, units: unitsList().map(x => x.id) };
    if (!MODES.includes(mode)) return { ok: false, error: `מצב לא מוכר: ${mode}`, modes: MODES };
    const target = `#/${u.id}/${mode}${mode === 'learn' && section != null ? '/' + Math.max(0, Math.min(u.learn.length - 1, section | 0)) : ''}`;
    if(location.hash !== target) await new Promise(resolve=>{window.addEventListener('hashchange',resolve,{once:true});location.hash=target;});
    return { ok: true, now: location.hash };
  }
  async function newExercise({ unit, level }) {
    if(!Number.isInteger(level) || level<1 || level>5) return {ok:false,error:'רמת התרגיל חייבת להיות מספר שלם בין 1 ל־5.'};
    const r = await openUnit({ unit, mode: 'guided' }); if (!r.ok) return r;
    const L = Math.max(1, Math.min(5, level | 0 || 1));
    for (let i = 0; i < 30 && !(live.practice && live.practice.root.isConnected && live.practice.unit === unit); i++) await new Promise(res => setTimeout(res, 50));
    if (!live.practice || live.practice.unit !== unit) return { ok: false, error: 'דף התרגול לא נטען' };
    live.practice.set(L, live.practice.seed + 1);
    return Object.assign({ ok: true }, exercise());
  }

  const RO = { readOnlyHint: true }, NO_INPUT = { type: 'object', properties: {} };
  const TIERS = {
    view: [
      { name:'lab_get_proof',title:'מצב ההוכחה',description:'Returns the proof statement, mode and current stage. Student drafts, reasons, selected steps and feedback are returned only with the personal sharing permission. Does not grade free prose.',inputSchema:NO_INPUT,annotations:RO,execute:()=>{const p=fresh('proof');return p?p.snapshot(allowed('personal')):{proof:null,note:'אין פיילוט הוכחה מוצג.'};} },
      { name: 'lab_get_context', title: 'מיקום במעבדה', description: 'Returns where the student is in the Hebrew linear algebra lab: current unit, mode (learn/guided/solve/free), learn section, whether an exercise or the Gauss board is on screen, and the list of units with their learn sections. Call this first.', inputSchema: NO_INPUT, annotations: RO, execute: context },
      { name: 'lab_get_exercise', title: 'התרגיל הנוכחי', description: 'Returns the practice exercise currently on screen: unit, level 1-5, answer kind, the prompt in LaTeX (Hebrew text), how many hints the student already opened, number of checks, solved flag, and whether the full solution is open. It does not include the answer key or what the student typed.', inputSchema: NO_INPUT, annotations: RO, execute: exercise },
      { name: 'lab_get_board', title: 'לוח הדירוג', description: 'Returns the Gauss elimination board on screen: original and current matrix (rows of strings, last column is the right-hand side when augmented), parameter and assumptions, the row-operation history with undone steps marked, case branches, and pivot analysis.', inputSchema: NO_INPUT, annotations: RO, execute: board },
      { name: 'lab_get_hint', title: 'רמז לשלב הנוכחי', description: 'Returns a hint for the current step without showing it on screen. For the Gauss board: level 1 names the column to work on, level 2 gives the next row operation and why. For an exercise: returns the next hint after those the student already opened (or hint number = level if higher). Prefer level 1 and let the student try.', inputSchema: { type: 'object', properties: { level: { type: 'integer', minimum: 1, maximum: 5, description: '1 = gentle, higher = more explicit' } } }, annotations: RO, execute: hint },
    ],
    personal: [
      { name: 'lab_get_my_answers', title: 'התשובות והטעויות שלי', description: 'Returns what the student typed in the current exercise (not yet checked or checked) and the last 25 entries of the mistakes notebook with the automatic diagnosis and feedback. Data stays in this browser; shared only because the student enabled it.', inputSchema: NO_INPUT, annotations: RO, execute: answers },
      { name: 'lab_get_progress', title: 'התקדמות במעבדה', description: 'Returns per-unit activity counts from this browser (checks, correct checks, hints, full solutions opened, last activity) and the last place visited. Activity counts are not a mastery assessment.', inputSchema: NO_INPUT, annotations: RO, execute: progress },
    ],
    control: [
      { name: 'lab_open_unit', title: 'מעבר ליחידה', description: 'Navigates the lab to a unit and mode so tutor and student look at the same screen. Use unit ids from lab_get_context. Does not delete anything.', inputSchema: { type: 'object', required: ['unit'], properties: { unit: { type: 'string' }, mode: { type: 'string', enum: MODES }, section: { type: 'integer', minimum: 0, description: 'learn section index (learn mode only)' } } }, execute: openUnit },
      { name: 'lab_new_exercise', title: 'תרגיל חדש', description: 'Opens guided practice in a unit and generates a new exercise at the given level (1 recognition, 2 direct computation, 3 trap, 4 free variables or fractions, 5 synthesis). Returns the new exercise like lab_get_exercise.', inputSchema: { type: 'object', required: ['unit', 'level'], properties: { unit: { type: 'string' }, level: { type: 'integer', minimum: 1, maximum: 5 } } }, execute: newExercise },
    ],
  };

  const mc = () => (UI.testMode && window.LabMCPTestContext) || document.modelContext || navigator.modelContext;
  const ctl = {};
  const KEY = 'lalab.webmcp.';
  const allowed = t => t === 'view' || sessionStorage.getItem(KEY + t) === '1';
  let queue = Promise.resolve();
  const sync = () => (queue = queue.then(doSync, doSync));   // רישום אחד בכל פעם: בלי כפילויות
  async function doSync() {
    const m = mc(); if (!m || !m.registerTool) return;
    for (const t of Object.keys(TIERS)) {
      if (allowed(t) && !ctl[t]) {
        ctl[t] = new AbortController();
        for (const tool of TIERS[t]) {
          const run = tool.execute;
          const signal = ctl[t].signal;
          try { await m.registerTool(Object.assign({}, tool, { execute: async (input = {}) => {
            if(signal.aborted || !allowed(t)) return json({error:'ההרשאה לכלי בוטלה.',denied:true});
            try {
              const result=await run(input || {}), p=fresh('proof'), b=fresh('board');
              return json(Object.assign({},result,{snapshot:{taskId:p?.taskId || (b?.taskId?b.taskId():null) || location.hash,revision:UI.revision||0,documentId,stateVersion:`${documentId}:${UI.revision||0}`,capturedAt:new Date().toISOString(),url:location.href}}));
            } catch (e) { return json({ error: String(e && e.message || e) }); }
          } }), { signal }); }
          catch (e) { console.warn('WebMCP', tool.name, e); }
        }
      } else if (!allowed(t) && ctl[t]) { ctl[t].abort(); delete ctl[t]; }
    }
    paint();
  }

  /* מתג הסכמה בכותרת. מופיע רק כשסוכן מחובר לדף */
  let btn = null, panel = null;
  function paint() {
    const n = Object.keys(ctl).reduce((s, t) => s + TIERS[t].length, 0);
    if (btn) btn.textContent = `מורה AI · ${n} כלים`;
  }
  function ui() {
    if (btn || !mc()) return;
    const top = document.querySelector('header.top'); if (!top) return;
    const box = (t, label) => h('label', { class: 'row', style: { margin: 0 } }, h('input', { type: 'checkbox', checked: allowed(t) ? true : null, onchange(e) { sessionStorage.setItem(KEY + t, e.target.checked ? '1' : '0'); sync(); } }), label);
    panel = h('div', { class: 'card tight', id: 'aiPanel', hidden: true, style: { position: 'absolute', insetInlineEnd: '8px', top: '100%', zIndex: 20, maxWidth: '26em' } },
      h('b', {}, 'חיבור למורה AI (WebMCP)'),
      h('p', { class: 'note' }, 'מורה מחובר יכול לבקש תמונת מצב של המשימה; אין צפייה רציפה. טיוטות, תשובות ופעילות משותפות רק לאחר הסכמה, עד לביטולה או לסגירת הלשונית. במצב מבחן אין רמזים.'),
      box('personal', 'לשתף את התשובות שהזנתי, מחברת הטעויות וההתקדמות'),
      box('control', 'לאפשר למורה לעבור בין יחידות וליצור תרגילים'));
    btn = h('button', { class: 'btn', type: 'button', id: 'aiBtn', 'aria-expanded': 'false', 'aria-controls': 'aiPanel', onclick() { panel.hidden = !panel.hidden; btn.setAttribute('aria-expanded', String(!panel.hidden)); } });
    top.style.position = top.style.position || 'relative';
    top.append(btn, panel);
    paint();
  }
  function init() { if (mc()) { ui(); sync(); } }
  init();
  // ChatGPT מוסיף את ה־API רק כשהסוכן מתחבר: בודקים שוב לזמן קצר
  let tries = 0; const poll = setInterval(() => { if (mc() || ++tries > 30) { clearInterval(poll); init(); } }, 1000);
  window.LabMCP = { TIERS, sync, context, exercise, board, hint, answers, progress };
})();
