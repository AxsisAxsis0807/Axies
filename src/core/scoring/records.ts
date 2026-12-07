import type { GameDefinition } from '@/games/registry/types';
import type { GameSettings, ScoreBucket, ScoreRecord } from '@/core/types';
import { bucketKey, isBetter } from '@/core/types';
import { rankForScore, rankRuleForGame } from '@/core/scoring/rank';
import { memoryMaximum } from '@/games/memory/memoryRules';

export function recordBucket(record: ScoreRecord): ScoreBucket {
  return {
    settings: record.settings,
    gameId: record.gameId,
    inputMethod: record.inputMethod,
    difficulty: record.difficulty,
    durationSec: record.durationSec,
    rulesVersion: record.rulesVersion,
  };
}

/** Reject incompatible records from comparisons without deleting or rewriting history. */
export function isComparableRecord(game: GameDefinition, record: ScoreRecord): boolean {
  if (record.gameId !== game.id || record.unit !== game.score.unit ||
      record.lowerIsBetter !== (game.score.direction === 'lower') ||
      !Number.isFinite(record.score) || record.score < 0) return false;
  if (record.unit === '%' && record.score > 100) return false;
  // Historical rules may have different settings and bounds; retain them as
  // history, not as current-rule competitors.
  if (record.rulesVersion !== game.rulesVersion) return true;
  if (record.slug !== game.slug || record.difficulty !== game.difficulty) return false;
  if (record.inputMethod !== 'unknown' && record.inputMethod !== 'mixed' &&
      !game.inputs.includes(record.inputMethod)) return false;
  const entries = Object.entries(record.settings);
  if (entries.length !== game.settings.length || game.settings.some(setting =>
    !Object.prototype.hasOwnProperty.call(record.settings, setting.id) ||
    !setting.options.some(option => option.value === record.settings[setting.id])
  )) return false;
  const expectedDuration = game.id === 'tapspeed' ? Number(record.settings.duration) : game.durationSec;
  if (record.durationSec !== expectedDuration) return false;
  // The runtime rejects anticipatory responses; impossible current-rule averages cannot rank.
  if ((game.id === 'reaction' || game.id === 'start') && record.score < 120) return false;
  if (game.id === 'reaction' && record.score > 3000) return false;
  if (record.unit === 'cpm' && record.score > 500) return false;
  if (game.id === 'beat' && record.score > 1000) return false;
  if (game.id === 'memory') {
    const maximum = memoryMaximum(record.settings);
    if (maximum === null || !Number.isInteger(record.score) || record.score > maximum) return false;
  }
  return true;
}

export function bestRecord(records: ScoreRecord[], lowerIsBetter: boolean): ScoreRecord | undefined {
  return records.reduce<ScoreRecord | undefined>((best, record) => {
    if (!Number.isFinite(record.score) || record.score < 0 || record.lowerIsBetter !== lowerIsBetter) return best;
    if (!best) return record;
    if (isBetter(record.score, best.score, lowerIsBetter)) return record;
    if (record.score === best.score && record.playedAt < best.playedAt) return record;
    return best;
  }, undefined);
}

/** Best run for a game, optionally limited to a single input method. */
export function personalBest(
  records: ScoreRecord[],
  gameId: string,
  lowerIsBetter: boolean,
  inputMethod?: string,
): ScoreRecord | undefined {
  const filtered = records.filter(
    (record) => record.gameId === gameId && (!inputMethod || record.inputMethod === inputMethod),
  );
  return bestRecord(filtered, lowerIsBetter);
}

export function bestInBucket(
  records: ScoreRecord[],
  bucket: ScoreBucket,
  lowerIsBetter: boolean,
  unit?: string,
): ScoreRecord | undefined {
  const key = bucketKey(bucket);
  return bestRecord(
    records.filter((record) => bucketKey(recordBucket(record)) === key && (unit === undefined || record.unit === unit)),
    lowerIsBetter,
  );
}

export function latestRecords(records: ScoreRecord[], limit: number): ScoreRecord[] {
  return [...records].sort((a, b) => b.playedAt - a.playedAt).slice(0, limit);
}

export function latestPerGame(records: ScoreRecord[]): Map<string, ScoreRecord> {
  const map = new Map<string, ScoreRecord>();
  for (const record of records) {
    const current = map.get(record.gameId);
    if (!current || record.playedAt > current.playedAt) map.set(record.gameId, record);
  }
  return map;
}

export function scoreRank(game: GameDefinition, record: ScoreRecord): ReturnType<typeof rankForScore> {
  if (record.rulesVersion !== game.rulesVersion || !isComparableRecord(game, record)) return 'UNRANKED';
  return rankForScore(rankRuleForGame(game, record.settings), record.score);
}

/** One independent best per condition, ordered by the most recent run in that condition. */
export function currentBucketBests(game: GameDefinition, records: ScoreRecord[]): ScoreRecord[] {
  const groups = new Map<string, { best: ScoreRecord; latest: number }>();
  for (const record of records) {
    if (record.gameId !== game.id || record.rulesVersion !== game.rulesVersion) continue;
    if (!isComparableRecord(game, record)) continue;
    const key = bucketKey(recordBucket(record));
    const group = groups.get(key);
    if (!group) groups.set(key, { best: record, latest: record.playedAt });
    else {
      group.latest = Math.max(group.latest, record.playedAt);
      group.best = bestRecord([group.best, record], record.lowerIsBetter)!;
    }
  }
  return [...groups.values()].sort((a, b) => b.latest - a.latest || a.best.id.localeCompare(b.best.id)).map((group) => group.best);
}

/** Compact summaries show the best of the latest condition, never a cross-condition optimum. */
export function latestConditionBest(game: GameDefinition, records: ScoreRecord[]): ScoreRecord | undefined {
  return currentBucketBests(game, records)[0];
}

export function bestRankForGame(
  game: GameDefinition,
  records: ScoreRecord[],
): ReturnType<typeof rankForScore> {
  const pb = latestConditionBest(game, records);
  return pb ? scoreRank(game, pb) : 'UNRANKED';
}

export function countRuns(records: ScoreRecord[], gameId: string): number {
  return records.filter((record) => record.gameId === gameId).length;
}

export function inputMethodsForGame(records: ScoreRecord[], gameId: string): string[] {
  return [...new Set(records.filter((r) => r.gameId === gameId).map((r) => r.inputMethod))];
}

export type GameRecordFilter = {
  gameId: string;
  inputMethod?: string | 'all';
  difficulty?: string | 'all';
  rulesVersion?: string | 'all';
  durationSec?: number | 'all';
  period?: 'daily' | 'weekly' | 'monthly' | 'all';
  now?: number;
};

const PERIOD_MS = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000,
} as const;

export function filterRecords(records: ScoreRecord[], filter: GameRecordFilter): ScoreRecord[] {
  const now = filter.now ?? Date.now();
  return records.filter((record) => {
    if (record.gameId !== filter.gameId) return false;
    if (filter.inputMethod && filter.inputMethod !== 'all' && record.inputMethod !== filter.inputMethod)
      return false;
    if (filter.difficulty && filter.difficulty !== 'all' && record.difficulty !== filter.difficulty)
      return false;
    if (filter.rulesVersion && filter.rulesVersion !== 'all' && record.rulesVersion !== filter.rulesVersion)
      return false;
    if (
      typeof filter.durationSec === 'number' &&
      record.durationSec !== filter.durationSec
    )
      return false;
    if (filter.period && filter.period !== 'all') {
      const window = PERIOD_MS[filter.period];
      if (record.playedAt < now - window || record.playedAt > now) return false;
    }
    return true;
  });
}

export function bestPerUser(
  records: ScoreRecord[],
  lowerIsBetter: boolean,
): ScoreRecord[] {
  return bestRecord(records, lowerIsBetter) ? [bestRecord(records, lowerIsBetter) as ScoreRecord] : [];
}

export function settingsKey(settings: GameSettings): string {
  return Object.entries(settings)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${String(value)}`)
    .join('&');
}
