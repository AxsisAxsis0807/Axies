import { describe, expect, it } from 'vitest';
import { bestRank, rankForScore, rankProgress, rankRuleForGame } from '@/core/scoring/rank';
import { RANK_TIERS, type RankThreshold, type GameSettings } from '@/core/types';
import { GAME_CATALOG } from '@/games/registry/catalog';
import { memoryMaximum } from '@/games/memory/memoryRules';

const higher: RankThreshold[] = [
  { rank: 'IRON', min: 10 },
  { rank: 'BRONZE', min: 20 },
  { rank: 'SILVER', min: 30 },
  { rank: 'GOLD', min: 40 },
  { rank: 'PLATINUM', min: 50 },
  { rank: 'DIAMOND', min: 60 },
  { rank: 'MASTER', min: 70 },
  { rank: 'GRANDMASTER', min: 80 },
];

const lower: RankThreshold[] = higher.map((threshold) => ({
  rank: threshold.rank,
  min: 100 - threshold.min,
}));

describe('rankForScore', () => {
  it('returns the highest qualifying tier for higher-is-better games', () => {
    expect(rankForScore({ direction: 'higher', thresholds: higher }, 0)).toBe('UNRANKED');
    expect(rankForScore({ direction: 'higher', thresholds: higher }, 10)).toBe('IRON');
    expect(rankForScore({ direction: 'higher', thresholds: higher }, 59.9)).toBe('PLATINUM');
    expect(rankForScore({ direction: 'higher', thresholds: higher }, 80)).toBe('GRANDMASTER');
    expect(rankForScore({ direction: 'higher', thresholds: higher }, 200)).toBe('GRANDMASTER');
  });

  it('qualifies lower scores for lower-is-better games', () => {
    expect(rankForScore({ direction: 'lower', thresholds: lower }, 150)).toBe('UNRANKED');
    expect(rankForScore({ direction: 'lower', thresholds: lower }, 90)).toBe('IRON');
    expect(rankForScore({ direction: 'lower', thresholds: lower }, 20)).toBe('GRANDMASTER');
  });

  it('never ranks invalid scores', () => {
    expect(rankForScore({ direction: 'higher', thresholds: higher }, Number.NaN)).toBe('UNRANKED');
  });
});

describe('rankProgress', () => {
  it('reports the next tier and a bounded ratio', () => {
    const progress = rankProgress({ direction: 'higher', thresholds: higher }, 35);
    expect(progress.current).toBe('SILVER');
    expect(progress.next).toBe('GOLD');
    expect(progress.ratio).toBeGreaterThan(0);
    expect(progress.ratio).toBeLessThan(1);
    expect(progress.remaining).toBe(5);
  });

  it('returns no next tier at the top', () => {
    const progress = rankProgress({ direction: 'higher', thresholds: higher }, 99);
    expect(progress.current).toBe('GRANDMASTER');
    expect(progress.next).toBeNull();
    expect(progress.ratio).toBe(1);
  });
});

describe('bestRank', () => {
  it('returns the best tier across per-input scores', () => {
    expect(bestRank({ direction: 'higher', thresholds: higher }, [5, 25, 45])).toBe('GOLD');
    expect(bestRank({ direction: 'higher', thresholds: higher }, [])).toBe('UNRANKED');
  });
});


describe('lower-is-better rank progress', () => {
  it('reports the remaining improvement with the correct sign', () => {
    const rule = { direction: 'lower' as const, thresholds: lower };
    expect(rankProgress(rule, 65)).toMatchObject({ current: 'SILVER', next: 'GOLD', ratio: 0.5, remaining: 5 });
    expect(rankProgress(rule, 90)).toMatchObject({ current: 'IRON', next: 'BRONZE', remaining: 10 });
    expect(rankProgress(rule, 100)).toMatchObject({ current: 'UNRANKED', next: 'IRON', remaining: 10 });
    expect(rankProgress(rule, 20)).toMatchObject({ current: 'GRANDMASTER', next: null, remaining: null });
  });
});

describe('all catalog rank boundaries', () => {
  it.each(GAME_CATALOG.map(game => [game.id, game] as const))('%s has all eight ordered, reachable rank boundaries', (_id, game) => {
    const combinations = game.settings.reduce<GameSettings[]>((acc, setting) =>
      acc.flatMap(settings => setting.options.map(option => ({ ...settings, [setting.id]: option.value }))), [{}]);
    for (const settings of combinations) {
      const rule = rankRuleForGame(game, settings);
      expect(rule.thresholds.map(t => t.rank)).toEqual(RANK_TIERS.slice(1));
      for (const [i, threshold] of rule.thresholds.entries()) {
        expect(Number.isFinite(threshold.min)).toBe(true);
        expect(threshold.min).toBeGreaterThanOrEqual(0);
        if (i > 0) {
          expect(rule.direction === 'higher' ? threshold.min > rule.thresholds[i - 1]!.min : threshold.min < rule.thresholds[i - 1]!.min).toBe(true);
        }
        expect(rankForScore(rule, threshold.min)).toBe(threshold.rank);
        const worse = threshold.min + (rule.direction === 'lower' ? 0.001 : -0.001);
        expect(rankForScore(rule, worse)).toBe(RANK_TIERS[i]);
      }
      if (game.id === 'memory') expect(rule.thresholds.at(-1)!.min).toBe(memoryMaximum(settings));
      if (game.score.unit === '%') expect(rule.thresholds.at(-1)!.min).toBeLessThanOrEqual(100);
      if (game.score.unit === 'cpm') expect(rule.thresholds.at(-1)!.min).toBeLessThanOrEqual(500);
      if (game.id === 'reaction' || game.id === 'start') expect(rule.thresholds.at(-1)!.min).toBeGreaterThanOrEqual(120);
    }
  });
  it.each([['6', '4', 24], ['6', '5', 24], ['10', '4', 50], ['10', '5', 50]] as const)('memory %s rounds on grid %s requires exactly %s points for Grandmaster', (rounds, grid, max) => {
    const game = GAME_CATALOG.find(item => item.id === 'memory')!;
    const settings = { rounds, grid };
    const rule = rankRuleForGame(game, settings);
    expect(memoryMaximum(settings)).toBe(max);
    expect(rankForScore(rule, max)).toBe('GRANDMASTER');
    expect(rankForScore(rule, max - 1)).toBe('MASTER');
    expect(rankProgress(rule, max - 1).remaining).toBe(1);
  });
  it('does not rank unknown memory conditions or negative timing values', () => {
    const game = GAME_CATALOG.find(item => item.id === 'memory')!;
    expect(rankForScore(rankRuleForGame(game, { rounds: '7', grid: '4' }), 24)).toBe('UNRANKED');
    expect(rankForScore({ direction: 'lower', thresholds: lower }, -1)).toBe('UNRANKED');
    expect(rankProgress({ direction: 'lower', thresholds: lower }, NaN)).toEqual({ current: 'UNRANKED', next: null, ratio: 0, remaining: null });
  });
});

it('reports no progress for an unavailable ranking rule', () => {
  expect(rankProgress({ direction: 'higher', thresholds: [] }, 24)).toEqual({ current: 'UNRANKED', next: null, ratio: 0, remaining: null });
});
