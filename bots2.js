// Computer players for the nine newer games. Same contract as bots.js.
import { othFlips, othMoves, PL, pentWins, pentPlay, gtop, gLines, gobMoves, sow, bcScore, mmScore, MS, MINES, msN, msCount,
  QN7, qGoal, qSet, qDist, qSteps, qWallOk, qApply, ARMY, CN, homeCell, fight, ctfMoves } from './games2.js';
import { shuffle } from './games.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const range = n => Array.from({ length: n }, (_, i) => i);
const bestOf = (items, score) => { let best = -Infinity, out = []; for (const it of items) { const v = score(it); if (v > best + 1e-9) { best = v; out = [it]; } else if (Math.abs(v - best) <= 1e-9) out.push(it); } return pick(out); };

/* =============================== OTHELLO =============================== */
const OW = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5,
  5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100];
function othEval(b, s) {
  let v = 0, a = 0, o = 0;
  for (let i = 0; i < 64; i++) { if (b[i] === s) { v += OW[i]; a++; } else if (b[i] === 1 - s) { v -= OW[i]; o++; } }
  if (a + o > 54) v += (a - o) * 4;
  return v + 4 * (othMoves(b, s).length - othMoves(b, 1 - s).length);
}
function othSearch(b, s, depth, alpha, beta, passed) {
  const ms = othMoves(b, s);
  if (!ms.length) {
    if (passed) { const d = b.filter(x => x === s).length - b.filter(x => x === 1 - s).length; return d * 1000; }
    return -othSearch(b, 1 - s, depth, -beta, -alpha, true);
  }
  if (depth === 0) return othEval(b, s);
  ms.sort((x, y) => OW[y] - OW[x]);
  for (const i of ms) {
    const f = othFlips(b, i, s); b[i] = s; f.forEach(k => b[k] = s);
    const v = -othSearch(b, 1 - s, depth - 1, -beta, -alpha, false);
    b[i] = -1; f.forEach(k => b[k] = 1 - s);
    if (v > alpha) alpha = v; if (alpha >= beta) break;
  }
  return alpha;
}
const othello = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const ms = othMoves(g.b, s); if (!ms.length) return null;
    if (level === 'easy') return { t: 'put', i: chance(.6) ? pick(ms) : bestOf(ms, i => othFlips(g.b, i, s).length) };
    if (level === 'medium') return { t: 'put', i: bestOf(ms, i => OW[i] + othFlips(g.b, i, s).length + Math.random() * 6) };
    const b = g.b.slice();
    return { t: 'put', i: bestOf(ms, i => { const f = othFlips(b, i, s); b[i] = s; f.forEach(k => b[k] = s); const v = -othSearch(b, 1 - s, 3, -Infinity, Infinity, false); b[i] = -1; f.forEach(k => b[k] = 1 - s); return v; }) };
  }
};

/* =============================== PENTAGO =============================== */
function pentEval(b, s) {
  let v = 0;
  for (const L of PL) { let m = 0, o = 0; for (const i of L) { if (b[i] === s) m++; else if (b[i] === 1 - s) o++; } if (m && !o) v += m * m * m; else if (o && !m) v -= o * o * o * 1.3; }
  return v;
}
const pentAll = b => { const out = []; for (let i = 0; i < 36; i++) if (b[i] === -1) for (let q = 0; q < 4; q++) for (const d of [1, -1]) out.push({ t: 'move', i, q, d }); return out; };
const pentResult = (b, s) => { const a = pentWins(b, s).length, o = pentWins(b, 1 - s).length; return a && !o ? 1 : o ? -1 : 0; };
const pentago = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const all = pentAll(g.b);
    const scored = all.map(m => { const b = pentPlay(g.b, s, m.i, m.q, m.d); return { m, b, r: pentResult(b, s) }; });
    const wins = scored.filter(x => x.r === 1);
    if (wins.length && (level !== 'easy' || chance(.7))) return pick(wins).m;
    if (level === 'easy') return pick(scored.filter(x => x.r >= 0).length ? scored.filter(x => x.r >= 0) : scored).m;
    const ok = scored.filter(x => x.r >= 0);
    const pool = ok.length ? ok : scored;
    if (level === 'medium') return bestOf(pool, x => pentEval(x.b, s) + Math.random() * 8).m;
    // hard: from the best-looking moves, skip any that hand them a win next turn
    pool.forEach(x => x.v = pentEval(x.b, s));
    pool.sort((a, b) => b.v - a.v);
    for (const x of pool.slice(0, 40)) {
      const reply = pentAll(x.b).some(m => { const b = pentPlay(x.b, 1 - s, m.i, m.q, m.d); return pentWins(b, 1 - s).length && !pentWins(b, s).length; });
      if (!reply) return x.m;
    }
    return pool[0].m;
  }
};

/* =============================== GOBBLET =============================== */
function gobEval(b, s) {
  let v = 0;
  for (const L of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]) {
    let m = 0, o = 0; for (const i of L) { const t = gtop(b[i]); if (t) { if (t[0] === s) m += 1 + t[1] * .2; else o += 1 + t[1] * .2; } }
    if (!o) v += m * m; if (!m) v -= o * o;
  }
  const t = gtop(b[4]); if (t) v += t[0] === s ? 2 : -2;
  return v;
}
function gobSearch(g, s, depth, alpha, beta) {
  const ms = gobMoves(g, s);
  if (!ms.length) return 0;
  ms.sort((a, b) => (b.z || 2) - (a.z || 2));
  for (const m of ms) {
    let piece;
    if (m.t === 'place') { g.res[s][m.z - 1]--; piece = [s, m.z]; } else piece = g.b[m.from].pop();
    g.b[m.to].push(piece);
    let v;
    if (gLines(g.b, 1 - s).length) v = -1000 - depth; else if (gLines(g.b, s).length) v = 1000 + depth;
    else v = depth === 0 ? gobEval(g.b, s) : -gobSearch(g, 1 - s, depth - 1, -beta, -alpha);
    g.b[m.to].pop();
    if (m.t === 'place') g.res[s][m.z - 1]++; else g.b[m.from].push(piece);
    if (v > alpha) alpha = v; if (alpha >= beta) break;
  }
  return alpha;
}
const gobblet = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const w = JSON.parse(JSON.stringify({ b: g.b, res: g.res }));
    const ms = gobMoves(w, s); if (!ms.length) return null;
    const depth = level === 'hard' ? 3 : level === 'medium' ? 1 : 0;
    if (level === 'easy' && chance(.5)) return pick(ms);
    return bestOf(ms, m => {
      let piece; if (m.t === 'place') { w.res[s][m.z - 1]--; piece = [s, m.z]; } else piece = w.b[m.from].pop();
      w.b[m.to].push(piece);
      let v;
      if (gLines(w.b, 1 - s).length) v = -1000; else if (gLines(w.b, s).length) v = 1000;
      else v = depth === 0 ? gobEval(w.b, s) : -gobSearch(w, 1 - s, depth - 1, -Infinity, Infinity);
      w.b[m.to].pop(); if (m.t === 'place') w.res[s][m.z - 1]++; else w.b[m.from].push(piece);
      return v + (level === 'medium' ? Math.random() * 2 : 0);
    });
  }
};

/* =============================== MANCALA =============================== */
const manEval = (b, s) => (b[s * 7 + 6] - b[(1 - s) * 7 + 6]) * 4 + range(6).reduce((t, k) => t + b[s * 7 + k] - b[(1 - s) * 7 + k], 0) * .5;
function manSearch(b, s, depth, alpha, beta) {
  if (depth === 0) return manEval(b, s);
  let any = false;
  for (let p = 5; p >= 0; p--) {
    if (!b[s * 7 + p]) continue; any = true;
    const r = sow(b, s, p);
    const v = r.end ? (r.b[s * 7 + 6] - r.b[(1 - s) * 7 + 6]) * 100 : r.extra ? manSearch(r.b, s, depth - 1, alpha, beta) : -manSearch(r.b, 1 - s, depth - 1, -beta, -alpha);
    if (v > alpha) alpha = v; if (alpha >= beta) break;
  }
  return any ? alpha : manEval(b, s);
}
const mancala = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const ps = range(6).filter(p => g.b[s * 7 + p]);
    if (level === 'easy' && chance(.5)) return { t: 'sow', p: pick(ps) };
    const depth = level === 'hard' ? 9 : level === 'medium' ? 3 : 1;
    return { t: 'sow', p: bestOf(ps, p => { const r = sow(g.b, s, p); const v = r.end ? (r.b[s * 7 + 6] - r.b[(1 - s) * 7 + 6]) * 100 : r.extra ? manSearch(r.b, s, depth - 1, -Infinity, Infinity) : -manSearch(r.b, 1 - s, depth - 1, -Infinity, Infinity); return v + (level === 'medium' ? Math.random() * 3 : 0); }) };
  }
};

/* =============================== CODE GAMES =============================== */
const ALL_BC = (() => { const out = []; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let c = 0; c < 10; c++) for (let d = 0; d < 10; d++) if (new Set([a, b, c, d]).size === 4) out.push([a, b, c, d]); return out; })();
const ALL_MM = (() => { const out = []; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) for (let d = 0; d < 6; d++) out.push([a, b, c, d]); return out; })();
function codeBot(all, score, randomCode, opening) {
  return {
    move(g, s, level) {
      if (!g.sec[s]) return { t: 'secret', c: randomCode() };
      if (!g.sec[1 - s] || g.turn !== s || g.over) return null;
      const clues = level === 'easy' ? g.gs[s].slice(-2) : g.gs[s];
      let cand = all.filter(c => clues.every(x => { const [a, b] = score(c, x.c); return a === x.a && b === x.b; }));
      cand = cand.filter(c => !g.gs[s].some(x => x.c.join() === c.join()));
      if (!cand.length) cand = all;
      if (level === 'medium' && chance(.25) && g.gs[s].length < 6) return { t: 'guess', c: pick(all) };
      if (level === 'hard' && !g.gs[s].length && opening) return { t: 'guess', c: opening };
      if (level === 'hard' && cand.length > 2 && cand.length <= 600) {
        // choose the guess that leaves the fewest possibilities in the worst case
        const pool = cand.length > 150 ? shuffle(cand).slice(0, 150) : cand;
        return { t: 'guess', c: bestOf(pool, gs => { const parts = {}; let worst = 0; for (const c of cand) { const k = score(c, gs).join(); parts[k] = (parts[k] || 0) + 1; if (parts[k] > worst) worst = parts[k]; } return -worst; }) };
      }
      return { t: 'guess', c: pick(cand) };
    }
  };
}
const bulls = codeBot(ALL_BC, bcScore, () => shuffle(range(10)).slice(0, 4), null);
const codebreak = codeBot(ALL_MM, mmScore, () => range(4).map(() => Math.floor(Math.random() * 6)), [0, 0, 1, 1]);

/* =============================== MINESWEEPER DUEL =============================== */
const nCr = (n, r) => { if (r < 0 || r > n) return 0; let v = 1; for (let k = 1; k <= r; k++) v = v * (n - r + k) / k; return v; };
function mineOdds(open, M) {
  // what the digger knows: opened cells, which of those were mines, and the numbers shown
  const known = new Set(open.filter(i => M.includes(i))), safe = open.filter(i => !M.includes(i));
  const unknown = range(MS * MS).filter(i => !open.includes(i));
  const cons = safe.map(i => ({ vars: msN(i).filter(k => !open.includes(k)), need: msCount(M, i) - msN(i).filter(k => known.has(k)).length })).filter(c => c.vars.length);
  const front = [...new Set(cons.flatMap(c => c.vars))], rest = unknown.filter(i => !front.includes(i));
  const leftMines = MINES - known.size;
  const prob = {};
  if (front.length > 22) return { prob: null, cons, unknown };
  const asg = {}, tally = Object.fromEntries(front.map(i => [i, 0])); let total = 0, restW = 0;
  const ok = () => cons.every(c => { let s = 0, u = 0; for (const v of c.vars) { if (asg[v] === undefined) u++; else s += asg[v]; } return s <= c.need && s + u >= c.need; });
  (function bt(k, used) {
    if (used > leftMines || !ok()) return;
    if (k === front.length) { const w = nCr(rest.length, leftMines - used); if (!w) return; total += w; front.forEach(i => { if (asg[i]) tally[i] += w; }); restW += w * (leftMines - used); return; }
    for (const v of [0, 1]) { asg[front[k]] = v; bt(k + 1, used + v); } delete asg[front[k]];
  })(0, 0);
  if (!total) return { prob: null, cons, unknown };
  front.forEach(i => prob[i] = tally[i] / total);
  rest.forEach(i => prob[i] = rest.length ? restW / total / rest.length : 1);
  return { prob, cons, unknown };
}
const mines = {
  move(g, s, level) {
    if (!g.mines[s]) return { t: 'mines', m: shuffle(range(MS * MS)).slice(0, MINES) };
    if (!g.mines[1 - s] || g.turn !== s) return null;
    const open = g.open[s], M = g.mines[1 - s];
    const { prob, cons, unknown } = mineOdds(open, M);
    if (level === 'easy' && chance(.5)) return { t: 'dig', i: pick(unknown) };
    if (level !== 'hard' || !prob) {
      const safe = new Set(), sure = new Set();
      cons.forEach(c => { if (c.need === 0) c.vars.forEach(v => safe.add(v)); if (c.need === c.vars.length) c.vars.forEach(v => sure.add(v)); });
      if (safe.size) return { t: 'dig', i: pick([...safe]) };
      const rest = unknown.filter(i => !sure.has(i));
      return { t: 'dig', i: pick(rest.length ? rest : unknown) };
    }
    return { t: 'dig', i: bestOf(unknown, i => -prob[i] + (msN(i).filter(k => !open.includes(k)).length) * .001) };
  }
};

/* =============================== QUORIDOR =============================== */
const qScore = (g, s) => {
  if (Math.floor(g.pos[s] / QN7) === qGoal(s)) return 1000;
  if (Math.floor(g.pos[1 - s] / QN7) === qGoal(1 - s)) return -1000;
  const W = qSet(g.walls); return qDist(W, g.pos[1 - s], qGoal(1 - s)) - qDist(W, g.pos[s], qGoal(s)) + (g.wl[s] - g.wl[1 - s]) * .3;
};
const qAll = (g, s) => {
  const W = qSet(g.walls), out = qSteps(g, s, W).map(to => ({ t: 'step', to }));
  if (g.wl[s]) for (const o of ['h', 'v']) for (let r = 0; r < QN7 - 1; r++) for (let c = 0; c < QN7 - 1; c++) if (qWallOk(g, o, r, c, W)) out.push({ t: 'wall', o, r, c });
  return out;
};
const quoridor = {
  move(g, s, level) {
    if (g.turn !== s) return null;
    const W = qSet(g.walls), steps = qSteps(g, s, W), goal = qGoal(s);
    const win = steps.find(i => Math.floor(i / QN7) === goal); if (win != null) return { t: 'step', to: win };
    const bestStep = () => bestOf(steps, i => -qDist(W, i, goal));
    if (level === 'easy') {
      if (g.wl[s] && chance(.12)) { const ws = qAll(g, s).filter(m => m.t === 'wall'); if (ws.length) return pick(ws); }
      return { t: 'step', to: chance(.8) ? bestStep() : pick(steps) };
    }
    const moves = qAll(g, s);
    if (level === 'medium') {
      const v = m => qScore(qApply(g, s, m), s) + (m.t === 'wall' ? -.6 : 0) + Math.random() * .4;
      return bestOf(moves, v);
    }
    // hard: look at their best answer to each of our moves
    const mine = moves.map(m => ({ m, n: qApply(g, s, m) })).map(x => ({ ...x, v1: qScore(x.n, s) }));
    mine.sort((a, b) => b.v1 - a.v1);
    return bestOf(mine.slice(0, 24), x => {
      const replies = qAll(x.n, 1 - s); let worst = Infinity;
      for (const r of replies) { const v = qScore(qApply(x.n, 1 - s, r), s); if (v < worst) worst = v; if (worst <= -1000) break; }
      return worst + (x.m.t === 'wall' ? -.2 : 0);
    }).m;
  }
};

/* =============================== CAPTURE THE FLAG =============================== */
const VAL = { 0: 1000, 11: 3, 1: 5, 2: 2, 3: 5, 5: 4, 7: 6, 9: 8, 10: 10 };
function flagSetup(level) {
  if (level === 'easy') return shuffle(ARMY);
  // slots 0-5 front row, 6-11 back row
  const a = Array(12).fill(null), f = 6 + Math.floor(Math.random() * 6);
  a[f] = 0;
  if (level === 'hard') { a[f - 6] = 11; const side = f === 6 ? 7 : f === 11 ? 10 : f + pick([-1, 1]); a[side] = 11; }
  else { const free = range(12).filter(k => a[k] == null); a[pick(free)] = 11; }
  const rest = ARMY.slice(); a.forEach(r => { if (r != null) rest.splice(rest.indexOf(r), 1); });
  const order = shuffle(rest), free = range(12).filter(k => a[k] == null);
  free.forEach((k, j) => a[k] = order[j]);
  return a;
}
const flag = {
  move(g, s, level, mem = {}) {
    if (!g.ready[s]) return { t: 'army', a: flagSetup(level) };
    if (!g.ready[1 - s] || g.turn !== s || g.over) return null;
    const ms = ctfMoves(g, s); if (!ms.length) return null;
    const op = 1 - s;
    // what could each hidden enemy piece be?
    const enemy = g.b.map((p, i) => p && p.s === op ? i : -1).filter(i => i >= 0);
    const unknownPool = ARMY.slice(); enemy.forEach(i => { if (g.b[i].k) unknownPool.splice(unknownPool.indexOf(g.b[i].r), 1); });
    // remove ranks already captured from the pool
    const alive = enemy.map(i => g.b[i].r), dead = ARMY.slice(); alive.forEach(r => dead.splice(dead.indexOf(r), 1));
    dead.forEach(r => { const k = unknownPool.indexOf(r); if (k >= 0) unknownPool.splice(k, 1); });
    const guess = p => p.k ? [p.r] : p.m ? unknownPool.filter(r => r !== 0 && r !== 11) : unknownPool;
    const fwd = s === 0 ? -1 : 1, row = i => Math.floor(i / CN);
    const danger = (i, me) => { let d = 0; for (const j of [i - CN, i + CN, i - 1, i + 1]) { if (j < 0 || j >= CN * CN || (Math.abs(j - i) === 1 && row(j) !== row(i))) continue; const p = g.b[j]; if (!p || p.s !== op) continue; const opts = guess(p).filter(r => r !== 0 && r !== 11); if (!opts.length) continue; const lose = opts.filter(r => fight(r, me.r) > 0).length / opts.length; d = Math.max(d, lose); } return d; };
    const score = m => {
      const p = g.b[m.from], t = g.b[m.to]; let v = 0;
      if (t) {
        const opts = guess(t); if (!opts.length) return 0;
        let ev = 0; for (const r of opts) { const f = fight(p.r, r); ev += f > 0 ? VAL[r] : f < 0 ? -VAL[p.r] : VAL[r] - VAL[p.r]; }
        v = ev / opts.length;
        if (!t.k && !t.m && (p.r === 10 || p.r === 9) && level === 'hard') v -= 3; // don't throw big pieces at possible bombs
        if (!t.k && !t.m && p.r === 3) v += 1.5; // miners are good bomb testers
        if (!t.k && p.r === 2) v += 2; // scouts are cheap spies
      } else {
        v = (row(m.to) - row(m.from)) * fwd * (level === 'hard' ? .7 : .4);
        if (mem.back && mem.back[0] === m.from && mem.back[1] === m.to) v -= 2.5; // don't shuffle back and forth
        if (level === 'hard') v += (danger(m.from, p) - danger(m.to, p)) * VAL[p.r] * .8;
        if (p.r === 2) v += .2;
      }
      return v + (level === 'medium' ? Math.random() * 1.5 : Math.random() * .3);
    };
    if (level === 'easy') { const wins = ms.filter(m => g.b[m.to] && g.b[m.to].k && fight(g.b[m.from].r, g.b[m.to].r) > 0); if (wins.length && chance(.5)) return pick(wins); return pick(ms); }
    const m = bestOf(ms, score);
    mem.back = [m.to, m.from];
    return m;
  }
};

export const BOTS2 = { othello, pentago, gobblet, mancala, bulls, codebreak, mines, quoridor, flag };
