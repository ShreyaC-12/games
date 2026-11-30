import { connect, isDemo } from './net.js';
import { GAMES, ORDER, esc } from './games.js';

const $ = id => document.getElementById(id);
const idStore = isDemo ? sessionStorage : localStorage; // demo: each tab is its own player
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const PID = (() => {
  let p = null; try { p = idStore.getItem('ng-pid'); } catch (e) {}
  if (!p || !/^[a-z0-9]{6,30}$/.test(p)) { p = (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 24); try { idStore.setItem('ng-pid', p); } catch (e) {} }
  return p;
})();
const seed = () => Math.floor(Math.random() * 2 ** 31);
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');

let net = null, code = null, R = null, people = {}, loaded = false, unwatch = null, unpres = null;
const local = {}; let localVer = 0, lastKey = '';

/* ---------------- room reducer (pure, runs inside a transaction) ---------------- */
function roomApply(cur, a) {
  const S = cur ? JSON.parse(JSON.stringify(cur)) : null;
  if (a.t === 'create') return S ? undefined : { v: 1, seats: [PID, null], names: [a.name, ''], game: null, g: null, round: 0, score: {} };
  if (!S || !Array.isArray(S.seats)) return;
  let seat = S.seats.indexOf(PID);
  if (a.t === 'join') {
    if (seat < 0) { seat = S.seats[0] == null ? 0 : S.seats[1] == null ? 1 : -1; if (seat < 0) return; S.seats[seat] = PID; }
    else if (S.names[seat] === a.name) return;
    S.names[seat] = a.name; return S;
  }
  if (seat < 0) return;
  if (a.t === 'pick') { const G = GAMES[a.game]; if (!G) return; S.game = a.game; S.round = 0; S.g = G.init(a.seed, 0); return S; }
  if (!S.game || !GAMES[S.game]) return;
  const G = GAMES[S.game];
  if (a.t === 'lobby') { S.game = null; S.g = null; return S; }
  if (a.t === 'again') { if (!S.g || !S.g.over) return; S.round++; S.g = G.init(a.seed, S.round); return S; }
  if (a.t === 'move') {
    if (S.seats[0] == null || S.seats[1] == null || S.g.over) return;
    const n = G.apply(S.g, seat, a.m);
    if (!n) return;
    if (n.over) { const sc = S.score[S.game] || [0, 0, 0]; sc[n.over.w === 0 ? 0 : n.over.w === 1 ? 1 : 2]++; S.score[S.game] = sc; }
    S.g = n; return S;
  }
}
const act = a => net && code ? net.tx(code, cur => roomApply(cur, a)) : Promise.resolve(false);

/* ---------------- home ---------------- */
function showErr(t) { $('err').textContent = t || ''; }
function nameOk() {
  const n = $('name').value.trim().slice(0, 20);
  if (!n) { showErr('Type your name first.'); $('name').focus(); return null; }
  lsSet('ng-name', n); return n;
}
async function create() {
  const n = nameOk(); if (!n) return;
  showErr(''); $('create').disabled = true;
  try {
    for (let i = 0; i < 6; i++) {
      const c = newCode();
      if (await net.tx(c, cur => roomApply(cur, { t: 'create', name: n }), true)) { enter(c, n); return; }
    }
    showErr("Couldn't make a room. Check your internet and try again.");
  } catch (e) { showErr("Couldn't reach the game server. Check your internet, or the Firebase setup."); }
  finally { $('create').disabled = false; }
}
async function join(c) {
  const n = nameOk(); if (!n) return;
  c = (c || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(c)) { showErr('Room codes are 5 letters or numbers.'); $('code').focus(); return; }
  showErr(''); $('join').disabled = true;
  try {
    if (!(await net.exists(c))) { showErr(`No room called ${c}. Check the code with your friend.`); return; }
    await net.tx(c, cur => roomApply(cur, { t: 'join', name: n }));
    enter(c, n);
  } catch (e) { showErr("Couldn't reach the game server. Check your internet, or the Firebase setup."); }
  finally { $('join').disabled = false; }
}
function enter(c, n) {
  leaveQuiet();
  code = c; R = null; loaded = false; people = {}; lastKey = '';
  if (location.hash !== '#' + c) history.replaceState(null, '', '#' + c);
  lsSet('ng-last', c);
  unwatch = net.watch(c, s => { R = s; loaded = true; maybeRejoin(n); render(); }, p => { people = p; renderPlayers(); });
  unpres = net.presence(c, PID, n);
  render();
}
let rejoinTried = false;
function maybeRejoin(n) {
  // seated before but our name changed, or we were not seated yet (late join after create race)
  if (!R || rejoinTried) return;
  const seat = R.seats.indexOf(PID);
  if (seat < 0 && (R.seats[0] == null || R.seats[1] == null)) { rejoinTried = true; act({ t: 'join', name: n }); }
}
function leaveQuiet() { unwatch && unwatch(); unpres && unpres(); unwatch = unpres = null; rejoinTried = false; }
function leave() { leaveQuiet(); code = null; R = null; history.replaceState(null, '', location.pathname + location.search); render(); }

/* ---------------- render ---------------- */
const link = () => location.origin + location.pathname + '#' + code;
function render() {
  $('home').hidden = !!code; $('room').hidden = !code;
  if (!code) return;
  $('rcode').textContent = code;
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(`Play with me on Notebook Games! Room ${code}: ${link()}`);
  renderPlayers();
  const key = JSON.stringify(R) + '|' + localVer + '|' + loaded;
  if (key === lastKey) return; lastKey = key;
  renderMain();
}
function renderPlayers() {
  if (!code) return;
  const seats = R ? R.seats : [PID, null];
  $('players').innerHTML = [0, 1].map(s => {
    const pid = seats[s];
    if (!pid) return `<span class="chip empty"><span class="dot"></span><span class="nm">Waiting for a friend…</span></span>`;
    const on = pid === PID || (people[pid] && people[pid].on);
    const nm = (R && R.names[s]) || 'Player ' + (s + 1);
    return `<span class="chip s${s}" title="${on ? 'Online' : 'Offline'}"><span class="dot ${on ? 'on' : ''}"></span><span class="nm">${esc(nm)}${pid === PID ? ' (you)' : ''}</span></span>`;
  }).join('');
}
function names() { return [0, 1].map(s => (R.names[s] || '').trim() || (R.seats[s] ? 'Player ' + (s + 1) : 'Your friend')); }
function renderMain() {
  const M = $('main');
  if (!loaded) { M.innerHTML = '<p class="status">Opening the room…</p>'; return; }
  if (!R) { M.innerHTML = `<div class="card" style="max-width:560px"><h2>This room doesn't exist any more</h2><p class="note">Ask your friend for a new code, or start your own room.</p><button class="btn main" data-hub="home">Back to start</button></div>`; M.onclick = hubClick; return; }
  const seat = R.seats.indexOf(PID), nm = names();
  if (seat < 0) { M.innerHTML = `<div class="card" style="max-width:560px"><h2>This room is full</h2><p class="note">Two people are already playing here.</p><button class="btn main" data-hub="home">Back to start</button></div>`; M.onclick = hubClick; return; }
  const ready = R.seats[0] != null && R.seats[1] != null;
  const waitHTML = ready ? '' : `<div class="wait">Waiting for your friend to join. Send them the link or the code <b>${esc(code)}</b>. ${R.game ? 'The game starts once they arrive.' : 'You can pick a game while you wait.'}</div>`;
  if (!R.game) {
    M.innerHTML = `${waitHTML}<h2 style="margin-bottom:10px">Pick a game</h2><div class="picker">${ORDER.map(id => {
      const G = GAMES[id], sc = R.score[id];
      return `<button class="gcard" data-game="${id}">${G.icon}<span class="gname">${G.name}</span><span class="gblurb">${G.blurb}</span>${sc ? `<span class="gscore">${esc(nm[0])} ${sc[0]} · ${esc(nm[1])} ${sc[1]}${sc[2] ? ' · draws ' + sc[2] : ''}</span>` : ''}</button>`;
    }).join('')}</div>`;
    M.onclick = hubClick; return;
  }
  const G = GAMES[R.game], g = R.g, sc = R.score[R.game] || [0, 0, 0];
  let banner = '';
  if (g.over) {
    const w = g.over.w;
    const msg = w == null ? "It's a draw!" : w === seat ? 'You win!' : `${esc(nm[w])} wins!`;
    banner = `<div class="banner"><p>${msg}${g.over.note ? ' ' + esc(g.over.note) : ''}</p><button class="btn main" data-hub="again">Play again</button></div>`;
  }
  M.innerHTML = `<div class="ghead"><button class="btn ghost" data-hub="lobby" id="lobbyBtn">← All games</button><h2>${G.name}</h2>
    <span class="tally"><b class="s0">${esc(nm[0])} ${sc[0]}</b> · <b class="s1">${esc(nm[1])} ${sc[1]}</b>${sc[2] ? ' · draws ' + sc[2] : ''}</span></div>
    ${waitHTML}${banner}<div id="gbody"></div>`;
  M.onclick = hubClick;
  const key = R.game + ':' + R.round;
  const ctx = { g, seat, names: nm, ready, local: (local[key] = local[key] || {}), act: m => act({ t: 'move', m }), redraw: () => { localVer++; render(); }, toast };
  const v = G.view(ctx);
  const body = $('gbody');
  body.innerHTML = v.html;
  body.onclick = e => { e.stopPropagation(); v.click && v.click(e); };
  body.oninput = e => v.input && v.input(e);
  body.onsubmit = e => { e.preventDefault(); v.submit && v.submit(e); };
  v.after && v.after(body);
}
let lobbyArmed = 0;
function hubClick(e) {
  const gb = e.target.closest('[data-game]');
  if (gb) { act({ t: 'pick', game: gb.dataset.game, seed: seed() }); return; }
  const h = e.target.closest('[data-hub]'); if (!h) return;
  const k = h.dataset.hub;
  if (k === 'again') act({ t: 'again', seed: seed() });
  else if (k === 'home') leave();
  else if (k === 'lobby') {
    if (R && R.g && !R.g.over && Date.now() - lobbyArmed > 3000) { lobbyArmed = Date.now(); h.textContent = 'Tap again to quit this game'; return; }
    act({ t: 'lobby' });
  }
}
function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, 1800); }

/* ---------------- wiring ---------------- */
$('name').value = lsGet('ng-name', '');
$('create').onclick = create;
$('join').onclick = () => join($('code').value);
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') join($('code').value); });
$('leave').onclick = leave;
$('copy').onclick = () => {
  const l = link();
  (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => toast('Link copied'), () => toast(l));
};
$('doodles').innerHTML = ORDER.map(id => `<div>${GAMES[id].icon}${GAMES[id].name}</div>`).join('');
$('demoNote').hidden = !isDemo;
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z0-9]{5}$/.test(c) && c !== code && net) { $('code').value = c; if ($('name').value.trim()) join(c); else render(); } });

(async () => {
  render();
  try { net = await connect(); }
  catch (e) { showErr("Couldn't load the game server. Check your internet and reload."); return; }
  const h = location.hash.slice(1).toUpperCase();
  if (/^[A-Z0-9]{5}$/.test(h)) { $('code').value = h; if ($('name').value.trim()) join(h); else { showErr(''); $('name').focus(); $('home').hidden = false; } }
  if (isDemo) window.__ng = { act, get R() { return R; }, PID };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
