# paired-bench

A deterministic two-player board-game engine and a small harness for measuring policy
changes against a fixed baseline.

The engine is a single self-contained JavaScript file. It runs complete games with no
clock, no DOM beyond a one-line stub, and no network access. Given a seed, a game is
fully deterministic: same seed, same moves, on any machine.

## What the harness does

`bench.mjs` plays paired games. For each seed, seat A plays with a named policy flag
enabled and seat B plays the same engine with it off, then the seats are swapped. Two
games per seed. The script prints wins, losses, draws, the score (wins minus losses),
the per-seat split, and games per minute.

```
node bench.mjs --pairs 100 --seed0 1000 --flag SOME_FLAG --engine ./engine.cjs
```

Seeds are just a range, so a block can be split across machines and the counts added up.

## Why paired games

Single-game or small-block comparisons of a stochastic policy are dominated by noise.
Pairing on the seed and swapping seats removes the two largest sources of it: the
opening position and the side advantage. A change that only looks good over a few dozen
games usually evaporates at a few hundred.

## Scope

Research harness for engine and policy experiments. No user data, no network calls, no
external services.
