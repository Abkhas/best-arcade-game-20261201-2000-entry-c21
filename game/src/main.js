// VOID RESONANCE — main: the game loop. One frame: step the comet, the
// boss, the ring and the flares, then paint the field and the screen the
// game is on. The loop answers a key on the same frame it is pressed
// (criterion 3): the input handler runs before the step, never after it.
//
// Screens: 'play' (the field, live), 'pick' (the three cards, frozen),
// 'over' (the game-over ledger). The game starts on 'play' — the frozen
// save is the run the shots photograph, and a live run starts at wave 1
// with the same rules.

import { CANVAS_H, CANVAS_W, SAVE } from './config.js';
import { attachInput, handleKey } from './input.js';
import { bossPull, bossStep } from './boss.js';
import { resonanceStep } from './resonance.js';
import { buildWorld, WORLD_SEED } from './world.js';
import { cometPosition, makeTrail, planetPull, pushTrail, stepComet } from './physics.js';
import { collectShard, createState, flareHit, rockHit, slingshotPass } from './state.js';
import { paintField, paintGameOver, paintHeadline, paintMoment, paintPick } from './render.js';

// The game, as one object: the canvas, its context, the state, the world
// and the trail. Built once by start(), stepped by frame().
export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const state = createState();
  const world = buildWorld(WORLD_SEED, state.wave);
  const trail = makeTrail();
  return {
    canvas,
    ctx,
    state,
    world,
    trail,
    screen: 'play',
    lastFlash: '',
    flashUntil: 0,
    // The comet's previous position, for the ring-crossing test.
    prevPos: cometPosition(state),
  };
}

// One frame: dt in seconds, capped at 1/30 so a slow frame never jumps
// the comet across the field. Returns the screen the game is on after it.
export function frame(game, dtSeconds, nowMs) {
  const dt = Math.min(dtSeconds, 1 / 30);
  const { state, world, trail } = game;
  if (game.screen === 'play' && !state.dead) {
    state.frames += 1;
    // The comet flies its orbit, the boss pulls, the planet pulls, the
    // ring charges. Order matters: the pulls move the comet, the ring
    // charges after the move, so the meter never charges a position the
    // comet has already left.
    stepComet(state, dt);
    bossStep(state, dt);
    bossPull(state, dt);
    planetPull(state, dt);
    resonanceStep(state, dt);
    const pos = cometPosition(state);
    pushTrail(trail, pos.x, pos.y);
    // Shards: collected on contact, 100 x the multiplier each.
    for (const shard of world.shards) {
      if (shard.taken) continue;
      const dx = shard.x - pos.x;
      const dy = shard.y - pos.y;
      if (dx * dx + dy * dy < 28 * 28) {
        shard.taken = true;
        collectShard(state);
      }
    }
    // Rocks: a hit costs 15 hull and resets the multiplier to x1.
    for (const rock of world.rocks) {
      const dx = rock.x - pos.x;
      const dy = rock.y - pos.y;
      const r = rock.radius + 12;
      if (dx * dx + dy * dy < r * r) {
        rockHit(state);
        rock.x = -100;
        rock.y = -100;
        break;
      }
    }
    // A slingshot pass: the comet's path crossed a planet's ring band
    // this frame, and the multiplier goes up one.
    const ring = world.planets[state.ringPlanet];
    const crossed = Math.abs(Math.hypot(pos.x - ring.x, pos.y - ring.y) - ring.ringRadius) <= 26;
    const wasCrossed = Math.abs(Math.hypot(game.prevPos.x - ring.x, game.prevPos.y - ring.y) - ring.ringRadius) <= 26;
    if (crossed && !wasCrossed) slingshotPass(state);
    game.prevPos = pos;
    // Flares: the clock runs down, and at zero one lands.
    state.flareSeconds -= dt;
    if (state.flareSeconds <= 0) {
      state.flareSeconds = 5;
      if (state.flaresIncoming > 0) {
        state.flaresIncoming -= 1;
        flareHit(state);
      }
    }
    // The timer runs down; at zero the wave clears and the pick screen opens.
    state.timerSeconds -= dt;
    if (state.timerSeconds <= 0) {
      state.timerSeconds = 0;
      game.screen = 'pick';
    }
    if (state.dead) game.screen = 'over';
  }
  // Paint: the field always, then the screen on top of it.
  const pos = cometPosition(state);
  paintField(game.ctx, state, world, trail, pos);
  if (game.screen === 'pick') paintPick(game.ctx, state);
  if (game.screen === 'over') paintGameOver(game.ctx, state);
  return game.screen;
}

// A key press, handled before the next frame. 'restart' rebuilds the run
// from wave 1; the other keys are the four priced systems.
export function keyPressed(game, key) {
  if (key === 'Enter' && game.screen === 'over') {
    const fresh = createGame(game.canvas);
    game.state = fresh.state;
    game.world = fresh.world;
    game.trail = fresh.trail;
    game.screen = 'play';
    return { action: 'restart', ok: true };
  }
  const result = handleKey(game.state, key);
  if (result.ok) {
    game.lastFlash = result.action;
    game.flashUntil = Date.now() + 900;
  }
  return result;
}

// The browser entry point: find the canvas, build the game, run the loop,
// attach the keys. Guarded: without a document there is nothing to run,
// and the sim never calls this.
export function start() {
  if (typeof document === 'undefined') return null;
  const canvas = document.getElementById('game');
  if (!canvas) return null;
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const game = createGame(canvas);
  attachInput(document, game.state, (result) => {
    if (result.action === 'restart' && game.screen === 'over') keyPressed(game, 'Enter');
  });
  let last = performance.now();
  const loop = (now) => {
    const dt = (now - last) / 1000;
    last = now;
    frame(game, dt, now);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return game;
}

// The frozen save's own headline, for the cover: the game draws it over
// the field when the run is photographed.
export function coverHeadline(ctx, state) {
  paintHeadline(ctx, state);
}

export { paintMoment, SAVE };
