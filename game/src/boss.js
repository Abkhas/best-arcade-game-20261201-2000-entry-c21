// VOID RESONANCE — boss: THE VOID KING, a black hole with a silver
// corona. Its state machine is PULL 8s -> DEVOUR 4s -> COOL 6s, then PULL
// again, and every step is telegraphed with its own number so the player
// can plan around it. The boss never touches the comet directly: it pulls,
// it devours what it pulls in, and it cools. The danger is the pull, not
// a hitbox the player cannot see.

import { BOSS } from './config.js';

// The machine's timings, from config, in one place for the sim.
export const BOSS_STATES = Object.freeze({
  PULL: BOSS.pullSeconds,
  DEVOUR: BOSS.devourSeconds,
  COOL: BOSS.coolSeconds,
});

// The order the machine cycles in. PULL first: the boss announces itself
// by dragging the field, and the player has 8 seconds to get clear.
export const BOSS_ORDER = ['PULL', 'DEVOUR', 'COOL'];

// One step of the machine: count the current state down, and step to the
// next state when it runs out. Returns the state the machine is in after
// the step, so the caller can draw the telegraph for it.
export function bossStep(state, dtSeconds) {
  if (state.dead) return state.bossState;
  state.bossStateSeconds -= dtSeconds;
  if (state.bossStateSeconds > 0) return state.bossState;
  state.bossStateIndex = (state.bossStateIndex + 1) % BOSS_ORDER.length;
  state.bossState = BOSS_ORDER[state.bossStateIndex];
  state.bossStateSeconds = BOSS_STATES[state.bossState];
  return state.bossState;
}

// What the boss does in its current state, as a sentence the HUD can
// show. The telegraph is the SA-beating lever: the next step is always
// named, with its own number.
export function bossTelegraph(state) {
  const seconds = Math.ceil(state.bossStateSeconds);
  if (state.bossState === 'PULL') return `VOID KING — PULL ${seconds}s`;
  if (state.bossState === 'DEVOUR') return `VOID KING — DEVOUR ${seconds}s`;
  return `VOID KING — COOL ${seconds}s`;
}

// The next state after the current one, for the "NEXT:" line. The player
// sees the whole cycle, not just the present danger.
export function bossNext(state) {
  const next = BOSS_ORDER[(state.bossStateIndex + 1) % BOSS_ORDER.length];
  const seconds = BOSS_STATES[next];
  return `NEXT: ${next} ${seconds}s`;
}

// The boss's pull on the comet: during PULL, the comet's orbit shrinks
// toward the boss by pullPerSecond pixels per second. During DEVOUR the
// pull doubles — anything still close is eaten. During COOL there is no
// pull at all, and the player can breathe.
export function bossPull(state, dtSeconds) {
  if (state.dead) return state;
  let pull = 0;
  if (state.bossState === 'PULL') pull = 8;
  else if (state.bossState === 'DEVOUR') pull = 16;
  if (pull === 0) return state;
  state.cometRadius = Math.max(120, state.cometRadius - pull * dtSeconds * 0.4);
  return state;
}

// The boss's health as a fraction (0-1) for the HUD bar. The frozen save
// keeps it at 3/7 — alive, honestly, on the game-over screen.
export function bossHpFraction(state) {
  return state.bossHp / state.bossHpTotal;
}

// The boss is slain at zero HP. The frozen save never gets there: the run
// ends with the ring lost and the boss alive, and the sheet says so.
export function bossSlain(state) {
  return state.bossHp <= 0;
}

// How long the current state has left, rounded up, for the HUD clock.
export function bossStateSecondsLeft(state) {
  return Math.ceil(state.bossStateSeconds);
}
