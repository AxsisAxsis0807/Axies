import type { ScoreRecord } from '@/core/types';
import type { AppState } from '@/core/storage/schema';
import { createInitialState, sanitizeState, SCHEMA_VERSION, MAX_RECORDS, sanitizeRecord } from '@/core/storage/schema';

export const STORAGE_KEY = 'axies.state.v1';
export const BACKUP_KEY = 'axies.state.backup';
export const RECOVERY_KEY = 'axies.state.recovery.raw';
export const IMPORT_JOURNAL_KEY = 'axies.state.import.pending';
export const JOURNAL_ARCHIVE_KEY = 'axies.state.import.recovery.raw';

export type StorageFailure = 'unavailable' | 'quota' | 'parse' | 'conflict' | 'unknown';

export interface PersistResult {
  ok: boolean;
  reason?: StorageFailure;
  raw?: string;
}

export function getStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__axies_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

export function isStorageAvailable(): boolean {
  return getStorage() !== null;
}

export interface LoadResult {
  state: AppState;
  storageOk: boolean;
  recoveredFromBackup: boolean;
  recoveryRequired: boolean;
  primaryRaw?: string | null;
}

/** Read access does not depend on a successful write probe (e.g. full quota). */
function readStorage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; }
  catch { return null; }
}

export function loadState(): LoadResult {
  const storage = readStorage();
  const empty = createInitialState();
  if (!storage) return { state: empty, storageOk: false, recoveredFromBackup: false, recoveryRequired: false };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const journalBlocked = blockedJournalRaw(storage, raw) !== null;
    if (raw === null) return { state: empty, storageOk: !journalBlocked && isStorageAvailable(), recoveredFromBackup: false, recoveryRequired: journalBlocked, primaryRaw: raw };
    const valid = parseImport(raw);
    if (valid) return { state: valid, storageOk: !journalBlocked && isStorageAvailable(), recoveredFromBackup: false, recoveryRequired: journalBlocked, primaryRaw: raw };
    const backup = readBackup();
    if (backup) return { state: backup, storageOk: false, recoveredFromBackup: true, recoveryRequired: true, primaryRaw: raw };
    // Keep the original bytes untouched, even for future schema versions.
    return { state: empty, storageOk: false, recoveredFromBackup: false, recoveryRequired: true, primaryRaw: raw };
  } catch {
    return { state: empty, storageOk: false, recoveredFromBackup: false, recoveryRequired: true };
  }
}

/** Automatic writes never overwrite a primary file that could not be read losslessly. */
export function persistState(state: AppState, expectedRaw?: string | null): PersistResult {
  const storage = readStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (expectedRaw !== undefined && raw !== expectedRaw) return { ok: false, reason: 'conflict' };
    if (!settleImportJournal(storage, raw)) return { ok: false, reason: 'conflict' };
    if (raw !== null && !parseImport(raw)) return { ok: false, reason: 'parse' };
    const serialized = JSON.stringify(state);
    if (!parseImport(serialized)) return { ok: false, reason: 'parse' };
    storage.setItem(STORAGE_KEY, serialized);
    return storage.getItem(STORAGE_KEY) === serialized ? { ok: true, raw: serialized } : { ok: false, reason: 'conflict' };
  } catch (error) {
    const isQuota = error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, reason: isQuota ? 'quota' : 'unknown' };
  }
}

export type RunSaveStatus = 'saved' | 'limit' | 'failed';

export type RunSaveResult =
  | { status: 'saved'; state: AppState; raw: string }
  | { status: 'limit' | 'failed' };

/** Never evict existing records to make room for a new run. */
export function saveRunRecord(state: AppState, record: ScoreRecord, expectedRaw: string | null | undefined): RunSaveResult {
  if (state.records.length >= MAX_RECORDS) return { status: 'limit' };
  if (expectedRaw === undefined) return { status: 'failed' };
  const next = { ...state, records: [...state.records, record], updatedAt: Date.now() };
  const result = persistState(next, expectedRaw);
  if (!result.ok || result.raw === undefined) return { status: 'failed' };
  return { status: 'saved', state: next, raw: result.raw };
}

/** Explicit recovery archives exact original bytes; never replace a different archive. */
export function replacePrimaryAfterRecovery(state: AppState, expectedRaw?: string | null): PersistResult {
  const storage = readStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (expectedRaw !== undefined && raw !== expectedRaw) return { ok: false, reason: 'conflict' };
    if (!settleImportJournal(storage, raw)) return { ok: false, reason: 'conflict' };
    if (raw === null || parseImport(raw)) return persistState(state, raw);
    const archive = storage.getItem(RECOVERY_KEY);
    if (archive !== null && archive !== raw) return { ok: false, reason: 'parse' };
    const serialized = JSON.stringify(state);
    if (!parseImport(serialized)) return { ok: false, reason: 'parse' };
    if (archive === null) storage.setItem(RECOVERY_KEY, raw);
    if (storage.getItem(RECOVERY_KEY) !== raw) return { ok: false, reason: 'parse' };
    storage.setItem(STORAGE_KEY, serialized);
    return storage.getItem(STORAGE_KEY) === serialized ? { ok: true, raw: serialized } : { ok: false, reason: 'conflict' };
  } catch { return { ok: false, reason: 'unknown' }; }
}

export function getRecoveryRaw(): string | null {
  const storage = readStorage();
  try {
    const primary = storage?.getItem(STORAGE_KEY) ?? null;
    return primary !== null && !parseImport(primary) ? primary : storage?.getItem(RECOVERY_KEY) ?? null;
  } catch { return null; }
}


interface ImportJournal {
  before: string | null;
  after: string;
  backup: string;
}

function readImportJournal(storage: Storage): ImportJournal | null {
  const raw = storage.getItem(IMPORT_JOURNAL_KEY);
  if (raw === null) return null;
  const value = JSON.parse(raw) as Partial<ImportJournal>;
  if ((value.before !== null && typeof value.before !== 'string') ||
      typeof value.after !== 'string' || typeof value.backup !== 'string' ||
      !parseImport(value.after) || !parseImport(value.backup)) {
    throw new Error('Invalid import journal');
  }
  return value as ImportJournal;
}

/** Read-only detection; a journal that cannot be reconciled must block writes. */
function blockedJournalRaw(storage: Storage, primary: string | null): string | null {
  const raw = storage.getItem(IMPORT_JOURNAL_KEY);
  if (raw === null) return null;
  try {
    const pending = readImportJournal(storage);
    return pending && (primary === pending.before || primary === pending.after) ? null : raw;
  } catch { return raw; }
}

export function getBlockedJournalRaw(): string | null {
  const storage = readStorage();
  if (!storage) return null;
  try { return blockedJournalRaw(storage, storage.getItem(STORAGE_KEY)); }
  catch { return null; }
}

export function getJournalRecoveryRaw(): string | null {
  const storage = readStorage();
  if (!storage) return null;
  try { return blockedJournalRaw(storage, storage.getItem(STORAGE_KEY)) ?? storage.getItem(JOURNAL_ARCHIVE_KEY); }
  catch { return null; }
}

/** Explicit recovery: archive exact bytes before clearing only the blocked journal.
 * Never overwrite an existing different archive, primary or backup.
 * Expected values detect stale dialogs; localStorage is not a cross-tab atomic lock.
 */
export function archiveBlockedJournal(expectedPrimary: string | null, expectedJournal: string): boolean {
  const storage = readStorage();
  if (!storage) return false;
  try {
    if (storage.getItem(STORAGE_KEY) !== expectedPrimary || blockedJournalRaw(storage, expectedPrimary) !== expectedJournal) return false;
    const archive = storage.getItem(JOURNAL_ARCHIVE_KEY);
    if (archive !== null && archive !== expectedJournal) return false;
    if (archive === null) storage.setItem(JOURNAL_ARCHIVE_KEY, expectedJournal);
    if (storage.getItem(JOURNAL_ARCHIVE_KEY) !== expectedJournal ||
        storage.getItem(STORAGE_KEY) !== expectedPrimary ||
        storage.getItem(IMPORT_JOURNAL_KEY) !== expectedJournal) return false;
    storage.removeItem(IMPORT_JOURNAL_KEY);
    return storage.getItem(IMPORT_JOURNAL_KEY) === null &&
      storage.getItem(JOURNAL_ARCHIVE_KEY) === expectedJournal;
  } catch { return false; }
}

/** The old backup stays untouched until the new primary is verifiably committed. */
function settleImportJournal(storage: Storage, primary: string | null): boolean {
  try {
    const pending = readImportJournal(storage);
    if (!pending) return true;
    if (primary === pending.after) {
      storage.setItem(BACKUP_KEY, pending.backup);
      if (storage.getItem(BACKUP_KEY) !== pending.backup) return false;
    } else if (primary !== pending.before) {
      return false;
    }
    storage.removeItem(IMPORT_JOURNAL_KEY);
    return storage.getItem(IMPORT_JOURNAL_KEY) === null;
  } catch { return false; }
}

/** Stage both intended primary and session backup; survive a failure between localStorage writes. */
export function replaceStateWithBackup(current: AppState, next: AppState, expectedRaw: string | null): PersistResult {
  const storage = readStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    const before = storage.getItem(STORAGE_KEY);
    if (before !== expectedRaw || !settleImportJournal(storage, before)) return { ok: false, reason: 'conflict' };
    const after = JSON.stringify(next);
    const backup = JSON.stringify(current);
    if (!parseImport(after) || !parseImport(backup)) return { ok: false, reason: 'parse' };
    if (before !== null && !parseImport(before)) {
      const archive = storage.getItem(RECOVERY_KEY);
      if (archive !== null && archive !== before) return { ok: false, reason: 'parse' };
      if (archive === null) storage.setItem(RECOVERY_KEY, before);
      if (storage.getItem(RECOVERY_KEY) !== before) return { ok: false, reason: 'parse' };
    }
    const journal = JSON.stringify({ before, after, backup });
    storage.setItem(IMPORT_JOURNAL_KEY, journal);
    if (storage.getItem(IMPORT_JOURNAL_KEY) !== journal || storage.getItem(STORAGE_KEY) !== before) return { ok: false, reason: 'conflict' };
    try { storage.setItem(STORAGE_KEY, after); }
    catch {
      // Do not discard the earlier backup if writing primary failed.
      if (storage.getItem(STORAGE_KEY) === before) settleImportJournal(storage, before);
      return { ok: false, reason: 'quota' };
    }
    if (storage.getItem(STORAGE_KEY) !== after) return { ok: false, reason: 'conflict' };
    // Even if promotion fails, the durable journal remains the authoritative backup.
    settleImportJournal(storage, after);
    return { ok: true, raw: after };
  } catch { return { ok: false, reason: 'unknown' }; }
}

export function readBackup(): AppState | null {
  const storage = readStorage();
  if (!storage) return null;
  try {
    // An unreadable transaction journal must still block writes, but must not
    // hide a separately valid backup from read-only recovery and export.
    try {
      const pending = readImportJournal(storage);
      if (pending && storage.getItem(STORAGE_KEY) === pending.after) return parseImport(pending.backup);
    } catch { /* Keep the journal untouched; fall back to the existing backup. */ }
    const raw = storage.getItem(BACKUP_KEY);
    if (!raw) return null;
    return parseImport(raw);
  } catch {
    return null;
  }
}

export function writeBackup(state: AppState): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    const serialized = JSON.stringify(state);
    storage.setItem(BACKUP_KEY, serialized);
    return storage.getItem(BACKUP_KEY) === serialized;
  } catch {
    return false;
  }
}

export function removeStoredState(expectedRaw?: string | null): boolean {
  const storage = readStorage();
  if (!storage) return false;
  try {
    if (expectedRaw !== undefined && storage.getItem(STORAGE_KEY) !== expectedRaw) return false;
    // Explicit user deletion only. Remove primary last, so a failed auxiliary deletion cannot discard it.
    storage.removeItem(BACKUP_KEY);
    storage.removeItem(RECOVERY_KEY);
    storage.removeItem(IMPORT_JOURNAL_KEY);
    storage.removeItem(JOURNAL_ARCHIVE_KEY);
    if (storage.getItem(JOURNAL_ARCHIVE_KEY) !== null || storage.getItem(BACKUP_KEY) !== null || storage.getItem(RECOVERY_KEY) !== null || storage.getItem(IMPORT_JOURNAL_KEY) !== null) return false;
    storage.removeItem(STORAGE_KEY);
    return storage.getItem(STORAGE_KEY) === null;
  } catch { return false; }
}

export interface ExportPayload {
  app: 'AXIES';
  schemaVersion: number;
  exportedAt: string;
  state: AppState;
}

export function buildExport(state: AppState): ExportPayload {
  return {
    app: 'AXIES',
    schemaVersion: state.schemaVersion,
    exportedAt: new Date().toISOString(),
    state,
  };
}

/** Parses and fully validates an imported file. Returns null when anything is invalid. */
export const MAX_IMPORT_BYTES = 8 * 1024 * 1024;

export function parseImport(text: string): AppState | null {
  if (text.length > MAX_IMPORT_BYTES) return null;
  // Blob computes UTF-8 bytes in browsers and the test environment.
  if (new Blob([text]).size > MAX_IMPORT_BYTES) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if ('state' in record && (record.app !== 'AXIES' || record.schemaVersion !== SCHEMA_VERSION)) return null;
    const candidate = 'state' in record ? record.state : parsed;
    if (typeof candidate !== 'object' || candidate === null) return null;
    const shape = candidate as Record<string, unknown>;
    if (!Array.isArray(shape.records) || !Array.isArray(shape.favorites)) return null;
    if (shape.schemaVersion !== SCHEMA_VERSION || shape.records.length > MAX_RECORDS) return null;
    if (shape.records.some((item) => !sanitizeRecord(item))) return null;
    if (new Set(shape.records.map((item) => (item as { id: string }).id)).size !== shape.records.length) return null;
    const clean = sanitizeState(candidate);
    // Compare JSON values independent of object key order; do not silently drop or rewrite imported data.
    const canonical = (value: unknown, depth = 0): string => {
      if (depth > 12) throw new Error('Import nesting limit');
      if (Array.isArray(value)) return '[' + value.map(item => canonical(item, depth + 1)).join(',') + ']';
      if (value !== null && typeof value === 'object') return '{' + Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => JSON.stringify(key) + ':' + canonical(item, depth + 1)).join(',') + '}';
      return JSON.stringify(value) ?? 'null';
    };
    // Record ordering is normalized, but every record and all other fields must survive intact.
    const sorted = [...shape.records].sort((a, b) => (a as { playedAt: number }).playedAt - (b as { playedAt: number }).playedAt);
    if (canonical({ ...shape, records: sorted }) !== canonical(clean)) return null;
    return clean;
  } catch {
    return null;
  }
}

export function downloadExport(state: AppState): boolean {
  try { downloadText(JSON.stringify(buildExport(state), null, 2), 'axies-backup'); return true; }
  catch { return false; }
}

export function downloadJournalRecovery(): boolean {
  const raw = getJournalRecoveryRaw();
  if (raw === null) return false;
  try { downloadText(raw, 'axies-journal-original'); return true; }
  catch { return false; }
}

/** A standalone, importable backup containing exactly one run, not the full profile. */
export function downloadRunExport(record: ScoreRecord): boolean {
  try {
    const payload = JSON.stringify(buildExport({ ...createInitialState(), records: [record] }), null, 2);
    if (!parseImport(payload)) return false;
    downloadText(payload, 'axies-single-run');
    return true;
  } catch { return false; }
}

export function downloadRecovery(): boolean {
  const raw = getRecoveryRaw();
  if (raw === null) return false;
  try { downloadText(raw, 'axies-recovery-original'); return true; }
  catch { return false; }
}

function downloadText(text: string, prefix: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `${prefix}-${stamp}.json`;
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
