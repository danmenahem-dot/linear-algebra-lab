/* אריתמטיקה מדויקת: שברים (BigInt), פולינומים בפרמטר אחד ופונקציות רציונליות, ומפענח ביטויים.
   נטען גם בדפדפן וגם ב־Node (בדיקות). אין תלויות. */
(function (root) {
  'use strict';

  /* ---------- שברים ---------- */
  const babs = a => (a < 0n ? -a : a);
  function gcd(a, b) { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; }

  class Q {
    constructor(n, d = 1n) {
      n = BigInt(n); d = BigInt(d);
      if (d === 0n) throw new Error('חלוקה באפס');
      if (d < 0n) { n = -n; d = -d; }
      const g = gcd(n, d) || 1n;
      this.n = n / g; this.d = d / g;
    }
    static of(x) {
      if (x instanceof Q) return x;
      if (typeof x === 'bigint') return new Q(x);
      if (typeof x === 'number') {
        if (Number.isInteger(x)) return new Q(BigInt(x));
        return Q.parse(String(x));
      }
      if (typeof x === 'string') return Q.parse(x);
      throw new Error('ערך לא מספרי');
    }
    static parse(s) {
      s = String(s).trim().replace(/−/g, '-');
      let m = /^([+-]?\d+)\s*\/\s*(\d+)$/.exec(s);
      if (m) return new Q(BigInt(m[1]), BigInt(m[2]));
      m = /^([+-]?)(\d*)\.?(\d*)$/.exec(s);
      if (m && (m[2] || m[3])) {
        const frac = m[3] || '';
        const n = BigInt((m[2] || '0') + frac) * (m[1] === '-' ? -1n : 1n);
        return new Q(n, 10n ** BigInt(frac.length));
      }
      throw new Error(`"${s}" אינו מספר`);
    }
    add(o) { o = Q.of(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = Q.of(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = Q.of(o); return new Q(this.n * o.n, this.d * o.d); }
    div(o) { o = Q.of(o); if (o.n === 0n) throw new Error('חלוקה באפס'); return new Q(this.n * o.d, this.d * o.n); }
    neg() { return new Q(-this.n, this.d); }
    isZero() { return this.n === 0n; }
    isOne() { return this.n === 1n && this.d === 1n; }
    isInt() { return this.d === 1n; }
    sign() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
    eq(o) { o = Q.of(o); return this.n === o.n && this.d === o.d; }
    cmp(o) { return this.sub(o).sign(); }
    toNumber() { return Number(this.n) / Number(this.d); }
    toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
    tex() {
      if (this.d === 1n) return String(this.n);
      const s = this.n < 0n ? '-' : '';
      return `${s}\\frac{${babs(this.n)}}{${this.d}}`;
    }
  }
  Q.ZERO = new Q(0n); Q.ONE = new Q(1n);

  /* ---------- פולינום במשתנה אחד: מערך מקדמים, c[i] הוא המקדם של x^i ---------- */
  class Poly {
    constructor(c) {
      c = (c || []).map(Q.of);
      while (c.length && c[c.length - 1].isZero()) c.pop();
      this.c = c;
    }
    static const(q) { return new Poly([Q.of(q)]); }
    static x() { return new Poly([Q.ZERO, Q.ONE]); }
    get deg() { return this.c.length - 1; }          // -1 לפולינום האפס
    isZero() { return this.c.length === 0; }
    isConst() { return this.c.length <= 1; }
    constVal() { return this.c.length ? this.c[0] : Q.ZERO; }
    lead() { return this.c.length ? this.c[this.c.length - 1] : Q.ZERO; }
    add(o) { const n = Math.max(this.c.length, o.c.length), r = []; for (let i = 0; i < n; i++) r.push((this.c[i] || Q.ZERO).add(o.c[i] || Q.ZERO)); return new Poly(r); }
    neg() { return new Poly(this.c.map(q => q.neg())); }
    sub(o) { return this.add(o.neg()); }
    scale(q) { q = Q.of(q); return new Poly(this.c.map(a => a.mul(q))); }
    mul(o) {
      if (this.isZero() || o.isZero()) return new Poly([]);
      const r = Array(this.c.length + o.c.length - 1).fill(Q.ZERO);
      this.c.forEach((a, i) => o.c.forEach((b, j) => { r[i + j] = r[i + j].add(a.mul(b)); }));
      return new Poly(r);
    }
    divmod(o) {
      if (o.isZero()) throw new Error('חלוקה בפולינום אפס');
      let r = this.c.slice(); const q = Array(Math.max(this.c.length - o.c.length + 1, 0)).fill(Q.ZERO);
      const ol = o.lead(), od = o.deg;
      for (let i = r.length - 1; i >= od; i--) {
        const f = r[i].div(ol);
        if (f.isZero()) continue;
        q[i - od] = f;
        for (let j = 0; j <= od; j++) r[i - od + j] = r[i - od + j].sub(f.mul(o.c[j]));
      }
      return { q: new Poly(q), r: new Poly(r) };
    }
    monic() { return this.isZero() ? this : this.scale(Q.ONE.div(this.lead())); }
    eval(v) { v = Q.of(v); let s = Q.ZERO; for (let i = this.c.length - 1; i >= 0; i--) s = s.mul(v).add(this.c[i]); return s; }
    eq(o) { return this.sub(o).isZero(); }
    deriv() { return new Poly(this.c.slice(1).map((a, i) => a.mul(i + 1))); }
    static gcd(a, b) {
      while (!b.isZero()) [a, b] = [b, a.divmod(b).r];
      return a.isZero() ? a : a.monic();
    }
    /* שורשים רציונליים עם ריבוי, והשארית שאין לה שורשים רציונליים */
    rationalRoots() {
      if (this.deg < 1) return { roots: [], rest: this };
      // הכפלה במכנה משותף לקבלת מקדמים שלמים
      let L = 1n; for (const a of this.c) L = L * a.d / (gcd(L, a.d) || 1n);
      let p = this.scale(new Q(L));
      const roots = [];
      // שורש אפס
      while (p.deg >= 1 && p.c[0].isZero()) { roots.push(Q.ZERO); p = new Poly(p.c.slice(1)); }
      const tryRoots = () => {
        const a0 = babs(p.c[0].n), an = babs(p.lead().n);
        const divs = n => { const out = []; for (let i = 1n; i * i <= n; i++) if (n % i === 0n) { out.push(i); if (i * i !== n) out.push(n / i); } return out; };
        if (a0 > 10n ** 12n || an > 10n ** 12n) return null;   // מקדמים ענקיים: מוותרים על חיפוש
        for (const num of divs(a0)) for (const den of divs(an)) for (const sg of [1n, -1n]) {
          const r = new Q(sg * num, den);
          if (p.eval(r).isZero()) return r;
        }
        return null;
      };
      for (;;) {
        if (p.deg < 1) break;
        const r = tryRoots();
        if (!r) break;
        roots.push(r);
        p = p.divmod(new Poly([r.neg(), Q.ONE])).q;
        // מנרמלים חזרה למקדמים שלמים
        let L2 = 1n; for (const a of p.c) L2 = L2 * a.d / (gcd(L2, a.d) || 1n); p = p.scale(new Q(L2));
      }
      return { roots, rest: p.monic() };
    }
    /* מספר השורשים הממשיים השונים (סדרת שטורם, חישוב מדויק) */
    realRootCount() {
      if (this.deg < 1) return 0;
      const g = Poly.gcd(this, this.deriv());
      const p = g.deg > 0 ? this.divmod(g).q : this;       // חלק ללא ריבוי
      if (p.deg < 1) return 0;
      const seq = [p, p.deriv()];
      while (!seq[seq.length - 1].isZero()) { const r = seq[seq.length - 2].divmod(seq[seq.length - 1]).r.neg(); if (r.isZero()) break; seq.push(r); }
      const changes = signs => { let ch = 0, prev = 0; for (const s of signs) { if (!s) continue; if (prev && s !== prev) ch++; prev = s; } return ch; };
      const atPos = seq.map(q => q.lead().sign());
      const atNeg = seq.map(q => q.lead().sign() * (q.deg % 2 ? -1 : 1));
      return changes(atNeg) - changes(atPos);
    }
    toString(v = 'k') { return this.tex(v).replace(/\\cdot/g, '·').replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '$1/$2').replace(/[{}]/g, ''); }
    tex(v = 'k') {
      if (this.isZero()) return '0';
      let out = '';
      for (let i = this.c.length - 1; i >= 0; i--) {
        const a = this.c[i]; if (a.isZero()) continue;
        const neg = a.sign() < 0, abs = neg ? a.neg() : a;
        const mon = i === 0 ? '' : i === 1 ? v : `${v}^{${i}}`;
        let coef = abs.tex();
        if (i > 0 && abs.isOne()) coef = '';
        out += (out ? (neg ? ' - ' : ' + ') : (neg ? '-' : '')) + coef + mon;
      }
      return out;
    }
    /* פירוק לגורמים ליניאריים רציונליים ושארית, לתצוגה: c·(k−r)^m··· */
    factorTex(v = 'k') {
      if (this.deg < 1) return this.tex(v);
      const { roots, rest } = this.rationalRoots();
      if (!roots.length) return this.tex(v);
      const mult = new Map();
      roots.forEach(r => { const key = r.toString(); mult.set(key, { r, m: (mult.get(key)?.m || 0) + 1 }); });
      // המקדם המוביל = lead(this) / lead(rest מוני) ; rest מוני
      const c = this.lead();
      const parts = [];
      for (const { r, m } of mult.values()) {
        const lin = new Poly([r.neg(), Q.ONE]).tex(v);
        const base = r.isZero() ? lin : `(${lin})`;
        parts.push(`${base}${m > 1 ? `^{${m}}` : ''}`);
      }
      if (rest.deg >= 1) parts.push(`(${rest.tex(v)})`);
      const cs = c.isOne() ? '' : c.eq(-1) ? '-' : c.tex();
      if (parts.length === 1 && !cs && mult.size === 1 && [...mult.values()][0].m === 1 && rest.deg < 1) return this.tex(v);
      // מקדם שבור לפני גורמים: מעדיפים את הצורה המפורשת
      if (!c.isInt()) return this.tex(v);
      return cs + parts.join('');
    }
  }

  /* ---------- פונקציה רציונלית num/den, מצומצמת, den מוני ---------- */
  class RF {
    constructor(num, den) {
      den = den || Poly.const(1);
      if (den.isZero()) throw new Error('מכנה אפס');
      if (num.isZero()) { this.num = num; this.den = Poly.const(1); return; }
      const g = Poly.gcd(num, den);
      if (g.deg > 0) { num = num.divmod(g).q; den = den.divmod(g).q; }
      const l = den.lead();
      this.num = num.scale(Q.ONE.div(l)); this.den = den.scale(Q.ONE.div(l));
    }
    static of(x) {
      if (x instanceof RF) return x;
      if (x instanceof Poly) return new RF(x);
      return new RF(Poly.const(Q.of(x)));
    }
    isZero() { return this.num.isZero(); }
    isConst() { return this.num.isConst() && this.den.isConst(); }
    constVal() { return this.num.constVal(); }     // תקף רק כש־isConst
    hasParam() { return !this.isConst(); }
    add(o) { o = RF.of(o); return new RF(this.num.mul(o.den).add(o.num.mul(this.den)), this.den.mul(o.den)); }
    sub(o) { o = RF.of(o); return new RF(this.num.mul(o.den).sub(o.num.mul(this.den)), this.den.mul(o.den)); }
    mul(o) { o = RF.of(o); return new RF(this.num.mul(o.num), this.den.mul(o.den)); }
    div(o) { o = RF.of(o); if (o.isZero()) throw new Error('חלוקה באפס'); return new RF(this.num.mul(o.den), this.den.mul(o.num)); }
    neg() { return new RF(this.num.neg(), this.den); }
    eq(o) { return this.sub(RF.of(o)).isZero(); }
    eval(v) { const d = this.den.eval(v); if (d.isZero()) return null; return this.num.eval(v).div(d); }
    isOne() { return this.isConst() && this.constVal().isOne(); }
    /* האם הביטוי "פשוט" לתצוגה בתוך סוגריים */
    isAtomic() { return this.isConst() ? this.constVal().sign() >= 0 || this.constVal().isZero() : (this.den.isConst() && this.num.c.filter(q => !q.isZero()).length === 1 && this.num.lead().sign() > 0); }
    isNegLead() { return this.num.lead().sign() < 0; }
    tex(v = 'k') {
      if (this.den.isConst()) {
        const d = this.den.constVal();
        if (d.isOne()) return this.num.deg >= 2 ? this.num.factorTex(v) : this.num.tex(v);   // פולינום מפורק לגורמים: רואים מיד מתי מתאפס
      }
      // מוציאים מינוס החוצה כשהמונה כולו שלילי
      let num = this.num, sign = '';
      if (num.c.every(q => q.sign() <= 0)) { num = num.neg(); sign = '-'; }
      if (this.den.isConst()) {
        // (k+1)/2 → \frac{k+1}{2}
        return `${sign}\\frac{${num.factorTex(v)}}{${this.den.constVal().tex()}}`;
      }
      return `${sign}\\frac{${num.factorTex(v)}}{${this.den.factorTex(v)}}`;
    }
    toString(v = 'k') {
      if (this.den.isConst() && this.den.constVal().isOne()) return this.num.toString(v);
      const n = this.num.toString(v), d = this.den.toString(v);
      const wrap = s => (/[+\- ]/.test(s.slice(1)) ? `(${s})` : s);
      return `${wrap(n)}/${wrap(d)}`;
    }
  }
  RF.ZERO = RF.of(0); RF.ONE = RF.of(1);

  /* ---------- מפענח ביטויים: מספרים, שברים, עשרוניים, פרמטר אחד, + − · / ^ סוגריים וכפל משתמע ---------- */
  function parseExpr(src, param) {
    const s = String(src).replace(/−/g, '-').replace(/[·×*]/g, '*').replace(/\s+/g, '');
    if (!s) throw new Error('ביטוי ריק');
    let i = 0;
    const peek = () => s[i];
    const isParamChar = ch => ch && /[a-zA-Zα-ωλ]/.test(ch);
    let usedParam = null;
    function primary() {
      const ch = peek();
      if (ch === '(') { i++; const e = sum(); if (peek() !== ')') throw new Error('חסר סוגר סוגריים'); i++; return e; }
      if (/[0-9.]/.test(ch || '')) {
        let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++;
        const t = s.slice(i, j); i = j;
        if ((t.match(/\./g) || []).length > 1) throw new Error(`"${t}" אינו מספר`);
        return RF.of(Q.parse(t));
      }
      if (isParamChar(ch)) {
        if (param && ch !== param) throw new Error(`האות "${ch}" אינה הפרמטר המוגדר (${param})`);
        if (usedParam && usedParam !== ch) throw new Error('המעבדה תומכת כרגע בפרמטר אחד בלבד');
        usedParam = ch; i++;
        if (isParamChar(peek())) throw new Error('שמות פרמטרים הם אות אחת. כפל כותבים 2k או k*k');
        return RF.of(Poly.x());
      }
      throw new Error(ch ? `תו לא צפוי: "${ch}"` : 'הביטוי נקטע באמצע');
    }
    function power() {
      let b = primary();
      if (peek() === '^') {
        i++;
        let neg = false; if (peek() === '-') { neg = true; i++; }
        let j = i; while (j < s.length && /[0-9]/.test(s[j])) j++;
        if (j === i) throw new Error('אחרי ^ צריך מעריך שלם');
        const e = parseInt(s.slice(i, j), 10); i = j;
        if (e > 12) throw new Error('מעריך גדול מדי');
        let r = RF.ONE; for (let t = 0; t < e; t++) r = r.mul(b);
        b = neg ? RF.ONE.div(r) : r;
      }
      return b;
    }
    function unary() {
      if (peek() === '-') { i++; return unary().neg(); }
      if (peek() === '+') { i++; return unary(); }
      return power();
    }
    function product() {
      let a = unary();
      for (;;) {
        const ch = peek();
        if (ch === '*') { i++; a = a.mul(unary()); }
        else if (ch === '/') { i++; const b = unary(); if (b.isZero()) throw new Error('חלוקה באפס'); a = a.div(b); }
        else if (ch === '(' || isParamChar(ch) || /[0-9.]/.test(ch || '')) a = a.mul(power());   // כפל משתמע
        else return a;
      }
    }
    function sum() {
      let a = product();
      for (;;) {
        if (peek() === '+') { i++; a = a.add(product()); }
        else if (peek() === '-') { i++; a = a.sub(product()); }
        else return a;
      }
    }
    const r = sum();
    if (i < s.length) throw new Error(`תו לא צפוי: "${s[i]}"`);
    return { value: r, param: usedParam };
  }

  const api = { Q, Poly, RF, parseExpr, gcd };
  root.LA = Object.assign(root.LA || {}, api);
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
