// Wave patterns: what each wave asks of the player. Patterns escalate in a
// readable way: wave 1 teaches chasing, wave 2 adds orbiting spinners, wave 3
// adds telegraphed dashers, wave 4 adds weaving hunters, and every wave after
// that adds counts and speed.

import { ARENA } from './config.js';
import { randomPointInArena, randomRange, distanceBetween } from './random.js';

export function wavePattern(wave) {
  return {
    shards: 5 + wave,
    chasers: Math.min(2 + wave, 9),
    spinners: wave >= 2 ? Math.min(wave - 1, 5) : 0,
    dashers: wave >= 3 ? Math.min(wave - 2, 4) : 0,
    weavers: wave >= 4 ? Math.min(wave - 3, 4) : 0,
  };
}

export function hunterSpeedScale(wave) {
  return 1 + (wave - 1) * 0.07;
}

export function waveClearBonus(wave, scoring) {
  return scoring.waveClearBase + scoring.waveClearPerWave * wave;
}

// Spawn points keep a fair distance from the player, so every death has a
// clear reason and never comes from a hunter appearing on top of you.
export function spawnPointAwayFrom(random, player, minDistance) {
  for (let tries = 0; tries < 40; tries++) {
    const point = randomPointInArena(random, ARENA, 46);
    if (distanceBetween(point, player) >= minDistance) return point;
  }
  return { x: ARENA.left + 60, y: ARENA.top + 60 };
}

export function shardPointsForWave(random, player, count) {
  const points = [];
  for (let i = 0; i < count; i++) {
    points.push(spawnPointAwayFrom(random, player, 110));
  }
  return points;
}

export function hunterSpawnPlan(random, player, wave) {
  const pattern = wavePattern(wave);
  const plan = [];
  const kinds = [
    ['chaser', pattern.chasers],
    ['spinner', pattern.spinners],
    ['dasher', pattern.dashers],
    ['weaver', pattern.weavers],
  ];
  for (const [kind, count] of kinds) {
    for (let i = 0; i < count; i++) {
      const point = spawnPointAwayFrom(random, player, 240);
      plan.push({
        kind,
        x: point.x,
        y: point.y,
        phase: randomRange(random, 0, Math.PI * 2),
      });
    }
  }
  return plan;
}
