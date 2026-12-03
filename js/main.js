/* ניווט: מסך בית, יחידה עם חמשת מצבי הלימוד, מעבדת הוכחות, סימולציית מבחן, מחברת טעויות. */
(function () {
  'use strict';
  const { h, rich, store } = window.UI;
  const { UNITS, ROADMAP } = window.Units;
  const app = document.getElementById('app'), crumbs = document.getElementById('crumbs');
  const MODES = [['learn', 'לימוד מלא'], ['guided', 'תרגול מודרך'], ['solve', 'פתרון מלא'], ['exam', 'סימולציית מבחן'], ['free', 'מעבדה חופשית']];

  function home() {
    crumbs.textContent = '';
    const last = store.get('last', null);
    app.append(
      h('h1', {}, 'מעבדת אלגברה ליניארית 1'),
      last && last.hash && last.hash !== '#/' ? h('div', { class: 'card tight' }, 'המשך מהמקום האחרון בדפדפן הזה: ', h('a', { href: last.hash }, last.title || last.hash)) : null,
      h('p', {}, 'מורה פרטי חזותי לקורס: בונים כל רעיון מהבסיס, מנסים לבד, ומקבלים משוב מנומק. החשבון מדויק: שברים אמיתיים, פרמטרים בכתיב סימבולי ופיצול מקרים לפני כל חלוקה שעלולה להיות באפס.'),
      h('div', { class: 'row' },
        h('a', { class: 'btn primary', href: '#/gauss/free' }, 'לוח הדירוג'),
        h('a', { class: 'btn', href: '#/proofs' }, 'מעבדת הוכחות'),
        h('a', { class: 'btn', href: '#/exam' }, 'סימולציית מבחן'),
        h('a', { class: 'btn', href: '#/mistakes' }, 'מחברת טעויות')),
      h('h2', {}, 'מודולים פעילים'),
      h('div', { class: 'grid-units' }, UNITS.map((u, i) => h('a', { class: 'ucard', href: `#/${u.id}/learn` },
        h('span', { class: 'pill ready' }, 'פעיל'), h('div', { class: 'tag' }, `מודול ${i + 1} · סילבוס ${u.syl}`), h('h3', {}, u.title), h('p', { class: 'note' }, u.blurb)))),
      h('h2', {}, 'מפת הקורס: המשך לפי הסילבוס'),
      h('p', { class: 'note' }, 'הסדר לפי הסילבוס (תשפ״ו): מכפלה סקלרית מופיעה שם בסעיף 8, יחד עם מרחב וקטורי, ולכן היא באה לפני פרישה. מודול בבנייה אינו תוכן שנלמד, וקיום מודול אינו אומר שהחומר נשלט.'),
      h('div', { class: 'grid-units' }, ROADMAP.map((u, i) => h('div', { class: 'ucard soon' }, h('span', { class: 'pill' }, 'בבנייה'), h('div', { class: 'tag' }, `מודול ${UNITS.length + i + 1} · סילבוס ${u.syl}`), h('h3', {}, u.title)))),
      h('div', { class: 'card' }, h('h3', { style: { marginTop: 0 } }, 'איך עובדים כאן'),
        h('div', { html: rich('<b>לימוד מלא:</b> מוטיבציה, הגדרות, אינטואיציה, משפטים, ודוגמאות שבהן מנבאים כל צעד לפני שהוא נחשף. <b>תרגול מודרך:</b> שאלה אחת בכל פעם, חמש רמות ורמזים מדורגים. הפתרון נפתח רק אחרי ניסיון. <b>פתרון מלא:</b> מזינים מערכת ומקבלים את כל הדרך ונוסח למבחן. <b>סימולציית מבחן:</b> שעון, בלי רמזים. <b>מעבדה חופשית:</b> לוח הדירוג וההדמיות.<br>צבעים קבועים: <span class="c-piv">ציר / מוביל</span> · <span class="c-free">חופשי</span> · <span class="c-par">פרמטר</span> · <span class="c-cst">קבועים</span> · <span class="c-bad">סתירה / טעות</span>.') })));
  }

  function unitView(u, mode, arg) {
    crumbs.textContent = u.title;
    const cur = MODES.some(m => m[0] === mode) ? mode : 'learn';
    app.append(h('h1', {}, u.title), h('nav', { class: 'modes', 'aria-label': 'מצבי לימוד' }, MODES.map(([id, t]) => h('a', { href: `#/${u.id}/${id}`, 'aria-current': cur === id ? 'page' : null }, t))));
    const body = h('div', {});
    app.append(body);
    if (cur === 'learn') {
      const idx = Math.max(0, Math.min(u.learn.length - 1, parseInt(arg || '0', 10) || 0));
      body.append(h('div', { class: 'tabs', role: 'tablist' }, u.learn.map(([t], i) => h('button', { type: 'button', 'aria-current': i === idx ? 'true' : null, onclick() { location.hash = `#/${u.id}/learn/${i}`; } }, `${i + 1}. ${t}`))));
      body.append(h('h2', {}, u.learn[idx][0]), u.learn[idx][1]());
      body.append(h('div', { class: 'row', style: { marginTop: '18px' } },
        idx > 0 ? h('a', { class: 'btn', href: `#/${u.id}/learn/${idx - 1}` }, 'הקודם') : null,
        idx < u.learn.length - 1 ? h('a', { class: 'btn primary', href: `#/${u.id}/learn/${idx + 1}` }, 'הבא') : h('a', { class: 'btn primary', href: `#/${u.id}/guided` }, 'לתרגול מודרך')));
      track(`${u.title}: ${u.learn[idx][0]}`);
    } else if (cur === 'guided') {
      body.append(window.Practice.practicePanel(u.id));
      const proofs = window.Proofs.PROOFS.filter(p => p.unit === u.id);
      if (proofs.length) body.append(h('h3', {}, 'הוכחות ביחידה'), h('div', { class: 'row' }, proofs.map(p => h('a', { class: 'btn', href: `#/proofs/${p.id}`, html: rich(p.title) }))));
      track(`${u.title}: תרגול`);
    } else if (cur === 'solve') {
      body.append(u.solve ? u.solve() : window.Units.solveMode(u.id === 'param' ? 'k 1 1 | 1\n1 k 1 | k\n1 1 k | k^2' : u.id === 'homog' ? '1 2 0 -1\n2 4 1 1\n-1 -2 1 4' : undefined));
      track(`${u.title}: פתרון מלא`);
    } else if (cur === 'exam') {
      body.append(h('div', { class: 'card', html: rich('סימולציית המבחן משותפת לכל המודולים. <a href="#/exam">פתיחת הסימולציה</a>.') }));
    } else {
      body.append(u.free());
      track(`${u.title}: מעבדה חופשית`);
    }
  }
  function track(title) { store.set('last', { hash: location.hash, title }); }

  function route() {
    const [, id, a, b] = location.hash.split('/');
    UI.revision=(UI.revision || 0)+1; app.innerHTML = '';
    window.scrollTo(0, 0);
    if (id === 'proofs') {
      crumbs.textContent = 'מעבדת הוכחות';
      const p = window.Proofs.PROOFS.find(x => x.id === a);
      if (p) { if(p.id==='diff' && window.ProofStudio) window.ProofStudio.view(app,b || 'learn'); else window.Proofs.proofView(p, app); track(`הוכחה: ${p.title.replace(/\\\(|\\\)/g, '')}`); } else window.Proofs.proofsHome(app);
      return;
    }
    if (id === 'exam') { crumbs.textContent = 'סימולציית מבחן'; return window.Practice.examView(app); }
    if (id === 'mistakes') { crumbs.textContent = 'מחברת טעויות'; return window.Practice.mistakesView(app); }
    const u = UNITS.find(x => x.id === id);
    if (!u) return home();
    unitView(u, a, b);
  }
  window.addEventListener('hashchange', route);

  let fs = parseInt(store.get('fs', 19), 10);
  const setFs = v => { fs = Math.max(15, Math.min(26, v)); document.documentElement.style.setProperty('--fs', fs + 'px'); store.set('fs', fs); };
  document.getElementById('fontUp').onclick = () => setFs(fs + 2);
  document.getElementById('fontDown').onclick = () => setFs(fs - 2);
  let theme = store.get('theme', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  const applyTheme = t => { document.documentElement.setAttribute('data-theme', t); };
  applyTheme(theme);
  document.getElementById('themeBtn').onclick = () => { theme = theme === 'light' ? 'dark' : 'light'; applyTheme(theme); store.set('theme', theme); route(); };
  setFs(fs);
  route();
})();
