import { describe, expect, it } from 'vitest';
import { bestRank, rankForScore, rankProgress } from '@/core/scoring/rank';
import type { RankThreshold } from '@/core/types';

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
