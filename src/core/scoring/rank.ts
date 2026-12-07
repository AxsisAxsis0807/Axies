import type { GameSettings, RankThreshold, RankTier, ScoreDirection } from '@/core/types';
import { RANK_TIERS } from '@/core/types';
import type { GameDefinition } from '@/games/registry/types';
import { memoryMaximum } from '@/games/memory/memoryRules';

export interface RankRule {
  direction: ScoreDirection;
  thresholds: RankThreshold[];
}

const RANK_INDEX: Record<RankTier, number> = RANK_TIERS.reduce(
  (acc, tier, index) => {
    acc[tier] = index;
    return acc;
  },
  {} as Record<RankTier, number>,
);

export function rankIndex(tier: RankTier): number {
  return RANK_INDEX[tier];
}

/** Highest qualifying tier for a score. Thresholds are provisional calibration values. */
export function rankForScore(rule: RankRule, score: number): RankTier {
  if (!Number.isFinite(score) || score < 0) return 'UNRANKED';
  const ordered = [...rule.thresholds].sort(
    (a, b) => RANK_INDEX[b.rank] - RANK_INDEX[a.rank],
  );
  for (const threshold of ordered) {
    const qualifies =
      rule.direction === 'higher' ? score >= threshold.min : score <= threshold.min;
    if (qualifies) return threshold.rank;
  }
  return 'UNRANKED';
}

export interface RankProgress {
  current: RankTier;
  next: RankTier | null;
  /** 0..1 progress within the band toward the next tier. */
  ratio: number;
  /** Points still needed for the next tier, in the game's own unit. */
  remaining: number | null;
}

export function rankProgress(rule: RankRule, score: number): RankProgress {
  if (!Number.isFinite(score) || score < 0) return { current: 'UNRANKED', next: null, ratio: 0, remaining: null };
  const current = rankForScore(rule, score);
  const ascending = [...rule.thresholds].sort(
    (a, b) => RANK_INDEX[a.rank] - RANK_INDEX[b.rank],
  );
  const next = ascending.find((threshold) => RANK_INDEX[threshold.rank] > RANK_INDEX[current]);
  if (!next) return { current, next: null, ratio: current === 'UNRANKED' ? 0 : 1, remaining: null };

  const currentThreshold = ascending.find((threshold) => threshold.rank === current);
  const lower = currentThreshold?.min ?? (rule.direction === 'higher' ? 0 : next.min * 1.5);
  const span = Math.abs(next.min - lower) || 1;
  const ratio =
    rule.direction === 'higher'
      ? (score - lower) / span
      : (lower - score) / span;

  return {
    current,
    next: next.rank,
    ratio: Math.min(1, Math.max(0, ratio)),
    remaining: Math.max(0, Number((rule.direction === 'higher' ? next.min - score : score - next.min).toFixed(2))),
  };
}

export function bestRank(rule: RankRule, scores: number[]): RankTier {
  return scores.reduce<RankTier>((best, score) => {
    const tier = rankForScore(rule, score);
    return RANK_INDEX[tier] > RANK_INDEX[best] ? tier : best;
  }, 'UNRANKED');
}

/** Memory bands retain the old relative spacing, normalized to a perfect run.
 * Catalog bands are the 28-point reference, not literal current memory cutoffs.
 * Other games retain their existing provisional calibration.
 */
export function rankRuleForGame(game: GameDefinition, settings?: GameSettings): RankRule {
  const rule: RankRule = { direction: game.score.direction, thresholds: game.rankThresholds };
  if (game.id !== 'memory') return rule;
  const maximum = settings ? memoryMaximum(settings) : null;
  if (maximum === null) return { ...rule, thresholds: [] };
  return { ...rule, thresholds: game.rankThresholds.map(threshold => ({
    rank: threshold.rank,
    min: Math.ceil(threshold.min * maximum / 28),
  })) };
}
