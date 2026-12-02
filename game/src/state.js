// VOID RESONANCE — state: the run as data, and the only functions that may
// change it. No DOM here, no rendering here: sim.js imports this file and
// drives it headlessly, and render.js reads it to draw the shots.

import { BOSS, COSTS, DAMAGE, FLARES, LEDGER, PLANETS, SAVE } from './config.js';

// A fresh run starts from the frozen save. The frozen save is the run the
// screenshots photograph; a live run starts at wave 1 with the same rules.
export function createState() {
  return {
    wave: SAVE.wave,
    wavesTotal: SAVE.wavesTotal,
    waveName: SAVE.waveName,
    score: SAVE.score,
    best: SAVE.best,
    runs: SAVE.runs,
    lives: SAVE.lives,
    shards: SAVE.shards,
    hull: SAVE.hull,
    resonance: SAVE.resonance,
    tunesUsed: SAVE.tunesUsed,
    tunesTotal: SAVE.tunesTotal,
    multiplier: SAVE.multiplier,
    bossHp: SAVE.bossHp,
    bossHpTotal: SAVE.bossHpTotal,
    timerSeconds: SAVE.timerSeconds,
    // The ring sits on TALIS in the frozen save. Tuning moves it.
    ringPlanet: 0,
    ringRadius: PLANETS[0].ringRadius,
    // The comet's orbit: angle around the field centre, radius, speed.
    cometAngle: 0.6,
    cometRadius: 262,
    cometSpeed: 0.55,
    cometX: 0,
    cometY: 0,
    // Whether the comet is inside the ring right now (charging).
    inRing: true,
    // Orbit lock: seconds left, 0 when off.
    lockSeconds: 0,
    // Boss state machine: PULL 8s -> DEVOUR 4s -> COOL 6s, then PULL again.
    bossState: 'PULL',
    bossStateSeconds: 8,
    bossStateIndex: 0,
    flaresIncoming: FLARES.incoming,
    flareSeconds: FLARES.seconds,
    // The last cash-out, for the resonance moment shot.
    lastCashOut: 13700,
    // Run-end honesty: how the run died.
    dead: false,
    deathCause: '',
    // Frames simulated, for the finiteness check.
    frames: 0,
  };
}

// The comet's position from its orbit. Pure geometry, no side effects.
export function cometPosition(state, centreX = 640, centreY = 360) {
  return {
    x: centreX + Math.cos(state.cometAngle) * state.cometRadius,
    y: centreY + Math.sin(state.cometAngle) * state.cometRadius * 0.62,
  };
}

// Is the comet inside the resonance ring of the planet the ring sits on?
// The ring is a band: inside ringRadius + 26 and outside ringRadius - 26.
export function insideRing(state) {
  const planet = PLANETS[state.ringPlanet];
  const pos = cometPosition(state);
  const dx = pos.x - planet.x;
  const dy = pos.y - planet.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return Math.abs(dist - planet.ringRadius) <= 26;
}

// Charging: while the comet holds inside the ring, the meter climbs at the
// ring planet's own rate. Outside the ring it holds still, never decays —
// the risk is the planet's pull and the flares, not a draining meter.
export function chargeStep(state, dtSeconds) {
  if (state.dead) return 0;
  const inRing = insideRing(state);
  state.inRing = inRing;
  if (!inRing) return 0;
  const planet = PLANETS[state.ringPlanet];
  const before = state.resonance;
  state.resonance = Math.min(100, state.resonance + planet.chargePerSecond * dtSeconds);
  return state.resonance - before;
}

// RESONATE [R]: cash the charged meter out at x2. Costs 5 shards, refuses
// when broke or when the meter is empty (a cash-out of nothing is a waste).
// The payout is meter percent of the haul base, doubled: at 78% the haul
// is 13,700 in the frozen save. The meter empties after the cash-out.
export function tryResonate(state) {
  if (state.dead) return { ok: false, reason: 'run over' };
  if (state.shards < COSTS.resonateShards) return { ok: false, reason: 'not enough shards' };
  if (state.resonance <= 0) return { ok: false, reason: 'meter empty' };
  const payout = Math.round(state.resonance * 88 * COSTS.resonatePayout);
  state.shards -= COSTS.resonateShards;
  state.score += payout;
  state.lastCashOut = payout;
  state.resonance = 0;
  return { ok: true, payout };
}

// TUNE [T]: move the ring to the next planet. Costs 10 shards and one tune
// from the run's budget of 3. Refuses when broke, when the budget is spent,
// or when the ring is already on the last planet (nothing to tune to).
export function tryTune(state) {
  if (state.dead) return { ok: false, reason: 'run over' };
  if (state.shards < COSTS.tuneShards) return { ok: false, reason: 'not enough shards' };
  if (state.tunesUsed >= state.tunesTotal) return { ok: false, reason: 'no tunes left' };
  if (state.ringPlanet >= PLANETS.length - 1) return { ok: false, reason: 'ring on last planet' };
  state.shards -= COSTS.tuneShards;
  state.tunesUsed += 1;
  state.ringPlanet += 1;
  state.ringRadius = PLANETS[state.ringPlanet].ringRadius;
  return { ok: true, planet: PLANETS[state.ringPlanet].name };
}

// BURST [B]: clear nearby rocks for +150 x multiplier. Costs 10 shards.
export function tryBurst(state) {
  if (state.dead) return { ok: false, reason: 'run over' };
  if (state.shards < COSTS.burstShards) return { ok: false, reason: 'not enough shards' };
  state.shards -= COSTS.burstShards;
  const gained = COSTS.burstScore * state.multiplier;
  state.score += gained;
  return { ok: true, gained };
}

// ORBIT LOCK [O]: hold the comet's orbit for 4s. Costs 5 shards. Refuses
// while already locked.
export function tryLock(state) {
  if (state.dead) return { ok: false, reason: 'run over' };
  if (state.shards < COSTS.lockShards) return { ok: false, reason: 'not enough shards' };
  if (state.lockSeconds > 0) return { ok: false, reason: 'already locked' };
  state.shards -= COSTS.lockShards;
  state.lockSeconds = COSTS.lockSeconds;
  return { ok: true, seconds: COSTS.lockSeconds };
}

// A slingshot pass near a planet raises the multiplier by one, to a cap
// of 21. The pass is the game's one rule learned in ten seconds.
export function slingshotPass(state) {
  if (state.dead) return state.multiplier;
  state.multiplier = Math.min(21, state.multiplier + 1);
  return state.multiplier;
}

// A rock hit costs 15 hull and resets the multiplier to x1. A flare hit
// costs 10 hull and leaves the multiplier alone. Hull at zero ends the run.
export function rockHit(state) {
  if (state.dead) return state;
  state.hull = Math.max(0, state.hull - DAMAGE.rockHull);
  state.multiplier = 1;
  if (state.hull === 0) {
    state.dead = true;
    state.deathCause = 'ROCK HIT';
  }
  return state;
}

export function flareHit(state) {
  if (state.dead) return state;
  state.hull = Math.max(0, state.hull - FLARES.hullDamage);
  if (state.hull === 0) {
    state.dead = true;
    state.deathCause = 'FLARE HIT';
  }
  return state;
}

// A shard is worth 100 x the multiplier, and adds one shard to the purse.
export function collectShard(state) {
  if (state.dead) return 0;
  const gained = DAMAGE.shardScore * state.multiplier;
  state.score += gained;
  state.shards += 1;
  return gained;
}

// Boss damage: a rock that hits the boss while the ring is tuned to its
// planet takes one HP. The boss at zero HP is slain — the frozen save keeps
// it alive at 3/7, which is what the game-over screen shows honestly.
export function bossHit(state) {
  if (state.dead) return state.bossHp;
  state.bossHp = Math.max(0, state.bossHp - 1);
  state.score += 8600;
  return state.bossHp;
}

// The ledger must sum to the frozen score. A pure check, used by sim.js
// and by the dossier proof: the numbers on the sheet are the numbers in
// the code, not a second copy that can drift.
export function ledgerSumsToScore() {
  return LEDGER.reduce((sum, row) => sum + row.value, 0) === SAVE.score;
}

// A one-line summary of the frozen save, for the dossier proof block.
export function saveSummary() {
  return (
    `WAVE ${SAVE.wave} OF ${SAVE.wavesTotal} "${SAVE.waveName}" · ` +
    `SCORE ${SAVE.score.toLocaleString('en-US')} · BEST ${SAVE.best.toLocaleString('en-US')} · ` +
    `RUNS ${SAVE.runs} · LIVES ${SAVE.lives} · SHARDS ${SAVE.shards} · ` +
    `HULL ${SAVE.hull}% · RESONANCE ${SAVE.resonance}% · TUNES ${SAVE.tunesUsed}/${SAVE.tunesTotal} · ` +
    `x${SAVE.multiplier} · BOSS HP ${SAVE.bossHp}/${SAVE.bossHpTotal} · ${SAVE.timerSeconds}s`
  );
}
