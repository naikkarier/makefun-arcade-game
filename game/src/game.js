// The game state machine and main loop: title, playing, wave clear, paused
// and game over. Restarts are instant (R or Enter), controls answer in the
// same frame, and every death names the hunter that caught you.

import { ARENA, COLOURS, PLAYER_TUNING, SCORING } from './config.js';
import { createHunter, createParticleBurst, createPlayer, createShard, updateHunter, updateParticles, updatePlayer } from './entities.js';
import { clearPressQueue, consumePress, readMoveVector } from './input.js';
import { createSeededRandom, distanceBetween } from './random.js';
import { addScore, awardNearMiss, awardRiskBonus, awardShard, awardWaveClear, createScoreKeeper, resetMultiplier, tickMultiplierChain } from './scoring.js';
import { hunterSpawnPlan, shardPointsForWave } from './waves.js';

export function createGame(input, sounds, seed) {
  const game = {
    state: 'title',
    time: 0,
    wave: 1,
    lives: PLAYER_TUNING.startLives,
    player: createPlayer(),
    shards: [],
    hunters: [],
    particles: [],
    floaters: [],
    keeper: createScoreKeeper(),
    banner: null,
    hitFlash: 0,
    shake: 0,
    caption: '',
    shotName: '',
    frozen: false,
    lastDeathReason: '',
    waveClearTimer: 0,
    random: createSeededRandom(seed || (Date.now() % 100000) + 1),
    input,
    sounds,
  };
  startWave(game, 1);
  game.state = 'title';
  return game;
}

export function startRun(game) {
  game.keeper = createScoreKeeper();
  game.lives = PLAYER_TUNING.startLives;
  game.lastDeathReason = '';
  game.caption = '';
  game.frozen = false;
  startWave(game, 1);
  game.state = 'playing';
  showBanner(game, 'WAVE 1', 'Gather every cyan shard', COLOURS.text);
  clearPressQueue(game.input);
}

export function startWave(game, wave) {
  game.wave = wave;
  game.player = createPlayer();
  game.player.invulnerableTimer = 0.8;
  const shardPoints = shardPointsForWave(game.random, game.player, 5 + wave);
  game.shards = shardPoints.map((point, index) => createShard(point.x, point.y, index * 0.7));
  const plan = hunterSpawnPlan(game.random, game.player, wave);
  game.hunters = plan.map((entry) => createHunter(entry.kind, entry.x, entry.y, entry.phase));
  game.particles = [];
}

function showBanner(game, text, sub, colour) {
  game.banner = { text, sub, colour, timer: 1.4 };
}

function addFloater(game, text, x, y, colour, big) {
  game.floaters.push({ text, x, y, colour, big: !!big, life: 1.1 });
}

function grantScore(game, points) {
  const crossedExtraLife = addScore(game.keeper, points);
  if (crossedExtraLife) {
    game.lives += 1;
    addFloater(game, 'EXTRA LIFE', game.player.x, game.player.y - 40, COLOURS.gold, true);
    game.sounds.extraLife();
  }
}

export function handlePlayerDeath(game, hunter) {
  game.lives -= 1;
  game.hitFlash = 0.8;
  game.shake = 14;
  resetMultiplier(game.keeper);
  game.sounds.playerHit();
  createParticleBurst(game.particles, game.player.x, game.player.y, COLOURS.player, 22, 210);
  game.lastDeathReason = `CAUGHT BY A ${hunter.label} ON WAVE ${game.wave}`;
  if (game.lives <= 0) {
    game.state = 'gameover';
    game.sounds.gameOver();
    return;
  }
  showBanner(game, `CAUGHT BY ${hunter.label}`, `${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left`, COLOURS.danger);
  game.player.x = (ARENA.left + ARENA.right) / 2;
  game.player.y = (ARENA.top + ARENA.bottom) / 2;
  game.player.vx = 0;
  game.player.vy = 0;
  game.player.invulnerableTimer = PLAYER_TUNING.invulnerableSeconds;
}

function clearWave(game) {
  const bonus = awardWaveClear(game.keeper, game.wave);
  grantScore(game, bonus);
  game.sounds.waveClear();
  game.state = 'waveclear';
  game.waveClearTimer = 1.3;
  showBanner(game, `WAVE ${game.wave} CLEAR`, `Bonus +${bonus}`, COLOURS.shard);
}

function collectShard(game, shard) {
  shard.taken = true;
  const points = awardShard(game.keeper);
  grantScore(game, points);
  createParticleBurst(game.particles, shard.x, shard.y, COLOURS.shard, 12, 140);
  addFloater(game, `+${points}`, shard.x, shard.y - 16, COLOURS.shard, false);
  game.sounds.collectShard();
  const dangerNear = game.hunters.some((hunter) => distanceBetween(hunter, shard) < SCORING.riskDistance);
  if (dangerNear) {
    const bonus = awardRiskBonus(game.keeper);
    grantScore(game, bonus);
    addFloater(game, `RISK BONUS +${bonus}`, shard.x, shard.y - 44, COLOURS.gold, true);
    game.sounds.riskBonus();
  }
}

function checkNearMisses(game) {
  if (game.player.invulnerableTimer > 0) return;
  for (const hunter of game.hunters) {
    const dist = distanceBetween(hunter, game.player);
    const touchDistance = hunter.radius + game.player.radius - 4;
    if (dist > touchDistance && dist < SCORING.nearMissDistance && hunter.nearMissCooldown <= 0) {
      hunter.nearMissCooldown = 1.1;
      const points = awardNearMiss(game.keeper);
      grantScore(game, points);
      addFloater(game, `NEAR MISS +${points}`, game.player.x, game.player.y - 34, COLOURS.gold, false);
      game.sounds.nearMiss();
    }
  }
}

function checkHunterTouch(game) {
  if (game.player.invulnerableTimer > 0) return;
  for (const hunter of game.hunters) {
    const touchDistance = hunter.radius + game.player.radius - 4;
    if (distanceBetween(hunter, game.player) <= touchDistance) {
      handlePlayerDeath(game, hunter);
      return;
    }
  }
}

export function updateGame(game, dt) {
  game.time += dt;
  if (game.frozen) return;
  if (game.banner) {
    game.banner.timer -= dt;
    if (game.banner.timer <= 0) game.banner = null;
  }
  game.hitFlash = Math.max(0, game.hitFlash - dt * 1.6);
  game.shake = Math.max(0, game.shake - dt * 40);
  for (const floater of game.floaters) {
    floater.y -= 34 * dt;
    floater.life -= dt;
  }
  game.floaters = game.floaters.filter((floater) => floater.life > 0);
  game.particles = updateParticles(game.particles, dt);

  const input = game.input;
  if (consumePress(input, 'KeyM')) game.sounds.toggleMute();

  if (game.state === 'title') {
    if (consumePress(input, 'Enter', 'Space', 'PointerClick')) startRun(game);
    return;
  }
  if (game.state === 'gameover') {
    if (consumePress(input, 'KeyR', 'Enter', 'Space', 'PointerClick')) startRun(game);
    return;
  }
  if (consumePress(input, 'KeyP')) {
    game.state = game.state === 'paused' ? 'playing' : 'paused';
  }
  if (game.state === 'paused') return;
  if (consumePress(input, 'KeyR')) {
    startRun(game);
    return;
  }

  if (game.state === 'waveclear') {
    game.waveClearTimer -= dt;
    if (game.waveClearTimer <= 0) {
      startWave(game, game.wave + 1);
      game.state = 'playing';
      showBanner(game, `WAVE ${game.wave}`, `Gather ${game.shards.length} shards`, COLOURS.text);
    }
    return;
  }

  const move = readMoveVector(input, game.player);
  const wantDash = consumePress(input, 'Space', 'ShiftLeft', 'ShiftRight');
  const wasDashing = game.player.dashTimer > 0;
  updatePlayer(game.player, move, wantDash, dt);
  if (!wasDashing && game.player.dashTimer > 0) game.sounds.dash();

  tickMultiplierChain(game.keeper, dt);
  for (const hunter of game.hunters) updateHunter(hunter, game.player, game.wave, game.time, dt);

  for (const shard of game.shards) {
    if (!shard.taken && distanceBetween(shard, game.player) <= shard.radius + game.player.radius + 2) {
      collectShard(game, shard);
    }
  }
  checkNearMisses(game);
  checkHunterTouch(game);
  if (game.state === 'playing' && game.shards.every((shard) => shard.taken)) clearWave(game);
}

export function gameStatusLine(game) {
  if (game.state === 'title') return 'Neon Shardfall title screen. Press Enter to start.';
  if (game.state === 'gameover') return `Game over. Final score ${game.keeper.score}, wave ${game.wave}. Press R to restart.`;
  return `Wave ${game.wave}, score ${game.keeper.score}, lives ${game.lives}, multiplier x${game.keeper.multiplier}.`;
}
