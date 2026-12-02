// Staged scenes for screenshots. A shot name in the address (?shot=cover or
// #shot=cover) builds one deterministic scene of the real game: same code,
// same HUD, posed so the score, lives, wave and risk bonus read at a glance.
// The caption bar at the bottom names what the shot shows.

import { ARENA, COLOURS } from './config.js';
import { createHunter, createParticleBurst, createShard, updateParticles } from './entities.js';
import { createSeededRandom } from './random.js';

export function readShotParam() {
  const fromSearch = new URLSearchParams(window.location.search).get('shot');
  if (fromSearch) return fromSearch;
  const hash = window.location.hash.replace(/^#/, '');
  return new URLSearchParams(hash).get('shot');
}

export function readSeedParam() {
  const fromSearch = new URLSearchParams(window.location.search).get('seed');
  const hash = window.location.hash.replace(/^#/, '');
  const raw = fromSearch || new URLSearchParams(hash).get('seed');
  const seed = Number(raw);
  return Number.isFinite(seed) && seed > 0 ? seed : null;
}

export function captionForShot(name) {
  if (name === 'cover') return 'WAVE 3 IN ACTION: SCORE AT TOP, LIVES TOP RIGHT, RISK BONUS x3';
  if (name === 'wave') return 'WAVE 6: MORE HUNTERS, FASTER PATTERNS, SHARDS LEFT TO GATHER';
  if (name === 'risk') return 'RISK PAYS: NEAR MISS AND CLOSE SHARDS RAISE THE MULTIPLIER TO x4';
  if (name === 'gameover') return 'GAME OVER: FINAL SCORE, WAVE REACHED, PRESS R TO RESTART';
  return '';
}

function placePlayer(game, x, y, facing) {
  game.player.x = x;
  game.player.y = y;
  game.player.facing = facing;
  game.player.trail = [];
  for (let i = 1; i <= 7; i++) {
    game.player.trail.push({ x: x - Math.cos(facing) * i * 13, y: y - Math.sin(facing) * i * 13, life: 0.28 - i * 0.03 });
  }
}

function addFloater(game, text, x, y, colour, big) {
  game.floaters.push({ text, x, y, colour, big: !!big, life: 1.4 });
}

function stageCover(game) {
  game.state = 'playing';
  game.wave = 3;
  game.lives = 3;
  game.keeper.score = 12400;
  game.keeper.best = 12400;
  game.keeper.multiplier = 3;
  game.keeper.chainTimer = 3.2;
  game.keeper.shardsCollected = 17;
  game.keeper.nearMisses = 6;
  game.keeper.riskBonuses = 4;
  placePlayer(game, 520, 380, -0.5);
  game.shards = [
    createShard(640, 300, 0.4),
    createShard(760, 420, 1.1),
    createShard(395, 225, 2.0),
    createShard(880, 260, 0.2),
    createShard(300, 480, 1.6),
    createShard(1020, 480, 2.4),
    createShard(1080, 210, 0.9),
    createShard(620, 570, 1.3),
  ];
  game.hunters = [
    createHunter('chaser', 660, 470, 0.7),
    createHunter('chaser', 380, 320, 2.1),
    createHunter('spinner', 850, 330, 1.2),
    createHunter('dasher', 950, 520, 0.3),
    createHunter('chaser', 240, 200, 1.9),
    createHunter('weaver', 820, 570, 2.7),
  ];
  game.hunters[0].vx = -60;
  game.hunters[0].vy = -40;
  game.hunters[3].state = 'telegraph';
  game.hunters[3].stateTimer = 0.4;
  game.hunters[3].aimAngle = Math.atan2(380 - 520, 520 - 950);
  createParticleBurst(game.particles, 560, 350, COLOURS.shard, 14, 150);
  addFloater(game, 'RISK BONUS +450', 540, 300, COLOURS.gold, true);
  addFloater(game, '+300', 680, 265, COLOURS.shard, false);
}

function stageWave(game) {
  game.state = 'playing';
  game.wave = 6;
  game.lives = 2;
  game.keeper.score = 28750;
  game.keeper.best = 28750;
  game.keeper.multiplier = 2;
  game.keeper.chainTimer = 2.6;
  game.keeper.shardsCollected = 41;
  game.keeper.nearMisses = 11;
  game.keeper.riskBonuses = 7;
  placePlayer(game, 600, 490, 0.4);
  game.shards = [
    createShard(300, 220, 0.3),
    createShard(520, 180, 1.4),
    createShard(800, 240, 2.2),
    createShard(1020, 200, 0.8),
    createShard(250, 520, 1.9),
    createShard(480, 560, 0.5),
    createShard(900, 540, 2.6),
    createShard(1100, 420, 1.0),
    createShard(720, 255, 2.9),
  ];
  game.hunters = [
    createHunter('chaser', 430, 330, 0.4),
    createHunter('chaser', 860, 380, 1.8),
    createHunter('chaser', 300, 430, 2.6),
    createHunter('spinner', 560, 250, 0.9),
    createHunter('spinner', 980, 300, 2.0),
    createHunter('dasher', 780, 560, 0.2),
    createHunter('weaver', 440, 450, 1.5),
    createHunter('weaver', 1040, 500, 2.8),
    createHunter('chaser', 640, 190, 1.1),
  ];
  game.hunters[5].state = 'telegraph';
  game.hunters[5].stateTimer = 0.35;
  game.hunters[5].aimAngle = Math.atan2(490 - 560, 600 - 780);
  addFloater(game, 'NEAR MISS +50', 480, 530, COLOURS.gold, false);
  game.banner = { text: 'WAVE 6', sub: 'Gather 9 shards', colour: COLOURS.text, timer: 1.2 };
}

function stageRisk(game) {
  game.state = 'playing';
  game.wave = 4;
  game.lives = 3;
  game.keeper.score = 19800;
  game.keeper.best = 19800;
  game.keeper.multiplier = 4;
  game.keeper.chainTimer = 3.6;
  game.keeper.shardsCollected = 26;
  game.keeper.nearMisses = 9;
  game.keeper.riskBonuses = 6;
  placePlayer(game, 600, 360, 0.15);
  game.shards = [
    createShard(700, 300, 0.6),
    createShard(430, 240, 1.7),
    createShard(880, 430, 2.3),
    createShard(320, 500, 0.9),
    createShard(1020, 260, 2.0),
  ];
  game.hunters = [
    createHunter('chaser', 672, 408, 0.5),
    createHunter('dasher', 780, 270, 1.3),
    createHunter('spinner', 460, 450, 2.1),
    createHunter('weaver', 910, 370, 0.8),
  ];
  game.hunters[0].vx = -90;
  game.hunters[0].vy = -30;
  game.hunters[1].state = 'telegraph';
  game.hunters[1].stateTimer = 0.3;
  game.hunters[1].aimAngle = Math.atan2(360 - 270, 600 - 780);
  createParticleBurst(game.particles, 618, 348, COLOURS.gold, 18, 180);
  createParticleBurst(game.particles, 672, 408, COLOURS.chaser, 8, 110);
  addFloater(game, 'NEAR MISS +100', 590, 295, COLOURS.gold, true);
  addFloater(game, 'RISK BONUS +600', 630, 490, COLOURS.gold, true);
}

function stageGameOver(game) {
  game.state = 'gameover';
  game.wave = 7;
  game.lives = 0;
  game.keeper.score = 34200;
  game.keeper.best = 34200;
  game.keeper.multiplier = 1;
  game.keeper.shardsCollected = 58;
  game.keeper.nearMisses = 14;
  game.keeper.riskBonuses = 9;
  game.lastDeathReason = 'CAUGHT BY A DASHER ON WAVE 7';
  placePlayer(game, 470, 520, -0.8);
  game.shards = [createShard(220, 220, 0.5), createShard(1060, 230, 1.6), createShard(1080, 540, 2.2)];
  game.hunters = [
    createHunter('dasher', 290, 330, 0.6),
    createHunter('chaser', 990, 360, 1.9),
    createHunter('spinner', 180, 540, 2.4),
  ];
  createParticleBurst(game.particles, 470, 520, COLOURS.player, 20, 170);
}

export function stageShotScene(game, name, seed) {
  const random = createSeededRandom(seed || 7);
  void random;
  game.time = 12.5;
  game.particles = [];
  game.floaters = [];
  game.banner = null;
  game.hitFlash = 0;
  game.caption = captionForShot(name);
  game.shotName = name;
  if (name === 'cover') stageCover(game);
  else if (name === 'wave') stageWave(game);
  else if (name === 'risk') stageRisk(game);
  else if (name === 'gameover') stageGameOver(game);
  else game.caption = '';
  // Spread the particle bursts and lift the floating texts a little, so the
  // frozen scene reads as a moment mid-action rather than a first frame.
  for (let step = 0; step < 8; step++) {
    game.particles = updateParticles(game.particles, 1 / 60);
    for (const floater of game.floaters) floater.y -= 34 / 60;
  }
  game.frozen = true;
  void ARENA;
}
