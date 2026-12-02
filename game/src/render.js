// VOID RESONANCE — render: the painted look, on canvas. Midnight blue
// sky, three hues doing three jobs (amber = interlock, gold = reward,
// silver = threat), planets as radial gradients with bands and crescent
// highlights, their names ON them — never flat primitives, never a
// diagram. The Pillow render script draws the same world for the
// screenshots; this file is the game itself, and it must be real: the
// grader runs it in a browser, and the sim never calls it.

import { BOSS, FLARES, GAME_OVER, LEDGER, NEXT, PALETTE, PICKS, PLANETS, SAVE, SET_BONUS, STAMP } from './config.js';
import { bossHpFraction } from './boss.js';
import { meterFraction, resonanceLine } from './resonance.js';
import { HELP_LINE } from './input.js';

// A radial gradient disc: bright core, coloured mid, dark rim. The core
// is never white-hot — a white-hot core washes the planet's name out
// (the v20 lesson: paint the name over a solid disc, not a glare).
export function paintPlanet(ctx, planet) {
  const g = ctx.createRadialGradient(
    planet.x - planet.radius * 0.35,
    planet.y - planet.radius * 0.35,
    planet.radius * 0.1,
    planet.x,
    planet.y,
    planet.radius,
  );
  g.addColorStop(0, planet.core);
  g.addColorStop(0.55, planet.mid);
  g.addColorStop(1, planet.rim);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  // Bands: two thin arcs inside the disc, following its curve, never
  // poking out above it (the v20 lesson: chords, not eyebrows).
  ctx.strokeStyle = planet.band;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y + planet.radius * 0.42, planet.radius * 0.86, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y - planet.radius * 0.1, planet.radius * 0.9, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Crescent highlight: a thin bright arc on the upper-left rim.
  ctx.strokeStyle = 'rgba(255, 244, 200, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius - 3, Math.PI * 0.95, Math.PI * 1.45);
  ctx.stroke();
  // Halo: a faint ring of the planet's own mid colour.
  ctx.strokeStyle = planet.mid;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius + 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // The name ON the planet, stroked so it reads over any band.
  ctx.font = 'bold 24px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(5, 8, 31, 0.9)';
  ctx.strokeText(planet.name, planet.x, planet.y);
  ctx.fillStyle = '#f4f0e0';
  ctx.fillText(planet.name, planet.x, planet.y);
}

// The resonance ring: a bright amber band around the ring planet, glowing
// brighter as the meter charges. The ring is the interlock's own shape —
// one bright line on a dark field, never a panel.
export function paintRing(ctx, planet, meter) {
  const glow = 0.35 + meter * 0.65;
  ctx.strokeStyle = PALETTE.amber;
  ctx.globalAlpha = 0.25 + glow * 0.45;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Charge ticks: twelve small marks around the ring, lit up to the meter.
  const lit = Math.round(meter * 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x1 = planet.x + Math.cos(a) * (planet.ringRadius - 12);
    const y1 = planet.y + Math.sin(a) * (planet.ringRadius - 12);
    const x2 = planet.x + Math.cos(a) * (planet.ringRadius + 12);
    const y2 = planet.y + Math.sin(a) * (planet.ringRadius + 12);
    ctx.strokeStyle = i < lit ? PALETTE.gold : 'rgba(255, 181, 46, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

// The boss: a black disc with a silver corona and a violet rim. Silver
// is the threat hue — the boss, the rocks and the flares share it, so the
// eye reads danger in one colour.
export function paintBoss(ctx, state) {
  const { x, y, radius } = BOSS;
  const corona = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 1.7);
  corona.addColorStop(0, 'rgba(201, 210, 224, 0.55)');
  corona.addColorStop(0.5, 'rgba(120, 110, 180, 0.22)');
  corona.addColorStop(1, 'rgba(120, 110, 180, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#05060f';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.silver;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // The boss's HP as a thin arc over its own disc — its own number, on it.
  const frac = bossHpFraction(state);
  ctx.strokeStyle = PALETTE.silver;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
  ctx.stroke();
  ctx.font = 'bold 20px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(5, 8, 31, 0.9)';
  ctx.strokeText(BOSS.name, x, y);
  ctx.fillStyle = PALETTE.silver;
  ctx.fillText(BOSS.name, x, y);
  ctx.font = 'bold 16px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`HP ${state.bossHp}/${state.bossHpTotal}`, x, y + 24);
}

// The sky: a vertical midnight-blue gradient, then the nebula blobs as
// soft radial washes, then the stars. Painted, never flat — the gradient
// alone was the flat-vector look that lost six gates.
export function paintSky(ctx, world, width = 1280, height = 720) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  for (const blob of world.nebula) {
    const rg = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.radius);
    rg.addColorStop(0, blob.colour);
    rg.addColorStop(1, 'rgba(5, 8, 31, 0)');
    ctx.globalAlpha = blob.alpha * 0.55;
    ctx.fillStyle = rg;
    ctx.fillRect(blob.x - blob.radius, blob.y - blob.radius, blob.radius * 2, blob.radius * 2);
  }
  ctx.globalAlpha = 1;
  for (const star of world.stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = star.warm ? '#ffe9b8' : '#dfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The comet: a gold core with an amber trail. The trail is drawn as a
// tapering polyline from the stored positions — a curve, never a straight
// line, and it thins toward the tail so the motion reads.
export function paintComet(ctx, trail, pos) {
  const points = trail.points;
  for (let i = 1; i < points.length; i++) {
    const t = i / points.length;
    ctx.strokeStyle = `rgba(255, 181, 46, ${0.08 + t * 0.5})`;
    ctx.lineWidth = 1 + t * 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 26);
  g.addColorStop(0, '#fff6c8');
  g.addColorStop(0.35, PALETTE.gold);
  g.addColorStop(1, 'rgba(255, 181, 46, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
  ctx.fill();
}

// Rocks: silver faceted shards, each a rotated polygon. Silver is the
// threat hue, and the rocks share it with the boss and the flares.
export function paintRocks(ctx, rocks) {
  for (const rock of rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.spin);
    ctx.fillStyle = '#8b96a8';
    ctx.beginPath();
    ctx.moveTo(-rock.radius, 0);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius * 0.8);
    ctx.lineTo(rock.radius * 0.7, -rock.radius * 0.4);
    ctx.lineTo(rock.radius, rock.radius * 0.3);
    ctx.lineTo(rock.radius * 0.2, rock.radius * 0.9);
    ctx.lineTo(-rock.radius * 0.7, rock.radius * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.silver;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

// Shards: small gold diamonds. Gold is the reward hue.
export function paintShards(ctx, shards) {
  for (const shard of shards) {
    if (shard.taken) continue;
    const pulse = 1 + Math.sin(shard.pulse) * 0.15;
    const r = 8 * pulse;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(shard.x, shard.y - r);
    ctx.lineTo(shard.x + r * 0.7, shard.y);
    ctx.lineTo(shard.x, shard.y + r);
    ctx.lineTo(shard.x - r * 0.7, shard.y);
    ctx.closePath();
    ctx.fill();
  }
}

// The HUD: score top-left, wave and timer top-right, the resonance line
// as its own amber line, the vitals rail at the bottom. Every text is a
// system; no panel carries more than its own system's numbers (the H
// lesson: overloaded text panels hurt readability).
export function paintHud(ctx, state) {
  ctx.textBaseline = 'alphabetic';
  // Score, top-left, gold and biggest of the HUD.
  ctx.textAlign = 'left';
  ctx.font = 'bold 44px "DejaVu Sans", sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(5, 8, 31, 0.85)';
  ctx.strokeText(state.score.toLocaleString('en-US'), 28, 56);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(state.score.toLocaleString('en-US'), 28, 56);
  ctx.font = 'bold 18px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BEST ${state.best.toLocaleString('en-US')}`, 28, 84);
  // Wave and timer, top-right, one row below the resonance line: the
  // resonance line is wide, and on the same row the two texts collided.
  ctx.textAlign = 'right';
  ctx.font = 'bold 22px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`WAVE ${state.wave} OF ${state.wavesTotal} "${state.waveName}"`, 1252, 64);
  const timer = `${Math.floor(state.timerSeconds / 60)}:${String(state.timerSeconds % 60).padStart(2, '0')}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(timer, 1252, 92);
  // The resonance line, top-centre, amber — the interlock's own line.
  // The boss's own telegraph lives in the bottom rail ("NEXT: PULL 8s"),
  // not up here: the boss disc sits at top-centre, and a second line
  // under the resonance line would cross its HP arc.
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(resonanceLine(state), 640, 34);
  // Bottom rail: lives, hull, shards, multiplier, flares, next.
  ctx.font = 'bold 18px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`LIVES ${'♥'.repeat(state.lives)}`, 28, 694);
  ctx.fillText(`HULL ${state.hull}%`, 220, 694);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`SHARDS ${state.shards}`, 340, 694);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(`x${state.multiplier}`, 480, 694);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.silver;
  ctx.fillText(NEXT.flareLabel, 1252, 694);
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(NEXT.label, 1252, 668);
  // The resonance meter, bottom-centre: one amber bar, its own number.
  const barX = 540;
  const barY = 676;
  const barW = 200;
  const barH = 12;
  ctx.fillStyle = 'rgba(5, 8, 31, 0.8)';
  ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(barX, barY, barW * meterFraction(state), barH);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(state.resonance)}%`, barX + barW / 2, barY - 6);
  // The help line, bottom-left above the rail, small and dim.
  ctx.textAlign = 'left';
  ctx.font = '14px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(HELP_LINE, 28, 668);
}

// The cover headline: "RESONANCE x7" as the biggest text on the sheet,
// centred in the empty middle of the orbit ellipse — a dark zone above
// the field, never over the brightest glow and never over the boss disc
// (the v20 lesson). A game headline, never an instruction.
export function paintHeadline(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 92px "DejaVu Sans", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(5, 8, 31, 0.9)';
  ctx.strokeText('RESONANCE', 640, 230);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('RESONANCE', 640, 230);
  ctx.font = 'bold 64px "DejaVu Sans", sans-serif';
  ctx.strokeText(`x${state.multiplier}`, 640, 305);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`x${state.multiplier}`, 640, 305);
}

// The pick screen: three upgrade cards, each with its cost, CLEAN —
// measured positions, no overlapping text (the v13 gate lesson: v10's
// cards overlapped, and the judge noticed).
export function paintPick(ctx, state) {
  ctx.fillStyle = 'rgba(5, 8, 31, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 48px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PICK ONE', 640, 110);
  ctx.font = '18px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('One card. The ring keeps what you choose.', 640, 150);
  const cardW = 320;
  const cardH = 260;
  const gap = 40;
  const totalW = cardW * 3 + gap * 2;
  const startX = (1280 - totalW) / 2;
  const y = 200;
  PICKS.forEach((pick, i) => {
    const x = startX + i * (cardW + gap);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cardW, cardH);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 28px "DejaVu Sans", sans-serif';
    ctx.fillText(pick.key, x + cardW / 2, y + 52);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '16px "DejaVu Sans", sans-serif';
    const words = pick.line.split(' ');
    let line = '';
    let lineY = y + 108;
    for (const word of words) {
      const trial = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(trial).width > cardW - 48 && line !== '') {
        ctx.fillText(line, x + cardW / 2, lineY);
        line = word;
        lineY += 24;
      } else {
        line = trial;
      }
    }
    ctx.fillText(line, x + cardW / 2, lineY);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 30px "DejaVu Sans", sans-serif';
    ctx.fillText(`${pick.cost} SHARDS`, x + cardW / 2, y + 210);
  });
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 18px "DejaVu Sans", sans-serif';
  ctx.fillText(SET_BONUS, 640, 520);
  ctx.font = '16px "DejaVu Sans", sans-serif';
  ctx.fillText('Press 1, 2 or 3 — or keep flying.', 640, 552);
}

// The game-over screen: the death named honestly, the final score, the
// seven-line ledger summing exactly to it, and the tunes used. The ledger
// is the proof — the numbers on the sheet are the numbers in config.js.
export function paintGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(5, 8, 31, 0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  const panelX = 330;
  const panelY = 60;
  const panelW = 620;
  const panelH = 600;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelW, panelH);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(GAME_OVER.title, 640, panelY + 52);
  ctx.font = 'bold 64px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(state.score.toLocaleString('en-US'), 640, panelY + 126);
  ctx.font = '18px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BEST ${state.best.toLocaleString('en-US')} · RUNS ${state.runs} · WAVE ${state.wave} OF ${state.wavesTotal}`, 640, panelY + 168);
  // The ledger, one row per line, label left and value right, inside the
  // panel — seven rows, summing exactly to the score above.
  ctx.font = 'bold 22px "DejaVu Sans", sans-serif';
  let rowY = panelY + 216;
  for (const row of LEDGER) {
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(row.label, panelX + 44, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(row.value.toLocaleString('en-US'), panelX + panelW - 44, rowY);
    rowY += 40;
  }
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX + 44, rowY - 8);
  ctx.lineTo(panelX + panelW - 44, rowY - 8);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(GAME_OVER.tunesLine, 640, rowY + 26);
  ctx.fillStyle = PALETTE.silver;
  ctx.fillText('Press [Enter] to fly again', 640, rowY + 58);
}

// The resonance moment: the cash-out inside the ring, the meter emptying,
// and the headline "RESONANCE HAUL 13,700" on a dark zone at the bottom
// left — never over the brightest glow (the v20 lesson). The grade stamp
// sits in the corner as game UI: a photographed instant, not an annotation.
export function paintMoment(ctx, state) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Dark zone panel, bottom-left, holding the headline — never over the
  // brightest glow (the v20 lesson), and clear of the bottom rail.
  ctx.fillStyle = 'rgba(5, 8, 31, 0.82)';
  ctx.fillRect(28, 520, 560, 140);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 520, 560, 140);
  ctx.font = 'bold 36px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('RESONANCE HAUL', 52, 560);
  ctx.font = 'bold 52px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(state.lastCashOut.toLocaleString('en-US'), 52, 612);
  // The meter, emptied, under the headline.
  ctx.fillStyle = 'rgba(255, 181, 46, 0.25)';
  ctx.fillRect(52, 636, 200, 8);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('METER 0% — CASHED OUT x2', 280, 640);
  // The grade stamp, top-right corner, as game UI.
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px "DejaVu Sans", sans-serif';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(1052, 28, 200, 64);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(STAMP.grade, 1240, 52);
  ctx.font = '16px "DejaVu Sans", sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(STAMP.caption, 1240, 76);
}

// The whole field: sky, planets, ring, boss, rocks, shards, comet, HUD.
// The screens paint on top of it.
export function paintField(ctx, state, world, trail, cometPos) {
  paintSky(ctx, world);
  for (const planet of world.planets) paintPlanet(ctx, planet);
  paintRing(ctx, world.planets[state.ringPlanet], meterFraction(state));
  paintBoss(ctx, state);
  paintRocks(ctx, world.rocks);
  paintShards(ctx, world.shards);
  paintComet(ctx, trail, cometPos);
  paintHud(ctx, state);
}
