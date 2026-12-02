// All eight games. Each game is pure logic (init/apply) plus a view.
// apply(state, seat, move) returns a NEW state, or undefined if the move isn't allowed.

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const cl = o => JSON.parse(JSON.stringify(o));
export const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const shuffle = (arr, r = Math.random) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const who = (ctx, s) => `<span class="s${s}">${esc(ctx.names[s])}</span>`;
export const status = h => `<p class="status">${h}</p>`;
export const turnLine = (ctx, g, yours = 'Your turn.') => g.over ? '' : g.turn === ctx.seat ? `<span class="s${ctx.seat}">${yours}</span>` : `${who(ctx, g.turn)}'s turn…`;
export const strike = (lines, n) => `<svg class="strk" viewBox="0 0 ${n} ${n}" preserveAspectRatio="none">${lines.map(L => {
  const a = L[0], b = L[L.length - 1], x1 = a % n + .5, y1 = Math.floor(a / n) + .5, x2 = b % n + .5, y2 = Math.floor(b / n) + .5, dx = (x2 - x1) * .08, dy = (y2 - y1) * .08;
  return `<line x1="${x1 - dx}" y1="${y1 - dy}" x2="${x2 + dx}" y2="${y2 + dy}"/>`;
}).join('')}</svg>`;
export const svg = (body, vb = '0 0 80 80') => `<svg viewBox="${vb}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/* =============================== BINGO =============================== */
export const BL = (() => { const L = []; for (let i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].map(j => i * 5 + j)); L.push([0, 1, 2, 3, 4].map(j => j * 5 + i)); } L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]); return L; })();
export const bLines = (grid, called) => BL.filter(L => L.every(i => called.includes(grid[i])));
const letters = n => `<div class="letters">${'BINGO'.split('').map((c, i) => `<span class="${i < n ? 'on' : ''}">${c}</span>`).join('')}</div>`;
const isPerm25 = a => Array.isArray(a) && a.length === 25 && [...a].sort((x, y) => x - y).every((v, i) => v === i + 1);

const bingo = {
  name: 'Bingo', blurb: 'Fill 1–25, take turns calling numbers. First to 5 lines.',
  icon: svg(`<rect x="8" y="8" width="64" height="64" rx="4" fill="#fff" stroke="var(--p0)" stroke-width="3"/><path d="M29 8v64M51 8v64M8 29h64M8 51h64" stroke="var(--line)" stroke-width="2"/><g font-family="Patrick Hand,cursive" font-size="15" fill="var(--p0)" stroke="none" text-anchor="middle"><text x="18.5" y="24">7</text><text x="40" y="24">2</text><text x="61.5" y="24">9</text><text x="18.5" y="45">4</text><text x="40" y="45">1</text><text x="61.5" y="45">5</text><text x="18.5" y="66">8</text><text x="40" y="66">3</text><text x="61.5" y="66">6</text></g><path d="M12 40h56" stroke="var(--p1)" stroke-width="4"/>`),
  init: (seed, round) => ({ grids: [null, null], called: [], by: [], turn: round % 2, over: null }),
  apply(g, s, m) {
    g = cl(g);
    if (m.t === 'grid') { if (g.grids[s] || !isPerm25(m.grid)) return; g.grids[s] = m.grid; return g; }
    if (m.t === 'call') {
      if (!g.grids[0] || !g.grids[1] || g.turn !== s || !isInt(m.n, 1, 25) || g.called.includes(m.n)) return;
      g.called.push(m.n); g.by.push(s);
      const a = bLines(g.grids[0], g.called).length >= 5, b = bLines(g.grids[1], g.called).length >= 5;
      if (a || b) g.over = { w: a && b ? null : a ? 0 : 1 }; else g.turn = 1 - s;
      return g;
    }
  },
  view(ctx) {
    const { g, seat: me, local: L } = ctx, op = 1 - me, G = g.grids[me], O = g.grids[op];
    if (!G) {
      L.grid = L.grid || Array(25).fill(null);
      const next = L.grid.filter(v => v != null).length + 1;
      return {
        html: status(next <= 25 ? 'Tap the boxes in the order you like to write 1 to 25, or press Shuffle.' : 'Grid full. Press Ready.') +
          `<div class="gw"><div class="grid5">${L.grid.map((v, i) => `<button class="c ${v == null ? 'empty' : ''}" data-i="${i}" aria-label="${v == null ? 'Empty box' : v}">${v ?? ''}</button>`).join('')}</div></div>
          <div class="ctrls"><button class="btn" data-a="shuf">Shuffle</button><button class="btn" data-a="undo" ${next === 1 ? 'disabled' : ''}>Undo</button><button class="btn" data-a="clear" ${next === 1 ? 'disabled' : ''}>Clear</button><button class="btn main" data-a="ready" ${next <= 25 ? 'disabled' : ''}>Ready</button></div>
          <p class="hint">${who(ctx, op)} ${O ? 'is ready and waiting.' : 'is filling their grid too.'}</p>`,
        click(e) {
          const c = e.target.closest('[data-i]'), b = e.target.closest('[data-a]');
          if (c) { const i = +c.dataset.i; if (L.grid[i] == null) { L.grid[i] = L.grid.filter(v => v != null).length + 1; ctx.redraw(); } return; }
          if (!b) return;
          const a = b.dataset.a;
          if (a === 'shuf') L.grid = shuffle(Array.from({ length: 25 }, (_, i) => i + 1));
          if (a === 'clear') L.grid = Array(25).fill(null);
          if (a === 'undo') { const mx = Math.max(...L.grid.map(v => v ?? 0)); if (mx) L.grid[L.grid.indexOf(mx)] = null; }
          if (a === 'ready') { ctx.act({ t: 'grid', grid: L.grid }); return; }
          ctx.redraw();
        }
      };
    }
    const myTurn = O && !g.over && g.turn === me;
    const ml = bLines(G, g.called), ol = O ? bLines(O, g.called) : [];
    const last = g.called[g.called.length - 1];
    const st = !O ? `Waiting for ${who(ctx, op)} to finish their grid…` : turnLine(ctx, g, 'Your turn: tap a number on your grid.');
    return {
      html: status(st) + `<div class="boards">
        <section><div class="who"><h3 class="s${me}">You</h3>${letters(Math.min(5, ml.length))}</div>
          <div class="gw"><div class="grid5">${G.map(n => { const x = g.called.includes(n); return `<button class="c ${x ? 'x' : ''} ${n === last ? 'last' : ''}" data-n="${n}" ${!myTurn || x ? 'disabled' : ''}>${n}</button>`; }).join('')}</div>${strike(ml, 5)}</div></section>
        <section class="small"><div class="who"><h3 class="s${op}">${esc(ctx.names[op])}</h3>${letters(Math.min(5, ol.length))}</div>
          <div class="gw"><div class="grid5 op">${Array.from({ length: 25 }, (_, i) => { const x = O && g.called.includes(O[i]); return g.over && O ? `<div class="c ${x ? 'x' : ''}">${O[i]}</div>` : `<div class="c hid ${x ? 'x' : ''}">${x ? '' : '?'}</div>`; }).join('')}</div>${strike(ol, 5)}</div>
          <p class="hint">Their numbers stay hidden till the end.</p>
          <div class="log">${g.called.map((n, k) => `<span class="s${g.by[k]}">${n}</span>`).join('')}</div></section></div>`,
      click(e) { const c = e.target.closest('[data-n]'); if (c && !c.disabled) ctx.act({ t: 'call', n: +c.dataset.n }); }
    };
  }
};

/* =============================== TIC-TAC-TOE =============================== */
export const TL = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const xo = s => s === 0
  ? `<svg class="m" viewBox="0 0 100 100"><path d="M22 22L80 79M79 21L23 78" stroke="var(--p0)" stroke-width="10" stroke-linecap="round" fill="none"/></svg>`
  : `<svg class="m" viewBox="0 0 100 100"><ellipse cx="50" cy="51" rx="31" ry="29" fill="none" stroke="var(--p1)" stroke-width="10" transform="rotate(-8 50 50)"/></svg>`;
const ttt = {
  name: 'Tic-tac-toe', blurb: 'Three in a row. Quick and classic.',
  icon: svg(`<path d="M30 10v60M52 10v60M10 30h60M10 52h60" stroke="var(--ink)" stroke-width="3"/><path d="M14 14l11 11M25 14L14 25M57 57l10 10M67 57L57 67" stroke="var(--p0)" stroke-width="4"/><circle cx="41" cy="41" r="6.5" stroke="var(--p1)" stroke-width="4"/><circle cx="62" cy="19" r="6.5" stroke="var(--p1)" stroke-width="4"/>`),
  init: (seed, round) => ({ b: Array(9).fill(-1), turn: round % 2, over: null }),
  apply(g, s, m) {
    if (m.t !== 'put' || g.turn !== s || !isInt(m.i, 0, 8) || g.b[m.i] !== -1) return;
    g = cl(g); g.b[m.i] = s;
    const w = TL.find(L => L.every(k => g.b[k] === s));
    if (w) g.over = { w: s, line: w }; else if (g.b.every(v => v !== -1)) g.over = { w: null }; else g.turn = 1 - s;
    return g;
  },
  view(ctx) {
    const { g, seat: me } = ctx, my = g.turn === me && !g.over;
    return {
      html: status(`${turnLine(ctx, g, 'Your turn.')} <span class="note">You're ${me === 0 ? 'X (blue)' : 'O (red)'}.</span>`) +
        `<div class="ttt">${g.b.map((v, i) => `<button data-i="${i}" aria-label="${v === -1 ? 'Empty square' : v === 0 ? 'X' : 'O'}" ${!my || v !== -1 ? 'disabled' : ''}>${v === -1 ? '' : xo(v)}</button>`).join('')}${g.over && g.over.line ? strike([g.over.line], 3) : ''}</div>`,
      click(e) { const c = e.target.closest('[data-i]'); if (c && !c.disabled) ctx.act({ t: 'put', i: +c.dataset.i }); }
    };
  }
};

/* =============================== CONNECT FOUR =============================== */
export const c4win = (b, r, c, s) => {
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [[r, c]];
    for (const d of [1, -1]) { let rr = r + dr * d, cc = c + dc * d; while (rr >= 0 && rr < 6 && cc >= 0 && cc < 7 && b[rr * 7 + cc] === s) { cells.push([rr, cc]); rr += dr * d; cc += dc * d; } }
    if (cells.length >= 4) return cells.map(([a, b2]) => a * 7 + b2);
  }
  return null;
};
const four = {
  name: 'Connect Four', blurb: 'Drop discs, line up four in any direction.',
  icon: svg(`<rect x="6" y="16" width="68" height="56" rx="8" fill="#f2c200"/>${[0, 1, 2, 3].map(c => [0, 1, 2].map(r => `<circle cx="${18 + c * 15}" cy="${29 + r * 16}" r="6" fill="${(r === 2 && c < 3) ? (c % 2 ? 'var(--p1)' : 'var(--p0)') : (r === 1 && c === 1) ? 'var(--p0)' : (r === 1 && c === 2) ? 'var(--p1)' : '#fff'}"/>`).join('')).join('')}`),
  init: (seed, round) => ({ b: Array(42).fill(-1), turn: round % 2, over: null, last: -1 }),
  apply(g, s, m) {
    if (m.t !== 'drop' || g.turn !== s || !isInt(m.c, 0, 6)) return;
    let r = 5; while (r >= 0 && g.b[r * 7 + m.c] !== -1) r--;
    if (r < 0) return;
    g = cl(g); g.b[r * 7 + m.c] = s; g.last = r * 7 + m.c;
    const w = c4win(g.b, r, m.c, s);
    if (w) g.over = { w: s, cells: w }; else if (g.b.every(v => v !== -1)) g.over = { w: null }; else g.turn = 1 - s;
    return g;
  },
  view(ctx) {
    const { g, seat: me } = ctx, my = g.turn === me && !g.over, win = g.over && g.over.cells || [];
    return {
      html: status(`${turnLine(ctx, g, 'Your turn: tap a column.')} <span class="note">You're ${me === 0 ? 'blue' : 'red'}.</span>`) +
        `<div class="c4">${[0, 1, 2, 3, 4, 5, 6].map(c => `<button data-c="${c}" aria-label="Column ${c + 1}" ${!my || g.b[c] !== -1 ? 'disabled' : ''}>${[0, 1, 2, 3, 4, 5].map(r => { const i = r * 7 + c, v = g.b[i]; return `<i class="${v === -1 ? '' : 's' + v} ${win.includes(i) ? 'win' : ''} ${i === g.last ? 'last' : ''}"></i>`; }).join('')}</button>`).join('')}</div>`,
      click(e) { const c = e.target.closest('[data-c]'); if (c && !c.disabled) ctx.act({ t: 'drop', c: +c.dataset.c }); }
    };
  }
};

/* =============================== DOTS AND BOXES =============================== */
export const DN = 4; // boxes per side
const dots = {
  name: 'Dots and Boxes', blurb: 'Join the dots. Close a box to score and go again.',
  icon: svg(`<rect x="16" y="16" width="24" height="24" fill="var(--t0)"/><path d="M16 16h24v24H16zM40 16h24M40 40v24" stroke="var(--p0)" stroke-width="3.5"/><path d="M16 40v24M40 64h24" stroke="var(--p1)" stroke-width="3.5"/>${[16, 40, 64].map(y => [16, 40, 64].map(x => `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--ink)" stroke="none"/>`).join('')).join('')}`),
  init: (seed, round) => ({ h: Array((DN + 1) * DN).fill(-1), v: Array(DN * (DN + 1)).fill(-1), box: Array(DN * DN).fill(-1), turn: round % 2, over: null, last: null }),
  apply(g, s, m) {
    if (m.t !== 'edge' || g.turn !== s || (m.k !== 'h' && m.k !== 'v') || !isInt(m.i, 0, DN * (DN + 1) - 1) || g[m.k][m.i] !== -1) return;
    g = cl(g); g[m.k][m.i] = s; g.last = [m.k, m.i];
    const full = (r, c) => g.h[r * DN + c] !== -1 && g.h[(r + 1) * DN + c] !== -1 && g.v[r * (DN + 1) + c] !== -1 && g.v[r * (DN + 1) + c + 1] !== -1;
    const cand = m.k === 'h' ? [[Math.floor(m.i / DN) - 1, m.i % DN], [Math.floor(m.i / DN), m.i % DN]] : [[Math.floor(m.i / (DN + 1)), m.i % (DN + 1) - 1], [Math.floor(m.i / (DN + 1)), m.i % (DN + 1)]];
    let got = 0;
    for (const [r, c] of cand) { if (r < 0 || r >= DN || c < 0 || c >= DN) continue; if (g.box[r * DN + c] === -1 && full(r, c)) { g.box[r * DN + c] = s; got++; } }
    if (g.box.every(b => b !== -1)) { const a = g.box.filter(b => b === 0).length, b = DN * DN - a; g.over = { w: a > b ? 0 : b > a ? 1 : null }; }
    else if (!got) g.turn = 1 - s;
    return g;
  },
  view(ctx) {
    const { g, seat: me } = ctx, my = g.turn === me && !g.over, S = 100, P = 26, W = DN * S + P * 2;
    const cnt = [0, 1].map(s => g.box.filter(b => b === s).length);
    let body = '';
    g.box.forEach((o, i) => { if (o === -1) return; const r = Math.floor(i / DN), c = i % DN;
      body += `<rect x="${P + c * S + 5}" y="${P + r * S + 5}" width="${S - 10}" height="${S - 10}" rx="6" fill="var(--t${o})"/><text x="${P + c * S + S / 2}" y="${P + r * S + S / 2 + 14}" text-anchor="middle" font-family="Caveat,cursive" font-size="42" font-weight="700" fill="var(--p${o})">${esc((ctx.names[o] || '?').trim().charAt(0).toUpperCase())}</text>`; });
    const edge = (k, i, x1, y1, x2, y2) => {
      const v = g[k][i], isLast = g.last && g.last[0] === k && g.last[1] === i;
      const hit = my && v === -1 ? (k === 'h' ? `<rect class="hit" data-k="h" data-i="${i}" x="${x1 + 12}" y="${y1 - 22}" width="${S - 24}" height="44"/>` : `<rect class="hit" data-k="v" data-i="${i}" x="${x1 - 22}" y="${y1 + 12}" width="44" height="${S - 24}"/>`) : '';
      return hit + `<line class="${v === -1 ? 'free' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${v === -1 ? '' : `var(--p${v})`}" stroke-width="${isLast ? 9 : 7}" stroke-linecap="round" pointer-events="none"/>`;
    };
    for (let i = 0; i < g.h.length; i++) { const r = Math.floor(i / DN), c = i % DN, x = P + c * S, y = P + r * S; body += edge('h', i, x, y, x + S, y); }
    for (let i = 0; i < g.v.length; i++) { const r = Math.floor(i / (DN + 1)), c = i % (DN + 1), x = P + c * S, y = P + r * S; body += edge('v', i, x, y, x, y + S); }
    for (let r = 0; r <= DN; r++) for (let c = 0; c <= DN; c++) body += `<circle cx="${P + c * S}" cy="${P + r * S}" r="8" fill="var(--ink)" pointer-events="none"/>`;
    return {
      html: status(`${turnLine(ctx, g, 'Your turn: draw a line. Close a box to go again.')}`) +
        `<p class="tally"><b class="s0">${esc(ctx.names[0])} ${cnt[0]}</b> · <b class="s1">${esc(ctx.names[1])} ${cnt[1]}</b> boxes</p>
        <svg class="dots" viewBox="0 0 ${W} ${W}" role="img" aria-label="Dots and boxes board">${body}</svg>`,
      click(e) { const h = e.target.closest('[data-k]'); if (h) ctx.act({ t: 'edge', k: h.dataset.k, i: +h.dataset.i }); }
    };
  }
};

/* =============================== BATTLESHIP =============================== */
export const SN = 8, SIZES = [4, 3, 3, 2, 2];
export const nbr = x => { const r = Math.floor(x / SN), c = x % SN, o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if ((dr || dc) && rr >= 0 && rr < SN && cc >= 0 && cc < SN) o.push(rr * SN + cc); } return o; };
export function randomFleet(r = Math.random) {
  for (let tries = 0; tries < 300; tries++) {
    const occ = new Set(), ships = []; let ok = true;
    for (const len of SIZES) {
      let placed = false;
      for (let t = 0; t < 200 && !placed; t++) {
        const hor = r() < .5, R0 = Math.floor(r() * (hor ? SN : SN - len + 1)), C0 = Math.floor(r() * (hor ? SN - len + 1 : SN));
        const cells = Array.from({ length: len }, (_, k) => (R0 + (hor ? 0 : k)) * SN + C0 + (hor ? k : 0));
        if (cells.some(x => occ.has(x) || nbr(x).some(y => occ.has(y)))) continue;
        cells.forEach(x => occ.add(x)); ships.push(cells); placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
  return null;
}
function validFleet(f) {
  if (!Array.isArray(f) || f.length !== SIZES.length) return false;
  if (f.map(s => Array.isArray(s) ? s.length : 0).sort().join() !== [...SIZES].sort().join()) return false;
  const all = new Set();
  for (const s of f) {
    if (!s.every(x => isInt(x, 0, SN * SN - 1))) return false;
    const c = [...s].sort((a, b) => a - b);
    const row = c.every(x => Math.floor(x / SN) === Math.floor(c[0] / SN)) && c.every((x, k) => x === c[0] + k);
    const col = c.every((x, k) => x === c[0] + k * SN);
    if (!row && !col) return false;
    for (const x of c) { if (all.has(x)) return false; all.add(x); }
  }
  return true;
}
const ships = {
  name: 'Battleship', blurb: 'Hide your fleet, then hunt theirs shot by shot.',
  icon: svg(`<path d="M8 58c6-5 10-5 16 0s10 5 16 0 10-5 16 0 10 5 16 0" stroke="var(--p0)" stroke-width="3"/><path d="M14 46h52l-8 10H22z" fill="var(--line)" stroke="var(--ink)" stroke-width="3"/><path d="M30 46V30h14v16M44 36h10v10M37 30V20" stroke="var(--ink)" stroke-width="3"/><path d="M56 16l10 10M66 16L56 26" stroke="var(--p1)" stroke-width="4"/>`),
  init: (seed, round) => ({ fleet: [null, null], shots: [[], []], turn: round % 2, over: null, last: null }),
  apply(g, s, m) {
    g = cl(g);
    if (m.t === 'fleet') { if (g.fleet[s] || !validFleet(m.f)) return; g.fleet[s] = m.f; return g; }
    if (m.t === 'fire') {
      if (!g.fleet[0] || !g.fleet[1] || g.turn !== s || !isInt(m.i, 0, SN * SN - 1) || g.shots[s].includes(m.i)) return;
      g.shots[s].push(m.i); g.last = [s, m.i];
      if (g.fleet[1 - s].flat().every(x => g.shots[s].includes(x))) g.over = { w: s }; else g.turn = 1 - s;
      return g;
    }
  },
  view(ctx) {
    const { g, seat: me, local: L } = ctx, op = 1 - me, F = g.fleet[me], OF = g.fleet[op];
    if (!F) {
      L.f = L.f || randomFleet();
      const occ = new Set(L.f.flat());
      return {
        html: status('Place your fleet. Shuffle until you like it, then press Ready.') +
          `<div class="sea">${Array.from({ length: SN * SN }, (_, i) => `<div class="${occ.has(i) ? 'ship' : ''}"></div>`).join('')}</div>
          <div class="ctrls"><button class="btn" data-a="shuf">Shuffle ships</button><button class="btn main" data-a="ready">Ready</button></div>
          <p class="hint">Ships: 4, 3, 3, 2 and 2 squares long. ${who(ctx, op)} ${OF ? 'is ready.' : 'is placing theirs.'}</p>`,
        click(e) { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'shuf') { L.f = randomFleet(); ctx.redraw(); } else ctx.act({ t: 'fleet', f: L.f }); }
      };
    }
    const my = OF && !g.over && g.turn === me;
    const sunkSet = (fleet, shots) => new Set(fleet.filter(sh => sh.every(x => shots.includes(x))).flat());
    const enemySunk = OF ? sunkSet(OF, g.shots[me]) : new Set(), mySunk = sunkSet(F, g.shots[op]);
    const enemyCells = new Set(OF ? OF.flat() : []), myCells = new Set(F.flat());
    const leftE = OF ? OF.filter(sh => !sh.every(x => g.shots[me].includes(x))).length : 5, leftM = F.filter(sh => !sh.every(x => g.shots[op].includes(x))).length;
    let msg = '';
    if (g.last) { const [s, i] = g.last, tgt = g.fleet[1 - s], hit = tgt.flat().includes(i), sunk = hit && tgt.find(sh => sh.includes(i)).every(x => g.shots[s].includes(x)); msg = `${s === me ? 'You' : esc(ctx.names[s])} fired at ${'ABCDEFGH'[i % SN]}${Math.floor(i / SN) + 1}: ${sunk ? 'hit and sunk!' : hit ? 'hit!' : 'miss.'}`; }
    const st = !OF ? `Waiting for ${who(ctx, op)} to place their fleet…` : turnLine(ctx, g, 'Your turn: fire at their waters.');
    return {
      html: status(st) + (msg ? `<p class="hint" style="margin:-6px 0 12px">${msg}</p>` : '') + `<div class="boards">
        <section><div class="who"><h3 class="s${op}">${esc(ctx.names[op])}'s waters</h3><span class="tally">${leftE} ships left</span></div>
          <div class="sea op">${Array.from({ length: SN * SN }, (_, i) => { const shot = g.shots[me].includes(i), h = enemyCells.has(i);
            const cls = shot ? (enemySunk.has(i) ? 'sunk' : h ? 'hit' : 'miss') : (g.over && h ? 'ship' : '');
            return `<button class="${cls}" data-i="${i}" aria-label="${'ABCDEFGH'[i % SN]}${Math.floor(i / SN) + 1}${shot ? (h ? ' hit' : ' miss') : ''}" ${!my || shot ? 'disabled' : ''}></button>`; }).join('')}</div></section>
        <section class="small"><div class="who"><h3 class="s${me}">Your fleet</h3><span class="tally">${leftM} ships left</span></div>
          <div class="sea">${Array.from({ length: SN * SN }, (_, i) => { const shot = g.shots[op].includes(i), h = myCells.has(i);
            return `<div class="${shot ? (mySunk.has(i) ? 'sunk' : h ? 'ship hit' : 'miss') : h ? 'ship' : ''}"></div>`; }).join('')}</div></section></div>`,
      click(e) { const c = e.target.closest('[data-i]'); if (c && !c.disabled) ctx.act({ t: 'fire', i: +c.dataset.i }); }
    };
  }
};

/* =============================== ROCK PAPER SCISSORS =============================== */
export const BEATS = { r: 's', p: 'r', s: 'p' }, RPSN = { r: 'Rock', p: 'Paper', s: 'Scissors' };
const HAND = {
  r: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 60c-6-14 2-30 16-34 8-10 26-10 34 0 12 4 18 18 12 32-4 14-18 22-34 20-14-1-24-6-28-18z" fill="#c9ced9" stroke="var(--ink)" stroke-width="4"/><path d="M40 40c6 4 12 4 18 0M36 58c8 6 20 6 28 0" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/></svg>`,
  p: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M26 12h38l12 12v64H26z" fill="#fff" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/><path d="M64 12v12h12" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/><path d="M34 40h32M34 52h32M34 64h24" stroke="var(--line)" stroke-width="3"/></svg>`,
  s: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="30" cy="72" r="12" fill="none" stroke="var(--p1)" stroke-width="5"/><circle cx="70" cy="72" r="12" fill="none" stroke="var(--p1)" stroke-width="5"/><path d="M38 62L68 12M62 62L32 12" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/></svg>`
};
const rps = {
  name: 'Rock Paper Scissors', blurb: 'Pick in secret. First to 3 round wins.',
  icon: svg(`<g transform="translate(2 20) scale(.42)">${HAND.r.replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(40 4) scale(.38)">${HAND.p.replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(38 40) scale(.4)">${HAND.s.replace(/<\/?svg[^>]*>/g, '')}</g>`),
  init: () => ({ p: [null, null], hist: [], wins: [0, 0], over: null }),
  apply(g, s, m) {
    if (m.t !== 'pick' || !BEATS[m.c] || g.p[s]) return;
    g = cl(g); g.p[s] = m.c;
    if (g.p[0] && g.p[1]) {
      const [a, b] = g.p, w = a === b ? null : BEATS[a] === b ? 0 : 1;
      g.hist.push([a, b, w]); if (w != null) g.wins[w]++;
      g.p = [null, null];
      if (w != null && g.wins[w] >= 3) g.over = { w };
    }
    return g;
  },
  view(ctx) {
    const { g, seat: me } = ctx, op = 1 - me, last = g.hist[g.hist.length - 1];
    let duel = '';
    if (last) {
      const mine = last[me], theirs = last[op], w = last[2];
      duel = `<div class="duel">${HAND[mine]}<span class="vs">vs</span>${HAND[theirs]}<p class="status" style="margin:0">${RPSN[mine]} vs ${RPSN[theirs]}: ${w == null ? 'a tie.' : w === me ? 'you win the round!' : `${who(ctx, op)} wins the round.`}</p></div>`;
    }
    const st = g.over ? '' : g.p[me] ? `You picked ${RPSN[g.p[me]]}. Waiting for ${who(ctx, op)}…` : g.p[op] ? `${who(ctx, op)} has picked. Your move!` : 'Pick one. First to 3 wins.';
    return {
      html: `<p class="tally"><b class="s${me}">You ${g.wins[me]}</b> · <b class="s${op}">${esc(ctx.names[op])} ${g.wins[op]}</b> · round ${g.hist.length + (g.over ? 0 : 1)}</p>` + duel + status(st) +
        `<div class="rps">${['r', 'p', 's'].map(c => `<button data-c="${c}" class="${g.p[me] === c ? 'pick' : ''}" ${g.p[me] || g.over ? 'disabled' : ''}>${HAND[c]}${RPSN[c]}</button>`).join('')}</div>`,
      click(e) { const b = e.target.closest('[data-c]'); if (b && !b.disabled) ctx.act({ t: 'pick', c: b.dataset.c }); }
    };
  }
};

/* =============================== MEMORY MATCH =============================== */
const SYM = [
  ['<circle cx="50" cy="50" r="30"/>', '#2346c8'],
  ['<rect x="22" y="22" width="56" height="56" rx="6"/>', '#d9363f'],
  ['<path d="M50 16L85 80H15z"/>', '#1f8a4c'],
  ['<path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z"/>', '#e08a00'],
  ['<path d="M50 84C20 62 12 46 18 32c6-14 26-16 32 0 6-16 26-14 32 0 6 14-2 30-32 52z"/>', '#d63f8c'],
  ['<path d="M50 12L84 50L50 88L16 50z"/>', '#6b3fd1'],
  ['<path d="M60 14a36 36 0 1 0 24 60a30 30 0 1 1-24-60z"/>', '#0f8a96'],
  ['<path d="M40 16h20v24h24v20H60v24H40V60H16V40h24z"/>', '#8a5a2b']
];
const sym = k => `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${SYM[k][1]}" stroke="#1d2440" stroke-width="3" stroke-linejoin="round">${SYM[k][0]}</g></svg>`;
const memory = {
  name: 'Memory Match', blurb: 'Flip two cards. Find a pair to score and go again.',
  icon: svg(`<rect x="8" y="14" width="34" height="48" rx="6" fill="var(--t0)" stroke="var(--p0)" stroke-width="3" transform="rotate(-8 25 38)"/><rect x="38" y="16" width="34" height="48" rx="6" fill="#fff" stroke="var(--ink)" stroke-width="3" transform="rotate(6 55 40)"/><path d="M56 28l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#e08a00" stroke="var(--ink)" stroke-width="2"/>`),
  init: (seed, round) => ({ deck: shuffle([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7], rng(seed)), own: Array(16).fill(-1), up: [], miss: [], turn: round % 2, pairs: [0, 0], over: null }),
  apply(g, s, m) {
    if (m.t !== 'flip' || g.turn !== s || !isInt(m.i, 0, 15) || g.own[m.i] !== -1 || g.up.includes(m.i)) return;
    g = cl(g); g.miss = []; g.up.push(m.i);
    if (g.up.length === 2) {
      const [a, b] = g.up; g.up = [];
      if (g.deck[a] === g.deck[b]) {
        g.own[a] = g.own[b] = s; g.pairs[s]++;
        if (g.own.every(o => o !== -1)) g.over = { w: g.pairs[0] > g.pairs[1] ? 0 : g.pairs[1] > g.pairs[0] ? 1 : null };
      } else { g.miss = [a, b]; g.turn = 1 - s; }
    }
    return g;
  },
  view(ctx) {
    const { g, seat: me } = ctx, op = 1 - me, my = g.turn === me && !g.over;
    const note = g.miss.length ? `<span class="note">No match last time. Remember where they were!</span>` : '';
    return {
      html: `<p class="tally"><b class="s${me}">You ${g.pairs[me]}</b> · <b class="s${op}">${esc(ctx.names[op])} ${g.pairs[op]}</b> pairs</p>` +
        status(`${turnLine(ctx, g, g.up.length ? 'Now flip a second card.' : 'Your turn: flip two cards.')} ${note}`) +
        `<div class="mem">${g.deck.map((k, i) => {
          const own = g.own[i], up = g.up.includes(i), miss = g.miss.includes(i), show = own !== -1 || up || miss;
          const cls = own !== -1 ? 'o' + own : up ? 'up' : miss ? 'miss' : '';
          return `<button class="${cls}" data-i="${i}" aria-label="${show ? 'Card showing' : 'Face-down card'}" ${!my || own !== -1 || up ? 'disabled' : ''}>${show ? sym(k) : ''}</button>`;
        }).join('')}</div>`,
      click(e) { const c = e.target.closest('[data-i]'); if (c && !c.disabled) ctx.act({ t: 'flip', i: +c.dataset.i }); }
    };
  }
};

/* =============================== HANGMAN =============================== */
const PARTS = ['<circle cx="130" cy="62" r="18"/>', '<path d="M130 80v54"/>', '<path d="M130 96l-24 20"/>', '<path d="M130 96l24 20"/>', '<path d="M130 134l-20 32"/>', '<path d="M130 134l20 32"/>'];
const gallows = n => `<svg class="gallows" viewBox="0 0 180 200" aria-label="${n} of 6 wrong" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 190h120M46 190V18h84v26M46 50l30-32" stroke="var(--ink)" stroke-width="6"/><g stroke="var(--p1)" stroke-width="6">${PARTS.slice(0, n).join('')}</g></svg>`;
const cleanWord = w => String(w || '').toUpperCase().replace(/\s+/g, ' ').trim();
const wordOk = w => /^[A-Z]+( [A-Z]+)*$/.test(w) && w.replace(/ /g, '').length >= 3 && w.length <= 24;
const hangman = {
  name: 'Hangman', blurb: 'One sets a secret word, the other guesses letters.',
  icon: svg(`<path d="M10 72h44M22 72V10h30v10" stroke="var(--ink)" stroke-width="4"/><circle cx="52" cy="27" r="7" stroke="var(--p1)" stroke-width="3.5"/><path d="M52 34v18M52 40l-8 7M52 40l8 7M52 52l-6 11M52 52l6 11" stroke="var(--p1)" stroke-width="3.5"/><path d="M60 72h6M70 72h6" stroke="var(--p0)" stroke-width="3"/>`),
  init: (seed, round) => ({ setter: round % 2, word: null, hint: '', guessed: [], wrong: 0, over: null }),
  apply(g, s, m) {
    if (m.t === 'word') {
      if (s !== g.setter || g.word) return;
      const w = cleanWord(m.w); if (!wordOk(w)) return;
      g = cl(g); g.word = w; g.hint = String(m.h || '').replace(/\s+/g, ' ').trim().slice(0, 40); return g;
    }
    if (m.t === 'guess') {
      if (s === g.setter || !g.word || !/^[A-Z]$/.test(m.l) || g.guessed.includes(m.l)) return;
      g = cl(g); g.guessed.push(m.l);
      if (!g.word.includes(m.l)) g.wrong++;
      if ([...g.word.replace(/ /g, '')].every(ch => g.guessed.includes(ch))) g.over = { w: s, note: `The word was ${g.word}.` };
      else if (g.wrong >= 6) g.over = { w: g.setter, note: `The word was ${g.word}.` };
      return g;
    }
  },
  view(ctx) {
    const { g, seat: me, local: L } = ctx, setter = g.setter === me, other = 1 - me;
    if (!g.word) {
      if (!setter) return { html: status(`${who(ctx, other)} is choosing a secret word for you…`) + `<div class="hang">${gallows(0)}<p class="hint">You'll guess it letter by letter. 6 wrong guesses and you lose.</p></div>` };
      return {
        html: status(`Choose a secret word for ${who(ctx, other)} to guess.`) +
          `<form class="card" style="max-width:480px" autocomplete="off"><label for="hw">Secret word or short phrase</label><input id="hw" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. DARJEELING">
          <label for="hh" style="margin-top:12px">Hint (optional)</label><input id="hh" maxlength="40" placeholder="e.g. A hill station">
          <p class="err" style="color:var(--p1);font-weight:700;min-height:22px;margin:8px 0">${esc(L.err || '')}</p><button class="btn main" type="submit">Set word</button>
          <p class="hint">Letters only, 3 to 24 characters. Spaces are fine.</p></form>`,
        input(e) { if (e.target.id === 'hw') L.w = e.target.value; if (e.target.id === 'hh') L.h = e.target.value; },
        submit() { const w = cleanWord(L.w); if (!wordOk(w)) { L.err = 'Use letters only, at least 3 of them.'; ctx.redraw(); return; } L.err = ''; ctx.act({ t: 'word', w, h: L.h || '' }); },
        after(root) { const a = root.querySelector('#hw'), b = root.querySelector('#hh'); if (a) a.value = L.w || ''; if (b) b.value = L.h || ''; a && a.focus(); }
      };
    }
    const reveal = g.over || setter;
    const word = [...g.word].map(ch => ch === ' ' ? '<span class="sp"></span>' : g.guessed.includes(ch) ? `<span>${ch}</span>` : reveal ? `<span class="miss">${ch}</span>` : '<span></span>').join('');
    const st = g.over ? '' : setter ? `${who(ctx, other)} is guessing your word.` : '<span class="s' + me + '">Your turn: guess a letter.</span>';
    return {
      html: status(st) + `<div class="hang">${gallows(g.wrong)}<div>
        ${g.hint ? `<p class="hint">Hint: ${esc(g.hint)}</p>` : ''}<div class="word" aria-label="Word">${word}</div>
        <p class="tally">${g.wrong} of 6 wrong guesses</p>
        <div class="keys">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => { const u = g.guessed.includes(l); return `<button data-l="${l}" class="${u ? (g.word.includes(l) ? 'y' : 'n') : ''}" ${u || setter || g.over ? 'disabled' : ''}>${l}</button>`; }).join('')}</div></div></div>`,
      click(e) { const b = e.target.closest('[data-l]'); if (b && !b.disabled) ctx.act({ t: 'guess', l: b.dataset.l }); }
    };
  }
};

export const GAMES = { bingo, dots, four, ttt, ships, memory, rps, hangman };
export const ORDER = ['bingo', 'dots', 'four', 'ttt', 'ships', 'memory', 'rps', 'hangman'];
