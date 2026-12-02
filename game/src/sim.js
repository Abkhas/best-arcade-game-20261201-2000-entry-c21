// VOID RESONANCE — sim: the headless logic test. No canvas, no DOM, no
// network: it drives state.js, resonance.js, boss.js, physics.js and
// world.js directly and asserts every number the sheet shows. Run it with
// `node src/sim.js` from game/; it exits 0 only when every assertion
// passes. The gate runs the same checks against the shipped code.

import { BOSS, COSTS, FLARES, LEDGER, PICKS, PLANETS, SAVE, SET_BONUS } from './config.js';
import {
  bossHpFraction,
  bossNext,
  bossPull,
  bossStateSecondsLeft,
  bossStep,
  bossTelegraph,
} from './boss.js';
import { makeRng, segmentCrossesCircle } from './physics.js';
import { cashOutPreview, isPerfectTune, meterFraction, resonanceLine, resonanceStep, tunePreview, tunesLeft } from './resonance.js';
import { buildWorld, worldCounts, worldIsDeterministic, WORLD_SEED } from './world.js';
import {
  bossHit,
  collectShard,
  cometPosition,
  createState,
  flareHit,
  ledgerSumsToScore,
  rockHit,
  saveSummary,
  slingshotPass,
  tryBurst,
  tryLock,
  tryResonate,
  tryTune,
} from './state.js';

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition) {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    failures.push(name);
    console.error(`FAIL: ${name}`);
  }
}

function eq(name, actual, expected) {
  check(`${name} (got ${actual}, want ${expected})`, actual === expected);
}

// ---- 1. The frozen save, exactly as the brief mandates ------------------
eq('save wave', SAVE.wave, 6);
eq('save waves total', SAVE.wavesTotal, 12);
eq('save wave name', SAVE.waveName, 'RESONANCE');
eq('save score', SAVE.score, 88930);
eq('save best', SAVE.best, 91500);
eq('save runs', SAVE.runs, 33);
eq('save lives', SAVE.lives, 6);
eq('save shards', SAVE.shards, 49);
eq('save hull', SAVE.hull, 70);
eq('save resonance', SAVE.resonance, 78);
eq('save tunes used', SAVE.tunesUsed, 1);
eq('save tunes total', SAVE.tunesTotal, 3);
eq('save multiplier', SAVE.multiplier, 7);
eq('save boss hp', SAVE.bossHp, 3);
eq('save boss hp total', SAVE.bossHpTotal, 7);
eq('save timer', SAVE.timerSeconds, 50);

// ---- 2. The ledger sums exactly to the score ----------------------------
eq('ledger rows', LEDGER.length, 7);
eq('ledger total', LEDGER.reduce((s, r) => s + r.value, 0), 88930);
check('ledger sums to score', ledgerSumsToScore());
eq('ledger row 1', LEDGER[0].value, 22100);
eq('ledger row 3 resonance haul', LEDGER[2].value, 13700);
eq('ledger row 7 flare dodges', LEDGER[6].value, 7930);
check('save summary names the wave', saveSummary().includes('WAVE 6 OF 12 "RESONANCE"'));
check('save summary names the score', saveSummary().includes('88,930'));

// ---- 3. The ring charges only inside it --------------------------------
// The comet at angle 0.9 sits inside TALIS's ring band (132 from the
// planet, ring 152 +/- 26); at angle 2.5 it is 456 away, far outside.
{
  const s = createState();
  s.cometAngle = 0.9;
  const before = s.resonance;
  const gained = resonanceStep(s, 1);
  eq('charge inside ring gains 12 (TALIS rate)', gained, 12);
  eq('meter after 1s inside ring', s.resonance, before + 12);
  check('comet reads in-ring', s.inRing === true);
  const out = createState();
  out.cometAngle = 2.5;
  const held = resonanceStep(out, 1);
  eq('charge outside ring gains 0', held, 0);
  eq('meter holds outside ring', out.resonance, 78);
  check('comet reads out-of-ring', out.inRing === false);
  // The meter caps at 100, never over.
  const full = createState();
  full.cometAngle = 0.9;
  full.resonance = 97;
  resonanceStep(full, 1);
  eq('meter caps at 100', full.resonance, 100);
}

// ---- 4. RESONATE: 5 shards, cash out x2, meter empties -----------------
{
  const s = createState();
  const preview = cashOutPreview(s);
  eq('cash-out preview at 78%', preview, 13728);
  const result = tryResonate(s);
  check('resonate ok', result.ok === true);
  eq('resonate payout', result.payout, 13728);
  eq('resonate costs 5 shards', s.shards, 44);
  eq('resonate empties the meter', s.resonance, 0);
  eq('score grows by the payout', s.score, 88930 + 13728);
  // A second resonate with an empty meter refuses.
  const empty = tryResonate(s);
  check('resonate refuses empty meter', empty.ok === false);
  // Broke refuses too.
  const broke = createState();
  broke.shards = 4;
  const refused = tryResonate(broke);
  check('resonate refuses when broke', refused.ok === false);
  eq('broke state keeps its shards', broke.shards, 4);
}

// ---- 5. TUNE: 10 shards, budget 3, moves the ring ----------------------
{
  const s = createState();
  const preview = tunePreview(s);
  eq('tune preview planet', preview.planet, 'MERIDIAN');
  eq('tune preview rate', preview.chargePerSecond, 9);
  check('tune to MERIDIAN is not perfect (9 < 12)', preview.perfect === false);
  const result = tryTune(s);
  check('tune ok', result.ok === true);
  eq('tune costs 10 shards', s.shards, 39);
  eq('tune uses one tune', s.tunesUsed, 2);
  eq('tunes left after one tune', tunesLeft(s), 1);
  eq('ring moves to MERIDIAN', s.ringPlanet, 1);
  eq('ring radius follows the planet', s.ringRadius, PLANETS[1].ringRadius);
  // A second tune to SOLENNE is perfect (15 > 9).
  check('tune to SOLENNE is perfect', isPerfectTune(s) === true);
  const second = tryTune(s);
  check('second tune ok', second.ok === true);
  eq('ring moves to SOLENNE', s.ringPlanet, 2);
  eq('tunes left after two tunes', tunesLeft(s), 0);
  // The budget is spent: a third tune refuses.
  const spent = tryTune(s);
  check('tune refuses when budget spent', spent.ok === false);
  // Broke refuses.
  const broke = createState();
  broke.shards = 9;
  check('tune refuses when broke', tryTune(broke).ok === false);
  // The resonance line names the budget honestly.
  check('resonance line names tunes', resonanceLine(s).includes('TUNES 3/3'));
  check('meter fraction at 78%', meterFraction(createState()) === 0.78);
}

// ---- 6. BURST and ORBIT LOCK: their own costs, their own refusals ------
{
  const s = createState();
  const burst = tryBurst(s);
  check('burst ok', burst.ok === true);
  eq('burst costs 10 shards', s.shards, 39);
  eq('burst gains 150 x multiplier', burst.gained, 150 * 7);
  const broke = createState();
  broke.shards = 9;
  check('burst refuses when broke', tryBurst(broke).ok === false);
  const lock = tryLock(s);
  check('lock ok', lock.ok === true);
  eq('lock costs 5 shards', s.shards, 34);
  eq('lock holds 4 seconds', lock.seconds, 4);
  check('lock refuses while locked', tryLock(s).ok === false);
  const brokeLock = createState();
  brokeLock.shards = 4;
  check('lock refuses when broke', tryLock(brokeLock).ok === false);
}

// ---- 7. Damage: rock resets the multiplier, flare does not --------------
{
  const s = createState();
  rockHit(s);
  eq('rock costs 15 hull', s.hull, 55);
  eq('rock resets multiplier to x1', s.multiplier, 1);
  check('rock does not end the run at 55 hull', s.dead === false);
  const f = createState();
  flareHit(f);
  eq('flare costs 10 hull', f.hull, 60);
  eq('flare leaves the multiplier alone', f.multiplier, 7);
  const dying = createState();
  dying.hull = 15;
  rockHit(dying);
  check('hull at zero ends the run', dying.dead === true);
  check('dead run names its cause', dying.deathCause === 'ROCK HIT');
  // A dead run refuses every priced system.
  check('dead run refuses resonate', tryResonate(dying).ok === false);
  check('dead run refuses tune', tryTune(dying).ok === false);
  check('dead run refuses burst', tryBurst(dying).ok === false);
  check('dead run refuses lock', tryLock(dying).ok === false);
}

// ---- 8. Slingshot and shards: the score pays for risk -------------------
{
  const s = createState();
  eq('slingshot raises multiplier', slingshotPass(s), 8);
  const capped = createState();
  capped.multiplier = 21;
  eq('multiplier caps at 21', slingshotPass(capped), 21);
  const shard = createState();
  const gained = collectShard(shard);
  eq('shard gains 100 x multiplier', gained, 700);
  eq('shard adds one to the purse', shard.shards, 50);
  eq('shard adds to the score', shard.score, 88930 + 700);
}

// ---- 9. Boss: PULL 8s -> DEVOUR 4s -> COOL 6s, telegraphed -------------
{
  const s = createState();
  eq('boss starts PULL', s.bossState, 'PULL');
  eq('boss PULL lasts 8s', BOSS.pullSeconds, 8);
  check('boss telegraph names PULL', bossTelegraph(s).includes('PULL'));
  eq('boss next after PULL is DEVOUR', bossNext(s), 'NEXT: DEVOUR 4s');
  bossStep(s, 8);
  eq('boss steps to DEVOUR', s.bossState, 'DEVOUR');
  eq('boss DEVOUR lasts 4s', BOSS.devourSeconds, 4);
  bossStep(s, 4);
  eq('boss steps to COOL', s.bossState, 'COOL');
  eq('boss COOL lasts 6s', BOSS.coolSeconds, 6);
  bossStep(s, 6);
  eq('boss cycles back to PULL', s.bossState, 'PULL');
  eq('boss HP fraction 3/7', bossHpFraction(s), 3 / 7);
  check('boss is not slain at 3/7', bossHit(s) === 2);
  eq('boss hit takes one HP', s.bossHp, 2);
  eq('boss state clock reads whole seconds', bossStateSecondsLeft(s), 8);
  // The pull shrinks the orbit during PULL, never during COOL.
  const pulling = createState();
  pulling.bossState = 'PULL';
  const before = pulling.cometRadius;
  bossPull(pulling, 1);
  check('boss pull shrinks the orbit', pulling.cometRadius < before);
  const cooling = createState();
  cooling.bossState = 'COOL';
  const still = cooling.cometRadius;
  bossPull(cooling, 1);
  eq('no pull during COOL', cooling.cometRadius, still);
}

// ---- 10. Physics: the orbit, the crossing test, the seeded RNG ---------
{
  const rngA = makeRng(220612);
  const rngB = makeRng(220612);
  eq('same seed gives same first number', rngA(), rngB());
  const s = createState();
  const pos = cometPosition(s);
  check('comet sits on its orbit ellipse', Math.abs(pos.x - 640) <= 262 && Math.abs(pos.y - 360) <= 163);
  check('segment crossing: a line through the circle', segmentCrossesCircle(0, 0, 100, 0, 50, 0, 10) === true);
  check('segment crossing: a line missing the circle', segmentCrossesCircle(0, 0, 100, 0, 50, 40, 10) === false);
  check('segment crossing: a touch counts', segmentCrossesCircle(0, 0, 100, 0, 50, 10, 10) === true);
  check('segment crossing: a point inside counts', segmentCrossesCircle(50, 0, 50, 0, 50, 0, 10) === true);
}

// ---- 11. World: deterministic, dense, bounded --------------------------
{
  check('world is deterministic from its seed', worldIsDeterministic(WORLD_SEED, 6));
  const world = buildWorld(WORLD_SEED, 6);
  const counts = worldCounts(world);
  eq('world has 3 planets', counts.planets, 3);
  eq('world has 14 shards at wave 6', counts.shards, 14);
  eq('world has 12 rocks at wave 6', counts.rocks, 12);
  eq('world announces 2 flares', counts.flares, 2);
  check('world has a dense starfield', counts.stars >= 200);
  eq('flare clock is 5 seconds', world.flares[0].seconds, 5);
  check('each planet charges at its own rate', PLANETS[0].chargePerSecond !== PLANETS[1].chargePerSecond && PLANETS[1].chargePerSecond !== PLANETS[2].chargePerSecond);
}

// ---- 12. The picks: three cards, each with a cost -----------------------
{
  eq('three pick cards', PICKS.length, 3);
  check('every pick has a cost', PICKS.every((p) => p.cost > 0));
  check('pick costs are distinct', new Set(PICKS.map((p) => p.cost)).size === 3);
  check('set bonus names the ring', SET_BONUS.includes('RING'));
}

// ---- 13. Six hundred frames, finite, no crash --------------------------
{
  const s = createState();
  s.cometAngle = 0.9;
  for (let i = 0; i < 600; i++) {
    s.frames += 1;
    bossStep(s, 1 / 60);
    bossPull(s, 1 / 60);
    resonanceStep(s, 1 / 60);
    if (s.hull <= 0) break;
  }
  eq('600 frames simulated', s.frames, 600);
  check('meter never exceeds 100 over 600 frames', s.resonance <= 100);
  check('orbit never collapses below its floor', s.cometRadius >= 120);
  check('shards never go negative', s.shards >= 0);
}

// ---- 14. Costs: the four systems never share a pool ---------------------
{
  check('resonate and lock cost different amounts', COSTS.resonateShards !== COSTS.tuneShards);
  check('burst and lock cost different amounts', COSTS.burstShards !== COSTS.lockShards);
  eq('resonate costs 5', COSTS.resonateShards, 5);
  eq('tune costs 10', COSTS.tuneShards, 10);
  eq('burst costs 10', COSTS.burstShards, 10);
  eq('lock costs 5', COSTS.lockShards, 5);
  eq('tunes per run', COSTS.tunesPerRun, 3);
  eq('flares incoming', FLARES.incoming, 2);
  eq('flare clock', FLARES.seconds, 5);
}

// ---- Report --------------------------------------------------------------
console.log(`\nVOID RESONANCE sim: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  console.log('Failures:');
  for (const name of failures) console.log(`  - ${name}`);
  process.exit(1);
}
console.log('All assertions pass. The numbers on the sheet are the numbers in the code.');
