import { describe, expect, it } from 'vitest';
import {
  bestInBucket,
  scoreRank,
  isComparableRecord,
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

function catalogRecord(gameId: string, overrides: Partial<ScoreRecord> = {}): ScoreRecord {
  const game = GAME_CATALOG.find(item => item.id === gameId)!;
  const settings = Object.fromEntries(game.settings.map(item => [item.id, item.defaultValue]));
  return record({
    gameId, slug: game.slug, unit: game.score.unit,
    lowerIsBetter: game.score.direction === 'lower',
    difficulty: game.difficulty, durationSec: game.id === 'tapspeed' ? Number(settings.duration) : game.durationSec,
    settings, rulesVersion: game.rulesVersion, ...overrides,
  });
}

describe('Visual Memory rule revision', () => {
  it('keeps previous fixed-score results out of the new rules bucket', () => {
    const game = GAME_CATALOG.find((item) => item.id === 'memory')!;
    expect(game.rulesVersion).toBe('1.4.0');
    const old = catalogRecord('memory', { score: 24, rulesVersion: '1.3.0' });
    const current = { ...old, id: 'new-memory', score: 18, rulesVersion: game.rulesVersion };
    expect(bestInBucket([old, current], recordBucket(current), false)?.score).toBe(18);
    expect(currentBucketBests(game, [old, current])).toEqual([current]);
    expect(old.score).toBe(24);
  });
});

describe('rhythm rule revisions', () => {
  it.each(['beat', 'fourkey'])('separates old %s scores from corrected scores', (gameId) => {
    const game = GAME_CATALOG.find(item => item.id === gameId)!;
    expect(game.rulesVersion).toBe('1.2.0');
    const old = catalogRecord(gameId, { score: gameId === 'fourkey' ? 90 : 40, rulesVersion: '1.1.0' });
    const next = { ...old, id: 'corrected', rulesVersion: game.rulesVersion };
    expect(currentBucketBests(game, [old, next])).toEqual([next]);
    expect(bestInBucket([old], recordBucket(next), next.lowerIsBetter)).toBeUndefined();
  });
});

describe('CPM revisions', () => {
  it.each([['choice', '1.2.0'], ['route', '1.3.0'], ['shape', '1.3.0'], ['command', '1.3.0'], ['search', '1.4.0']])('isolates %s historic scoring', (gameId, version) => {
    const game = GAME_CATALOG.find(item => item.id === gameId)!;
    expect(game.rulesVersion).toBe(version);
    const old = catalogRecord(gameId, { rulesVersion: '1.1.0', score: 900 });
    const next = { ...old, id: 'charged-time', rulesVersion: version, score: 60 };
    expect(currentBucketBests(game, [old, next])).toEqual([next]);
    expect(bestInBucket([old], recordBucket(next), false)).toBeUndefined();
  });
});

describe('puzzle generation revisions', () => {
  it.each([['route', '1.2.0'], ['shape', '1.2.0'], ['search', '1.3.0']])('separates %s ambiguous-puzzle history', (gameId, oldVersion) => {
    const game = GAME_CATALOG.find(item => item.id === gameId)!;
    const old = catalogRecord(gameId, { rulesVersion: oldVersion, score: 90 });
    const next = { ...old, id: 'unambiguous', rulesVersion: game.rulesVersion, score: 60 };
    expect(game.rulesVersion).not.toBe(oldVersion);
    expect(currentBucketBests(game, [old, next])).toEqual([next]);
    expect(bestInBucket([old], recordBucket(next), false)).toBeUndefined();
  });
});

describe('untrusted record comparison integrity', () => {
  it('excludes incompatible units, direction and negative values without changing stored history', () => {
    const game = GAME_CATALOG.find(item => item.id === 'reaction')!;
    const valid = catalogRecord(game.id, { score: 250 });
    const wrongUnit = { ...valid, id: 'wrong-unit', unit: 'pts', score: 1 };
    const wrongDirection = { ...valid, id: 'wrong-direction', lowerIsBetter: false, score: 2 };
    const negative = { ...valid, id: 'negative', score: -10 };
    const all = [valid, wrongUnit, wrongDirection, negative];
    expect(all.filter(item => isComparableRecord(game, item))).toEqual([valid]);
    expect(bestInBucket(all, recordBucket(valid), true, 'ms')).toEqual(valid);
    expect(currentBucketBests(game, all)).toEqual([valid]);
    expect(all).toHaveLength(4);
  });
  it('rejects impossible percentage and current CPM scores but preserves historical CPM values', () => {
    const four = GAME_CATALOG.find(item => item.id === 'fourkey')!;
    const choice = GAME_CATALOG.find(item => item.id === 'choice')!;
    expect(isComparableRecord(four, record({ gameId: four.id, unit: '%', lowerIsBetter: false, score: 101 }))).toBe(false);
    const cpm = catalogRecord(choice.id, { score: 501 });
    expect(isComparableRecord(choice, cpm)).toBe(false);
    expect(isComparableRecord(choice, { ...cpm, rulesVersion: '1.1.0' })).toBe(true);
  });
});

describe('current catalog integrity', () => {
  it('filters invalid conditions and impossible memory scores without deleting history', () => {
    const game = GAME_CATALOG.find(item => item.id === 'memory')!;
    const valid = catalogRecord(game.id, { score: 24 });
    const invalid = [
      { ...valid, score: 25 }, { ...valid, score: 23.5 },
      { ...valid, settings: { rounds: '100', grid: '4' } },
      { ...valid, settings: { ...valid.settings, extra: 'yes' } },
      { ...valid, settings: {} },
      { ...valid, durationSec: 1 }, { ...valid, slug: 'wrong' },
      { ...valid, difficulty: 'EASY' as const },
      { ...valid, inputMethod: 'gamepad' as const },
    ];
    expect(invalid.every(item => !isComparableRecord(game, item))).toBe(true);
    expect(currentBucketBests(game, [...invalid, valid])).toEqual([valid]);
    expect(isComparableRecord(game, { ...valid, settings: { rounds: '10', grid: '5' }, score: 50 })).toBe(true);
    expect(isComparableRecord(game, { ...valid, settings: { rounds: '10', grid: '5' }, score: 51 })).toBe(false);
  });
  it('respects the duration setting and the beat penalty ceiling', () => {
    const tap = GAME_CATALOG.find(item => item.id === 'tapspeed')!;
    const beat = GAME_CATALOG.find(item => item.id === 'beat')!;
    expect(isComparableRecord(tap, catalogRecord(tap.id, { score: 5 }))).toBe(true);
    expect(isComparableRecord(tap, catalogRecord(tap.id, { durationSec: 20 }))).toBe(false);
    expect(isComparableRecord(beat, catalogRecord(beat.id, { score: 1000 }))).toBe(true);
    expect(isComparableRecord(beat, catalogRecord(beat.id, { score: 1001 }))).toBe(false);
  });
  it('does not include future timestamps in a time-window filter', () => {
    const now = 1000;
    expect(filterRecords([record({ playedAt: now }), record({ playedAt: now + 1 })], { gameId: 'reaction', period: 'daily', now })).toHaveLength(1);
  });
});

describe('record-aware memory ranking', () => {
  it('ranks exact current conditions but leaves historic records unchanged', () => {
    const game = GAME_CATALOG.find(item => item.id === 'memory')!;
    const short = catalogRecord(game.id, { score: 24, settings: { rounds: '6', grid: '4' } });
    const long = catalogRecord(game.id, { score: 50, settings: { rounds: '10', grid: '5' } });
    const historical = { ...short, rulesVersion: '1.3.0' };
    const before = JSON.stringify(historical);
    expect(scoreRank(game, short)).toBe('GRANDMASTER');
    expect(scoreRank(game, long)).toBe('GRANDMASTER');
    expect(scoreRank(game, { ...long, score: 24 })).toBe('SILVER');
    expect(scoreRank(game, { ...short, score: 25 })).toBe('UNRANKED');
    expect(scoreRank(game, historical)).toBe('UNRANKED');
    expect(JSON.stringify(historical)).toBe(before);
  });
});

describe('reaction timing integrity', () => {
  it.each(['reaction', 'start'])('excludes below-floor %s scores without touching earlier versions', gameId => {
    const game = GAME_CATALOG.find(item => item.id === gameId)!;
    const valid = catalogRecord(gameId, { score: 120 });
    const impossible = { ...valid, id: 'too-early', score: 119 };
    expect(isComparableRecord(game, valid)).toBe(true);
    expect(isComparableRecord(game, impossible)).toBe(false);
    expect(scoreRank(game, impossible)).toBe('UNRANKED');
    expect(currentBucketBests(game, [impossible, valid])).toEqual([valid]);
    expect(isComparableRecord(game, { ...impossible, rulesVersion: '1.0.0' })).toBe(true);
  });
  it('honors the actual Reaction Time maximum without imposing it on Start Reaction', () => {
    const reaction = GAME_CATALOG.find(item => item.id === 'reaction')!;
    const start = GAME_CATALOG.find(item => item.id === 'start')!;
    expect(isComparableRecord(reaction, catalogRecord('reaction', { score: 3000 }))).toBe(true);
    expect(isComparableRecord(reaction, catalogRecord('reaction', { score: 3001 }))).toBe(false);
    expect(isComparableRecord(start, catalogRecord('start', { score: 3001 }))).toBe(true);
  });
});
