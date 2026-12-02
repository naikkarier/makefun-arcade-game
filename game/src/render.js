// Drawing Neon Shardfall: bold readable sprites on a dark arena, high
// contrast colour that keeps the eye on the nearest threat (the closest
// hunter gets a white ring). The HUD always shows the score at the top,
// lives in the top right corner and the wave number at the top left.

import { ARENA, COLOURS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { formatScore } from './scoring.js';
import { nearestHunter } from './entities.js';

const TITLE_FONT = '900 84px "Arial Black", Arial, sans-serif';
const BIG_FONT = '800 30px Arial, sans-serif';
const HUD_FONT = '800 24px Arial, sans-serif';
const SMALL_FONT = '700 16px Arial, sans-serif';
const TINY_FONT = '600 13px Arial, sans-serif';

export function drawGame(ctx, game) {
  drawArenaBackground(ctx, game.time);
  drawShards(ctx, game);
  drawHunters(ctx, game);
  drawPlayerShip(ctx, game);
  drawParticles(ctx, game.particles);
  drawFloatingTexts(ctx, game.floaters);
  if (game.state === 'playing' || game.state === 'paused' || game.state === 'waveclear') {
    drawHudScoreLivesWave(ctx, game);
  }
  drawBottomBar(ctx, game);
  if (game.hitFlash > 0) drawHitFlash(ctx, game);
  if (game.banner && game.banner.timer > 0) drawCentreBanner(ctx, game.banner);
  if (game.state === 'title') drawTitleScreen(ctx, game);
  if (game.state === 'paused') drawPausedScreen(ctx);
  if (game.state === 'gameover') drawGameOverScreen(ctx, game);
  if (game.caption) drawBottomBar(ctx, game);
}

export function drawArenaBackground(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, COLOURS.backgroundTop);
  gradient.addColorStop(1, COLOURS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.strokeStyle = COLOURS.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.left; x <= ARENA.right; x += 60) {
    ctx.moveTo(x, ARENA.top);
    ctx.lineTo(x, ARENA.bottom);
  }
  for (let y = ARENA.top; y <= ARENA.bottom; y += 56) {
    ctx.moveTo(ARENA.left, y);
    ctx.lineTo(ARENA.right, y);
  }
  ctx.stroke();
  ctx.strokeStyle = COLOURS.arenaEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
  ctx.fillStyle = 'rgba(160, 190, 255, 0.5)';
  for (let i = 0; i < 40; i++) {
    const x = ARENA.left + ((i * 173 + 41) % (ARENA.right - ARENA.left - 20)) + 10;
    const y = ARENA.top + ((i * 211 + 67) % (ARENA.bottom - ARENA.top - 20)) + 10;
    ctx.fillRect(x, y, 2, 2);
  }
  void time;
}

function drawShards(ctx, game) {
  for (const shard of game.shards) {
    if (shard.taken) continue;
    const pulse = 1 + Math.sin(game.time * 4 + shard.phase) * 0.14;
    const r = shard.radius * pulse;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(game.time * 1.5 + shard.phase);
    ctx.shadowColor = COLOURS.shard;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLOURS.shard;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLOURS.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(r * 0.32, 0);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function hunterColour(kind) {
  if (kind === 'chaser') return COLOURS.chaser;
  if (kind === 'spinner') return COLOURS.spinner;
  if (kind === 'dasher') return COLOURS.dasher;
  return COLOURS.weaver;
}

export function drawHunterShape(ctx, hunter, time) {
  const colour = hunterColour(hunter.kind);
  ctx.save();
  ctx.translate(hunter.x, hunter.y);
  const facing = Math.atan2(hunter.vy, hunter.vx);
  if (hunter.kind === 'dasher' && hunter.state === 'telegraph') {
    ctx.save();
    ctx.rotate(hunter.aimAngle || 0);
    ctx.strokeStyle = 'rgba(255, 159, 28, 0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(230, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  const r = hunter.radius;
  ctx.beginPath();
  if (hunter.kind === 'chaser') {
    ctx.rotate(facing);
    ctx.moveTo(r + 4, 0);
    ctx.lineTo(-r, -r * 0.85);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r, r * 0.85);
    ctx.closePath();
  } else if (hunter.kind === 'spinner') {
    ctx.rotate(time * 2.4 + hunter.phase);
    ctx.rect(-r, -r, r * 2, r * 2);
  } else if (hunter.kind === 'dasher') {
    ctx.rotate(facing);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    ctx.rotate(time * 1.8 + hunter.phase);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHunters(ctx, game) {
  for (const hunter of game.hunters) drawHunterShape(ctx, hunter, game.time);
  const nearest = nearestHunter(game.hunters, game.player);
  if (nearest && game.state === 'playing') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nearest.x, nearest.y, nearest.radius + 9 + Math.sin(game.time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlayerShip(ctx, game) {
  const player = game.player;
  for (const point of player.trail) {
    ctx.fillStyle = `rgba(255, 228, 94, ${(point.life / 0.28) * 0.35})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 8 * (point.life / 0.28) + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (player.invulnerableTimer > 0 && Math.floor(game.time * 14) % 2 === 0 && game.state === 'playing') {
    ctx.strokeStyle = 'rgba(255, 228, 94, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.facing);
  ctx.shadowColor = COLOURS.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLOURS.player;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.radius + 6, 0);
  ctx.lineTo(-player.radius, -player.radius * 0.8);
  ctx.lineTo(-player.radius * 0.4, 0);
  ctx.lineTo(-player.radius, player.radius * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.playerCore;
  ctx.beginPath();
  ctx.arc(1, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.colour;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx, floaters) {
  ctx.textAlign = 'center';
  for (const floater of floaters) {
    ctx.globalAlpha = Math.min(1, floater.life / 0.4);
    ctx.font = floater.big ? BIG_FONT : SMALL_FONT;
    ctx.fillStyle = floater.colour;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

// The arcade HUD: WAVE top left, SCORE big at the top centre, LIVES counted
// with ship icons in the top right corner, multiplier and shards beneath.
export function drawHudScoreLivesWave(ctx, game) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 84);
  ctx.fillStyle = COLOURS.arenaEdge;
  ctx.fillRect(0, 84, VIEW_WIDTH, 2);

  ctx.textAlign = 'left';
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.dimText;
  ctx.fillText('WAVE', 40, 30);
  ctx.font = HUD_FONT;
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(String(game.wave), 40, 62);
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.shard;
  const shardsLeft = game.shards.filter((shard) => !shard.taken).length;
  ctx.fillText(`SHARDS LEFT ${shardsLeft}`, 130, 62);

  ctx.textAlign = 'center';
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.dimText;
  ctx.fillText('SCORE', VIEW_WIDTH / 2, 28);
  ctx.font = '800 36px Arial, sans-serif';
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(formatScore(game.keeper.score), VIEW_WIDTH / 2, 64);
  ctx.font = SMALL_FONT;
  ctx.fillStyle = game.keeper.multiplier > 1 ? COLOURS.gold : COLOURS.dimText;
  ctx.fillText(`MULTIPLIER x${game.keeper.multiplier}`, VIEW_WIDTH / 2, 80);

  ctx.textAlign = 'right';
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.dimText;
  ctx.fillText('LIVES', VIEW_WIDTH - 40, 30);
  ctx.font = HUD_FONT;
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(String(game.lives), VIEW_WIDTH - 40, 62);
  for (let i = 0; i < game.lives; i++) {
    const x = VIEW_WIDTH - 96 - i * 30;
    ctx.save();
    ctx.translate(x, 54);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = COLOURS.player;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const dashReady = game.player.dashCooldown <= 0;
  ctx.font = TINY_FONT;
  ctx.fillStyle = dashReady ? COLOURS.shard : COLOURS.dimText;
  ctx.fillText(dashReady ? 'DASH READY (SPACE)' : 'DASH CHARGING', VIEW_WIDTH - 40, 82);
  ctx.textAlign = 'left';
}

export function drawBottomBar(ctx, game) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.85)';
  ctx.fillRect(0, VIEW_HEIGHT - 56, VIEW_WIDTH, 56);
  ctx.fillStyle = COLOURS.arenaEdge;
  ctx.fillRect(0, VIEW_HEIGHT - 56, VIEW_WIDTH, 2);
  ctx.textAlign = 'center';
  if (game.caption) {
    ctx.font = '800 19px Arial, sans-serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(game.caption, VIEW_WIDTH / 2, VIEW_HEIGHT - 22);
  } else {
    ctx.font = SMALL_FONT;
    ctx.fillStyle = COLOURS.dimText;
    ctx.fillText('WASD or arrows move - hold mouse to steer - SPACE dash - skim hunters for NEAR MISS, grab shards close for RISK BONUS - P pause - M mute', VIEW_WIDTH / 2, VIEW_HEIGHT - 22);
  }
  ctx.textAlign = 'left';
}

function drawHitFlash(ctx, game) {
  ctx.fillStyle = `rgba(255, 40, 70, ${Math.min(0.4, game.hitFlash * 0.5)})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function drawCentreBanner(ctx, banner) {
  ctx.textAlign = 'center';
  ctx.font = '900 44px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = banner.colour || COLOURS.text;
  ctx.fillText(banner.text, VIEW_WIDTH / 2, 330);
  if (banner.sub) {
    ctx.font = BIG_FONT;
    ctx.fillStyle = COLOURS.text;
    ctx.fillText(banner.sub, VIEW_WIDTH / 2, 372);
  }
  ctx.textAlign = 'left';
}

export function drawTitleScreen(ctx, game) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = TITLE_FONT;
  ctx.fillStyle = COLOURS.shard;
  ctx.fillText('NEON SHARDFALL', VIEW_WIDTH / 2, 150);
  ctx.font = BIG_FONT;
  ctx.fillStyle = COLOURS.text;
  ctx.fillText('Gather every cyan shard. Do not let a hunter touch you.', VIEW_WIDTH / 2, 205);
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText('Risk pays: skim past a hunter for NEAR MISS, grab a shard beside danger for RISK BONUS, chain both to x5.', VIEW_WIDTH / 2, 240);

  const legend = [
    ['chaser', 'CHASER hunts you head on'],
    ['spinner', 'SPINNER orbits while drifting closer'],
    ['dasher', 'DASHER flashes a line, then lunges'],
    ['weaver', 'WEAVER crosses your escape lines'],
  ];
  ctx.font = SMALL_FONT;
  legend.forEach(([kind, label], index) => {
    const x = 330 + index * 215;
    const fake = { kind, x, y: 300, vx: 1, vy: 0, radius: 15, phase: index, state: 'stalk' };
    drawHunterShape(ctx, fake, game.time);
    ctx.fillStyle = COLOURS.text;
    ctx.fillText(label, x, 345);
  });

  ctx.font = BIG_FONT;
  ctx.fillStyle = COLOURS.text;
  ctx.fillText('Press ENTER or click to start', VIEW_WIDTH / 2, 430);
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.dimText;
  ctx.fillText('WASD or arrow keys move - hold mouse to steer - SPACE or SHIFT dash - P pause - M mute - R instant restart', VIEW_WIDTH / 2, 475);
  ctx.fillText('Score at the top, lives in the corner, wave number on the left. Clear a wave to reach the next, faster one.', VIEW_WIDTH / 2, 505);
  if (game.keeper.best > 0) {
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(`BEST SCORE ${formatScore(game.keeper.best)}`, VIEW_WIDTH / 2, 545);
  }
  ctx.textAlign = 'left';
}

function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = '900 56px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = COLOURS.text;
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 350);
  ctx.font = BIG_FONT;
  ctx.fillText('Press P to keep playing', VIEW_WIDTH / 2, 395);
  ctx.textAlign = 'left';
}

// Game over always shows the final score, the wave reached, the hunter that
// ended the run and the instant restart prompt.
export function drawGameOverScreen(ctx, game) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = '900 76px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = COLOURS.danger;
  ctx.fillText('GAME OVER', VIEW_WIDTH / 2, 190);
  ctx.font = BIG_FONT;
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(game.lastDeathReason || 'CAUGHT BY A HUNTER', VIEW_WIDTH / 2, 240);
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.dimText;
  ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, 310);
  ctx.font = '900 64px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText(formatScore(game.keeper.score), VIEW_WIDTH / 2, 380);
  ctx.font = BIG_FONT;
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(`WAVE REACHED ${game.wave}`, VIEW_WIDTH / 2, 440);
  ctx.font = SMALL_FONT;
  ctx.fillStyle = COLOURS.dimText;
  ctx.fillText(`Shards gathered ${game.keeper.shardsCollected} - Near misses ${game.keeper.nearMisses} - Risk bonuses ${game.keeper.riskBonuses} - Best ${formatScore(game.keeper.best)}`, VIEW_WIDTH / 2, 480);
  ctx.font = BIG_FONT;
  ctx.fillStyle = COLOURS.shard;
  ctx.fillText('Press R or ENTER to restart instantly', VIEW_WIDTH / 2, 545);
  ctx.textAlign = 'left';
}
