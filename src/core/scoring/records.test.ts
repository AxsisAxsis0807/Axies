import { describe, expect, it } from 'vitest';
import {
  bestInBucket,
  matchesScoreDefinition,
  currentBucketBests,
  latestConditionBest,
  recordBucket,
  bestPerUser,
  filterRecords,
  personalBest,
} from '@/core/scoring/records';
import type { ScoreRecord } from '@/core/types';
import { GAME_CATALOG } from '@/games/registry/catalog';

function record(overrides: Partial<ScoreRecord> = {}): ScoreRecord {
  return {
    id: Math.random().toString(36),
    gameId: 'reaction',
    slug: 'reaction-time',
    score: 250,
    unit: 'ms',
    lowerIsBetter: true,
    inputMethod: 'mouse',
    deviceClass: 'desktop',
    difficulty: 'EASY',
    durationSec: 20,
    rulesVersion: '1.0.0',
    gameVersion: '1.0.0',
    validTrials: 5,
    invalidTrials: 0,
    metrics: [],
    settings: {},
    playedAt: 1_700_000_000_000,
    sessionMs: 5000,
    ...overrides,
  };
}

describe('personalBest', () => {
  it('picks the lowest score for lower-is-better games', () => {
    const records = [
      record({ score: 250 }),
      record({ score: 210, playedAt: 1_700_000_100_000 }),
      record({ score: 230 }),
    ];
    expect(personalBest(records, 'reaction', true)?.score).toBe(210);
  });

  it('picks the highest score for higher-is-better games', () => {
    const records = [
      record({ gameId: 'tapspeed', score: 7.2, lowerIsBetter: false }),
      record({ gameId: 'tapspeed', score: 9.4, lowerIsBetter: false }),
    ];
    expect(personalBest(records, 'tapspeed', false)?.score).toBe(9.4);
  });

  it('filters by input method', () => {
    const records = [
      record({ score: 200, inputMethod: 'touch' }),
      record({ score: 240, inputMethod: 'keyboard' }),
    ];
    expect(personalBest(records, 'reaction', true, 'keyboard')?.score).toBe(240);
  });
});

describe('bestInBucket', () => {
  it('only compares runs with the same ranking conditions', () => {
    const bucket = {
      gameId: 'reaction',
      inputMethod: 'mouse' as const,
      difficulty: 'EASY' as const,
      durationSec: 20,
      rulesVersion: '1.0.0',
    };
    const records = [
      record({ score: 200, difficulty: 'HARD' }),
      record({ score: 240, rulesVersion: '0.9.0' }),
      record({ score: 230 }),
      record({ score: 260 }),
    ];
    expect(bestInBucket(records, bucket, true)?.score).toBe(230);
  });
});

describe('filterRecords', () => {
  const now = 1_700_000_000_000;
  it('applies period, input and difficulty filters', () => {
    const records = [
      record({ playedAt: now - 1000, inputMethod: 'touch' }),
      record({ playedAt: now - 10 * 24 * 60 * 60 * 1000, inputMethod: 'touch' }),
      record({ playedAt: now - 1000, inputMethod: 'mouse', difficulty: 'HARD' }),
    ];
    expect(
      filterRecords(records, {
        gameId: 'reaction',
        inputMethod: 'touch',
        difficulty: 'all',
        period: 'daily',
        now,
      }),
    ).toHaveLength(1);
    expect(
      filterRecords(records, { gameId: 'reaction', difficulty: 'HARD', period: 'all', now }),
    ).toHaveLength(1);
  });
});

describe('bestPerUser', () => {
  it('returns a single best row when records exist', () => {
    expect(bestPerUser([], true)).toEqual([]);
    expect(bestPerUser([record({ score: 300 }), record({ score: 200 })], true)).toHaveLength(1);
  });
});

describe('score-affecting settings isolation', () => {
  it('separates different settings and accepts equivalent key order', () => {
    const base = record({ settings: { bpm: '120', rounds: '16' }, score: 80 });
    const other = record({ settings: { bpm: '100', rounds: '16' }, score: 1 });
    const reversed = record({ settings: { rounds: '16', bpm: '120' }, score: 70 });
    expect(bestInBucket([base, other, reversed], recordBucket(base), true)?.score).toBe(70);
    expect(bestInBucket([base], recordBucket(record()), true)).toBeUndefined();
  });
  it('does not merge adjacent duration buckets', () => {
    expect(filterRecords([record({ durationSec: 19 }), record({ durationSec: 20 })], { gameId: 'reaction', durationSec: 20 })).toHaveLength(1);
  });
});

describe('condition-specific summaries', () => {
  it('shows independent bests and chooses the latest condition, not the highest cross-bucket score', () => {
    const game = GAME_CATALOG.find((item) => item.id === 'reaction')!;
    const base = { rulesVersion: game.rulesVersion, settings: { trials: '5' }, inputMethod: 'mouse' as const };
    const older = record({ ...base, score: 125, playedAt: 1 });
    const first = record({ ...base, settings: { trials: '10' }, score: 220, playedAt: 2 });
    const newest = record({ ...base, settings: { trials: '10' }, score: 250, playedAt: 3 });
    const legacy = record({ ...base, rulesVersion: '0.9.0', score: 1, playedAt: 4 });
    expect(currentBucketBests(game, [older, first, newest, legacy])).toEqual([first, older]);
    expect(latestConditionBest(game, [older, first, newest, legacy])).toEqual(first);
  });
});

it('excludes incompatible or invalid scores without deleting historical records', () => {
  const game = GAME_CATALOG.find(item => item.id === 'reaction')!;
  const good = record({ score: 240, rulesVersion: game.rulesVersion });
  const wrongUnit = record({ ...good, unit: 'pts', score: 1 });
  const wrongDirection = record({ ...good, lowerIsBetter: false, score: 1 });
  const negative = record({ ...good, score: -1 });
  const records = [wrongUnit, wrongDirection, negative, good];
  expect(bestInBucket(records, recordBucket(good), true, 'ms')).toBe(good);
  expect(currentBucketBests(game, records)).toEqual([good]);
  expect(matchesScoreDefinition(game, wrongUnit)).toBe(false);
  expect(records).toHaveLength(4);
});
