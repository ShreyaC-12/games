// Sync layer: Firebase Realtime Database when config.js is filled in,
// otherwise a demo backend that only links tabs in the same browser.
import { FIREBASE_CONFIG } from './config.js';

const FB_VERSION = '10.12.2';
export const isDemo = !FIREBASE_CONFIG || !FIREBASE_CONFIG.databaseURL || /PASTE/.test(FIREBASE_CONFIG.databaseURL);

const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };

export async function connect() {
  return isDemo ? demoNet() : fireNet();
}

async function fireNet() {
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-app.js`);
  const D = await import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-database.js`);
  const db = D.getDatabase(initializeApp(FIREBASE_CONFIG));
  const conn = { on: false, cbs: new Set() };
  D.onValue(D.ref(db, '.info/connected'), s => { conn.on = !!s.val(); conn.cbs.forEach(f => f(conn.on)); });
  return {
    kind: 'firebase',
    watch(code, onState, onPeople) {
      const u1 = D.onValue(D.ref(db, `rooms/${code}/s`), s => { const v = s.val(); onState(typeof v === 'string' ? parse(v) : null); }, () => onState(null));
      const u2 = D.onValue(D.ref(db, `rooms/${code}/p`), s => onPeople(s.val() || {}), () => {});
      return () => { u1(); u2(); };
    },
    async exists(code) {
      const s = await D.get(D.ref(db, `rooms/${code}/s`));
      return s.exists();
    },
    // fn(currentState) -> newState, or undefined to cancel
    async tx(code, fn, create = false) {
      const r = await D.runTransaction(D.ref(db, `rooms/${code}/s`), cur => {
        if (cur == null && !create) return null; // cache not warm yet: server retries with the real value
        const n = fn(cur == null ? null : parse(cur));
        if (n === undefined) return;
        return JSON.stringify(n);
      });
      return r.committed;
    },
    presence(code, pid, name) {
      const r = D.ref(db, `rooms/${code}/p/${pid}`);
      const go = on => { if (!on) return; D.onDisconnect(r).update({ on: false }); D.set(r, { n: name, on: true }); };
      conn.cbs.add(go); if (conn.on) go(true);
      return () => { conn.cbs.delete(go); D.onDisconnect(r).cancel(); D.update(r, { on: false }).catch(() => {}); };
    },
    onConn(f) { conn.cbs.add(f); setTimeout(() => f(conn.on), 0); return () => conn.cbs.delete(f); }
  };
}

// vs Computer: a room that lives only in this tab's memory. No internet needed.
export function soloNet() {
  let state = null; const subs = new Set();
  const ping = () => setTimeout(() => subs.forEach(f => f()), 0);
  return {
    kind: 'solo',
    watch(code, onState, onPeople) {
      const f = () => { onState(state ? JSON.parse(state) : null); onPeople({ bot: { n: 'Computer', on: true } }); };
      subs.add(f); setTimeout(f, 0);
      return () => subs.delete(f);
    },
    async exists() { return !!state; },
    async tx(code, fn, create = false) {
      const cur = state ? JSON.parse(state) : null;
      if (cur == null && !create) return false;
      const n = fn(cur);
      if (n === undefined) return false;
      state = JSON.stringify(n); ping();
      return true;
    },
    presence() { return () => {}; },
    onConn(f) { setTimeout(() => f(true), 0); return () => {}; }
  };
}

function demoNet() {
  const key = c => 'ng-demo-' + c;
  const read = c => { try { return JSON.parse(localStorage.getItem(key(c))) || {}; } catch (e) { return {}; } };
  const write = (c, v) => { localStorage.setItem(key(c), JSON.stringify(v)); ping(c); };
  const subs = new Set();
  const bc = 'BroadcastChannel' in self ? new BroadcastChannel('ng-demo') : null;
  const ping = c => { subs.forEach(f => f(c)); bc && bc.postMessage(c); };
  if (bc) bc.onmessage = e => subs.forEach(f => f(e.data));
  addEventListener('storage', e => { if (e.key && e.key.startsWith('ng-demo-')) subs.forEach(f => f(e.key.slice(8))); });
  return {
    kind: 'demo',
    watch(code, onState, onPeople) {
      const f = c => { if (c !== code) return; const r = read(code); onState(r.s ? parse(r.s) : null); onPeople(r.p || {}); };
      subs.add(f); setTimeout(() => f(code), 0);
      return () => subs.delete(f);
    },
    async exists(code) { return !!read(code).s; },
    async tx(code, fn, create = false) {
      const r = read(code);
      const cur = r.s ? parse(r.s) : null;
      if (cur == null && !create) return false;
      const n = fn(cur);
      if (n === undefined) return false;
      r.s = JSON.stringify(n); write(code, r);
      return true;
    },
    presence(code, pid, name) {
      const set = on => { const r = read(code); r.p = r.p || {}; r.p[pid] = { n: name, on }; write(code, r); };
      set(true);
      const off = () => set(false);
      addEventListener('pagehide', off);
      return () => { removeEventListener('pagehide', off); off(); };
    },
    onConn(f) { setTimeout(() => f(true), 0); return () => {}; }
  };
}
