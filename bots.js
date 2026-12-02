// Computer players for every game. Each bot only uses what a real player could see.
// move(g, seat, level, mem) returns a move for games.js apply(), or null if it has nothing to do right now.
// level: 'easy' | 'medium' | 'hard'. mem: a per-round scratch object the bot can keep notes in.
import { shuffle, BL, bLines, TL, c4win, DN, SN, SIZES, nbr, randomFleet, BEATS } from './games.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const bestOf = (items, score) => { let best = -Infinity, out = []; for (const it of items) { const v = score(it); if (v > best + 1e-9) { best = v; out = [it]; } else if (Math.abs(v - best) <= 1e-9) out.push(it); } return pick(out); };

/* =============================== BINGO =============================== */
const bingo = {
  move(g, s, level) {
    if (!g.grids[s]) return { t: 'grid', grid: shuffle(Array.from({ length: 25 }, (_, i) => i + 1)) };
    if (!g.grids[1 - s] || g.turn !== s) return null;
    const G = g.grids[s], open = G.filter(n => !g.called.includes(n));
    if (level === 'easy' && chance(.6)) return { t: 'call', n: pick(open) };
    const done = new Set(bLines(G, g.called).map(L => L.join()));
    const pw = level === 'hard' ? 3 : 2;
    return { t: 'call', n: bestOf(open, n => {
      const i = G.indexOf(n);
      return BL.filter(L => L.includes(i) && !done.has(L.join())).reduce((t, L) => t + Math.pow(1 + L.filter(k => g.called.includes(G[k])).length, pw), 0);
    }) };
  }
};

/* =============================== TIC-TAC-TOE =============================== */
function tttScore(b, me, turn, depth) {
  for (const L of TL) { const v = b[L[0]]; if (v !== -1 && v === b[L[1]] && v === b[L[2]]) return v === me ? 10 - depth : depth - 10; }
  if (b.every(v => v !== -1)) return 0;
  const vals = [];
  for (let i = 0; i < 9; i++) if (b[i] === -1) { b[i] = turn; vals.push(tttScore(b, me, 1 - turn, depth + 1)); b[i] = -1; }
  return turn === me ? Math.max(...vals) : Math.min(...vals);
}
const ttt = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const free = g.b.map((v, i) => v === -1 ? i : -1).filter(i => i >= 0);
    const smart = level === 'hard' ? 1 : level === 'medium' ? .7 : .3;
    if (!chance(smart)) {
      // even a careless player takes a win that's sitting right there (except on easy)
      if (level !== 'easy') for (const i of free) { const b = g.b.slice(); b[i] = s; if (TL.some(L => L.every(k => b[k] === s))) return { t: 'put', i }; }
      return { t: 'put', i: pick(free) };
    }
    return { t: 'put', i: bestOf(free, i => { const b = g.b.slice(); b[i] = s; return tttScore(b, s, 1 - s, 1); }) };
  }
};

/* =============================== CONNECT FOUR =============================== */
const C4ORDER = [3, 2, 4, 1, 5, 0, 6];
const W4 = (() => { const W = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const rr = r + dr * 3, cc = c + dc * 3; if (rr >= 0 && rr < 6 && cc >= 0 && cc < 7) W.push([0, 1, 2, 3].map(k => (r + dr * k) * 7 + c + dc * k)); } return W; })();
const c4drop = (b, c) => { for (let r = 5; r >= 0; r--) if (b[r * 7 + c] === -1) return r; return -1; };
function c4eval(b, s) {
  let sc = 0;
  for (let r = 0; r < 6; r++) { if (b[r * 7 + 3] === s) sc += 3; else if (b[r * 7 + 3] === 1 - s) sc -= 3; }
  for (const w of W4) {
    let m = 0, o = 0; for (const i of w) { if (b[i] === s) m++; else if (b[i] === 1 - s) o++; }
    if (m && !o) sc += m === 3 ? 40 : m === 2 ? 5 : 1; else if (o && !m) sc -= o === 3 ? 45 : o === 2 ? 5 : 1;
  }
  return sc;
}
function negamax(b, depth, alpha, beta, s) {
  let any = false;
  for (const c of C4ORDER) {
    const r = c4drop(b, c); if (r < 0) continue; any = true;
    b[r * 7 + c] = s;
    const win = c4win(b, r, c, s);
    let v;
    if (win) v = 100000 + depth;
    else if (depth === 0) v = c4eval(b, s);
    else v = -negamax(b, depth - 1, -beta, -alpha, 1 - s);
    b[r * 7 + c] = -1;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return any ? alpha : 0;
}
const four = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const cols = C4ORDER.filter(c => g.b[c] === -1), b = g.b.slice();
    // always take a win; block a win on medium and hard
    for (const who of level === 'easy' ? [s] : [s, 1 - s]) for (const c of cols) { const r = c4drop(b, c); b[r * 7 + c] = who; const w = c4win(b, r, c, who); b[r * 7 + c] = -1; if (w) return { t: 'drop', c }; }
    if (level === 'easy' && chance(.5)) return { t: 'drop', c: pick(cols) };
    const depth = level === 'hard' ? 6 : level === 'medium' ? 3 : 1;
    return { t: 'drop', c: bestOf(cols, c => { const r = c4drop(b, c); b[r * 7 + c] = s; const v = -negamax(b, depth - 1, -Infinity, Infinity, 1 - s); b[r * 7 + c] = -1; return v; }) };
  }
};

/* =============================== DOTS AND BOXES =============================== */
const boxEdges = (r, c) => [['h', r * DN + c], ['h', (r + 1) * DN + c], ['v', r * (DN + 1) + c], ['v', r * (DN + 1) + c + 1]];
const edgeBoxes = (k, i) => (k === 'h' ? [[Math.floor(i / DN) - 1, i % DN], [Math.floor(i / DN), i % DN]] : [[Math.floor(i / (DN + 1)), i % (DN + 1) - 1], [Math.floor(i / (DN + 1)), i % (DN + 1)]]).filter(([r, c]) => r >= 0 && r < DN && c >= 0 && c < DN);
const sides = (E, r, c) => boxEdges(r, c).filter(([k, i]) => E[k][i] !== -1).length;
const freeEdges = E => [...E.h.map((v, i) => v === -1 ? ['h', i] : null), ...E.v.map((v, i) => v === -1 ? ['v', i] : null)].filter(Boolean);
const captures = E => freeEdges(E).filter(([k, i]) => edgeBoxes(k, i).some(([r, c]) => sides(E, r, c) === 3));
const isSafe = (E, [k, i]) => edgeBoxes(k, i).every(([r, c]) => sides(E, r, c) < 2);
// how many boxes the other player can grab straight after we draw this edge
function giveaway(E, e) {
  const F = { h: E.h.slice(), v: E.v.slice() }; F[e[0]][e[1]] = 0;
  let n = 0;
  for (;;) {
    const cap = captures(F); if (!cap.length) return n;
    const [k, i] = cap[0]; F[k][i] = 0;
    n += edgeBoxes(k, i).filter(([r, c]) => sides(F, r, c) === 4).length;
  }
}
const dots = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const E = { h: g.h, v: g.v }, free = freeEdges(E), cap = captures(E);
    const out = ([k, i]) => ({ t: 'edge', k, i });
    if (level === 'easy') {
      if (cap.length && chance(.6)) return out(pick(cap));
      const safe = free.filter(e => isSafe(E, e));
      return out(safe.length && chance(.6) ? pick(safe) : pick(free));
    }
    if (cap.length) return out(pick(cap));
    const safe = free.filter(e => isSafe(E, e));
    if (safe.length) return out(pick(safe));
    if (level === 'medium') { const costs = free.map(e => [e, giveaway(E, e)]), lo = Math.min(...costs.map(x => x[1])); return out(pick(costs.filter(x => x[1] <= lo + 2)).at(0)); }
    return out(bestOf(free, e => -giveaway(E, e)));
  }
};

/* =============================== BATTLESHIP =============================== */
function shipView(g, s) {
  const op = 1 - s, F = g.fleet[op], shots = g.shots[s];
  const hits = new Set(shots.filter(x => F.flat().includes(x)));
  const sunkShips = F.filter(sh => sh.every(x => shots.includes(x)));
  const sunk = new Set(sunkShips.flat());
  const blocked = new Set(shots.filter(x => !hits.has(x)));
  sunk.forEach(x => { blocked.add(x); nbr(x).forEach(y => blocked.add(y)); }); // ships never touch, so cells around a sunk ship are empty
  const left = SIZES.slice(); sunkShips.forEach(sh => left.splice(left.indexOf(sh.length), 1));
  const open = [...hits].filter(x => !sunk.has(x));
  return { shots, blocked, left, open };
}
const lineNext = (open, shots) => {
  // extend a straight line of hits at either end
  const o = [...open].sort((a, b) => a - b), out = [];
  const sameRow = o.every(x => Math.floor(x / SN) === Math.floor(o[0] / SN)), sameCol = o.every(x => x % SN === o[0] % SN);
  if (o.length >= 2 && sameRow) { const a = o[0] - 1, b = o[o.length - 1] + 1; if (o[0] % SN > 0) out.push(a); if (o[o.length - 1] % SN < SN - 1) out.push(b); }
  else if (o.length >= 2 && sameCol) { const a = o[0] - SN, b = o[o.length - 1] + SN; if (a >= 0) out.push(a); if (b < SN * SN) out.push(b); }
  return out.filter(x => !shots.includes(x));
};
const orth = x => { const r = Math.floor(x / SN), c = x % SN, o = []; if (r > 0) o.push(x - SN); if (r < SN - 1) o.push(x + SN); if (c > 0) o.push(x - 1); if (c < SN - 1) o.push(x + 1); return o; };
const ships = {
  move(g, s, level) {
    if (!g.fleet[s]) return { t: 'fleet', f: randomFleet() };
    if (!g.fleet[1 - s] || g.turn !== s) return null;
    const { shots, blocked, left, open } = shipView(g, s);
    const unshot = Array.from({ length: SN * SN }, (_, i) => i).filter(i => !shots.includes(i));
    const fire = i => ({ t: 'fire', i });
    if (level === 'easy') {
      if (open.length && chance(.5)) { const n = open.flatMap(orth).filter(x => !shots.includes(x)); if (n.length) return fire(pick(n)); }
      return fire(pick(unshot));
    }
    if (level === 'medium') {
      if (open.length) {
        const ln = lineNext(open, shots).filter(x => !blocked.has(x)); if (ln.length) return fire(pick(ln));
        const n = open.flatMap(orth).filter(x => !shots.includes(x) && !blocked.has(x)); if (n.length) return fire(pick(n));
      }
      const par = unshot.filter(i => !blocked.has(i) && (Math.floor(i / SN) + i % SN) % 2 === 0);
      return fire(pick(par.length ? par : unshot.filter(i => !blocked.has(i)).length ? unshot.filter(i => !blocked.has(i)) : unshot));
    }
    // hard: count every way the remaining ships could still fit, and fire where they overlap most
    const heat = Array(SN * SN).fill(0), openSet = new Set(open);
    for (const len of left) for (let r = 0; r < SN; r++) for (let c = 0; c < SN; c++) for (const hor of [true, false]) {
      if (hor ? c + len > SN : r + len > SN) continue;
      const cells = Array.from({ length: len }, (_, k) => hor ? r * SN + c + k : (r + k) * SN + c);
      if (cells.some(x => blocked.has(x))) continue;
      const covers = cells.filter(x => openSet.has(x)).length;
      if (open.length && !covers) continue;
      const w = open.length ? Math.pow(20, covers) : 1;
      cells.forEach(x => { if (!shots.includes(x)) heat[x] += w; });
    }
    const cand = unshot.filter(i => heat[i] > 0);
    return fire(cand.length ? bestOf(cand, i => heat[i]) : pick(unshot));
  }
};

/* =============================== ROCK PAPER SCISSORS =============================== */
const beater = m => Object.keys(BEATS).find(k => BEATS[k] === m);
const rps = {
  move(g, s, level) {
    if (g.p[s]) return null;
    const theirs = g.hist.map(h => h[1 - s]);
    if (level === 'easy' || theirs.length < 2) return { t: 'pick', c: pick(['r', 'p', 's']) };
    if (level === 'medium' && chance(.5)) return { t: 'pick', c: pick(['r', 'p', 's']) };
    // guess what they'll throw from what they usually throw after their last move
    const last = theirs[theirs.length - 1], next = { r: 0, p: 0, s: 0 };
    for (let k = 1; k < theirs.length; k++) { next[theirs[k]] += 0.5; if (theirs[k - 1] === last) next[theirs[k]] += 2; }
    const guess = bestOf(['r', 'p', 's'], m => next[m]);
    return { t: 'pick', c: chance(.85) ? beater(guess) : pick(['r', 'p', 's']) };
  }
};

/* =============================== MEMORY MATCH =============================== */
const REMEMBER = { easy: .35, medium: .7, hard: 1 };
const memory = {
  // called on every update: note down cards that were face-up (with a chance of forgetting)
  observe(g, s, level, mem) {
    mem.seen = mem.seen || {};
    const sig = g.up.join() + '|' + g.miss.join() + '|' + g.own.join();
    if (sig === mem.sig) return; mem.sig = sig;
    for (const i of [...g.up, ...g.miss]) if (!(i in mem.seen) && chance(REMEMBER[level])) mem.seen[i] = g.deck[i];
  },
  move(g, s, level, mem) {
    if (g.turn !== s) return null;
    const seen = mem.seen || {}, live = i => g.own[i] === -1 && !g.up.includes(i);
    const all = g.deck.map((_, i) => i).filter(live);
    const known = Object.keys(seen).map(Number).filter(live), unknown = all.filter(i => !(i in seen));
    if (!g.up.length) {
      for (const a of known) for (const b of known) if (a < b && seen[a] === seen[b]) return { t: 'flip', i: a };
      return { t: 'flip', i: pick(unknown.length ? unknown : all) };
    }
    const v = g.deck[g.up[0]], match = known.find(i => seen[i] === v);
    if (match != null) return { t: 'flip', i: match };
    return { t: 'flip', i: pick(unknown.length ? unknown : all) };
  }
};

/* =============================== HANGMAN =============================== */
const WORDS = [
  ['MANGO', 'A summer fruit'], ['CHAI', 'Tea, Indian style'], ['SAMOSA', 'Crispy snack'], ['JALEBI', 'Orange sweet spirals'], ['BIRYANI', 'Rice dish'],
  ['DARJEELING', 'A hill station'], ['MUMBAI', 'A big city'], ['KOLKATA', 'City of joy'], ['HIMALAYAS', 'Mountains'], ['GANGA', 'A river'],
  ['ELEPHANT', 'Big animal'], ['TIGER', 'Striped animal'], ['PEACOCK', 'Colourful bird'], ['DOLPHIN', 'Sea animal'], ['GIRAFFE', 'Long neck'],
  ['CRICKET', 'A sport'], ['BADMINTON', 'A sport'], ['FOOTBALL', 'A sport'], ['CHESS', 'A board game'], ['KABADDI', 'A sport'],
  ['NOTEBOOK', 'You write in it'], ['PENCIL', 'You write with it'], ['UMBRELLA', 'For the rain'], ['BICYCLE', 'Two wheels'], ['KEYBOARD', 'You type on it'],
  ['RAINBOW', 'After the rain'], ['THUNDER', 'Loud in a storm'], ['MONSOON', 'A season'], ['WINTER', 'A season'], ['SUNFLOWER', 'A flower'],
  ['GUITAR', 'An instrument'], ['PIANO', 'An instrument'], ['TABLA', 'An instrument'], ['CAMERA', 'Takes photos'], ['ROCKET', 'Goes to space'],
  ['PIZZA', 'Food'], ['MOMOS', 'Food'], ['PANEER', 'Food'], ['LADDOO', 'A sweet'], ['ICE CREAM', 'A cold dessert'],
  ['DIWALI', 'A festival'], ['HOLI', 'A festival'], ['BIRTHDAY', 'A celebration'], ['HOLIDAY', 'No school'], ['LIBRARY', 'Full of books'],
  ['DIAMOND', 'A gem'], ['CASTLE', 'Where kings lived'], ['PIRATE', 'Sails the seas'], ['ROBOT', 'A machine'], ['VOLCANO', 'Mountain of fire'],
  ['PENGUIN', 'A bird that swims'], ['KANGAROO', 'Hops around'], ['BUTTERFLY', 'An insect'], ['OCTOPUS', 'Eight arms'], ['SNOWMAN', 'Made in winter'],
  ['STOCK MARKET', 'Finance'], ['BANK', 'Finance'], ['INTEREST', 'Finance'], ['BUDGET', 'Money plan'], ['TAJ MAHAL', 'A monument']
];
const FREQ = 'EAIRTONSLCUDPMHGBFYWKVXZJQ';
const hangman = {
  move(g, s, level) {
    if (!g.word) {
      if (g.setter !== s) return null;
      const pool = WORDS.filter(([w]) => level === 'easy' ? w.length <= 6 : level === 'hard' ? w.replace(/ /g, '').length >= 7 : true);
      const [w, h] = pick(pool);
      return { t: 'word', w, h };
    }
    if (g.setter === s) return null;
    const left = FREQ.split('').filter(l => !g.guessed.includes(l));
    if (level === 'easy' && chance(.5)) return { t: 'guess', l: pick(left) };
    if (level !== 'easy') {
      // words that still fit the pattern on the board
      const pat = [...g.word].map(ch => ch === ' ' ? ' ' : g.guessed.includes(ch) ? ch : '_').join('');
      const wrong = g.guessed.filter(l => !g.word.includes(l));
      const fits = WORDS.map(x => x[0]).filter(w => w.length === pat.length && [...w].every((ch, i) => pat[i] === '_' ? ch !== ' ' && !g.guessed.includes(ch) : pat[i] === ch) && !wrong.some(l => w.includes(l)));
      if (level === 'hard' && fits.length) {
        const cnt = {}; fits.forEach(w => new Set(w.replace(/ /g, '')).forEach(l => { if (!g.guessed.includes(l)) cnt[l] = (cnt[l] || 0) + 1; }));
        const ls = Object.keys(cnt); if (ls.length) return { t: 'guess', l: bestOf(ls, l => cnt[l] * 100 - FREQ.indexOf(l)) };
      }
    }
    return { t: 'guess', l: left[0] };
  }
};

export const BOTS = { bingo, ttt, four, dots, ships, rps, memory, hangman };
