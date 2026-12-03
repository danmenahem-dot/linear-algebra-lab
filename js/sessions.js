/* Versioned, additive workspace storage. Exact numbers keep their prototypes;
   existing lalab.* learning records are never migrated or removed. */
(function (root) {
  'use strict';
  const LA = root.LA || require('./core/gauss.js');
  function pack(x) {
    if (x instanceof LA.Q) return { $la: 'Q', value: x.toString() };
    if (x instanceof LA.Poly) return { $la: 'Poly', c: x.c.map(pack) };
    if (x instanceof LA.RF) return { $la: 'RF', num: pack(x.num), den: pack(x.den) };
    if (Array.isArray(x)) return x.map(pack);
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k,v]) => [k, pack(v)]));
    return x;
  }
  function unpack(x) {
    if (Array.isArray(x)) return x.map(unpack);
    if (x && typeof x === 'object') {
      if (x.$la === 'Q') return LA.Q.parse(x.value);
      if (x.$la === 'Poly') return new LA.Poly(x.c.map(unpack));
      if (x.$la === 'RF') return new LA.RF(unpack(x.num), unpack(x.den));
      return Object.fromEntries(Object.entries(x).map(([k,v]) => [k, unpack(v)]));
    }
    return x;
  }
  function create(storage) {
    const key = 'workspaces.v2';
    function read() {
      const data = storage.get(key, null);
      if (!data) return { version: 2, active: {}, sessions: {} };
      // Unknown schemas are preserved, never silently replaced.
      if (data.version !== 2 || !data.active || !data.sessions) throw new Error('גרסת השמירה אינה נתמכת; המידע הקיים לא שונה.');
      return data;
    }
    return {
      identity(scope, st, taskId) { return JSON.stringify([scope, taskId || null, st.aug, st.rows.map(r=>r.map(e=>e.toString(st.param || 'k')))]); },
      load(scope, id) {
        const data = read(), item = data.sessions[id || data.active[scope]];
        if (!item || item.scope !== scope) return null;
        return { id: id || data.active[scope], value: unpack(item.value) };
      },
      list(scope) { return Object.entries(read().sessions).filter(([,x])=>x.scope===scope).map(([id,x])=>({id,title:x.title,updated:x.updated})); },
      save(scope, id, value, title) {
        const data = read();
        data.sessions[id] = { scope, title, updated: new Date().toISOString(), value: pack(value) };
        data.active[scope] = id;
        return storage.set(key, data);
      },
    };
  }
  const api = { pack, unpack, create };
  if (root.UI) api.local = create(root.UI.store);
  root.LabSessions = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
