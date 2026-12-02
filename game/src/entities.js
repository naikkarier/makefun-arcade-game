// Entities: the player ship, cyan shards, the four hunter kinds and particles.
// Each hunter has one readable movement rule the player can learn and predict.

import { ARENA, HUNTER_KINDS, PLAYER_TUNING } from './config.js';
import { clamp, distanceBetween } from './random.js';
import { hunterSpeedScale } from './waves.js';

export function createPlayer() {
  return {
    x: (ARENA.left + ARENA.right) / 2,
    y: (ARENA.top + ARENA.bottom) / 2,
    vx: 0,
    vy: 0,
    radius: PLAYER_TUNING.radius,
    facing: -Math.PI / 2,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerableTimer: 0,
    trail: [],
  };
}

export function createShard(x, y, phase) {
  return { x, y, radius: 11, phase: phase || 0, taken: false };
}

export function createHunter(kind, x, y, phase) {
  const spec = HUNTER_KINDS[kind];
  return {
    kind,
    label: spec.label,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: spec.radius,
    phase: phase || 0,
    anchorX: x,
    anchorY: y,
    state: 'stalk',
    stateTimer: 0,
    nearMissCooldown: 0,
  };
}

export function updatePlayer(player, move, wantDash, dt) {
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invulnerableTimer = Math.max(0, player.invulnerableTimer - dt);
  if (wantDash && player.dashCooldown <= 0 && (move.x !== 0 || move.y !== 0)) {
    player.dashTimer = PLAYER_TUNING.dashSeconds;
    player.dashCooldown = PLAYER_TUNING.dashCooldownSeconds;
    player.vx = move.x * PLAYER_TUNING.dashSpeed;
    player.vy = move.y * PLAYER_TUNING.dashSpeed;
  } else if (player.dashTimer > 0) {
    player.dashTimer -= dt;
  } else {
    player.vx = move.x * PLAYER_TUNING.speed;
    player.vy = move.y * PLAYER_TUNING.speed;
  }
  player.x = clamp(player.x + player.vx * dt, ARENA.left + player.radius, ARENA.right - player.radius);
  player.y = clamp(player.y + player.vy * dt, ARENA.top + player.radius, ARENA.bottom - player.radius);
  if (player.vx !== 0 || player.vy !== 0) player.facing = Math.atan2(player.vy, player.vx);
  player.trail.push({ x: player.x, y: player.y, life: 0.28 });
  for (const point of player.trail) point.life -= dt;
  player.trail = player.trail.filter((point) => point.life > 0);
}

function steerToward(hunter, target, speed, dt, turnRate) {
  const desired = Math.atan2(target.y - hunter.y, target.x - hunter.x);
  const current = Math.atan2(hunter.vy, hunter.vx);
  let diff = desired - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turned = current + clamp(diff, -turnRate * dt, turnRate * dt);
  hunter.vx = Math.cos(turned) * speed;
  hunter.vy = Math.sin(turned) * speed;
}

export function updateHunter(hunter, player, wave, time, dt) {
  hunter.nearMissCooldown = Math.max(0, hunter.nearMissCooldown - dt);
  const scale = hunterSpeedScale(wave);
  if (hunter.kind === 'chaser') {
    // Chaser: steers straight at you, with a small wobble so it reads as alive.
    const wobble = Math.sin(time * 3 + hunter.phase) * 0.35;
    const target = { x: player.x + Math.cos(wobble) * 10, y: player.y + Math.sin(wobble) * 10 };
    if (hunter.vx === 0 && hunter.vy === 0) {
      hunter.vx = Math.cos(hunter.phase) * 40;
      hunter.vy = Math.sin(hunter.phase) * 40;
    }
    steerToward(hunter, target, HUNTER_KINDS.chaser.baseSpeed * scale, dt, 2.6);
  } else if (hunter.kind === 'spinner') {
    // Spinner: orbits its anchor while the anchor drifts slowly toward you.
    const drift = 26 * scale;
    const angle = Math.atan2(player.y - hunter.anchorY, player.x - hunter.anchorX);
    hunter.anchorX += Math.cos(angle) * drift * dt;
    hunter.anchorY += Math.sin(angle) * drift * dt;
    hunter.phase += dt * 2.1 * scale;
    const orbitRadius = 72;
    const nextX = hunter.anchorX + Math.cos(hunter.phase) * orbitRadius;
    const nextY = hunter.anchorY + Math.sin(hunter.phase) * orbitRadius;
    hunter.vx = (nextX - hunter.x) / Math.max(dt, 0.001);
    hunter.vy = (nextY - hunter.y) / Math.max(dt, 0.001);
    hunter.x = nextX;
    hunter.y = nextY;
  } else if (hunter.kind === 'dasher') {
    // Dasher: stalks, flashes a warning line, then lunges in a straight line.
    hunter.stateTimer -= dt;
    if (hunter.state === 'stalk') {
      steerToward(hunter, player, HUNTER_KINDS.dasher.baseSpeed * scale, dt, 2.2);
      if (distanceBetween(hunter, player) < 260 && hunter.stateTimer <= 0) {
        hunter.state = 'telegraph';
        hunter.stateTimer = 0.5;
        hunter.vx = 0;
        hunter.vy = 0;
      }
    } else if (hunter.state === 'telegraph') {
      hunter.aimAngle = Math.atan2(player.y - hunter.y, player.x - hunter.x);
      if (hunter.stateTimer <= 0) {
        hunter.state = 'dash';
        hunter.stateTimer = 0.42;
        hunter.vx = Math.cos(hunter.aimAngle) * 520 * scale;
        hunter.vy = Math.sin(hunter.aimAngle) * 520 * scale;
      }
    } else if (hunter.state === 'dash') {
      if (hunter.stateTimer <= 0) {
        hunter.state = 'rest';
        hunter.stateTimer = 0.7;
      }
    } else {
      hunter.vx *= 0.9;
      hunter.vy *= 0.9;
      if (hunter.stateTimer <= 0) {
        hunter.state = 'stalk';
        hunter.stateTimer = 0.8;
      }
    }
  } else if (hunter.kind === 'weaver') {
    // Weaver: hunts you on a sine wave, crossing your escape lines.
    const base = Math.atan2(player.y - hunter.y, player.x - hunter.x);
    const sway = Math.sin(time * 4.2 + hunter.phase) * 0.75;
    const speed = HUNTER_KINDS.weaver.baseSpeed * scale;
    hunter.vx = Math.cos(base + sway) * speed;
    hunter.vy = Math.sin(base + sway) * speed;
  }
  if (hunter.kind !== 'spinner') {
    hunter.x += hunter.vx * dt;
    hunter.y += hunter.vy * dt;
  }
  hunter.x = clamp(hunter.x, ARENA.left + hunter.radius, ARENA.right - hunter.radius);
  hunter.y = clamp(hunter.y, ARENA.top + hunter.radius, ARENA.bottom - hunter.radius);
}

export function createParticleBurst(particles, x, y, colour, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.3;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed * (0.5 + (i % 5) * 0.14),
      vy: Math.sin(angle) * speed * (0.5 + (i % 4) * 0.15),
      life: 0.45,
      maxLife: 0.45,
      colour,
      size: 3 + (i % 3),
    });
  }
}

export function updateParticles(particles, dt) {
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.92;
    particle.vy *= 0.92;
    particle.life -= dt;
  }
  return particles.filter((particle) => particle.life > 0);
}

export function nearestHunter(hunters, player) {
  let best = null;
  let bestDistance = Infinity;
  for (const hunter of hunters) {
    const dist = distanceBetween(hunter, player);
    if (dist < bestDistance) {
      bestDistance = dist;
      best = hunter;
    }
  }
  return best;
}
