// Tuning for Neon Shardfall: arena size, speeds, scoring values and colours.
// One rule, learned in ten seconds: gather every cyan shard in the wave while
// the hunters try to touch you. Scoring pays for risk: near misses and shards
// grabbed beside a hunter raise the multiplier, up to x5.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const ARENA = { left: 36, top: 92, right: 1244, bottom: 652 };

export const PLAYER_TUNING = {
  radius: 14,
  speed: 345,
  dashSpeed: 920,
  dashSeconds: 0.16,
  dashCooldownSeconds: 1.15,
  invulnerableSeconds: 1.6,
  startLives: 3,
};

export const SCORING = {
  shardPoints: 100,
  nearMissPoints: 25,
  riskBonusPoints: 150,
  waveClearBase: 250,
  waveClearPerWave: 50,
  maxMultiplier: 5,
  multiplierChainSeconds: 4,
  extraLifeEvery: 10000,
  nearMissDistance: 52,
  riskDistance: 96,
};

export const COLOURS = {
  backgroundTop: '#0a0d24',
  backgroundBottom: '#05060f',
  gridLine: 'rgba(90, 120, 255, 0.13)',
  arenaEdge: '#3d5bff',
  shard: '#22e6ff',
  shardCore: '#e8feff',
  player: '#ffe45e',
  playerCore: '#fffbe8',
  chaser: '#ff3b57',
  spinner: '#e14bff',
  dasher: '#ff9f1c',
  weaver: '#4b7bff',
  text: '#f2f5ff',
  dimText: '#9fb0d8',
  gold: '#ffd23e',
  danger: '#ff3b57',
};

export const HUNTER_KINDS = {
  chaser: { label: 'CHASER', radius: 15, baseSpeed: 118 },
  spinner: { label: 'SPINNER', radius: 14, baseSpeed: 46 },
  dasher: { label: 'DASHER', radius: 15, baseSpeed: 92 },
  weaver: { label: 'WEAVER', radius: 14, baseSpeed: 132 },
};
