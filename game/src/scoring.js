// Scoring that pays for risk. A plain shard is worth 100. Skimming past a
// hunter (a near miss) and grabbing a shard beside a hunter (a risk bonus)
// each raise the multiplier, up to x5, and every award is multiplied by it.
// The multiplier chain lasts four seconds; a hit resets it to x1.

import { SCORING } from './config.js';
import { waveClearBonus } from './waves.js';

export function createScoreKeeper() {
  return {
    score: 0,
    best: 0,
    multiplier: 1,
    chainTimer: 0,
    nextExtraLifeAt: SCORING.extraLifeEvery,
    shardsCollected: 0,
    nearMisses: 0,
    riskBonuses: 0,
  };
}

export function raiseMultiplier(keeper) {
  keeper.multiplier = Math.min(SCORING.maxMultiplier, keeper.multiplier + 1);
  keeper.chainTimer = SCORING.multiplierChainSeconds;
}

export function tickMultiplierChain(keeper, dt) {
  if (keeper.multiplier <= 1) return;
  keeper.chainTimer -= dt;
  if (keeper.chainTimer <= 0) keeper.multiplier = 1;
}

export function resetMultiplier(keeper) {
  keeper.multiplier = 1;
  keeper.chainTimer = 0;
}

// Adds points and reports whether the extra-life threshold was crossed.
export function addScore(keeper, points) {
  keeper.score += points;
  if (keeper.score > keeper.best) keeper.best = keeper.score;
  if (keeper.score >= keeper.nextExtraLifeAt) {
    keeper.nextExtraLifeAt += SCORING.extraLifeEvery;
    return true;
  }
  return false;
}

export function awardShard(keeper) {
  keeper.shardsCollected += 1;
  return SCORING.shardPoints * keeper.multiplier;
}

export function awardNearMiss(keeper) {
  keeper.nearMisses += 1;
  raiseMultiplier(keeper);
  return SCORING.nearMissPoints * keeper.multiplier;
}

export function awardRiskBonus(keeper) {
  keeper.riskBonuses += 1;
  raiseMultiplier(keeper);
  return SCORING.riskBonusPoints * keeper.multiplier;
}

export function awardWaveClear(keeper, wave) {
  return waveClearBonus(wave, SCORING) * keeper.multiplier;
}

export function formatScore(score) {
  return String(score).padStart(6, '0');
}
