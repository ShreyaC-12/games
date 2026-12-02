// Nine more games, same shape as games.js: pure init/apply logic plus a view.
import { esc, cl, isInt, who, status, turnLine, svg, shuffle } from './games.js';

const P = s => `var(--p${s})`, T = s => `var(--t${s})`;
const range = n => Array.from({ length: n }, (_, i) => i);
const countOf = (a, v) => a.filter(x => x === v).length;

/* =============================== OTHELLO =============================== */
const OD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
export function othFlips(b, i, s) {
  if (b[i] !== -1) return [];
  const r = i >> 3, c = i & 7, out = [];
  for (const [dr, dc] of OD) {
    let rr = r + dr, cc = c + dc; const line = [];
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === 1 - s) { line.push(rr * 8 + cc); rr += dr; cc += dc; }
    if (line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === s) out.push(...line);
  }
  return out;
}
export const othMoves = (b, s) => range(64).filter(i => b[i] === -1 && othFlips(b, i, s).length);
const othello = {
  name: 'Othello', blurb: 'Trap their discs between yours to flip them. Most discs wins.',
  icon: svg(`<rect x="8" y="8" width="64" height="64" rx="6" fill="#fff" stroke="var(--ink)" stroke-width="3"/><path d="M24 8v64M40 8v64M56 8v64M8 24h64M8 40h64M8 56h64" stroke="var(--line)" stroke-width="2"/><circle cx="32" cy="32" r="6" fill="var(--p0)"/><circle cx="48" cy="48" r="6" fill="var(--p0)"/><circle cx="48" cy="32" r="6" fill="var(--p1)"/><circle cx="32" cy="48" r="6" fill="var(--p1)"/><circle cx="64" cy="32" r="6" fill="var(--p0)"/>`),
  init: (seed, round) => { const b = Array(64).fill(-1); b[27] = b[36] = 1; b[28] = b[35] = 0; return { b, turn: round % 2, over: null, last: -1, fl: [], pass: null }; },
  apply(g, s, m) {
    if (m.t !== 'put' || g.turn !== s || !isInt(m.i, 0, 63)) return;
    const f = othFlips(g.b, m.i, s); if (!f.length) return;
    g = cl(g); g.b[m.i] = s; f.forEach(k => g.b[k] = s); g.last = m.i; g.fl = f; g.pass = null;
    if (othMoves(g.b, 1 - s).length) g.turn = 1 - s;
    else if (othMoves(g.b, s).length) g.pass = 1 - s;
    else { const a = countOf(g.b, 0), b = countOf(g.b, 1); g.over = { w: a > b ? 0 : b > a ? 1 : null, note: `Final count: blue ${a}, red ${b}.` }; }
    return g;
  },
  view(ctx) {
    const { g, seat: me } = ctx, op = 1 - me, my = g.turn === me && !g.over;
    const legal = my ? new Set(othMoves(g.b, me)) : new Set();
    const pass = g.pass == null ? '' : g.pass === me ? ` <span class="note">You had no move, so ${esc(ctx.names[op])} went again.</span>` : ` <span class="note">${esc(ctx.names[op])} had no move, so you go again.</span>`;
    return {
      html: `<p class="tally"><b class="s${me}">You ${countOf(g.b, me)}</b> · <b class="s${op}">${esc(ctx.names[op])} ${countOf(g.b, op)}</b> discs</p>` +
        status(turnLine(ctx, g, 'Your turn: tap a dotted square.') + pass) +
        `<div class="oth">${g.b.map((v, i) => `<button data-i="${i}" class="${legal.has(i) ? 'ok' : ''}" aria-label="${v === -1 ? (legal.has(i) ? 'You can play here' : 'Empty') : v === me ? 'Your disc' : 'Their disc'}" ${legal.has(i) ? '' : 'disabled'}>${v === -1 ? '' : `<i class="d s${v} ${i === g.last ? 'last' : ''} ${g.fl.includes(i) ? 'fl' : ''}"></i>`}</button>`).join('')}</div>`,
      click(e) { const c = e.target.closest('[data-i]'); if (c && !c.disabled) ctx.act({ t: 'put', i: +c.dataset.i }); }
    };
  }
};

/* =============================== PENTAGO =============================== */
export const PL = (() => { const L = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const a = []; for (let k = 0; k < 5; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr > 5 || cc < 0 || cc > 5) break; a.push(rr * 6 + cc); } if (a.length === 5) L.push(a); } return L; })();
export const pentWins = (b, s) => PL.filter(L => L.every(i => b[i] === s));
export function pentRot(b, q, d) {
  const n = b.slice(), r0 = (q >> 1) * 3, c0 = (q & 1) * 3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const [sr, sc] = d === 1 ? [2 - c, r] : [c, 2 - r]; n[(r0 + r) * 6 + c0 + c] = b[(r0 + sr) * 6 + c0 + sc]; }
  return n;
}
export function pentPlay(b, s, i, q, d) {
  const n = b.slice(); n[i] = s; return pentRot(n, q, d);
}
const QN = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const pentago = {
  name: 'Pentago', blurb: 'Place a marble, then twist a corner. Five in a row wins.',
  icon: svg(`<g stroke="var(--ink)" stroke-width="3" fill="#fff"><rect x="6" y="6" width="32" height="32" rx="5"/><rect x="42" y="6" width="32" height="32" rx="5"/><rect x="6" y="42" width="32" height="32" rx="5"/><rect x="42" y="42" width="32" height="32" rx="5" transform="rotate(10 58 58)"/></g><circle cx="22" cy="22" r="6" fill="var(--p0)"/><circle cx="58" cy="22" r="6" fill="var(--p1)"/><circle cx="22" cy="58" r="6" fill="var(--p0)"/><path d="M60 40a16 16 0 0 1 16 12" stroke="var(--p1)" stroke-width="3"/><path d="M76 52l1-7M76 52l-6-3" stroke="var(--p1)" stroke-width="3"/>`),
  init: (seed, round) => ({ b: Array(36).fill(-1), turn: round % 2, over: null, last: -1, lq: null }),
  apply(g, s, m) {
    if (m.t !== 'move' || g.turn !== s || !isInt(m.i, 0, 35) || !isInt(m.q, 0, 3) || (m.d !== 1 && m.d !== -1) || g.b[m.i] !== -1) return;
    g = cl(g);
    const mark = Array(36).fill(0); mark[m.i] = 1;
    g.b = pentPlay(g.b, s, m.i, m.q, m.d); g.last = pentRot(mark, m.q, m.d).indexOf(1); g.lq = [m.q, m.d];
    const w0 = pentWins(g.b, 0), w1 = pentWins(g.b, 1);
    if (w0.length && w1.length) g.over = { w: null, cells: [...w0.flat(), ...w1.flat()], note: 'Both got five at once.' };
    else if (w0.length || w1.length) g.over = { w: w0.length ? 0 : 1, cells: (w0.length ? w0 : w1).flat() };
    else if (g.b.every(v => v !== -1)) g.over = { w: null };
    else g.turn = 1 - s;
    return g;
  },
  view(ctx) {
    const { g, seat: me, local: L } = ctx, my = g.turn === me && !g.over, win = g.over && g.over.cells || [];
    if (!my) L.sel = null;
    const st = my ? (L.sel == null ? 'Your turn: tap a hole to place your marble.' : 'Now twist any corner, either way.') : null;
    const lastTwist = g.lq ? `<span class="note">Last twist: ${QN[g.lq[0]]} ${g.lq[1] === 1 ? 'clockwise' : 'anticlockwise'}.</span>` : '';
    const quad = q => `<div class="pq ${g.lq && g.lq[0] === q ? 'tw' : ''}">${range(9).map(k => {
      const i = ((q >> 1) * 3 + Math.floor(k / 3)) * 6 + (q & 1) * 3 + k % 3, v = g.b[i], sel = L.sel === i;
      return `<button data-i="${i}" aria-label="${v === -1 ? 'Empty hole' : v === me ? 'Your marble' : 'Their marble'}" ${my && v === -1 ? '' : 'disabled'}>${v !== -1 || sel ? `<i class="d s${sel ? me : v} ${sel ? 'ghost' : ''} ${i === g.last ? 'last' : ''} ${win.includes(i) ? 'win' : ''}"></i>` : ''}</button>`;
    }).join('')}</div>`;
    const rot = my && L.sel != null ? `<div class="pr">${range(4).map(q => `<div><span>${QN[q]}</span><button class="btn" data-q="${q}" data-d="-1" aria-label="Twist ${QN[q]} anticlockwise">↺</button><button class="btn" data-q="${q}" data-d="1" aria-label="Twist ${QN[q]} clockwise">↻</button></div>`).join('')}</div><div class="ctrls"><button class="btn ghost" data-a="undo">Pick a different hole</button></div>` : '';
    return {
      html: status((st ? `<span class="s${me}">${st}</span>` : turnLine(ctx, g)) + ' ' + lastTwist) + `<div class="pent">${range(4).map(quad).join('')}</div>${rot}`,
      click(e) {
        const c = e.target.closest('[data-i]'), r = e.target.closest('[data-q]'), a = e.target.closest('[data-a]');
        if (c && !c.disabled) { L.sel = +c.dataset.i; ctx.redraw(); return; }
        if (r && L.sel != null) { const i = L.sel; L.sel = null; ctx.act({ t: 'move', i, q: +r.dataset.q, d: +r.dataset.d }); return; }
        if (a) { L.sel = null; ctx.redraw(); }
      }
    };
  }
};

/* =============================== GOBBLET =============================== */
export const gtop = st => st.length ? st[st.length - 1] : null;
export const gLines = (b, s) => [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].filter(L => L.every(i => { const t = gtop(b[i]); return t && t[0] === s; }));
export function gobMoves(g, s) {
  const out = [];
  for (let z = 1; z <= 3; z++) if (g.res[s][z - 1] > 0) for (let to = 0; to < 9; to++) { const t = gtop(g.b[to]); if (!t || t[1] < z) out.push({ t: 'place', z, to }); }
  for (let from = 0; from < 9; from++) { const f = gtop(g.b[from]); if (!f || f[0] !== s) continue; for (let to = 0; to < 9; to++) { if (to === from) continue; const t = gtop(g.b[to]); if (!t || t[1] < f[1]) out.push({ t: 'move', from, to }); } }
  return out;
}
export function gobApply(g, s, m) {
  if (g.turn !== s || g.over) return;
  let piece;
  if (m.t === 'place') { if (!isInt(m.z, 1, 3) || !isInt(m.to, 0, 8) || g.res[s][m.z - 1] < 1) return; piece = [s, m.z]; }
  else if (m.t === 'move') { if (!isInt(m.from, 0, 8) || !isInt(m.to, 0, 8) || m.from === m.to) return; const f = gtop(g.b[m.from]); if (!f || f[0] !== s) return; piece = f; }
  else return;
  const t = gtop(g.b[m.to]); if (t && t[1] >= piece[1]) return;
  g = cl(g);
  if (m.t === 'place') g.res[s][m.z - 1]--; else g.b[m.from].pop();
  g.b[m.to].push(piece); g.n++; g.last = m.to; g.from = m.t === 'move' ? m.from : -1;
  const theirs = gLines(g.b, 1 - s), mine = gLines(g.b, s);
  if (theirs.length) g.over = { w: 1 - s, cells: theirs.flat(), note: m.t === 'move' ? 'Lifting that piece uncovered their line.' : '' };
  else if (mine.length) g.over = { w: s, cells: mine.flat() };
  else if (g.n >= 80) g.over = { w: null, note: 'Too many moves, so it ends in a draw.' };
  else g.turn = 1 - s;
  return g;
}
const GR = [0, 13, 21, 29];
const gpiece = (s, z, cls = '') => `<svg class="gp ${cls}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${GR[z]}" fill="${T(s)}" stroke="${P(s)}" stroke-width="4"/><circle cx="32" cy="32" r="${GR[z] * .45}" fill="none" stroke="${P(s)}" stroke-width="2" opacity=".5"/></svg>`;
const gobblet = {
  name: 'Gobblet', blurb: 'Tic-tac-toe where big pieces swallow small ones.',
  icon: svg(`<path d="M30 10v60M52 10v60M10 30h60M10 52h60" stroke="var(--ink)" stroke-width="3"/><circle cx="20" cy="20" r="8" fill="var(--t0)" stroke="var(--p0)" stroke-width="3"/><circle cx="41" cy="41" r="9" fill="var(--t1)" stroke="var(--p1)" stroke-width="3"/><circle cx="41" cy="41" r="5" fill="none" stroke="var(--p1)" stroke-width="2"/><circle cx="61" cy="61" r="7" fill="var(--t0)" stroke="var(--p0)" stroke-width="3"/><circle cx="61" cy="20" r="5" fill="var(--t1)" stroke="var(--p1)" stroke-width="3"/>`),
  init: (seed, round) => ({ b: range(9).map(() => []), res: [[2, 2, 2], [2, 2, 2]], turn: round % 2, over: null, n: 0, last: -1, from: -1 }),
  apply: gobApply,
  view(ctx) {
    const { g, seat: me, local: L } = ctx, op = 1 - me, my = g.turn === me && !g.over, win = g.over && g.over.cells || [];
    if (!my) L.sel = null;
    const moves = my ? gobMoves(g, me) : [];
    const targets = L.sel ? new Set(moves.filter(m => L.sel.z ? m.t === 'place' && m.z === L.sel.z : m.t === 'move' && m.from === L.sel.from).map(m => m.to)) : new Set();
    const reserve = (s, mine) => `<div class="gres">${[1, 2, 3].map(z => range(g.res[s][z - 1]).map(k => mine ? `<button data-z="${z}" class="${L.sel && L.sel.z === z && k === 0 ? 'sel' : ''}" aria-label="Size ${z} piece" ${my ? '' : 'disabled'}>${gpiece(s, z)}</button>` : `<span>${gpiece(s, z)}</span>`).join('')).join('') || '<span class="note">none left</span>'}</div>`;
    const st = my ? (L.sel ? 'Now tap where it goes.' : 'Your turn: pick a piece from your pile or the board.') : null;
    return {
      html: status(st ? `<span class="s${me}">${st}</span>` : turnLine(ctx, g)) +
        `<div class="boards"><section><div class="gob">${g.b.map((stk, i) => {
          const t = gtop(stk), canPick = my && t && t[0] === me, tgt = targets.has(i), sel = L.sel && L.sel.from === i;
          return `<button data-i="${i}" class="${tgt ? 'tgt' : ''} ${sel ? 'sel' : ''} ${win.includes(i) ? 'win' : ''} ${i === g.last ? 'last' : ''}" aria-label="${t ? (t[0] === me ? 'Your' : 'Their') + ' size ' + t[1] + ' piece' : 'Empty square'}" ${canPick || tgt ? '' : 'disabled'}>${t ? gpiece(t[0], t[1]) : ''}${stk.length > 1 ? `<b class="under">+${stk.length - 1}</b>` : ''}</button>`;
        }).join('')}</div></section>
        <section class="small"><h3 class="s${me}" style="font:700 26px Caveat,cursive;margin:0 0 4px">Your pieces</h3>${reserve(me, true)}
        <h3 class="s${op}" style="font:700 26px Caveat,cursive;margin:14px 0 4px">${esc(ctx.names[op])}'s pieces</h3>${reserve(op, false)}
        <p class="hint">Bigger pieces can cover smaller ones, even your own. "+1" means something is hiding underneath.</p></section></div>`,
      click(e) {
        const z = e.target.closest('[data-z]'), c = e.target.closest('[data-i]');
        if (z && !z.disabled) { const v = +z.dataset.z; L.sel = L.sel && L.sel.z === v ? null : { z: v }; ctx.redraw(); return; }
        if (!c || c.disabled) return;
        const i = +c.dataset.i;
        if (targets.has(i)) { const m = L.sel.z ? { t: 'place', z: L.sel.z, to: i } : { t: 'move', from: L.sel.from, to: i }; L.sel = null; ctx.act(m); return; }
        L.sel = L.sel && L.sel.from === i ? null : { from: i }; ctx.redraw();
      }
    };
  }
};

/* =============================== MANCALA =============================== */
export function sow(b, s, p) {
  b = b.slice(); let i = s * 7 + p, n = b[i]; b[i] = 0;
  while (n) { i = (i + 1) % 14; if (i === (1 - s) * 7 + 6) continue; b[i]++; n--; }
  const extra = i === s * 7 + 6;
  if (!extra && i >= s * 7 && i < s * 7 + 6 && b[i] === 1 && b[12 - i] > 0) { b[s * 7 + 6] += b[12 - i] + 1; b[i] = 0; b[12 - i] = 0; }
  let end = false;
  const e0 = range(6).every(k => !b[k]), e1 = range(6).every(k => !b[7 + k]);
  if (e0 || e1) { for (let k = 0; k < 6; k++) { b[6] += b[k]; b[k] = 0; b[13] += b[7 + k]; b[7 + k] = 0; } end = true; }
  return { b, extra, end, lastPit: i };
}
const mancala = {
  name: 'Mancala', blurb: 'Sow seeds around the board. Most seeds in your store wins.',
  icon: svg(`<rect x="4" y="22" width="72" height="36" rx="16" fill="#f3e2c4" stroke="#8a5a2b" stroke-width="3"/><g fill="#fff" stroke="#8a5a2b" stroke-width="2"><circle cx="28" cy="32" r="5"/><circle cx="40" cy="32" r="5"/><circle cx="52" cy="32" r="5"/><circle cx="28" cy="48" r="5"/><circle cx="40" cy="48" r="5"/><circle cx="52" cy="48" r="5"/><rect x="9" y="28" width="8" height="24" rx="4"/><rect x="63" y="28" width="8" height="24" rx="4"/></g><circle cx="27" cy="47" r="2" fill="var(--p0)"/><circle cx="30" cy="49" r="2" fill="var(--p1)"/><circle cx="52" cy="31" r="2" fill="var(--p0)"/>`),
  init: (seed, round) => ({ b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: round % 2, over: null, extra: false, last: null }),
  apply(g, s, m) {
    if (m.t !== 'sow' || g.turn !== s || !isInt(m.p, 0, 5) || !g.b[s * 7 + m.p]) return;
    const r = sow(g.b, s, m.p);
    g = cl(g); g.b = r.b; g.last = [s, m.p]; g.extra = false;
    if (r.end) { const a = g.b[6], b = g.b[13]; g.over = { w: a > b ? 0 : b > a ? 1 : null, note: `Stores: blue ${a}, red ${b}.` }; }
    else if (r.extra) g.extra = true; else g.turn = 1 - s;
    return g;
  },
  view(ctx) {
    const { g, seat: me } = ctx, op = 1 - me, my = g.turn === me && !g.over;
    const pit = (s, p) => { const i = s * 7 + p, n = g.b[i], last = g.last && g.last[0] === s && g.last[1] === p;
      const seeds = range(Math.min(n, 12)).map(k => `<i style="left:${50 + 26 * Math.cos(k * 2.4) * Math.sqrt((k + 1) / 12)}%;top:${50 + 26 * Math.sin(k * 2.4) * Math.sqrt((k + 1) / 12)}%" class="s${k % 2}"></i>`).join('');
      return s === me ? `<button data-p="${p}" class="pit ${last ? 'last' : ''}" aria-label="Your pit with ${n} seeds" ${my && n ? '' : 'disabled'}>${seeds}<b>${n}</b></button>` : `<div class="pit ${last ? 'last' : ''}" aria-label="Their pit with ${n} seeds">${seeds}<b>${n}</b></div>`; };
    const st = g.extra && !g.over ? (g.turn === me ? '<span class="s' + me + '">Last seed in your store, so go again!</span>' : `${who(ctx, op)} landed in their store and goes again…`) : turnLine(ctx, g, 'Your turn: pick one of your pits (bottom row).');
    return {
      html: `<p class="tally"><b class="s${me}">You ${g.b[me * 7 + 6]}</b> · <b class="s${op}">${esc(ctx.names[op])} ${g.b[op * 7 + 6]}</b> in stores</p>` + status(st) +
        `<div class="man"><div class="store s${op}" aria-label="${esc(ctx.names[op])}'s store"><b>${g.b[op * 7 + 6]}</b></div>
        <div class="pits">${[5, 4, 3, 2, 1, 0].map(p => pit(op, p)).join('')}${[0, 1, 2, 3, 4, 5].map(p => pit(me, p)).join('')}</div>
        <div class="store s${me}" aria-label="Your store"><b>${g.b[me * 7 + 6]}</b></div></div>
        <p class="hint">Seeds go anticlockwise: along your row to the right, into your store, then round their side. Land in an empty pit of yours to steal the seeds opposite.</p>`,
      click(e) { const c = e.target.closest('[data-p]'); if (c && !c.disabled) ctx.act({ t: 'sow', p: +c.dataset.p }); }
    };
  }
};

/* ====================== CODE GAMES (Bulls & Cows, Code Breaker) ====================== */
const COLS = [['#2346c8', 'Blue'], ['#d9363f', 'Red'], ['#1f8a4c', 'Green'], ['#e08a00', 'Orange'], ['#6b3fd1', 'Purple'], ['#f2c200', 'Yellow']];
export const bcScore = (sec, gs) => { const a = gs.filter((x, i) => x === sec[i]).length; return [a, gs.filter(x => sec.includes(x)).length - a]; };
export const mmScore = (sec, gs) => { const a = gs.filter((x, i) => x === sec[i]).length; let t = 0; for (let k = 0; k < 6; k++) t += Math.min(countOf(sec, k), countOf(gs, k)); return [a, t - a]; };
function codeGame(cfg) {
  const { len, n, distinct, score, sym, fb } = cfg;
  const valid = c => Array.isArray(c) && c.length === len && c.every(x => isInt(x, 0, n - 1)) && (!distinct || new Set(c).size === len);
  const randomCode = () => distinct ? shuffle(range(n)).slice(0, len) : range(len).map(() => Math.floor(Math.random() * n));
  const pad = (ctx, L, label, done) => {
    L.cur = L.cur || [];
    return `<div class="cpad"><div class="slots">${range(len).map(k => `<span class="${L.cur[k] == null ? 'emp' : ''}">${L.cur[k] == null ? '' : sym(L.cur[k])}</span>`).join('')}</div>
      <div class="keys2">${range(n).map(x => `<button data-x="${x}" aria-label="${cfg.names ? cfg.names[x] : x}" ${L.cur.length >= len || (distinct && L.cur.includes(x)) ? 'disabled' : ''}>${sym(x)}</button>`).join('')}</div>
      <div class="ctrls"><button class="btn" data-a="back" ${L.cur.length ? '' : 'disabled'}>Back</button>${label === 'Lock in' ? '<button class="btn" data-a="rand">Random</button>' : ''}<button class="btn main" data-a="go" ${L.cur.length === len ? '' : 'disabled'}>${label}</button></div></div>`;
  };
  const padClick = (ctx, L, e, send) => {
    const x = e.target.closest('[data-x]'), a = e.target.closest('[data-a]');
    if (x && !x.disabled) { L.cur.push(+x.dataset.x); ctx.redraw(); return; }
    if (!a || a.disabled) return;
    if (a.dataset.a === 'back') L.cur.pop();
    if (a.dataset.a === 'rand') L.cur = randomCode();
    if (a.dataset.a === 'go') { const c = L.cur; L.cur = []; send(c); return; }
    ctx.redraw();
  };
  const rows = (list, mine) => list.length ? list.map((x, k) => `<li><span class="n">${k + 1}</span><span class="code">${x.c.map(sym).join('')}</span><span class="fb">${fb(x.a, x.b, len)}</span></li>`).join('') : `<li class="note">${mine ? 'No guesses yet.' : 'No guesses yet.'}</li>`;
  return {
    name: cfg.name, blurb: cfg.blurb, icon: cfg.icon,
    init: (seed, round) => ({ sec: [null, null], gs: [[], []], first: round % 2, turn: round % 2, over: null }),
    apply(g, s, m) {
      if (m.t === 'secret') { if (g.sec[s] || !valid(m.c)) return; g = cl(g); g.sec[s] = m.c; return g; }
      if (m.t !== 'guess' || !g.sec[0] || !g.sec[1] || g.turn !== s || !valid(m.c)) return;
      g = cl(g);
      const [a, b] = score(g.sec[1 - s], m.c);
      g.gs[s].push({ c: m.c, a, b }); g.turn = 1 - s;
      if (g.gs[0].length === g.gs[1].length) {
        const won = [0, 1].map(k => g.gs[k][g.gs[k].length - 1].a === len), reveal = `Codes: ${g.sec[0].map(cfg.txt).join('')} and ${g.sec[1].map(cfg.txt).join('')}.`;
        if (won[0] || won[1]) g.over = { w: won[0] && won[1] ? null : won[0] ? 0 : 1, note: won[0] && won[1] ? 'You both cracked it in the same number of guesses.' : `Cracked in ${g.gs[0].length} guesses.` };
        else if (g.gs[0].length >= cfg.max) g.over = { w: null, note: `Nobody cracked it in ${cfg.max} guesses. ${reveal}` };
      }
      return g;
    },
    view(ctx) {
      const { g, seat: me, local: L } = ctx, op = 1 - me;
      if (!g.sec[me]) return {
        html: status(`Make a secret code for ${who(ctx, op)} to crack.`) + `<p class="hint" style="margin-top:-6px">${cfg.rule}</p>` + pad(ctx, L, 'Lock in') + `<p class="hint">${who(ctx, op)} ${g.sec[op] ? 'has locked theirs in.' : 'is making theirs too.'}</p>`,
        click(e) { padClick(ctx, L, e, c => ctx.act({ t: 'secret', c })); }
      };
      const my = g.sec[op] && !g.over && g.turn === me;
      const mineDone = g.gs[me].length && g.gs[me][g.gs[me].length - 1].a === len, theirDone = g.gs[op].length && g.gs[op][g.gs[op].length - 1].a === len;
      let st = !g.sec[op] ? `Waiting for ${who(ctx, op)} to lock in their code…` : turnLine(ctx, g, `Your turn: guess ${esc(ctx.names[op])}'s code.`);
      if (!g.over && theirDone && my) st = `<span class="s${me}">${esc(ctx.names[op])} cracked your code! One last guess to tie.</span>`;
      if (!g.over && mineDone) st = `You cracked it! ${who(ctx, op)} gets one last guess to tie…`;
      return {
        html: status(st) + `<div class="boards"><section>
          <div class="who"><h3 class="s${me}">Your guesses</h3><span class="tally">${g.gs[me].length} of ${cfg.max}</span></div>
          <ol class="glist">${rows(g.gs[me], true)}</ol>${my ? pad(ctx, L, 'Guess') : ''}<p class="hint">${cfg.key}</p></section>
          <section class="small"><div class="who"><h3 class="s${op}">${esc(ctx.names[op])}'s guesses</h3><span class="tally">your code: <span class="code">${g.sec[me].map(sym).join('')}</span></span></div>
          <ol class="glist">${rows(g.gs[op], false)}</ol></section></div>`,
        click(e) { if (my) padClick(ctx, L, e, c => ctx.act({ t: 'guess', c })); }
      };
    }
  };
}
const bulls = codeGame({
  name: 'Bulls & Cows', blurb: 'Crack their secret 4-digit number before they crack yours.',
  icon: svg(`<rect x="6" y="18" width="68" height="30" rx="8" fill="#fff" stroke="var(--ink)" stroke-width="3"/><g font-family="Patrick Hand,cursive" font-size="22" fill="var(--p0)" stroke="none" text-anchor="middle"><text x="19" y="41">4</text><text x="33" y="41">7</text><text x="47" y="41">1</text><text x="61" y="41">9</text></g><circle cx="22" cy="62" r="6" fill="var(--p0)"/><circle cx="38" cy="62" r="6" fill="var(--p0)"/><circle cx="54" cy="62" r="6" fill="#fff" stroke="var(--p1)" stroke-width="3"/>`),
  len: 4, n: 10, distinct: true, max: 10, score: bcScore, txt: x => x,
  sym: x => `<b class="dg">${x}</b>`,
  fb: (a, b) => `<b class="s0">${a} bull${a === 1 ? '' : 's'}</b> · <b class="s1">${b} cow${b === 1 ? '' : 's'}</b>`,
  rule: '4 different digits. 0 can go first.',
  key: 'Bull = right digit in the right place. Cow = right digit, wrong place.'
});
const peg = x => `<i class="peg" style="background:${COLS[x][0]}"></i>`;
const codebreak = codeGame({
  name: 'Code Breaker', blurb: 'Hide a colour code. Use the clues to crack theirs first.',
  icon: svg(`<g stroke="var(--ink)" stroke-width="2"><circle cx="16" cy="22" r="7" fill="#2346c8"/><circle cx="32" cy="22" r="7" fill="#d9363f"/><circle cx="48" cy="22" r="7" fill="#f2c200"/><circle cx="64" cy="22" r="7" fill="#1f8a4c"/><circle cx="16" cy="46" r="7" fill="#d9363f"/><circle cx="32" cy="46" r="7" fill="#2346c8"/><circle cx="48" cy="46" r="7" fill="#f2c200"/><circle cx="64" cy="46" r="7" fill="#6b3fd1"/></g><circle cx="30" cy="66" r="4" fill="var(--ink)"/><circle cx="42" cy="66" r="4" fill="#fff" stroke="var(--ink)" stroke-width="2"/><circle cx="54" cy="66" r="4" fill="var(--ink)"/>`),
  len: 4, n: 6, distinct: false, max: 10, score: mmScore, names: COLS.map(c => c[1]), txt: x => COLS[x][1][0],
  sym: peg,
  fb: (a, b, len) => `<span class="pins">${'<i class="pin k"></i>'.repeat(a)}${'<i class="pin w"></i>'.repeat(b)}${'<i class="pin"></i>'.repeat(len - a - b)}</span><span class="note">${a} exact, ${b} wrong spot</span>`,
  rule: '4 pegs from 6 colours. Colours can repeat.',
  key: 'Black pin = right colour, right spot. White pin = right colour, wrong spot.'
});

/* =============================== MINESWEEPER DUEL =============================== */
export const MS = 6, MINES = 7, LIVES = 3;
export const msN = i => { const r = Math.floor(i / MS), c = i % MS, o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if ((dr || dc) && rr >= 0 && rr < MS && cc >= 0 && cc < MS) o.push(rr * MS + cc); } return o; };
export const msCount = (mines, i) => msN(i).filter(k => mines.includes(k)).length;
const randomMines = () => shuffle(range(MS * MS)).slice(0, MINES);
const mines = {
  name: 'Minesweeper Duel', blurb: 'Hide mines for them. Clear their field before you run out of lives.',
  icon: svg(`<rect x="8" y="8" width="64" height="64" rx="5" fill="#eef4ff" stroke="var(--p0)" stroke-width="3"/><path d="M29 8v64M51 8v64M8 29h64M8 51h64" stroke="#c9d6f0" stroke-width="2"/><g font-family="Patrick Hand,cursive" font-size="17" stroke="none" text-anchor="middle"><text x="18.5" y="24" fill="var(--p0)">1</text><text x="40" y="24" fill="var(--ok)">2</text><text x="18.5" y="45" fill="var(--p0)">1</text></g><circle cx="61" cy="61" r="7" fill="var(--ink)"/><path d="M61 50v22M50 61h22M53 53l16 16M69 53L53 69" stroke="var(--ink)" stroke-width="2.5"/><circle cx="58" cy="58" r="2" fill="#fff" stroke="none"/>`),
  init: (seed, round) => ({ mines: [null, null], open: [[], []], lives: [LIVES, LIVES], turn: round % 2, over: null, last: null }),
  apply(g, s, m) {
    if (m.t === 'mines') { if (g.mines[s] || !Array.isArray(m.m) || m.m.length !== MINES || new Set(m.m).size !== MINES || !m.m.every(x => isInt(x, 0, MS * MS - 1))) return; g = cl(g); g.mines[s] = m.m; return g; }
    if (m.t !== 'dig' || !g.mines[0] || !g.mines[1] || g.turn !== s || !isInt(m.i, 0, MS * MS - 1) || g.open[s].includes(m.i)) return;
    g = cl(g); const M = g.mines[1 - s], O = g.open[s];
    g.last = [s, m.i];
    if (M.includes(m.i)) { O.push(m.i); g.lives[s]--; if (!g.lives[s]) { g.over = { w: 1 - s, note: 'Out of lives.' }; return g; } }
    else {
      const q = [m.i];
      while (q.length) { const i = q.shift(); if (O.includes(i)) continue; O.push(i); if (!msCount(M, i)) msN(i).forEach(k => { if (!O.includes(k) && !M.includes(k)) q.push(k); }); }
      if (O.filter(i => !M.includes(i)).length === MS * MS - MINES) { g.over = { w: s, note: 'Field cleared.' }; return g; }
    }
    g.turn = 1 - s;
    return g;
  },
  view(ctx) {
    const { g, seat: me, local: L } = ctx, op = 1 - me, F = g.mines[me], OF = g.mines[op];
    const hearts = s => `<span class="hearts" aria-label="${g.lives[s]} lives"><small>${s === me ? 'your lives' : 'their lives'}</small> ${'♥'.repeat(g.lives[s])}<span>${'♥'.repeat(LIVES - g.lives[s])}</span></span>`;
    if (!F) {
      L.m = L.m || randomMines();
      return {
        html: status(`Hide ${MINES} mines in your field. Tap squares to move them, or Shuffle.`) +
          `<div class="msf">${range(MS * MS).map(i => `<button data-i="${i}" class="${L.m.includes(i) ? 'mine' : ''}" aria-label="${L.m.includes(i) ? 'Mine' : 'Empty'}"></button>`).join('')}</div>
          <p class="tally">${L.m.length} of ${MINES} mines placed</p>
          <div class="ctrls"><button class="btn" data-a="shuf">Shuffle</button><button class="btn" data-a="clear">Clear</button><button class="btn main" data-a="ready" ${L.m.length === MINES ? '' : 'disabled'}>Ready</button></div>
          <p class="hint">${who(ctx, op)} ${OF ? 'is ready.' : 'is hiding theirs too.'}</p>`,
        click(e) {
          const c = e.target.closest('[data-i]'), a = e.target.closest('[data-a]');
          if (c) { const i = +c.dataset.i; if (L.m.includes(i)) L.m = L.m.filter(x => x !== i); else if (L.m.length < MINES) L.m.push(i); ctx.redraw(); return; }
          if (!a || a.disabled) return;
          if (a.dataset.a === 'shuf') L.m = randomMines();
          if (a.dataset.a === 'clear') L.m = [];
          if (a.dataset.a === 'ready') { ctx.act({ t: 'mines', m: L.m }); return; }
          ctx.redraw();
        }
      };
    }
    const my = OF && !g.over && g.turn === me;
    let msg = '';
    if (g.last) { const [s, i] = g.last, boom = g.mines[1 - s].includes(i); msg = `${s === me ? 'You' : esc(ctx.names[s])} dug ${'ABCDEF'[i % MS]}${Math.floor(i / MS) + 1}: ${boom ? 'boom! Lost a life.' : 'safe.'}`; }
    const field = (owner, digger, click) => { const M = g.mines[owner], O = g.open[digger];
      return range(MS * MS).map(i => { const o = O.includes(i), mine = M && M.includes(i), n = o && !mine ? msCount(M, i) : 0, show = g.over || owner === me;
        const cls = o ? (mine ? 'boom' : 'open') : (show && mine ? 'mine' : ''), last = g.last && g.last[0] === digger && g.last[1] === i ? ' last' : '';
        const lab = `${'ABCDEF'[i % MS]}${Math.floor(i / MS) + 1}`;
        return click ? `<button data-i="${i}" class="${cls}${last}" aria-label="${lab}${o ? (mine ? ' mine' : ' ' + n) : ''}" ${my && !o ? '' : 'disabled'}>${o && !mine && n ? `<b class="n${n}">${n}</b>` : ''}</button>` : `<div class="${cls}${last}">${o && !mine && n ? `<b class="n${n}">${n}</b>` : ''}</div>`; }).join(''); };
    return {
      html: status(!OF ? `Waiting for ${who(ctx, op)} to hide their mines…` : turnLine(ctx, g, `Your turn: dig in ${esc(ctx.names[op])}'s field.`)) + (msg ? `<p class="hint" style="margin:-6px 0 12px">${msg}</p>` : '') +
        `<div class="boards"><section><div class="who"><h3 class="s${op}">${esc(ctx.names[op])}'s field</h3>${hearts(me)}</div><div class="msf op">${field(op, me, true)}</div>
        <p class="hint">Numbers count mines touching that square. ${MINES} mines. Hit one and you lose a heart.</p></section>
        <section class="small"><div class="who"><h3 class="s${me}">Your field</h3>${hearts(op)}</div><div class="msf">${field(me, op, false)}</div></section></div>`,
      click(e) { const c = e.target.closest('[data-i]'); if (c && !c.disabled) ctx.act({ t: 'dig', i: +c.dataset.i }); }
    };
  }
};

/* =============================== QUORIDOR =============================== */
export const QN7 = 7, QW = 6;
const qkey = (o, r, c) => o + r + ',' + c;
export const qGoal = s => s === 0 ? 0 : QN7 - 1;
export function qBlocked(W, a, b) {
  const ra = Math.floor(a / QN7), ca = a % QN7, rb = Math.floor(b / QN7), cb = b % QN7;
  if (ca === cb) { const r = Math.min(ra, rb); return W.has(qkey('h', r, ca)) || W.has(qkey('h', r, ca - 1)); }
  const c = Math.min(ca, cb); return W.has(qkey('v', ra, c)) || W.has(qkey('v', ra - 1, c));
}
const qAdj = i => { const r = Math.floor(i / QN7), c = i % QN7, o = []; if (r > 0) o.push(i - QN7); if (r < QN7 - 1) o.push(i + QN7); if (c > 0) o.push(i - 1); if (c < QN7 - 1) o.push(i + 1); return o; };
export const qSet = walls => new Set(walls.map(w => qkey(w[0], w[1], w[2])));
export function qDist(W, from, goalRow) {
  const seen = new Map([[from, 0]]), q = [from];
  while (q.length) { const i = q.shift(), d = seen.get(i); if (Math.floor(i / QN7) === goalRow) return d; for (const j of qAdj(i)) if (!seen.has(j) && !qBlocked(W, i, j)) { seen.set(j, d + 1); q.push(j); } }
  return Infinity;
}
export function qSteps(g, s, W = qSet(g.walls)) {
  const me = g.pos[s], op = g.pos[1 - s], out = [];
  for (const n of qAdj(me)) {
    if (qBlocked(W, me, n)) continue;
    if (n !== op) { out.push(n); continue; }
    const beyond = n + (n - me), straightOk = (Math.abs(n - me) === 1 ? Math.floor(beyond / QN7) === Math.floor(n / QN7) : beyond >= 0 && beyond < QN7 * QN7);
    if (straightOk && !qBlocked(W, n, beyond)) { out.push(beyond); continue; }
    for (const d of qAdj(n)) if (d !== me && d !== beyond && !qBlocked(W, n, d)) out.push(d);
  }
  return out;
}
export function qWallOk(g, o, r, c, W = qSet(g.walls)) {
  if ((o !== 'h' && o !== 'v') || !isInt(r, 0, QN7 - 2) || !isInt(c, 0, QN7 - 2)) return false;
  if (W.has(qkey(o, r, c)) || W.has(qkey(o === 'h' ? 'v' : 'h', r, c))) return false;
  if (o === 'h' && (W.has(qkey('h', r, c - 1)) || W.has(qkey('h', r, c + 1)))) return false;
  if (o === 'v' && (W.has(qkey('v', r - 1, c)) || W.has(qkey('v', r + 1, c)))) return false;
  const W2 = new Set(W); W2.add(qkey(o, r, c));
  return qDist(W2, g.pos[0], qGoal(0)) < Infinity && qDist(W2, g.pos[1], qGoal(1)) < Infinity;
}
export function qApply(g, s, m) {
  if (g.turn !== s || g.over) return;
  if (m.t === 'step') { if (!isInt(m.to, 0, QN7 * QN7 - 1) || !qSteps(g, s).includes(m.to)) return; g = cl(g); g.pos[s] = m.to; g.last = ['step', s]; }
  else if (m.t === 'wall') { if (g.wl[s] < 1 || !qWallOk(g, m.o, m.r, m.c)) return; g = cl(g); g.walls.push([m.o, m.r, m.c]); g.wl[s]--; g.last = ['wall', s]; }
  else return;
  g.n++;
  if (Math.floor(g.pos[s] / QN7) === qGoal(s)) g.over = { w: s };
  else if (g.n >= 200) g.over = { w: null, note: 'Too many moves, so it ends in a draw.' };
  else g.turn = 1 - s;
  return g;
}
const QU = 44, QG = 10, QS = QU + QG, QSZ = QN7 * QS - QG;
const quoridor = {
  name: 'Quoridor', blurb: 'Race to the far side. Drop walls to block their path.',
  icon: svg(`<g fill="#fff" stroke="var(--line)" stroke-width="2">${[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<rect x="${8 + c * 17}" y="${8 + r * 17}" width="13" height="13" rx="2"/>`).join('')).join('')}</g><rect x="7" y="38" width="30" height="5" rx="2" fill="#8a5a2b"/><rect x="55" y="22" width="5" height="30" rx="2" fill="#8a5a2b"/><circle cx="31.5" cy="65.5" r="6" fill="var(--p0)"/><circle cx="48.5" cy="14.5" r="6" fill="var(--p1)"/>`),
  init: (seed, round) => ({ pos: [(QN7 - 1) * QN7 + 3, 3], walls: [], wl: [QW, QW], turn: round % 2, over: null, n: 0, last: null }),
  apply: qApply,
  view(ctx) {
    const { g, seat: me, local: L } = ctx, op = 1 - me, my = g.turn === me && !g.over, W = qSet(g.walls);
    if (!my) { L.mode = 'step'; L.pre = null; }
    L.mode = L.mode || 'step';
    const steps = my && L.mode === 'step' ? new Set(qSteps(g, me, W)) : new Set();
    const xy = i => [(i % QN7) * QS, Math.floor(i / QN7) * QS];
    const wallRect = (o, r, c, cls) => o === 'h' ? `<rect class="${cls}" x="${c * QS}" y="${r * QS + QU}" width="${QS + QU}" height="${QG}" rx="4"/>` : `<rect class="${cls}" x="${c * QS + QU}" y="${r * QS}" width="${QG}" height="${QS + QU}" rx="4"/>`;
    let body = '';
    for (let i = 0; i < QN7 * QN7; i++) {
      const [x, y] = xy(i), row = Math.floor(i / QN7), home = row === qGoal(me) ? 'h' + me : row === qGoal(op) ? 'h' + op : '';
      const can = steps.has(i) || (L.mode !== 'step' && my && row < QN7 - 1 && i % QN7 < QN7 - 1);
      body += `<rect class="cell ${home} ${steps.has(i) ? 'ok' : ''}" x="${x}" y="${y}" width="${QU}" height="${QU}" rx="6" ${can ? `data-i="${i}"` : ''}/>`;
      if (steps.has(i)) body += `<circle cx="${x + QU / 2}" cy="${y + QU / 2}" r="6" fill="var(--p${me})" opacity=".45" pointer-events="none"/>`;
    }
    g.walls.forEach(w => body += wallRect(w[0], w[1], w[2], 'wall'));
    const pre = L.pre, preOk = pre && qWallOk(g, pre.o, pre.r, pre.c, W);
    if (pre) body += wallRect(pre.o, pre.r, pre.c, preOk ? 'pre' : 'pre bad');
    [0, 1].forEach(s => { const [x, y] = xy(g.pos[s]); body += `<circle cx="${x + QU / 2}" cy="${y + QU / 2}" r="15" fill="var(--p${s})" stroke="#fff" stroke-width="3" pointer-events="none"/>`; });
    const st = !my ? turnLine(ctx, g) : L.mode === 'step' ? `<span class="s${me}">Your turn: tap a dotted square to move, or place a wall.</span>` : `<span class="s${me}">Tap a square: the wall goes ${L.mode === 'h' ? (me === 0 ? 'along its bottom edge' : 'along its top edge') : (me === 0 ? 'down its right edge' : 'down its left edge')}.</span>`;
    return {
      html: `<p class="tally"><b class="s${me}">You: ${g.wl[me]} walls</b> · <b class="s${op}">${esc(ctx.names[op])}: ${g.wl[op]} walls</b></p>` + status(st) +
        `<svg class="qb ${me === 1 ? 'flip' : ''}" viewBox="-4 -4 ${QSZ + 8} ${QSZ + 8}" role="img" aria-label="Quoridor board">${body}</svg>` +
        (my ? `<div class="ctrls"><button class="btn ${L.mode === 'step' ? 'main' : ''}" data-m="step">Move</button><button class="btn ${L.mode === 'h' ? 'main' : ''}" data-m="h" ${g.wl[me] ? '' : 'disabled'}>Wall ━</button><button class="btn ${L.mode === 'v' ? 'main' : ''}" data-m="v" ${g.wl[me] ? '' : 'disabled'}>Wall ┃</button>${pre ? `<button class="btn main" data-a="place" ${preOk ? '' : 'disabled'}>Place wall</button>` : ''}</div>${pre && !preOk ? '<p class="hint" style="color:var(--p1)">That wall overlaps another or blocks a path completely. Try another spot.</p>' : ''}` : '') +
        `<p class="hint">Get your piece to the ${me === 0 ? 'top' : 'far'} row (shaded ${me === 0 ? 'blue' : 'red'}). Walls are 2 squares long and can't fully block anyone.</p>`,
      click(e) {
        const m = e.target.closest('[data-m]'), a = e.target.closest('[data-a]'), c = e.target.closest('[data-i]');
        if (m && !m.disabled) { L.mode = m.dataset.m; L.pre = null; ctx.redraw(); return; }
        if (a && !a.disabled && L.pre) { const p = L.pre; L.pre = null; L.mode = 'step'; ctx.act({ t: 'wall', o: p.o, r: p.r, c: p.c }); return; }
        if (!c) return;
        const i = +c.dataset.i;
        if (L.mode === 'step') { if (steps.has(i)) ctx.act({ t: 'step', to: i }); return; }
        L.pre = { o: L.mode, r: Math.floor(i / QN7), c: i % QN7 }; ctx.redraw();
      }
    };
  }
};

/* =============================== CAPTURE THE FLAG (hidden army) =============================== */
// ranks: 0 flag, 11 bomb, 1 spy, 2 scout, 3 miner, 5, 7, 9, 10
export const ARMY = [0, 11, 11, 10, 9, 7, 5, 3, 3, 2, 2, 1];
export const RNAME = { 0: 'Flag', 11: 'Bomb', 1: 'Spy', 2: 'Scout', 3: 'Miner', 5: 'Captain', 7: 'Major', 9: 'General', 10: 'Marshal' };
export const RSHORT = { 0: '⚑', 11: '✹', 1: 'S', 2: '2', 3: '3', 5: '5', 7: '7', 9: '9', 10: '10' };
export const CN = 6;
export const homeCell = (s, k) => s === 0 ? 24 + k : 11 - k;
export const fight = (a, d) => d === 0 ? 1 : d === 11 ? (a === 3 ? 1 : -1) : a === 1 && d === 10 ? 1 : a > d ? 1 : a === d ? 0 : -1;
export function ctfMoves(g, s) {
  const out = [];
  g.b.forEach((p, i) => {
    if (!p || p.s !== s || p.r === 0 || p.r === 11) return;
    const r = Math.floor(i / CN), c = i % CN;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      for (let k = 1; k < CN; k++) {
        const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= CN || cc < 0 || cc >= CN) break;
        const j = rr * CN + cc, t = g.b[j];
        if (t && t.s === s) break;
        out.push({ t: 'mv', from: i, to: j });
        if (t || p.r !== 2) break;
      }
    }
  });
  return out;
}
export function ctfApply(g, s, m) {
  if (m.t === 'army') {
    if (g.ready[s] || !Array.isArray(m.a) || m.a.length !== 12 || [...m.a].sort((x, y) => x - y).join() !== [...ARMY].sort((x, y) => x - y).join()) return;
    g = cl(g); m.a.forEach((r, k) => g.b[homeCell(s, k)] = { s, r, k: 0, m: 0 }); g.ready[s] = 1; return g;
  }
  if (m.t !== 'mv' || !g.ready[0] || !g.ready[1] || g.turn !== s || g.over) return;
  if (!ctfMoves(g, s).some(x => x.from === m.from && x.to === m.to)) return;
  g = cl(g);
  const p = g.b[m.from], t = g.b[m.to], far = Math.abs(m.to - m.from) !== 1 && Math.abs(m.to - m.from) !== CN;
  p.m = 1; if (far) p.k = 1;
  g.b[m.from] = null; g.last = { from: m.from, to: m.to, s };
  if (!t) g.b[m.to] = p;
  else {
    const res = fight(p.r, t.r); g.last.f = [p.r, t.r, res];
    if (res > 0) { p.k = 1; g.b[m.to] = p; if (t.r === 0) { g.over = { w: s, note: 'The flag was captured.' }; return g; } }
    else if (res < 0) t.k = 1; else g.b[m.to] = null;
  }
  g.n++;
  if (!ctfMoves(g, 1 - s).length) g.over = { w: s, note: 'The other army has no pieces left that can move.' };
  else if (!ctfMoves(g, s).length) g.over = { w: 1 - s, note: 'No pieces left that can move.' };
  else if (g.n >= 300) g.over = { w: null, note: 'Too many moves, so it ends in a draw.' };
  else g.turn = 1 - s;
  return g;
}
export const randomArmy = () => shuffle(ARMY);
const flag = {
  name: 'Capture the Flag', blurb: "Hidden army ranks. Find and grab their flag (Stratego style).",
  icon: svg(`<rect x="8" y="8" width="64" height="64" rx="6" fill="#f4f8ee" stroke="var(--ink)" stroke-width="3"/><rect x="14" y="48" width="16" height="16" rx="3" fill="var(--t0)" stroke="var(--p0)" stroke-width="2.5"/><rect x="50" y="16" width="16" height="16" rx="3" fill="var(--t1)" stroke="var(--p1)" stroke-width="2.5"/><text x="22" y="61" font-family="Patrick Hand,cursive" font-size="13" text-anchor="middle" fill="var(--p0)" stroke="none">9</text><text x="58" y="29" font-family="Patrick Hand,cursive" font-size="13" text-anchor="middle" fill="var(--p1)" stroke="none">?</text><path d="M38 60V26" stroke="var(--ink)" stroke-width="3"/><path d="M38 26l16 6-16 6" fill="var(--hl)" stroke="var(--ink)" stroke-width="2.5"/>`),
  init: (seed, round) => ({ b: Array(CN * CN).fill(null), ready: [0, 0], turn: round % 2, over: null, n: 0, last: null }),
  apply: ctfApply,
  view(ctx) {
    const { g, seat: me, local: L } = ctx, op = 1 - me, vi = v => me === 0 ? v : CN * CN - 1 - v;
    const tok = (p, cls = '') => { const mine = p.s === me, show = mine || p.k || g.over; return `<span class="tok s${p.s} ${show ? '' : 'hid'} ${cls}">${show ? `<b>${RSHORT[p.r]}</b><small>${RNAME[p.r]}</small>` : '<b>?</b>'}</span>`; };
    const legend = `<p class="hint">Higher number wins a fight. Equal: both go. <b>Spy</b> beats the Marshal if it attacks first. <b>Bombs</b> beat everything except Miners. <b>Scouts</b> move any distance in a straight line. Bombs and the Flag never move.</p>`;
    if (!g.ready[me]) {
      L.a = L.a || randomArmy();
      return {
        html: status('Set up your army. Tap two pieces to swap them, or Shuffle.') +
          `<div class="ctf setup">${range(12).map(k => `<button data-k="${k}" class="${L.swap === k ? 'sel' : ''}" aria-label="${RNAME[L.a[k]]}">${tok({ s: me, r: L.a[k] })}</button>`).join('')}</div>
          <p class="note" style="margin:6px 0 0">Bottom row is your back row. Top row faces the enemy.</p>
          <div class="ctrls"><button class="btn" data-a="shuf">Shuffle</button><button class="btn main" data-a="ready">Ready</button></div>
          <p class="hint">${who(ctx, op)} ${g.ready[op] ? 'is ready.' : 'is setting up too.'}</p>${legend}`,
        click(e) {
          const c = e.target.closest('[data-k]'), a = e.target.closest('[data-a]');
          if (c) { const k = +c.dataset.k; if (L.swap == null) L.swap = k; else { [L.a[L.swap], L.a[k]] = [L.a[k], L.a[L.swap]]; L.swap = null; } ctx.redraw(); return; }
          if (!a) return;
          if (a.dataset.a === 'shuf') { L.a = randomArmy(); L.swap = null; ctx.redraw(); }
          else ctx.act({ t: 'army', a: L.a });
        }
      };
    }
    const my = g.ready[op] && !g.over && g.turn === me;
    if (!my) L.sel = null;
    const moves = my ? ctfMoves(g, me) : [];
    const movers = new Set(moves.map(m => m.from)), tg = L.sel != null ? new Set(moves.filter(m => m.from === L.sel).map(m => m.to)) : new Set();
    let msg = '';
    if (g.last && g.last.f) {
      const [a, d, res] = g.last.f, att = g.last.s === me ? 'Your' : `${esc(ctx.names[g.last.s])}'s`, def = g.last.s === me ? 'their' : 'your';
      msg = `${att} ${RNAME[a]} attacked ${def} ${RNAME[d]}: ${res > 0 ? `the ${RNAME[a]} won.` : res < 0 ? `the ${RNAME[d]} won.` : 'both are gone.'}`;
    }
    const lost = s => { const have = g.b.filter(p => p && p.s === s).map(p => p.r), left = ARMY.slice(); have.forEach(r => left.splice(left.indexOf(r), 1)); return left; };
    return {
      html: status(!g.ready[op] ? `Waiting for ${who(ctx, op)} to set up…` : turnLine(ctx, g, L.sel != null ? 'Now tap where it goes.' : 'Your turn: pick a piece to move.')) + (msg ? `<p class="hint" style="margin:-6px 0 12px">${msg}</p>` : '') +
        `<div class="boards"><section><div class="ctf">${range(CN * CN).map(v => {
          const i = vi(v), p = g.b[i], last = g.last && (g.last.to === i || g.last.from === i);
          const can = movers.has(i) || tg.has(i);
          return `<button data-i="${i}" class="${tg.has(i) ? 'tgt' : ''} ${L.sel === i ? 'sel' : ''} ${last ? 'last' : ''}" aria-label="${p ? (p.s === me ? 'Your ' + RNAME[p.r] : p.k ? 'Their ' + RNAME[p.r] : 'Hidden enemy piece') : 'Empty'}" ${can ? '' : 'disabled'}>${p ? tok(p) : ''}</button>`;
        }).join('')}</div></section>
        <section class="small"><h3 class="s${me}" style="font:700 26px Caveat,cursive;margin:0">You lost</h3><p class="lostp">${lost(me).map(r => tok({ s: me, r, k: 1 })).join('') || '<span class="note">nothing yet</span>'}</p>
        <h3 class="s${op}" style="font:700 26px Caveat,cursive;margin:10px 0 0">${esc(ctx.names[op])} lost</h3><p class="lostp">${lost(op).map(r => tok({ s: op, r, k: 1 })).join('') || '<span class="note">nothing yet</span>'}</p>${legend}</section></div>`,
      click(e) {
        const c = e.target.closest('[data-i]'); if (!c || c.disabled) return;
        const i = +c.dataset.i;
        if (tg.has(i)) { const from = L.sel; L.sel = null; ctx.act({ t: 'mv', from, to: i }); return; }
        L.sel = L.sel === i ? null : i; ctx.redraw();
      }
    };
  }
};

export const GAMES2 = { othello, pentago, gobblet, mancala, bulls, codebreak, mines, quoridor, flag };
export const ORDER2 = ['othello', 'pentago', 'gobblet', 'mancala', 'bulls', 'codebreak', 'mines', 'quoridor', 'flag'];
