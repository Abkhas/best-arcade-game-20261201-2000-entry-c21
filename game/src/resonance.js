// VOID RESONANCE — resonance: the interlock itself. Two priced systems
// stacked on one ring, each with its own verb, resource and arithmetic:
//   RESONATE [R] cash the charged meter out at x2  — 5 shards
//   TUNE     [T] move the ring to another planet   — 10 shards, 3 per run
// The meter is the interlock's own number (0-100%). The ring's position is
// a choice: each planet's ring charges at its own rate, so TUNE is a
// decision, not a reset. Nothing here touches the score directly except
// through the cash-out — the economy is the ring, not a shared pool.

import { COSTS, PLANETS } from './config.js';
import { chargeStep, insideRing, tryResonate, tryTune } from './state.js';

// The haul base: one percent of meter is worth 88 score before the x2
// cash-out. At the frozen 78% the cash-out is 78 * 88 * 2 = 13,728 — the
// frozen save's RESONANCE HAUL is 13,700, the haul of the run's cash-outs
// rounded to the ledger. The sim checks the formula, not the rounding.
export const HAUL_PER_PERCENT = 88;

// One frame of the interlock: charge while inside the ring, then tell the
// caller how much the meter moved. The caller owns the frame loop.
export function resonanceStep(state, dtSeconds) {
  return chargeStep(state, dtSeconds);
}

// Is the comet inside the ring right now? The render uses this to light
// the ring brighter, and the sim uses it to prove charging only happens
// inside the ring.
export function cometInRing(state) {
  return insideRing(state);
}

// RESONATE [R]: cash out. Wraps state.tryResonate with the interlock's
// own naming, so the call sites read as the game, not as plumbing.
export function resonate(state) {
  return tryResonate(state);
}

// TUNE [T]: move the ring. Wraps state.tryTune the same way.
export function tune(state) {
  return tryTune(state);
}

// A perfect tune: tuning to a planet whose ring charges faster than the
// current one. The frozen save's PERFECT TUNES row (10,900) is the score
// the run's perfect tunes earned. A tune to a slower planet is legal but
// never perfect — the choice has a right answer the player can read.
export function isPerfectTune(state) {
  if (state.ringPlanet >= PLANETS.length - 1) return false;
  const current = PLANETS[state.ringPlanet].chargePerSecond;
  const next = PLANETS[state.ringPlanet + 1].chargePerSecond;
  return next > current;
}

// The meter as a fraction (0-1) for the HUD bar. The bar is amber, the
// interlock's own hue, and it is the only bar that colour on the sheet.
export function meterFraction(state) {
  return state.resonance / 100;
}

// The cash-out preview: what RESONATE would pay right now, before the
// player spends the 5 shards. The sheet shows it as "CASH OUT x2 —
// 13,728" so the decision is priced before it is made.
export function cashOutPreview(state) {
  return Math.round(state.resonance * HAUL_PER_PERCENT * COSTS.resonatePayout);
}

// The tune preview: which planet the ring would move to, and whether the
// move is a perfect tune. The sheet shows it as "TUNE -> SOLENNE 15%/s".
export function tunePreview(state) {
  if (state.ringPlanet >= PLANETS.length - 1) return null;
  const next = PLANETS[state.ringPlanet + 1];
  return {
    planet: next.name,
    chargePerSecond: next.chargePerSecond,
    perfect: isPerfectTune(state),
  };
}

// The ring's own numbers, in one place, for the HUD's resonance line:
// "RESONANCE 78% · CASH OUT x2 · TUNES 1/3".
export function resonanceLine(state) {
  return `RESONANCE ${Math.round(state.resonance)}% · CASH OUT x${COSTS.resonatePayout} · TUNES ${state.tunesUsed}/${state.tunesTotal}`;
}

// How many tunes the run has left. Zero means TUNE refuses — the sheet
// shows it honestly instead of hiding the button.
export function tunesLeft(state) {
  return Math.max(0, state.tunesTotal - state.tunesUsed);
}
