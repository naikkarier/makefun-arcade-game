// Seeded random numbers, so a wave can be replayed exactly (screenshots use a
// fixed seed) while normal play seeds from the clock.

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, low, high) {
  return low + random() * (high - low);
}

export function randomPointInArena(random, arena, margin) {
  return {
    x: randomRange(random, arena.left + margin, arena.right - margin),
    y: randomRange(random, arena.top + margin, arena.bottom - margin),
  };
}

export function distanceBetween(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
