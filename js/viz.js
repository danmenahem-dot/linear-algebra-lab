/* הדמיות: ישרים במישור (תמונת שורות), וקטורי עמודות נגררים (תמונת עמודות) ומישורים במרחב.
   החישוב הגאומטרי מתבסס על פתרון מדויק מהמנוע; ההצגה בלבד מספרית. */
(function () {
  'use strict';
  const { h, s, tex, M } = window.UI;
  const LA = window.LA;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const EQ_COLORS = ['#4aa3ff', '#ffb02e', '#ff6fa8', '#38d0c0', '#b0b8c8'];
  const fmt = x => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(2));
  const tup = arr => '\u2066(' + arr.join(', ') + ')\u2069';   // בידוד LTR לזוגות ושלשות בתוך טקסט עברי

  /* פתרון מספרי מדויק של מערכת מספרית (מערך Q) לצורך הציור */
  function exactSolve(rowsQ, aug = true) {
    const st = LA.makeState(rowsQ, { aug });
    const res = LA.run(st, { jordan: true });
    return LA.solution(res.final);
  }
  const num = v => v.map(e => e.constVal().toNumber());

  /* ---------- ישרים במישור ---------- */
  function lines2d(opts = {}) {
    const L = opts.range || 6, W = 380, H = 380;
    const X = x => W / 2 + x / L * (W / 2 - 14), Y = y => H / 2 - y / L * (H / 2 - 14);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img', 'aria-label': 'ישרי המערכת במישור' });
    const cap = h('div', { class: 'note' });
    function axes() {
      for (let k = -L; k <= L; k++) {
        svg.append(s('line', { x1: X(k), x2: X(k), y1: Y(-L), y2: Y(L), stroke: css('--grid'), 'stroke-width': k ? 1 : 0 }));
        svg.append(s('line', { x1: X(-L), x2: X(L), y1: Y(k), y2: Y(k), stroke: css('--grid'), 'stroke-width': k ? 1 : 0 }));
      }
      svg.append(s('line', { x1: X(-L), x2: X(L), y1: Y(0), y2: Y(0), stroke: css('--dim'), 'stroke-width': 1.5 }));
      svg.append(s('line', { x1: X(0), x2: X(0), y1: Y(-L), y2: Y(L), stroke: css('--dim'), 'stroke-width': 1.5 }));
      svg.append(s('text', { x: X(L) - 6, y: Y(0) - 6, 'text-anchor': 'end', 'font-size': 13 }, 'x₁'));
      svg.append(s('text', { x: X(0) + 6, y: Y(L) + 14, 'font-size': 13 }, 'x₂'));
    }
    function seg(a, b, c) {
      if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) return null;
      if (Math.abs(b) >= Math.abs(a)) return [[-L, (c + a * L) / b], [L, (c - a * L) / b]];
      return [[(c + b * L) / a, -L], [(c - b * L) / a, L]];
    }
    function update(rows, o = {}) {
      svg.innerHTML = ''; axes();
      const notes = [];
      const drawRows = (rs, ghost) => rs.forEach((r, i) => {
        const [a, b, c] = r.map(e => (typeof e === 'number' ? e : e.toNumber()));
        const sg = seg(a, b, c);
        if (!sg) { if (!ghost) notes.push(Math.abs(c) < 1e-12 ? `שורה ${i + 1}: 0=0, אינה מגבילה` : `שורה ${i + 1}: 0=${fmt(c)}, סתירה`); return; }
        svg.append(s('line', { x1: X(sg[0][0]), y1: Y(sg[0][1]), x2: X(sg[1][0]), y2: Y(sg[1][1]), stroke: EQ_COLORS[i % 5], 'stroke-width': ghost ? 1.5 : 3, 'stroke-dasharray': ghost ? '5 5' : null, opacity: ghost ? 0.55 : 1 }));
        if (!ghost) { const t = 0.12 + 0.1 * i; svg.append(s('text', { x: X(sg[0][0] + (sg[1][0] - sg[0][0]) * t) + 4, y: Y(sg[0][1] + (sg[1][1] - sg[0][1]) * t) - 6, fill: EQ_COLORS[i % 5], 'font-size': 13, 'font-weight': 700 }, `R${i + 1}`)); }
      });
      if (o.ghost) drawRows(o.ghost, true);
      drawRows(rows, false);
      const sol = o.sol;
      if (sol && sol.type === 'unique') {
        const [x, y] = num(sol.part);
        svg.append(s('circle', { cx: X(x), cy: Y(y), r: 7, fill: css('--piv'), stroke: css('--svgbg'), 'stroke-width': 2 }));
        notes.unshift(`נקודת החיתוך: ${tup([fmt(x), fmt(y)])} — פתרון יחיד${Math.abs(x) > L || Math.abs(y) > L ? ' (מחוץ לחלון המוצג)' : ''}`);
      } else if (sol && sol.type === 'infinite' && sol.dirs.length === 1) {
        const p = num(sol.part), d = num(sol.dirs[0].vec);
        const sg = seg(-d[1], d[0], -d[1] * p[0] + d[0] * p[1]);
        if (sg) svg.append(s('line', { x1: X(sg[0][0]), y1: Y(sg[0][1]), x2: X(sg[1][0]), y2: Y(sg[1][1]), stroke: css('--piv'), 'stroke-width': 7, opacity: 0.35 }));
        // הישר p + td חותך את הריבוע [-L,L]² אם קטעי הפרמטר t של שני הצירים נחתכים
        let t0 = -Infinity, t1 = Infinity;
        for (let i = 0; i < 2; i++) {
          if (Math.abs(d[i]) < 1e-12) { if (Math.abs(p[i]) > L) t0 = Infinity; continue; }
          const a = (-L - p[i]) / d[i], b = (L - p[i]) / d[i];
          t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
        }
        const inView = t0 <= t1;
        notes.unshift(`הישרים מתלכדים: כל נקודה על הישר היא פתרון (אינסוף פתרונות)${inView ? '' : ' — הישר מחוץ לחלון המוצג'}`);
      } else if (sol && sol.type === 'infinite') notes.unshift('כל המישור הוא פתרון');
      else if (sol && sol.type === 'none') notes.unshift('אין נקודה משותפת לכל הישרים — אין פתרון');
      cap.textContent = notes.join(' · ');
      if (o.ghost) cap.textContent += ' · קווים מקווקווים: המערכת המקורית';
    }
    return { el: h('div', {}, svg, cap), update };
  }

  /* ---------- תמונת עמודות: x₁a₁ + x₂a₂ = b עם גרירה ---------- */
  function columnPicture(onChange) {
    const L = 6, W = 380, H = 380;
    const X = x => W / 2 + x / L * (W / 2 - 14), Y = y => H / 2 - y / L * (H / 2 - 14);
    const iX = px => (px - W / 2) / (W / 2 - 14) * L, iY = py => -(py - H / 2) / (H / 2 - 14) * L;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img', 'aria-label': 'וקטורי העמודות ווקטור אגף ימין, ניתנים לגרירה' });
    const read = h('div', {});
    const V = { a1: [2, 1], a2: [-1, 2], b: [3, 4] };
    let drag = null;
    const snap = x => Math.round(x * 2) / 2;
    function arrow(p0, p1, color, w, dash) {
      const g = s('g', {});
      g.append(s('line', { x1: X(p0[0]), y1: Y(p0[1]), x2: X(p1[0]), y2: Y(p1[1]), stroke: color, 'stroke-width': w, 'stroke-dasharray': dash || null, 'stroke-linecap': 'round' }));
      const dx = X(p1[0]) - X(p0[0]), dy = Y(p1[1]) - Y(p0[1]), len = Math.hypot(dx, dy);
      if (len > 8) {
        const ux = dx / len, uy = dy / len, hx = X(p1[0]), hy = Y(p1[1]);
        g.append(s('path', { d: `M${hx},${hy} L${hx - 11 * ux + 5 * uy},${hy - 11 * uy - 5 * ux} L${hx - 11 * ux - 5 * uy},${hy - 11 * uy + 5 * ux}Z`, fill: color }));
      }
      return g;
    }
    function draw() {
      svg.innerHTML = '';
      for (let k = -L; k <= L; k++) {
        svg.append(s('line', { x1: X(k), x2: X(k), y1: Y(-L), y2: Y(L), stroke: css('--grid') }));
        svg.append(s('line', { x1: X(-L), x2: X(L), y1: Y(k), y2: Y(k), stroke: css('--grid') }));
      }
      svg.append(s('line', { x1: X(-L), x2: X(L), y1: Y(0), y2: Y(0), stroke: css('--dim') }), s('line', { x1: X(0), x2: X(0), y1: Y(-L), y2: Y(L), stroke: css('--dim') }));
      const Qm = [[V.a1[0], V.a2[0], V.b[0]], [V.a1[1], V.a2[1], V.b[1]]].map(r => r.map(x => LA.Q.parse(String(x))));
      const sol = exactSolve(Qm);
      const det = V.a1[0] * V.a2[1] - V.a1[1] * V.a2[0];
      if (Math.abs(det) < 1e-12) {
        const d = Math.hypot(...V.a1) > 1e-9 ? V.a1 : V.a2;
        if (Math.hypot(...d) > 1e-9) { const k = 2 * L / Math.hypot(...d); svg.append(s('line', { x1: X(-d[0] * k), y1: Y(-d[1] * k), x2: X(d[0] * k), y2: Y(d[1] * k), stroke: css('--free'), 'stroke-width': 2, 'stroke-dasharray': '7 5' })); }
      }
      if (sol && sol.type !== 'none') {
        const [x1, x2] = num(sol.part);
        const p1 = [x1 * V.a1[0], x1 * V.a1[1]];
        svg.append(arrow([0, 0], p1, css('--piv'), 2.5, '6 4'), arrow(p1, [p1[0] + x2 * V.a2[0], p1[1] + x2 * V.a2[1]], css('--piv'), 2.5, '6 4'));
      }
      svg.append(arrow([0, 0], V.a1, EQ_COLORS[0], 4), arrow([0, 0], V.a2, EQ_COLORS[1], 4), arrow([0, 0], V.b, css('--cst'), 4));
      for (const [k, p, c, lab] of [['a1', V.a1, EQ_COLORS[0], 'a₁'], ['a2', V.a2, EQ_COLORS[1], 'a₂'], ['b', V.b, css('--cst'), 'b']]) {
        svg.append(s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 11, fill: c, 'fill-opacity': 0.25, stroke: c, 'stroke-width': 2, style: 'cursor:grab', 'data-k': k, tabindex: 0, role: 'slider', 'aria-label': `גרירת ${lab}` }));
        svg.append(s('text', { x: X(p[0]) + 12, y: Y(p[1]) - 10, fill: c, 'font-weight': 700, 'font-size': 14 }, lab));
      }
      const mt = `\\left(\\begin{array}{cc|c} ${V.a1[0]} & ${V.a2[0]} & ${V.b[0]} \\\\ ${V.a1[1]} & ${V.a2[1]} & ${V.b[1]} \\end{array}\\right)`;
      let msg;
      if (!sol || sol.type === 'none') msg = `<span class="c-bad">b אינו על הישר שפורשים a₁ ו־a₂: אין x₁, x₂ כאלה — אין פתרון.</span>`;
      else if (sol.type === 'unique') { const [x1, x2] = sol.part; msg = `${tex(`${x1.tex()}\\,a_1 ${x2.constVal().sign() < 0 ? '-' : '+'} ${x2.constVal().sign() < 0 ? x2.neg().tex() : x2.tex()}\\,a_2 = b`)} — העמודות אינן על ישר אחד, ולכן כל b מתקבל בדרך אחת בדיוק.`; }
      else msg = 'העמודות על ישר אחד ו־b עליו: יש אינסוף דרכים לצרף אותן (המסלול הירוק הוא אחת מהן).';
      read.innerHTML = '';
      read.append(M(mt), h('p', { html: msg }), h('p', { class: 'note', html: `${tex(`\\det = ${fmt(det)}`)} · גררו את קצות החצים (הצמדה לחצאים). חצים במקלדת: בחרו ידית והשתמשו בחיצים.` }));
      onChange && onChange(V, sol);
    }
    svg.addEventListener('pointerdown', e => { const k = e.target.getAttribute && e.target.getAttribute('data-k'); if (k) { drag = k; svg.setPointerCapture(e.pointerId); } });
    svg.addEventListener('pointermove', e => {
      if (!drag) return;
      const r = svg.getBoundingClientRect();
      const px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
      const nv = [Math.max(-L, Math.min(L, snap(iX(px)))), Math.max(-L, Math.min(L, snap(iY(py))))];
      if (nv[0] !== V[drag][0] || nv[1] !== V[drag][1]) { V[drag] = nv; draw(); }
    });
    svg.addEventListener('pointerup', () => { drag = null; });
    svg.addEventListener('keydown', e => {
      const k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
      const d = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] }[e.key]; if (!d) return;
      e.preventDefault(); V[k] = [Math.max(-L, Math.min(L, V[k][0] + d[0])), Math.max(-L, Math.min(L, V[k][1] + d[1]))]; draw();
      const el = svg.querySelector(`[data-k="${k}"]`); el && el.focus();
    });
    draw();
    return { el: h('div', { class: 'split' }, svg, read), set(a1, a2, b) { V.a1 = a1; V.a2 = a2; V.b = b; draw(); } };
  }

  /* ---------- מישורים במרחב ---------- */
  function planes3d(opts = {}) {
    const L = opts.range || 5, W = 520, H = 440;
    const cv = h('canvas', { class: 'viz', width: W * 2, height: H * 2, style: { aspectRatio: `${W}/${H}` }, role: 'img', tabindex: 0, 'aria-label': 'מישורי המערכת במרחב. גררו לסיבוב או השתמשו בחיצים' });
    const cap = h('div', { class: 'note' });
    let yaw = -0.7, pitch = 0.45, rows = [], sol = null, ghost = null, drag = null;
    const ctx = cv.getContext('2d');
    const S = 0.82 * Math.min(W, H) / (2 * L * 1.5);
    function proj(p) {
      const [x, y, z] = p;
      const xr = Math.cos(yaw) * x - Math.sin(yaw) * y, yr = Math.sin(yaw) * x + Math.cos(yaw) * y;
      const sy = Math.cos(pitch) * z - Math.sin(pitch) * yr, depth = Math.sin(pitch) * z + Math.cos(pitch) * yr;
      return [W / 2 + xr * S, H / 2 - sy * S, depth];
    }
    const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const corners = []; for (const x of [-L, L]) for (const y of [-L, L]) for (const z of [-L, L]) corners.push([x, y, z]);
    const edges = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const d = sub(corners[i], corners[j]); if (d.filter(v => v !== 0).length === 1) edges.push([corners[i], corners[j]]); }
    function planePoly(n, d) {
      const pts = [];
      for (const [p, q] of edges) {
        const fp = dot(n, p) - d, fq = dot(n, q) - d;
        if (fp === 0) pts.push(p);
        if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); pts.push(p.map((v, i) => v + t * (q[i] - v))); }
      }
      const uniq = []; for (const p of pts) if (!uniq.some(u => Math.hypot(...sub(u, p)) < 1e-6)) uniq.push(p);
      if (uniq.length < 3) return null;
      const c = uniq.reduce((a, p) => a.map((v, i) => v + p[i] / uniq.length), [0, 0, 0]);
      let u = cross(n, [1, 0, 0]); if (Math.hypot(...u) < 1e-6) u = cross(n, [0, 1, 0]);
      const w = cross(n, u);
      return uniq.sort((a, b) => Math.atan2(dot(sub(a, c), w), dot(sub(a, c), u)) - Math.atan2(dot(sub(b, c), w), dot(sub(b, c), u)));
    }
    function clipLine(p, dvec) {
      let t0 = -1e9, t1 = 1e9;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(dvec[i]) < 1e-12) { if (p[i] < -L || p[i] > L) return null; continue; }
        let a = (-L - p[i]) / dvec[i], b = (L - p[i]) / dvec[i]; if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      }
      if (t0 > t1) return null;
      return [p.map((v, i) => v + t0 * dvec[i]), p.map((v, i) => v + t1 * dvec[i])];
    }
    const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
    function draw() {
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = css('--svgbg'); ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.strokeStyle = css('--grid');
      for (const [p, q] of edges) { const a = proj(p), b = proj(q); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      // צירים
      ctx.strokeStyle = css('--dim'); ctx.fillStyle = css('--dim'); ctx.font = '13px Segoe UI';
      [['x₁', [L, 0, 0]], ['x₂', [0, L, 0]], ['x₃', [0, 0, L]]].forEach(([lab, e]) => { const o = proj([0, 0, 0]), p = proj(e); ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.fillText(lab, p[0] + 4, p[1] - 4); });
      const items = [];
      const addPlanes = (rs, isGhost) => rs.forEach((r, i) => {
        const n = r.slice(0, 3), d = r[3];
        if (Math.hypot(...n) < 1e-12) return;
        const poly = planePoly(n, d); if (!poly) return;
        const pp = poly.map(proj);
        items.push({ depth: pp.reduce((a, p) => a + p[2], 0) / pp.length, draw() {
          ctx.beginPath(); pp.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
          if (!isGhost) { ctx.fillStyle = hexA(EQ_COLORS[i % 5], 0.22); ctx.fill(); }
          ctx.strokeStyle = hexA(EQ_COLORS[i % 5], isGhost ? 0.45 : 0.95); ctx.lineWidth = isGhost ? 1 : 1.6; ctx.setLineDash(isGhost ? [5, 5] : []); ctx.stroke(); ctx.setLineDash([]);
          if (!isGhost) { const c = pp.reduce((a, p) => [a[0] + p[0] / pp.length, a[1] + p[1] / pp.length], [0, 0]); ctx.fillStyle = EQ_COLORS[i % 5]; ctx.font = 'bold 14px Segoe UI'; ctx.fillText(`R${i + 1}`, c[0], c[1]); }
        } });
      });
      if (ghost) addPlanes(ghost, true);
      addPlanes(rows, false);
      // רחוק ראשון
      items.sort((a, b) => a.depth - b.depth).forEach(it => it.draw());
      // קווי חיתוך בין זוגות מישורים
      for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
        const n1 = rows[i].slice(0, 3), n2 = rows[j].slice(0, 3), dv = cross(n1, n2);
        if (Math.hypot(...dv) < 1e-9) continue;
        // נקודה על הישר: פתרון של n1·p=d1, n2·p=d2, dv·p=0
        const A = [n1, n2, dv], bb = [rows[i][3], rows[j][3], 0];
        const det = dot(A[0], cross(A[1], A[2])); if (Math.abs(det) < 1e-12) continue;
        const p = [0, 1, 2].map(k => { const Ak = A.map((r, m) => r.map((v, c) => (c === k ? bb[m] : v))); return dot(Ak[0], cross(Ak[1], Ak[2])) / det; });
        const seg = clipLine(p, dv); if (!seg) continue;
        const a = proj(seg[0]), b = proj(seg[1]);
        ctx.strokeStyle = css('--dim'); ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
      }
      if (sol && sol.type === 'unique') {
        const p = num(sol.part), q = proj(p);
        if (p.every(v => Math.abs(v) <= L)) { ctx.fillStyle = css('--piv'); ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, 7); ctx.fill(); ctx.strokeStyle = css('--svgbg'); ctx.lineWidth = 2; ctx.stroke(); }
      } else if (sol && sol.type === 'infinite' && sol.dirs.length === 1) {
        const seg = clipLine(num(sol.part), num(sol.dirs[0].vec));
        if (seg) { const a = proj(seg[0]), b = proj(seg[1]); ctx.strokeStyle = css('--piv'); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      }
    }
    function caption() {
      const notes = [];
      rows.forEach((r, i) => { if (Math.hypot(...r.slice(0, 3)) < 1e-12) notes.push(Math.abs(r[3]) < 1e-12 ? `שורה ${i + 1}: 0=0, אינה מגבילה` : `שורה ${i + 1}: 0=${fmt(r[3])} — סתירה`); });
      if (sol && sol.type === 'unique') { const p = num(sol.part); notes.unshift(`נקודה משותפת אחת: ${tup(p.map(fmt))}${p.some(v => Math.abs(v) > L) ? ' — מחוץ לתיבה המוצגת' : ''}`); }
      else if (sol && sol.type === 'infinite') notes.unshift(sol.dirs.length === 1 ? `החיתוך הוא ישר (${clipLine(num(sol.part), num(sol.dirs[0].vec)) ? 'מודגש בירוק' : 'מחוץ לתיבה המוצגת'}): אינסוף פתרונות עם פרמטר אחד` : sol.dirs.length === 2 ? 'כל המשוואות מתארות את אותו מישור: שני פרמטרים' : 'כל המרחב');
      else if (sol && sol.type === 'none') notes.unshift('אין נקודה המשותפת לכל המישורים — אין פתרון');
      cap.textContent = notes.join(' · ') + (ghost ? ' · מקווקו: המערכת המקורית' : '');
    }
    function update(r, o = {}) { rows = r.map(row => row.map(e => (typeof e === 'number' ? e : e.toNumber()))); sol = o.sol || null; ghost = o.ghost ? o.ghost.map(row => row.map(e => (typeof e === 'number' ? e : e.toNumber()))) : null; draw(); caption(); }
    cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, yaw, pitch]; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', e => { if (!drag) return; yaw = drag[2] - (e.clientX - drag[0]) * 0.01; pitch = Math.max(-1.45, Math.min(1.45, drag[3] + (e.clientY - drag[1]) * 0.01)); draw(); });
    cv.addEventListener('pointerup', () => { drag = null; cv.style.cursor = 'grab'; });
    cv.addEventListener('keydown', e => { const d = { ArrowLeft: [0.1, 0], ArrowRight: [-0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (!d) return; e.preventDefault(); yaw += d[0]; pitch = Math.max(-1.45, Math.min(1.45, pitch + d[1])); draw(); });
    const reset = h('button', { class: 'btn', type: 'button', onclick() { yaw = -0.7; pitch = 0.45; draw(); } }, 'זווית ברירת מחדל');
    return { el: h('div', {}, cv, h('div', { class: 'row' }, reset, h('span', { class: 'note' }, 'גררו את התמונה כדי לסובב את המרחב')), cap), update, redraw: draw };
  }

  /* ערכי מטריצה מספריים בערך פרמטר נתון (Q), או null אם יש מכנה מתאפס */
  function rowsAt(st, value) {
    try {
      const rows = st.rows.map(r => r.map(e => { const x = e.isConst() ? e.constVal() : e.eval(value); if (x == null) throw 0; return x; }));
      return rows;
    } catch (e) { return null; }
  }
  /* בוחר ויזואליזציה מתאימה לגודל המערכת. מחזיר {el, update(state, originalState)} */
  function forSystem() {
    let impl = null, kind = null;
    const box = h('div', {});
    function update(st, orig, value) {
      const nv = LA.nVars(st);
      const want = !st.aug ? null : nv === 2 ? '2d' : nv === 3 ? '3d' : null;
      if (want !== kind) { box.innerHTML = ''; kind = want; impl = want === '2d' ? lines2d() : want === '3d' ? planes3d() : null; if (impl) box.append(impl.el); else box.append(h('p', { class: 'note' }, 'הדמיה גאומטרית זמינה למערכות בשניים או שלושה נעלמים.')); }
      if (!impl) return;
      const val = st.param && !st.fixed ? value : null;
      const rows = rowsAt(st, val), g = orig ? rowsAt(orig, val) : null;
      if (!rows) return;     // ערך פרמטר שמאפס מכנה: משאירים את הציור הקודם
      let sol = null; try { sol = exactSolve(rows); } catch (e) { sol = null; }
      impl.update(rows, { sol, ghost: g });
    }
    return { el: box, update };
  }

  window.Viz = { lines2d, planes3d, columnPicture, forSystem, rowsAt, exactSolve, EQ_COLORS };
})();
