import type {
  DeviceClass,
  Difficulty,
  GameSettings,
  InputMethod,
  MetricItem,
  RecordedInputMethod,
  ScoreRecord,
} from '@/core/types';
import { DIFFICULTIES, RANK_TIERS } from '@/core/types';
import { en } from '@/locales/en';
import { LANGUAGE_PREFERENCES, type LanguagePreference } from '@/core/i18n/localeConfig';

export const SCHEMA_VERSION = 1;
export const MAX_RECORDS = 2000;
export const AVATARS = ['✳', '◎', '◆', '▲', '●', '✦', '⬢', '◈'] as const;

export type ThemePreference = 'system' | 'light' | 'dark';
export type { LanguagePreference } from '@/core/i18n/localeConfig';
export type MotionPreference = 'full' | 'reduced';
export type PreferredInput = 'auto' | InputMethod;

export interface Settings {
  theme: ThemePreference;
  language: LanguagePreference;
  motion: MotionPreference;
  sound: boolean;
  /** 0..1 */
  volume: number;
  preferredInput: PreferredInput;
  /** KeyboardEvent.code values for the four lanes. */
  keybinds: [string, string, string, string];
  focusRings: boolean;
  gameSettings: Record<string, GameSettings>;
}

export interface Profile {
  displayName: string;
  avatar: string;
}

export interface AppState {
  schemaVersion: number;
  settings: Settings;
  profile: Profile;
  records: ScoreRecord[];
  favorites: string[];
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_KEYBINDS: [string, string, string, string] = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];

export function createDefaultSettings(): Settings {
  return {
    theme: 'system',
    language: 'system',
    motion: 'full',
    sound: true,
    volume: 0.5,
    preferredInput: 'auto',
    keybinds: [...DEFAULT_KEYBINDS],
    focusRings: false,
    gameSettings: {},
  };
}

export function createInitialState(now = Date.now()): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: createDefaultSettings(),
    profile: { displayName: '', avatar: AVATARS[0] },
    records: [],
    favorites: [],
    createdAt: now,
    updatedAt: now,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isOneOf<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value);
}

export function sanitizeSettings(raw: unknown): Settings {
  const defaults = createDefaultSettings();
  if (!isObject(raw)) return defaults;

  const theme = isOneOf(raw.theme, ['system', 'light', 'dark'] as const)
    ? raw.theme
    : defaults.theme;
  const language = isOneOf(raw.language, LANGUAGE_PREFERENCES)
    ? raw.language
    : defaults.language;
  const motion = isOneOf(raw.motion, ['full', 'reduced'] as const) ? raw.motion : defaults.motion;
  const preferredInput = isOneOf(raw.preferredInput, [
    'auto',
    'touch',
    'mouse',
    'keyboard',
    'gamepad',
  ] as const)
    ? raw.preferredInput
    : defaults.preferredInput;

  const volumeRaw = asFiniteNumber(raw.volume);
  const keybindsRaw = Array.isArray(raw.keybinds) ? raw.keybinds : [];
  const keybinds = keybindsRaw
    .filter((key): key is string => typeof key === 'string' && /^Key[A-Z]$/.test(key))
    .slice(0, 4);
  const validKeybinds =
    keybinds.length === 4 && new Set(keybinds).size === 4
      ? (keybinds as [string, string, string, string])
      : ([...DEFAULT_KEYBINDS] as [string, string, string, string]);

  return {
    theme,
    language,
    motion,
    sound: typeof raw.sound === 'boolean' ? raw.sound : defaults.sound,
    volume: volumeRaw === null ? defaults.volume : clamp(volumeRaw, 0, 1),
    preferredInput,
    keybinds: validKeybinds,
    focusRings: typeof raw.focusRings === 'boolean' ? raw.focusRings : defaults.focusRings,
    gameSettings: sanitizeGameSettings(raw.gameSettings),
  };
}

export function sanitizeGameSettings(raw: unknown): Record<string, GameSettings> {
  if (!isObject(raw)) return {};
  const result: Record<string, GameSettings> = {};
  for (const [gameId, value] of Object.entries(raw).slice(0, 100)) {
    if (!/^[a-z0-9-]{1,40}$/.test(gameId) || ['constructor', 'prototype'].includes(gameId) || !isObject(value)) continue;
    const settings: GameSettings = {};
    for (const [key, setting] of Object.entries(value).slice(0, 30)) {
      if (!/^[a-zA-Z0-9_]{1,40}$/.test(key) || ['__proto__', 'constructor', 'prototype'].includes(key)) continue;
      if (typeof setting === 'boolean') {
        settings[key] = setting;
      } else if (typeof setting === 'string' && setting.length <= 40) {
        settings[key] = setting;
      }
    }
    result[gameId] = settings;
  }
  return result;
}

const METRIC_UNITS = new Set(['ms', '%', 'cpm', 'tps', 'sec', 'count', '']);

function sanitizeMetrics(raw: unknown): MetricItem[] {
  if (!Array.isArray(raw)) return [];
  const metrics: MetricItem[] = [];
  for (const item of raw.slice(0, 16)) {
    if (!isObject(item)) continue;
    const value = asFiniteNumber(item.value);
    if (value === null) continue;
    if (typeof item.key !== 'string' || item.key.length > 60) continue;
    if (typeof item.labelKey !== 'string' || !Object.prototype.hasOwnProperty.call(en, item.labelKey)) continue;
    const unit = typeof item.unit === 'string' && METRIC_UNITS.has(item.unit) ? item.unit : undefined;
    metrics.push({
      key: item.key,
      labelKey: item.labelKey as MetricItem['labelKey'],
      value,
      ...(unit !== undefined ? { unit } : {}),
    });
  }
  return metrics;
}

export function sanitizeRecord(raw: unknown): ScoreRecord | null {
  if (!isObject(raw)) return null;
  const score = asFiniteNumber(raw.score);
  const playedAt = asFiniteNumber(raw.playedAt);
  if (score === null || playedAt === null) return null;
  if (typeof raw.gameId !== 'string' || !/^[a-z0-9-]{1,40}$/.test(raw.gameId)) return null;
  if (typeof raw.slug !== 'string' || !/^[a-z0-9-]{1,60}$/.test(raw.slug)) return null;
  if (typeof raw.unit !== 'string' || raw.unit.length > 12) return null;
  if (typeof raw.rulesVersion !== 'string' || raw.rulesVersion.length > 24) return null;

  const inputMethod: RecordedInputMethod = isOneOf(raw.inputMethod, [
    'touch',
    'mouse',
    'keyboard',
    'gamepad',
    'unknown',
    'mixed',
  ] as const)
    ? raw.inputMethod
    : 'unknown';
  const deviceClass: DeviceClass = isOneOf(raw.deviceClass, [
    'mobile',
    'tablet',
    'desktop',
  ] as const)
    ? raw.deviceClass
    : 'desktop';
  const difficulty: Difficulty = isOneOf(raw.difficulty, DIFFICULTIES)
    ? raw.difficulty
    : 'MEDIUM';

  return {
    id: typeof raw.id === 'string' && raw.id.length <= 80 ? raw.id : createId(),
    gameId: raw.gameId,
    slug: raw.slug,
    score,
    unit: raw.unit,
    lowerIsBetter: raw.lowerIsBetter === true,
    inputMethod,
    deviceClass,
    difficulty,
    durationSec: clamp(asFiniteNumber(raw.durationSec) ?? 0, 0, 3600),
    rulesVersion: raw.rulesVersion,
    gameVersion: typeof raw.gameVersion === 'string' ? raw.gameVersion.slice(0, 24) : '1.0.0',
    validTrials: Math.max(0, Math.round(asFiniteNumber(raw.validTrials) ?? 0)),
    invalidTrials: Math.max(0, Math.round(asFiniteNumber(raw.invalidTrials) ?? 0)),
    metrics: sanitizeMetrics(raw.metrics),
    settings: sanitizeGameSettings({ game: raw.settings }).game ?? {},
    playedAt: clamp(playedAt, 0, 8.64e15),
    sessionMs: Math.max(0, asFiniteNumber(raw.sessionMs) ?? 0),
  };
}

export function sanitizeProfile(raw: unknown): Profile {
  if (!isObject(raw)) return { displayName: '', avatar: AVATARS[0] };
  const displayName =
    typeof raw.displayName === 'string' ? raw.displayName.trim().slice(0, 32) : '';
  const avatar =
    typeof raw.avatar === 'string' && (AVATARS as readonly string[]).includes(raw.avatar)
      ? raw.avatar
      : AVATARS[0];
  return { displayName, avatar };
}

/** Accepts an untrusted object (localStorage or imported JSON) and returns a valid state. */
export function sanitizeState(raw: unknown, now = Date.now()): AppState {
  const initial = createInitialState(now);
  if (!isObject(raw)) return initial;

  const recordsRaw = Array.isArray(raw.records) ? raw.records : [];
  const records: ScoreRecord[] = [];
  for (const item of recordsRaw.slice(-MAX_RECORDS)) {
    const record = sanitizeRecord(item);
    if (record) records.push(record);
  }
  records.sort((a, b) => a.playedAt - b.playedAt);

  const favoritesRaw = Array.isArray(raw.favorites) ? raw.favorites : [];
  const favorites = [
    ...new Set(
      favoritesRaw.filter(
        (value): value is string => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value),
      ),
    ),
  ].slice(0, 200);

  return {
    schemaVersion: SCHEMA_VERSION,
    settings: sanitizeSettings(raw.settings),
    profile: sanitizeProfile(raw.profile),
    records,
    favorites,
    createdAt: asFiniteNumber(raw.createdAt) ?? now,
    updatedAt: asFiniteNumber(raw.updatedAt) ?? now,
  };
}

/** Migration entry point. Version 1 is the initial schema; unknown versions are sanitized. */
export function migrateState(raw: unknown): AppState {
  if (!isObject(raw)) return createInitialState();
  const version = asFiniteNumber(raw.schemaVersion) ?? 0;
  if (version > SCHEMA_VERSION) {
    // Do not crash on a newer file: keep only fields that still validate.
    return sanitizeState(raw);
  }
  return sanitizeState(raw);
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const RANK_TIER_ORDER = RANK_TIERS;
