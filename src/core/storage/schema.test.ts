import { describe, expect, it, vi } from 'vitest';
import { LANGUAGE_PREFERENCES } from '@/core/i18n/localeConfig';
import {
  SCHEMA_VERSION,
  MAX_RECORDS,
  createInitialState,
  sanitizeRecord,
  sanitizeSettings,
  sanitizeState,
} from '@/core/storage/schema';
import { buildExport, parseImport, writeBackup, BACKUP_KEY, readBackup, STORAGE_KEY, RECOVERY_KEY, loadState, persistState, replacePrimaryAfterRecovery, removeStoredState, getRecoveryRaw, replaceStateWithBackup, IMPORT_JOURNAL_KEY, JOURNAL_ARCHIVE_KEY, getBlockedJournalRaw, getJournalRecoveryRaw, archiveBlockedJournal, saveRunRecord } from '@/core/storage/storage';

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

describe('lossless primary recovery', () => {
  for (const raw of ['{broken', '{"schemaVersion":999,"records":[],"favorites":[]}', '{"schemaVersion":1,"records":[null],"favorites":[]}']) {
    it('does not silently overwrite invalid or newer primary data: ' + raw, () => {
      localStorage.setItem(STORAGE_KEY, raw);
      expect(loadState()).toMatchObject({ storageOk: false, recoveryRequired: true });
      expect(persistState(createInitialState()).ok).toBe(false);
      expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
      expect(getRecoveryRaw()).toBe(raw);
    });
  }
  it('loads a valid backup without overwriting a broken primary', () => {
    const backup = createInitialState();
    expect(writeBackup(backup)).toBe(true);
    localStorage.setItem(STORAGE_KEY, '{broken');
    expect(loadState()).toMatchObject({ state: backup, recoveredFromBackup: true, storageOk: false });
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken');
    expect(replacePrimaryAfterRecovery(backup).ok).toBe(true);
    expect(localStorage.getItem(RECOVERY_KEY)).toBe('{broken');
    expect(loadState().state).toEqual(backup);
  });
  it('refuses recovery if the original cannot be archived', () => {
    localStorage.setItem(STORAGE_KEY, '{broken');
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === RECOVERY_KEY) throw new DOMException('Quota', 'QuotaExceededError');
      return original.call(this, key, value);
    });
    expect(replacePrimaryAfterRecovery(createInitialState()).ok).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken');
  });
  it('refuses to replace an unrelated recovery archive', () => {
    localStorage.setItem(STORAGE_KEY, '{broken');
    localStorage.setItem(RECOVERY_KEY, 'previous original');
    expect(replacePrimaryAfterRecovery(createInitialState()).ok).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken');
    expect(localStorage.getItem(RECOVERY_KEY)).toBe('previous original');
  });
  it('reports failed deletion without deleting the primary first', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(createInitialState()));
    const raw = localStorage.getItem(STORAGE_KEY);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw Error('blocked'); });
    expect(removeStoredState()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });
  it('rejects duplicate record IDs and incorrect export envelopes', () => {
    const state = createInitialState();
    expect(parseImport(JSON.stringify({ ...state, records: [validRecord, validRecord] }))).toBeNull();
    expect(parseImport(JSON.stringify({ ...buildExport(state), app: 'other' }))).toBeNull();
  });
});

describe('storage transaction safety', () => {
  it('refuses to overwrite or delete a newer state from another tab', () => {
    const first = createInitialState(100);
    expect(persistState(first, null).ok).toBe(true);
    const seen = loadState().primaryRaw!;
    const newer = { ...first, updatedAt: 200, favorites: ['reaction'] };
    expect(persistState(newer, seen).ok).toBe(true);
    expect(persistState(first, seen)).toMatchObject({ ok: false, reason: 'conflict' });
    expect(removeStoredState(seen)).toBe(false);
    expect(replaceStateWithBackup(first, first, seen).ok).toBe(false);
    expect(loadState().state).toEqual(newer);
  });
  it('keeps the old backup when primary replacement fails', () => {
    const current = createInitialState(200);
    const previous = createInitialState(100);
    const next = createInitialState(300);
    expect(persistState(current).ok).toBe(true);
    expect(writeBackup(previous)).toBe(true);
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === STORAGE_KEY) throw new DOMException('Quota', 'QuotaExceededError');
      return original.call(this, key, value);
    });
    expect(replaceStateWithBackup(current, next, JSON.stringify(current)).ok).toBe(false);
    expect(readBackup()).toEqual(previous);
    expect(loadState().state).toEqual(current);
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).toBeNull();
  });
  it('uses the durable pending backup after promotion failure, then finalizes it', () => {
    const current = createInitialState(200);
    const previous = createInitialState(100);
    const next = createInitialState(300);
    expect(persistState(current).ok).toBe(true);
    expect(writeBackup(previous)).toBe(true);
    const original = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === BACKUP_KEY) throw new DOMException('Quota', 'QuotaExceededError');
      return original.call(this, key, value);
    });
    expect(replaceStateWithBackup(current, next, JSON.stringify(current)).ok).toBe(true);
    expect(localStorage.getItem(BACKUP_KEY)).toBe(JSON.stringify(previous));
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).not.toBeNull();
    expect(readBackup()).toEqual(current);
    expect(loadState().state).toEqual(next);
    expect(persistState(current, JSON.stringify(next)).ok).toBe(false);
    spy.mockRestore();
    expect(persistState({ ...next, updatedAt: 400 }, JSON.stringify(next)).ok).toBe(true);
    expect(readBackup()).toEqual(current);
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).toBeNull();
  });
});


describe('independent backup readability', () => {
  it('can read a valid backup despite a malformed import journal without allowing writes', () => {
    const backup = createInitialState(100);
    const primary = '{broken primary';
    const journal = '{broken journal';
    expect(writeBackup(backup)).toBe(true);
    localStorage.setItem(STORAGE_KEY, primary);
    localStorage.setItem(IMPORT_JOURNAL_KEY, journal);
    expect(readBackup()).toEqual(backup);
    expect(loadState()).toMatchObject({ state: backup, recoveredFromBackup: true, recoveryRequired: true });
    expect(persistState(backup, primary).ok).toBe(false);
    expect(replaceStateWithBackup(backup, backup, primary).ok).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(primary);
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).toBe(journal);
    expect(localStorage.getItem(BACKUP_KEY)).toBe(JSON.stringify(backup));
  });
});

describe('non-destructive run capacity', () => {
  it('saves the last available slot and never evicts an existing record', () => {
    const state = createInitialState(100);
    const record = sanitizeRecord(validRecord)!;
    state.records = Array.from({ length: MAX_RECORDS - 1 }, (_, index) => ({ ...record, id: 'existing-' + index }));
    expect(persistState(state, null).ok).toBe(true);
    const final = saveRunRecord(state, { ...record, id: 'last-slot' }, localStorage.getItem(STORAGE_KEY));
    expect(final.status).toBe('saved');
    if (final.status !== 'saved') throw Error('last slot not saved');
    expect(final.state.records).toHaveLength(MAX_RECORDS);
    expect(saveRunRecord(final.state, { ...record, id: 'overflow' }, final.raw)).toEqual({ status: 'limit' });
    expect(localStorage.getItem(STORAGE_KEY)).toBe(final.raw);
    expect(loadState().state.records[0]?.id).toBe('existing-0');
    expect(loadState().state.records.at(-1)?.id).toBe('last-slot');
  });
  it('does not report a successful run save after a conflicting write', () => {
    const state = createInitialState(100);
    expect(persistState(state, null).ok).toBe(true);
    const raw = localStorage.getItem(STORAGE_KEY);
    const newer = { ...state, updatedAt: 200 };
    expect(persistState(newer, raw).ok).toBe(true);
    expect(saveRunRecord(state, sanitizeRecord(validRecord)!, raw)).toEqual({ status: 'failed' });
    expect(loadState().state).toEqual(newer);
  });
});

describe('explicit blocked journal recovery', () => {
  it('reports a valid primary as read-only and preserves original journal bytes before unblocking', () => {
    const state = createInitialState(100);
    const primary = JSON.stringify(state);
    const backup = JSON.stringify(createInitialState(50));
    const journal = '{broken journal';
    localStorage.setItem(STORAGE_KEY, primary);
    localStorage.setItem(BACKUP_KEY, backup);
    localStorage.setItem(IMPORT_JOURNAL_KEY, journal);
    expect(loadState()).toMatchObject({ state, storageOk: false, recoveryRequired: true });
    expect(getBlockedJournalRaw()).toBe(journal);
    expect(persistState(state, primary).ok).toBe(false);
    expect(archiveBlockedJournal(primary, journal)).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(primary);
    expect(localStorage.getItem(BACKUP_KEY)).toBe(backup);
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).toBeNull();
    expect(getJournalRecoveryRaw()).toBe(journal);
    expect(persistState({ ...state, updatedAt: 200 }, primary).ok).toBe(true);
  });
  it('refuses stale dialog or a different archive without discarding anything', () => {
    localStorage.setItem(IMPORT_JOURNAL_KEY, '{broken');
    expect(archiveBlockedJournal(null, '{old')).toBe(false);
    localStorage.setItem(JOURNAL_ARCHIVE_KEY, 'earlier recovery');
    expect(archiveBlockedJournal(null, '{broken')).toBe(false);
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).toBe('{broken');
    expect(localStorage.getItem(JOURNAL_ARCHIVE_KEY)).toBe('earlier recovery');
  });
  it('refuses to clear the pending journal if archiving fails', () => {
    localStorage.setItem(IMPORT_JOURNAL_KEY, '{broken');
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === JOURNAL_ARCHIVE_KEY) throw new DOMException('Quota', 'QuotaExceededError');
      return original.call(this, key, value);
    });
    expect(archiveBlockedJournal(null, '{broken')).toBe(false);
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).toBe('{broken');
  });
});

describe('bounded hostile input parsing', () => {
  it('rejects UTF-8 input beyond the import byte ceiling without altering primary', () => {
    const primary = JSON.stringify(createInitialState(100));
    localStorage.setItem(STORAGE_KEY, primary);
    expect(parseImport('あ'.repeat(3 * 1024 * 1024))).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(primary);
  });
  it('rejects excessive nesting without dropping the unknown fields silently', () => {
    const valid = JSON.stringify(createInitialState(100));
    const nested = valid.slice(0, -1) + ',"extra":' + '['.repeat(1000) + '0' + ']'.repeat(1000) + '}';
    expect(parseImport(nested)).toBeNull();
    expect(parseImport(valid)).toEqual(createInitialState(100));
  });
});
