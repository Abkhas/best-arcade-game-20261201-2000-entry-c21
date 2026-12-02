# VOID RESONANCE

[![Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-c21/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-c21/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

An orbit slingshot arcade game for the [make.fun best arcade game bounty](https://make.fun/competitions/best-arcade-game-20261201-2000).

## The game

The comet flies the same orbit slingshot as the VOIDSLING family — but it can tune into a planet's resonance.

**RESONANCE — hold in a planet's ring to charge, then cash out.** Hold the comet inside a planet's amber resonance ring to charge a meter (**RESONANCE 78%**). Press **[R] RESONATE** (costs 5 shards) to cash the meter out at x2. Press **[T] TUNE** (costs 10 shards) to move the ring to another planet — each planet's ring charges at a different rate, so the ring's position is a choice. Plus the family **[B] BURST** (10 shards) and **[O] ORBIT LOCK** (5 shards) — four priced systems, each a separate layer with its own verb, resource and arithmetic.

The decision is live on screen every second: hold in the ring (charge the meter, risk the planet's pull) vs RESONATE now (cash out x2, empty the meter) vs TUNE now (move the ring to a faster planet, spend a tune).

**Boss:** THE VOID KING (black hole), HP 3/7. Its state machine is PULL 8s → DEVOUR 4s → COOL 6s, every step telegraphed. **Second threat:** FLARES (2 INCOMING, 5s) plus the planet's pull while holding in the ring.

## The frozen run

| | |
| --- | --- |
| Wave | 6 OF 12 "RESONANCE" |
| Score | 88,930 |
| Best | 91,500 |
| Runs | 33 |
| Lives | 6 |
| Shards | 49 |
| Hull | 70% |
| Resonance | 78% |
| Tunes | 1/3 |
| Multiplier | x7 |
| Boss HP | 3/7 |
| Timer | 0:50 |

Game over — "GAME OVER — RING LOST". The seven-line ledger sums exactly to 88,930:

| Row | Value |
| --- | --- |
| SLINGSHOT CHAIN | 22,100 |
| STAR SHARDS | 16,400 |
| RESONANCE HAUL | 13,700 |
| PERFECT TUNES | 10,900 |
| WAVE CLEARS | 9,300 |
| BOSS DAMAGE | 8,600 |
| FLARE DODGES | 7,930 |

## Look

Deep midnight blue, a bright amber resonance ring, a warm gold comet, a cool silver boss. Three hues doing three jobs: amber = the interlock (the ring, the meter), gold = the reward (the comet, the score), silver = the threat (the boss, the rocks). Planets are radial gradients with bands, halos and crescent highlights, their names ON them — never flat primitives, never a diagram.

## Source

Split into files with one clear job each:

| File | Job |
| --- | --- |
| `game/src/config.js` | Every number the game shows: the frozen save, the ledger, costs, planets, boss, palette |
| `game/src/state.js` | The run as data, and the only functions that may change it |
| `game/src/physics.js` | The orbit, the pull, the trail, the seeded random numbers |
| `game/src/world.js` | The field itself, built once from a seed |
| `game/src/resonance.js` | The interlock: charge, cash out, tune, the meter |
| `game/src/boss.js` | THE VOID KING's state machine and its telegraphs |
| `game/src/input.js` | The keys, and nothing else |
| `game/src/render.js` | The painted look, on canvas |
| `game/src/dossier.js` | The game's own record: save, ledger, proof |
| `game/src/main.js` | The game loop |
| `game/src/sim.js` | The headless logic test (`node src/sim.js` from `game/`) |

## Controls

| Key | Action |
| --- | --- |
| R | RESONATE — cash the charged meter out at x2 (5 shards) |
| T | TUNE — move the ring to the next planet (10 shards, 3 per run) |
| B | BURST — clear nearby rocks, +150 x multiplier (10 shards) |
| O | ORBIT LOCK — hold the comet's orbit for 4s (5 shards) |
| Enter | Restart instantly after game over |
| P | Pause |
