// VOID RESONANCE — input: the keys, and nothing else. The game answers
// on the same frame the key is pressed (criterion 3): each key maps to one
// priced system, and the mapping is printed on the HUD so the player never
// has to guess. No mouse, no touch: the comet flies its orbit on its own,
// and the player's hands are for the decisions.
//
//   [R] RESONATE   cash the charged meter out at x2      — 5 shards
//   [T] TUNE       move the ring to the next planet      — 10 shards
//   [B] BURST      clear nearby rocks, +150 x multiplier — 10 shards
//   [O] ORBIT LOCK hold the comet's orbit for 4s         — 5 shards
//   [Enter] restart instantly after game over
//   [P] pause

import { resonate, tune } from './resonance.js';
import { tryBurst, tryLock } from './state.js';

// The key map, in one place, so the HUD and the handler can never drift.
export const KEYS = Object.freeze({
  resonate: 'r',
  tune: 't',
  burst: 'b',
  lock: 'o',
  restart: 'Enter',
  pause: 'p',
});

// The help line the HUD prints, exactly as the keys work. Short, because
// the sheet has no room for a manual.
export const HELP_LINE = '[R] RESONATE 5 · [T] TUNE 10 · [B] BURST 10 · [O] LOCK 5';

// One key press, handled. Returns what happened, so the caller can flash
// the HUD line for it. A refused press returns its reason — the player
// sees "NOT ENOUGH SHARDS", never silence.
export function handleKey(state, key) {
  const lower = typeof key === 'string' ? key.toLowerCase() : '';
  if (lower === KEYS.resonate) {
    const result = resonate(state);
    return { action: 'resonate', ...result };
  }
  if (lower === KEYS.tune) {
    const result = tune(state);
    return { action: 'tune', ...result };
  }
  if (lower === KEYS.burst) {
    const result = tryBurst(state);
    return { action: 'burst', ...result };
  }
  if (lower === KEYS.lock) {
    const result = tryLock(state);
    return { action: 'lock', ...result };
  }
  if (key === KEYS.restart) return { action: 'restart', ok: true };
  if (lower === KEYS.pause) return { action: 'pause', ok: true };
  return { action: 'none', ok: false, reason: 'unbound key' };
}

// Attach the handler to a document. The game loop passes the state in
// and gets the result back; the loop owns the state, this file owns the
// keys. Guarded for headless use: without a document there is nothing to
// attach to, and the sim never calls this.
export function attachInput(documentObject, state, onResult) {
  if (!documentObject || typeof documentObject.addEventListener !== 'function') return () => {};
  const listener = (event) => {
    if (event.repeat) return;
    const result = handleKey(state, event.key);
    if (typeof onResult === 'function') onResult(result, event.key);
  };
  documentObject.addEventListener('keydown', listener);
  return () => documentObject.removeEventListener('keydown', listener);
}
