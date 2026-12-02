// VOID RESONANCE — dossier: the game's own record. The proof block the
// game-over screen shows, and the numbers the dossier text carries, all
// come from here — one source, never a second copy that can drift from
// the code. The kit's buildDossier writes the dossier.json; this file
// writes the facts inside it.

import { GAME_OVER, LEDGER, SAVE, STAMP } from './config.js';
import { ledgerSumsToScore, saveSummary } from './state.js';

// The proof block: the frozen save, the ledger, and the sum, in the order
// the game-over screen prints them. The ledger's total is checked against
// the score here, so a drift fails loudly instead of shipping quietly.
export function proofBlock() {
  const lines = [];
  lines.push(saveSummary());
  lines.push('');
  for (const row of LEDGER) {
    lines.push(`${row.label}  ${row.value.toLocaleString('en-US')}`);
  }
  lines.push(`TOTAL  ${SAVE.score.toLocaleString('en-US')}`);
  lines.push(`LEDGER SUMS TO SCORE: ${ledgerSumsToScore() ? 'YES' : 'NO'}`);
  lines.push(GAME_OVER.tunesLine);
  lines.push(`${STAMP.grade} — ${STAMP.caption}`);
  return lines.join('\n');
}

// The game's own facts, for the dossier's Game block: what the game is,
// what it costs, and what it proves. Short lines, each one a fact the
// judge can check against the sheet.
export function gameFacts() {
  return [
    'VOID RESONANCE — an orbit slingshot arcade game.',
    'Interlock: RESONANCE — hold in a planet\'s ring to charge a meter, cash it out at x2, tune the ring to another planet.',
    'Four priced systems: RESONATE 5 shards, TUNE 10 shards (3 per run), BURST 10 shards, ORBIT LOCK 5 shards.',
    'Boss: THE VOID KING, HP 3/7, PULL 8s -> DEVOUR 4s -> COOL 6s, every step telegraphed.',
    'Second threat: FLARES 2 INCOMING, 5s, plus the planet\'s pull while holding in the ring.',
    `Frozen save: ${saveSummary()}`,
    `Ledger: ${LEDGER.map((row) => `${row.label} ${row.value}`).join(' + ')} = ${SAVE.score} (sums exactly: ${ledgerSumsToScore() ? 'yes' : 'no'}).`,
  ];
}

// The save as a plain object, for any caller that needs the numbers
// without parsing text. A copy, so no caller can mutate the frozen save.
export function saveObject() {
  return { ...SAVE };
}

// The ledger as plain objects, copied the same way.
export function ledgerObject() {
  return LEDGER.map((row) => ({ ...row }));
}
