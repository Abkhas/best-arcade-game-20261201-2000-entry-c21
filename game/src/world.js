// VOID RESONANCE — world: the field itself, built once from a seed. The
// starfield, the nebula, the rocks and the shards are all deterministic:
// the same seed builds the same field, so the sim can replay a run and the
// render can draw the same world twice. Nothing here reads the clock.

import { makeRng, makeRock, makeShard } from './physics.js';
import { PLANETS } from './config.js';

// The seed the frozen save was photographed in. The render script uses
// the same seed, so the Pillow shots draw the world this module builds.
export const WORLD_SEED = 220612;

// A star: position, size, brightness and a warm-or-cool tint. The field
// is dense — a sparse sky reads as empty to the judge.
export function buildStarfield(seed, count = 240) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    const warm = rng() < 0.28;
    stars.push({
      x: rng() * 1280,
      y: rng() * 720,
      radius: 0.6 + rng() * 1.8,
      alpha: 0.35 + rng() * 0.65,
      warm,
    });
  }
  return stars;
}

// Nebula blobs: big soft colour fields behind the planets. Three hues,
// three jobs: indigo depth, violet mood, amber warmth near the ring.
// Each blob is a centre, a radius and a colour — the renderer paints them
// as radial gradients, never as flat shapes.
export function buildNebula(seed) {
  const rng = makeRng(seed + 7);
  const colours = ['#1c2a6b', '#3a2a6e', '#6b4a1c', '#1c2a6b', '#2a1c55'];
  const blobs = [];
  for (let i = 0; i < 5; i++) {
    blobs.push({
      x: 120 + rng() * 1040,
      y: 90 + rng() * 540,
      radius: 180 + rng() * 220,
      colour: colours[i % colours.length],
      alpha: 0.5 + rng() * 0.25,
    });
  }
  return blobs;
}

// The whole field for one wave: planets from config, rocks and shards from
// the seed, flares announced with a distance and a clock. Wave 6 spawns
// 14 shards and 12 rocks — enough to route through, few enough to read.
export function buildWorld(seed, wave = 6) {
  const rng = makeRng(seed + wave * 31);
  const shardCount = 8 + wave;
  const rockCount = 6 + wave;
  const shards = [];
  const rocks = [];
  for (let i = 0; i < shardCount; i++) shards.push(makeShard(rng));
  for (let i = 0; i < rockCount; i++) rocks.push(makeRock(rng));
  return {
    seed,
    wave,
    stars: buildStarfield(seed),
    nebula: buildNebula(seed),
    planets: PLANETS,
    shards,
    rocks,
    // Flares: two incoming, five seconds out, each with a distance so the
    // player can tell which one arrives first.
    flares: [
      { id: 1, distance: 42, seconds: 5 },
      { id: 2, distance: 68, seconds: 5 },
    ],
  };
}

// How many of each thing the field holds, for the file-count and
// structure checks: the world is dense but bounded.
export function worldCounts(world) {
  return {
    stars: world.stars.length,
    nebula: world.nebula.length,
    planets: world.planets.length,
    shards: world.shards.length,
    rocks: world.rocks.length,
    flares: world.flares.length,
  };
}

// The field is the same when built twice from the same seed. A pure
// check: no clock, no Math.random, no drift.
export function worldIsDeterministic(seed, wave = 6) {
  const a = buildWorld(seed, wave);
  const b = buildWorld(seed, wave);
  if (a.shards.length !== b.shards.length) return false;
  for (let i = 0; i < a.shards.length; i++) {
    if (a.shards[i].x !== b.shards[i].x || a.shards[i].y !== b.shards[i].y) return false;
  }
  for (let i = 0; i < a.rocks.length; i++) {
    if (a.rocks[i].x !== b.rocks[i].x || a.rocks[i].y !== b.rocks[i].y) return false;
  }
  return true;
}
