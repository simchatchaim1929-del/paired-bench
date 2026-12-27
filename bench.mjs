// Deterministic paired A/B benchmark for a two-player board-game engine.
// Seat A plays with a policy flag enabled (globalThis[FLAG]); seat B plays the same
// engine with the flag off. Seats are swapped for every seed, so each seed yields two games.
//
// Usage: node bench.mjs --pairs 100 --seed0 1000 --flag SOME_FLAG [--cap 900] [--engine ./engine.cjs]
import {createRequire} from 'node:module';
import path from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const PAIRS = Number(arg('pairs', 100));
const CAP = Number(arg('cap', 900));
const SEED0 = Number(arg('seed0', 1000));
const FLAG = arg('flag', '');
const ENGINE = arg('engine', './engine.cjs');

const req = createRequire(path.resolve('bench-entry.js'));
globalThis.document = {addEventListener() {}};
const E = req(path.resolve(ENGINE));
E.useLayout(E.MIRROR);

const rng = (k) => () => ((k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296);

function play(seed, seatA) {
  const S = E.newState({clock: false, maxPly: null, houseRules: true, revealMode: 'always', difficulty: 'impossible'});
  const opening = seed * 1213839 + 424242;
  for (const q of [0, 1]) E.chooseSetupStyle(S, q, ['balanced', 'attack', 'defense', 'random'][seed % 4], rng(opening + 187 * q));
  S.turn = 0;
  const s = structuredClone(S);
  const streams = [0, 1].map((q) => rng(opening * 7919 + q * 3287));
  while (s.winner === null && s.ply < CAP) {
    const p = E.flagRecovery(s)?.o ?? s.turn;
    const v = E.aiPosition(s, p), r = streams[p]();
    if (FLAG && p === seatA) globalThis[FLAG] = 1;
    const a = E.chooseMove(v, rng(r * 4294967296));
    if (FLAG) delete globalThis[FLAG];
    if (!a) break;
    if (!E.applyActionCore(s, a, rng(r * 104729 + 1))) break;
  }
  return s.winner === null ? null : s.winner === seatA;
}

let w = 0, l = 0, d = 0;
const per = {0: {w: 0, l: 0, d: 0}, 1: {w: 0, l: 0, d: 0}};
const t0 = Date.now();
for (let i = 0; i < PAIRS; i++) for (const seatA of [0, 1]) {
  const r = play(SEED0 + i, seatA);
  if (r === null) { d++; per[seatA].d++; } else if (r) { w++; per[seatA].w++; } else { l++; per[seatA].l++; }
}
const n = w + l + d, secs = (Date.now() - t0) / 1000;
console.log(JSON.stringify({seed0: SEED0, pairs: PAIRS, flag: FLAG || null, games: n,
  a_wins: w, a_losses: l, draws: d, score: w - l,
  win_pct: +(100 * w / n).toFixed(1), loss_pct: +(100 * l / n).toFixed(1), draw_pct: +(100 * d / n).toFixed(1),
  seat0: per[0], seat1: per[1], seconds: +secs.toFixed(1), games_per_min: +(60 * n / secs).toFixed(2)}));
