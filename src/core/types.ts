import type { MessageKey } from '@/locales/en';

export const CATEGORY_IDS = [
  'GENERAL',
  'AIM',
  'RHYTHM',
  'MEMORY',
  'FIGHTING',
  'RACING',
  'STRATEGY',
  'INPUT',
  'AWARENESS',
  'PUZZLE',
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const INPUT_METHODS = ['touch', 'mouse', 'keyboard', 'gamepad'] as const;
export type InputMethod = (typeof INPUT_METHODS)[number];
export type RecordedInputMethod = InputMethod | 'unknown' | 'mixed';

export const DEVICE_CLASSES = ['mobile', 'tablet', 'desktop'] as const;
export type DeviceClass = (typeof DEVICE_CLASSES)[number];

export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const RANK_TIERS = [
  'UNRANKED',
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'DIAMOND',
  'MASTER',
  'GRANDMASTER',
] as const;
export type RankTier = (typeof RANK_TIERS)[number];

export type ScoreDirection = 'higher' | 'lower';

/** Persisted per-game settings values. Booleans are used for toggles. */
export type GameSettings = Record<string, string | boolean>;

export interface RankThreshold {
  rank: Exclude<RankTier, 'UNRANKED'>;
  /** higher-is-better: minimum qualifying score. lower-is-better: maximum qualifying score. */
  min: number;
}

export interface MetricItem {
  key: string;
  labelKey: MessageKey;
  value: number;
  /** `ms`, `%`, `cpm`, `tps`, `count`, `sec`, or empty for a plain number. */
  unit?: string;
}

export interface GameOutcome {
  score: number;
  unit: string;
  lowerIsBetter: boolean;
  validTrials: number;
  invalidTrials: number;
  metrics: MetricItem[];
  inputMethod?: RecordedInputMethod;
  notes?: string[];
  /** Free-form numeric data kept for future analysis. */
  detail?: Record<string, number>;
}

export interface HudState {
  /** Short label for the live score, already translated. */
  scoreLabel?: string;
  scoreValue?: string;
  statusKey?: MessageKey;
  trialIndex?: number;
  trialTotal?: number;
  /** 0..1 */
  progress?: number;
  /** Countdown inside the game itself (e.g. tap window). */
  detail?: string;
}

export interface ScoreRecord {
  id: string;
  gameId: string;
  slug: string;
  score: number;
  unit: string;
  lowerIsBetter: boolean;
  inputMethod: RecordedInputMethod;
  deviceClass: DeviceClass;
  difficulty: Difficulty;
  durationSec: number;
  rulesVersion: string;
  gameVersion: string;
  validTrials: number;
  invalidTrials: number;
  metrics: MetricItem[];
  settings: GameSettings;
  playedAt: number;
  sessionMs: number;
}

export interface ScoreBucket {
  settings?: GameSettings;
  gameId: string;
  inputMethod: RecordedInputMethod;
  difficulty: Difficulty;
  durationSec: number;
  rulesVersion: string;
}

export function bucketKey(bucket: ScoreBucket): string {
  return [
    bucket.gameId,
    bucket.inputMethod,
    bucket.difficulty,
    bucket.durationSec,
    bucket.rulesVersion,
    JSON.stringify(Object.entries(bucket.settings ?? {}).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)),
  ].join('|');
}

export function isBetter(
  a: number,
  b: number,
  lowerIsBetter: boolean,
): boolean {
  return lowerIsBetter ? a < b : a > b;
}
