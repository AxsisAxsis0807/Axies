import { describe, expect, it, vi } from 'vitest';
import { LANGUAGE_PREFERENCES } from '@/core/i18n/localeConfig';
import {
  SCHEMA_VERSION,
  createInitialState,
  sanitizeRecord,
  sanitizeSettings,
  sanitizeState,
} from '@/core/storage/schema';
import { buildExport, parseImport, writeBackup, BACKUP_KEY, readBackup } from '@/core/storage/storage';

const validRecord = {
  id: 'r1',
  gameId: 'reaction',
  slug: 'reaction-time',
  score: 215,
  unit: 'ms',
  lowerIsBetter: true,
  inputMethod: 'mouse',
  deviceClass: 'desktop',
  difficulty: 'EASY',
  durationSec: 20,
  rulesVersion: '1.0.0',
  gameVersion: '1.0.0',
  validTrials: 5,
  invalidTrials: 1,
  metrics: [{ key: 'average', labelKey: 'result.average', value: 215, unit: 'ms' }],
  settings: { trials: '5' },
  playedAt: 1_700_000_000_000,
  sessionMs: 8000,
};

describe('sanitizeSettings', () => {
  it('preserves existing manual and system language choices', () => {
    for (const language of LANGUAGE_PREFERENCES) {
      expect(sanitizeSettings({ language }).language).toBe(language);
    }
    expect(sanitizeSettings({ language: 'xx-ZZ' }).language).toBe('system');
  });
  it('fills defaults and clamps volume', () => {
    const settings = sanitizeSettings({ volume: 4, theme: 'neon', language: 'xx' });
    expect(settings.volume).toBe(1);
    expect(settings.theme).toBe('system');
    expect(settings.language).toBe('system');
    expect(settings.keybinds).toEqual(['KeyD', 'KeyF', 'KeyJ', 'KeyK']);
  });

  it('rejects duplicate or malformed keybinds', () => {
    const settings = sanitizeSettings({ keybinds: ['KeyD', 'KeyD', 'KeyJ', 'KeyK'] });
    expect(settings.keybinds).toEqual(['KeyD', 'KeyF', 'KeyJ', 'KeyK']);
    const malformed = sanitizeSettings({ keybinds: ['KeyD', 'KeyF', 'KeyJ', 'Space'] });
    expect(malformed.keybinds).toEqual(['KeyD', 'KeyF', 'KeyJ', 'KeyK']);
  });

  it('drops unknown game settings and non-string values', () => {
    const settings = sanitizeSettings({
      gameSettings: { reaction: { trials: '10', bad: 3 }, 'bad id!': { trials: '5' } },
    });
    expect(settings.gameSettings.reaction).toEqual({ trials: '10' });
    expect(settings.gameSettings['bad id!']).toBeUndefined();
  });
});

describe('sanitizeRecord', () => {
  it('accepts a well-formed record', () => {
    const record = sanitizeRecord(validRecord);
    expect(record?.score).toBe(215);
    expect(record?.metrics).toHaveLength(1);
  });

  it('rejects invalid scores, ids and metric labels', () => {
    expect(sanitizeRecord({ ...validRecord, score: Number.NaN })).toBeNull();
    expect(sanitizeRecord({ ...validRecord, gameId: 'DROP TABLE' })).toBeNull();
    const record = sanitizeRecord({
      ...validRecord,
      metrics: [{ key: 'x', labelKey: 'not.a.real.key', value: 1 }],
    });
    expect(record?.metrics).toEqual([]);
  });
});

describe('sanitizeState', () => {
  it('drops corrupt records while keeping valid ones', () => {
    const state = sanitizeState({
      schemaVersion: 1,
      records: [validRecord, { score: 'nope' }, null],
      favorites: ['reaction', 42, 'reaction'],
    });
    expect(state.records).toHaveLength(1);
    expect(state.favorites).toEqual(['reaction']);
    expect(state.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('returns an empty initial state for non-objects', () => {
    expect(sanitizeState('nonsense').records).toEqual([]);
  });
});

describe('import and export', () => {
  it('round-trips a state through the export envelope', () => {
    const state = createInitialState();
    state.records = [sanitizeRecord(validRecord)!];
    const payload = buildExport(state);
    const imported = parseImport(JSON.stringify(payload));
    expect(imported?.records).toHaveLength(1);
    expect(imported?.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('accepts a bare state object but rejects malformed JSON or shapes', () => {
    const state = createInitialState();
    expect(parseImport(JSON.stringify(state))).not.toBeNull();
    expect(parseImport('{')).toBeNull();
    expect(parseImport(JSON.stringify({ schemaVersion: 1, records: 'nope' }))).toBeNull();
  });
});

describe('strict import and metric safety', () => {
  it('rejects partially corrupt or future-version exports rather than dropping records', () => {
    const state = createInitialState();
    expect(parseImport(JSON.stringify({ ...state, records: [validRecord, { score: 'bad' }] }))).toBeNull();
    expect(parseImport(JSON.stringify({ ...state, schemaVersion: SCHEMA_VERSION + 1 }))).toBeNull();
    expect(parseImport(JSON.stringify({ ...state, favorites: ['reaction', 3] }))).toBeNull();
  });
  it('does not accept inherited metric labels', () => {
    expect(sanitizeRecord({ ...validRecord, metrics: [{ key: 'x', labelKey: 'toString', value: 1 }] })?.metrics).toEqual([]);
  });
});

describe('backup write verification', () => {
  it('does not report a backup if its write fails', () => {
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === BACKUP_KEY) throw new DOMException('Quota', 'QuotaExceededError');
      return original.call(this, key, value);
    });
    expect(writeBackup(createInitialState())).toBe(false);
    expect(readBackup()).toBeNull();
  });
  it('can round-trip a valid backup', () => {
    const state = createInitialState();
    expect(writeBackup(state)).toBe(true);
    expect(readBackup()).toEqual(state);
  });
});
