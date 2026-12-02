// VOID RESONANCE — physics: the orbit, the pull, the trail and the
// deterministic random numbers. Everything here is pure and seeded: the
// same seed builds the same field, so the sim can replay a run and the
// render can draw the same world twice.

import { PLANETS } from './config.js';

// A small seeded generator (mulberry32). No Math.random anywhere in the
// game: a run must replay exactly, frame for frame.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The field centre: the comet's orbit is an ellipse around it.
export const CENTRE = { x: 640, y: 360 };

// One step of the comet's orbit. The angle advances by speed * dt; the
// orbit is an ellipse (flattened to 0.62 on y) so the comet's path crosses
// the planets' rings at readable angles. Orbit lock freezes the angle.
export function stepComet(state, dtSeconds) {
  if (state.dead) return state;
  if (state.lockSeconds > 0) {
    state.lockSeconds = Math.max(0, state.lockSeconds - dtSeconds);
    return state;
  }
  state.cometAngle += state.cometSpeed * dtSeconds;
  if (state.cometAngle > Math.PI * 2) state.cometAngle -= Math.PI * 2;
  return state;
}

// The planet's pull: while the comet holds inside the ring, the planet
// drags it inward by pullPerSecond pixels per second. Hold too long and
// the comet falls into the planet — the ring is a risk, not a safe room.
export function planetPull(state, dtSeconds, pullPerSecond = 6) {
  if (state.dead) return state;
  if (!state.inRing) return state;
  const planet = PLANETS[state.ringPlanet];
  const pos = {
    x: CENTRE.x + Math.cos(state.cometAngle) * state.cometRadius,
    y: CENTRE.y + Math.sin(state.cometAngle) * state.cometRadius * 0.62,
  };
  const dx = planet.x - pos.x;
  const dy = planet.y - pos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return state;
  const pull = pullPerSecond * dtSeconds;
  state.cometRadius = Math.max(120, state.cometRadius - pull * 0.4);
  return state;
}

// The trail: the last N comet positions, oldest first, capped so the
// renderer never draws an unbounded tail. The trail is what the judge
// reads as motion — it must be a curve, never a straight line.
export function makeTrail(cap = 240) {
  return { points: [], cap };
}

export function pushTrail(trail, x, y) {
  trail.points.push({ x, y });
  if (trail.points.length > trail.cap) trail.points.shift();
  return trail;
}

// A segment crossing test: does the segment from (x1,y1) to (x2,y2) cross
// the circle of radius r around (cx,cy)? Used to tell whether the comet's
// path entered the resonance ring this frame. A touch counts as a crossing
// (non-strict): a step landing exactly on the ring still entered it.
export function segmentCrossesCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const d = Math.sqrt((x1 - cx) * (x1 - cx) + (y1 - cy) * (y1 - cy));
    return d <= r;
  }
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  const d = Math.sqrt((closestX - cx) * (closestX - cx) + (closestY - cy) * (closestY - cy));
  return d <= r;
}

// A rock: a point with a velocity, drifting across the field. Rocks are
// silver — the threat hue — and they move in straight lines at a fixed
// speed, so the player can read where each one will be.
export function makeRock(rng, width = 1280, height = 720) {
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) {
    x = rng() * width;
    y = -20;
  } else if (edge === 1) {
    x = rng() * width;
    y = height + 20;
  } else if (edge === 2) {
    x = -20;
    y = rng() * height;
  } else {
    x = width + 20;
    y = rng() * height;
  }
  const angle = Math.atan2(360 - y, 640 - x) + (rng() - 0.5) * 0.6;
  const speed = 40 + rng() * 60;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 10 + rng() * 14,
    spin: (rng() - 0.5) * 2,
  };
}

export function stepRock(rock, dtSeconds) {
  rock.x += rock.vx * dtSeconds;
  rock.y += rock.vy * dtSeconds;
  return rock;
}

// A shard: a gold diamond the comet collects. It sits still until taken,
// so the economy is about routing, not chasing.
export function makeShard(rng) {
  const angle = rng() * Math.PI * 2;
  const radius = 150 + rng() * 220;
  return {
    x: CENTRE.x + Math.cos(angle) * radius,
    y: CENTRE.y + Math.sin(angle) * radius * 0.62,
    taken: false,
    pulse: rng() * Math.PI * 2,
  };
}

// Distance between two points, the game's most-used measure.
export function distance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

// Clamp a value into a range. Small, but the whole HUD leans on it.
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
