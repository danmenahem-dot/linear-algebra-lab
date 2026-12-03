/* רכיבי ממשק משותפים: DOM, נוסחאות (KaTeX), מטריצות צבועות, רמזים, אחסון מקומי ויומן טעויות. */
(function () {
  'use strict';
  const LA = window.LA;
  const SVGNS = 'http://www.w3.org/2000/svg';
  // append/prepend מדלגים על null/false/undefined (בדפדפן הם היו נכתבים כטקסט "null"), ומשטחים מערכים
  for (const fn of ['append', 'prepend']) {
    const orig = Element.prototype[fn];
    Element.prototype[fn] = function (...kids) { return orig.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
  }
  const testMode = /[?&]test=1/.test(location.search);

  function build(node, props, kids) {
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'html') node.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) {
      if (c == null || c === false) continue;
      node.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return node;
  }
  const h = (tag, props, ...kids) => build(document.createElement(tag), props, kids);
  const s = (tag, props, ...kids) => build(document.createElementNS(SVGNS, tag), props, kids);

  /* ---------- נוסחאות ---------- */
  const KOPT = { throwOnError: false, strict: 'ignore', trust: c => c.command === '\\htmlClass' };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function tex(t, display) {
    if (!window.katex) return `<span class="ltr">${esc(t)}</span>`;
    const out = window.katex.renderToString(t, Object.assign({ displayMode: !!display }, KOPT));
    return display ? out : `<span class="ltr">${out}</span>`;   // נוסחה בתוך טקסט עברי: בידוד כיוון
  }
  // טקסט עברי עם נוסחאות \( \) ו־\[ \]
  function rich(str) {
    return String(str).replace(/\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g, (m, d, i) => d != null ? `<div class="eq">${tex(d, true)}</div>` : `<span class="ltr">${tex(i)}</span>`);
  }
  // כמו rich, אבל הטקסט שמחוץ לנוסחאות עובר escape (להודעות שמכילות קלט משתמש)
  function safe(str) {
    const re = /\\\(([\s\S]+?)\\\)/g; let out = '', last = 0, m;
    while ((m = re.exec(str))) { out += esc(str.slice(last, m.index)) + `<span class="ltr">${tex(m[1])}</span>`; last = re.lastIndex; }
    return out + esc(str.slice(last));
  }
  const R = html => h('div', { html: rich(html) });
  const M = (t, display = true) => h(display ? 'div' : 'span', { class: display ? 'eq' : 'ltr', html: tex(t, display) });

  /* ---------- מטריצה צבועה ---------- */
  const wrap = (cls, t) => (cls ? `\\htmlClass{${cls}}{${t}}` : t);
  function entryTex(e, v) { return e.tex(v); }
  // opts: {analysis, changed:[rows], hl:{"r,c":cls}}
  function matrixTex(st, opts = {}) {
    const v = st.param || 'k', nv = LA.nVars(st), nc = st.rows[0].length;
    const an = opts.analysis === undefined ? LA.analyze(st) : opts.analysis;
    const piv = new Set(an && an.isREF ? an.pivots.map(p => `${p.r},${p.c}`) : []);
    const unsure = new Set(an ? an.uncertain.map(p => `${p.r},${p.c}`) : []);
    const contra = new Set(an && an.isREF ? an.contra : []);
    const free = new Set(an && an.isREF && !an.uncertain.length ? an.free : []);
    const changed = new Set(opts.changed || []);
    const cols = st.aug ? `${'c'.repeat(nv)}|c` : 'c'.repeat(nc);
    const body = st.rows.map((row, r) => row.map((e, c) => {
      let cls = '';
      const key = `${r},${c}`;
      if (opts.hl && opts.hl[key]) cls = opts.hl[key];
      else if (contra.has(r) && c === nv) cls = 'c-bad';
      else if (unsure.has(key)) cls = 'c-par';
      else if (piv.has(key)) cls = 'c-piv';
      else if (e.hasParam()) cls = 'c-par';
      else if (st.aug && c === nv) cls = 'c-cst';
      else if (free.has(c) && !e.isZero()) cls = 'c-free';
      let t = entryTex(e, v);
      if (changed.has(r)) cls = (cls ? cls + ' ' : '') + 'c-chg';
      return wrap(cls, t);
    }).join(' & ')).join(' \\\\ ');
    return `\\left(\\begin{array}{${cols}} ${body} \\end{array}\\right)`;
  }
  function colVecTex(vec, v = 'k') { return `\\begin{pmatrix} ${vec.map(e => e.tex(v)).join(' \\\\ ')} \\end{pmatrix}`; }
  const varTex = (j, cls) => wrap(cls, `x_{${j + 1}}`);

  /* פתרון כללי לפי העדפת הכתיב: x = (…) = t(…) + s(…) + (…) */
  function solutionTex(sol, v = 'k') {
    if (!sol || sol.type === 'none') return '';
    const n = sol.part.length;
    const x = `\\begin{pmatrix} ${Array.from({ length: n }, (_, j) => varTex(j, sol.dirs.some(d => d.col === j) ? 'c-free' : '')).join(' \\\\ ')} \\end{pmatrix}`;
    if (sol.type === 'unique') return `${x} = ${colVecTex(sol.part, v)}`;
    const combined = sol.part.map((p, j) => {
      let terms = sol.dirs.map(d => ({ c: d.vec[j], n: d.name })).filter(o => !o.c.isZero());
      let out = '';
      terms.forEach((o, k) => {
        const neg = o.c.isConst() && o.c.constVal().sign() < 0;
        const a = neg ? o.c.neg() : o.c;
        const coef = a.isOne() ? '' : a.isConst() ? a.tex(v) : `\\left(${a.tex(v)}\\right)`;
        out += (k ? (neg ? ' - ' : ' + ') : (neg ? '-' : '')) + coef + wrap('c-free', o.n);
      });
      if (!p.isZero() || !out) {
        const neg = p.isConst() && p.constVal().sign() < 0;
        out += out ? (neg ? ` - ${p.neg().tex(v)}` : ` + ${p.tex(v)}`) : p.tex(v);
      }
      return out;
    });
    const parts = sol.dirs.map(d => `${wrap('c-free', d.name)}${colVecTex(d.vec, v)}`);
    const partIsZero = sol.part.every(e => e.isZero());
    const decomposed = parts.join(' + ') + (partIsZero ? '' : ` + ${colVecTex(sol.part, v)}`);
    return `${x} = \\begin{pmatrix} ${combined.join(' \\\\ ')} \\end{pmatrix} = ${decomposed}`;
  }
  const freeRange = sol => sol && sol.dirs.length ? `${sol.dirs.map(d => wrap('c-free', d.name)).join(',\\ ')} \\in \\mathbb{R}` : '';

  /* ---------- רמזים ---------- */
  function hintLadder(hints, opts = {}) {
    let n = 0;
    const list = h('ol', { class: 'hints' });
    const btn = h('button', { type: 'button', class: 'btn', onclick() { if (n < hints.length) { const hnt = hints[n]; list.append(h('li', { html: rich(typeof hnt === 'function' ? hnt() : hnt) })); n++; sync(); opts.onLevel && opts.onLevel(n); } } });
    function sync() { btn.disabled = n >= hints.length; btn.textContent = n >= hints.length ? 'אין עוד רמזים' : `רמז ${n + 1} מתוך ${hints.length}`; }
    sync();
    return { el: h('div', {}, btn, list), get level() { return n; } };
  }
  function feedback() {
    const el = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    return { el, ok(t) { el.className = 'feedback ok'; el.innerHTML = rich(t); }, no(t) { el.className = 'feedback no'; el.innerHTML = rich(t); }, info(t) { el.className = 'feedback info'; el.innerHTML = rich(t); }, err(t) { el.className = 'feedback no'; el.innerHTML = safe(t); }, clear() { el.className = 'feedback'; el.innerHTML = ''; } };
  }
  function legend() {
    return h('div', { class: 'legend', 'aria-label': 'מקרא צבעים' },
      h('span', { class: 'c-piv' }, 'ציר / משתנה מוביל'), h('span', { class: 'c-free' }, 'משתנה חופשי'), h('span', { class: 'c-par' }, 'פרמטר'), h('span', { class: 'c-cst' }, 'קבועים (אגף ימין)'), h('span', { class: 'c-bad' }, 'סתירה / טעות'));
  }

  /* ---------- אחסון מקומי בלבד ---------- */
  const PFX = 'lalab.';
  const store = {
    get(k, d) { if (testMode) return d; try { const v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { if (testMode) return true; try { localStorage.setItem(PFX + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };
  function logMistake(entry) {
    const arr = store.get('mistakes', []);
    arr.push(Object.assign({ t: new Date().toISOString() }, entry));
    store.set('mistakes', arr.slice(-300));
  }
  function logAttempt(entry) {
    const arr = store.get('log', []);
    arr.push(Object.assign({ t: new Date().toISOString() }, entry));
    store.set('log', arr.slice(-800));
  }

  /* שדה ביטוי עם תצוגה מקדימה */
  function exprInput(opts = {}) {
    const inp = h('input', { class: 'inp math', type: 'text', inputmode: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: opts.placeholder || '', 'aria-label': opts.label || 'ביטוי', style: opts.width ? { width: opts.width } : null });
    return inp;
  }
  function parseVector(text, n) {
    const parts = String(text).replace(/[()[\]{}]/g, '').split(/[,;]/).map(x => x.trim()).filter(x => x !== '');
    if (parts.length !== n) throw new Error(`צריך ${n} רכיבים מופרדים בפסיקים, והוזנו ${parts.length}`);
    return parts.map(p => { const v = LA.parseExpr(p).value; if (!v.isConst()) throw new Error('בווקטור מותרים מספרים בלבד'); return v.constVal(); });
  }

  const live = {};   // מה שמוצג עכשיו (תרגיל, לוח), לקריאה בלבד עבור כלי WebMCP
  window.UI = { live, h, s, tex, rich, safe, R, M, matrixTex, colVecTex, solutionTex, freeRange, varTex, wrap, hintLadder, feedback, legend, store, logMistake, logAttempt, exprInput, parseVector, testMode, esc };
})();
