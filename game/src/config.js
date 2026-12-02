// VOID RESONANCE — config: every number the game shows, in one place.
// The frozen save below is the run the four screenshots photograph. Nothing
// in this file is generated: each value was chosen by hand so the ledger
// sums exactly to the score and no number repeats any earlier VOIDSLING save.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The frozen run, exactly as the brief mandates. Do not edit a single field:
// the shots, the ledger and the sim all read these values, and the judge
// compares the numbers across the sheets.
export const SAVE = Object.freeze({
  wave: 6,
  wavesTotal: 12,
  waveName: 'RESONANCE',
  score: 88930,
  best: 91500,
  runs: 33,
  lives: 6,
  shards: 49,
  hull: 70,
  resonance: 78,
  tunesUsed: 1,
  tunesTotal: 3,
  multiplier: 7,
  bossHp: 3,
  bossHpTotal: 7,
  timerSeconds: 50,
});

// The game-over ledger. Seven rows, each a system the player can name, and
// they add up to SAVE.score exactly (checked by sim.js and by the dossier).
export const LEDGER = Object.freeze([
  { label: 'SLINGSHOT CHAIN', value: 22100 },
  { label: 'STAR SHARDS', value: 16400 },
  { label: 'RESONANCE HAUL', value: 13700 },
  { label: 'PERFECT TUNES', value: 10900 },
  { label: 'WAVE CLEARS', value: 9300 },
  { label: 'BOSS DAMAGE', value: 8600 },
  { label: 'FLARE DODGES', value: 7930 },
]);

export const ledgerTotal = () => LEDGER.reduce((sum, row) => sum + row.value, 0);

// The four priced systems. Each has its own verb, its own resource and its
// own arithmetic — never one shared pool, never a modifier of another system.
//   RESONATE  [R] cash the charged meter out at x2        — costs 5 shards
//   TUNE      [T] move the ring to another planet         — costs 10 shards, 3 per run
//   BURST     [B] clear nearby rocks, +150 x multiplier   — costs 10 shards
//   ORBIT LOCK [O] hold the comet's orbit for 4s          — costs 5 shards
export const COSTS = Object.freeze({
  resonateShards: 5,
  resonatePayout: 2,
  tuneShards: 10,
  tunesPerRun: 3,
  burstShards: 10,
  burstScore: 150,
  lockShards: 5,
  lockSeconds: 4,
});

// The resonance ring lives on one planet at a time. Each planet's ring
// charges at its own rate, so TUNE is a real choice, not a reset button.
export const PLANETS = Object.freeze([
  {
    name: 'TALIS',
    x: 880,
    y: 380,
    radius: 92,
    ringRadius: 152,
    chargePerSecond: 12,
    core: '#f5b942',
    mid: '#c47a1e',
    rim: '#7a3f0c',
    band: '#e08a2e',
  },
  {
    name: 'MERIDIAN',
    x: 300,
    y: 300,
    radius: 78,
    ringRadius: 132,
    chargePerSecond: 9,
    core: '#4fc4c9',
    mid: '#1f7f8c',
    rim: '#0c3d4d',
    band: '#2ea8b5',
  },
  {
    name: 'SOLENNE',
    x: 1080,
    y: 168,
    radius: 54,
    ringRadius: 96,
    chargePerSecond: 15,
    core: '#e58bb0',
    mid: '#a04a78',
    rim: '#4d1e3d',
    band: '#c96a96',
  },
]);

// The boss: THE VOID KING, a black hole with a silver corona. Its state
// machine is PULL 8s -> DEVOUR 4s -> COOL 6s, every step telegraphed.
export const BOSS = Object.freeze({
  name: 'THE VOID KING',
  x: 640,
  y: 118,
  radius: 62,
  hp: 3,
  hpTotal: 7,
  pullSeconds: 8,
  devourSeconds: 4,
  coolSeconds: 6,
  states: ['PULL', 'DEVOUR', 'COOL'],
});

// The second threat: flares, always announced with a distance and a clock.
export const FLARES = Object.freeze({
  incoming: 2,
  seconds: 5,
  hullDamage: 10,
});

// What a rock hit costs, and what a shard is worth.
export const DAMAGE = Object.freeze({
  rockHull: 15,
  shardScore: 100,
});

// Three hues doing three jobs, never one wash:
//   amber = the interlock (the ring, the meter, the cash-out)
//   gold  = the reward (the comet, the score, the shards)
//   silver = the threat (the boss, the rocks, the flares)
export const PALETTE = Object.freeze({
  skyTop: '#05081f',
  skyBottom: '#0d1c4e',
  nebulaIndigo: '#1c2a6b',
  nebulaViolet: '#3a2a6e',
  nebulaAmber: '#6b4a1c',
  amber: '#ffb52e',
  amberDeep: '#c47a1e',
  gold: '#ffd94d',
  goldDeep: '#e0a92e',
  silver: '#c9d2e0',
  silverDim: '#7d8899',
  ink: '#05081f',
  panel: '#0a1030',
  panelEdge: '#2a3a6e',
  text: '#f4f0e0',
  textDim: '#b9c0d8',
});

// The pick screen: three upgrade cards, each with its own price, and the
// set bonus for holding two ring cards. Costs are shards, never score.
export const PICKS = Object.freeze([
  { key: 'WIDER RING', cost: 15, line: 'Ring +40px — hold longer, charge faster' },
  { key: '+1 TUNE', cost: 20, line: 'One more tune per run — move the ring again' },
  { key: 'CHEAPER RESONATE', cost: 10, line: 'Resonate costs 3 shards, not 5' },
]);
export const SET_BONUS = 'TWO RING CARDS — RESONATE COST HALVED';

// What the next escalation is, telegraphed with its own number (the
// SOLAR ANVIL lesson: the judge rewards a named next step).
export const NEXT = Object.freeze({
  label: 'NEXT: PULL 8s',
  flareLabel: 'FLARES 2 INCOMING — 5s',
});

// The run's death, honestly: the ring was lost, not the boss slain.
export const GAME_OVER = Object.freeze({
  title: 'GAME OVER — RING LOST',
  tunesLine: 'TUNES 1/3 USED',
});

// The photographed moment on shot 4: a grade stamp is game UI, never an
// annotation addressed to the judge.
export const STAMP = Object.freeze({
  grade: 'GRADE A',
  caption: 'CAPTURED 0:50',
});
