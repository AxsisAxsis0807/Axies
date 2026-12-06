import type { AppState } from '@/core/storage/schema';
import { createInitialState, sanitizeState, SCHEMA_VERSION, MAX_RECORDS, sanitizeRecord } from '@/core/storage/schema';

export const STORAGE_KEY = 'axies.state.v1';
export const BACKUP_KEY = 'axies.state.backup';
export const RECOVERY_KEY = 'axies.state.recovery.raw';

export type StorageFailure = 'unavailable' | 'quota' | 'parse' | 'unknown';

export interface PersistResult {
  ok: boolean;
  reason?: StorageFailure;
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
    if (raw === null) return { state: empty, storageOk: isStorageAvailable(), recoveredFromBackup: false, recoveryRequired: false };
    const valid = parseImport(raw);
    if (valid) return { state: valid, storageOk: isStorageAvailable(), recoveredFromBackup: false, recoveryRequired: false };
    const backup = readBackup();
    if (backup) return { state: backup, storageOk: false, recoveredFromBackup: true, recoveryRequired: true };
    // Keep the original bytes untouched, even for future schema versions.
    return { state: empty, storageOk: false, recoveredFromBackup: false, recoveryRequired: true };
  } catch {
    return { state: empty, storageOk: false, recoveredFromBackup: false, recoveryRequired: true };
  }
}

/** Automatic writes never overwrite a primary file that could not be read losslessly. */
export function persistState(state: AppState): PersistResult {
  const storage = readStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw !== null && !parseImport(raw)) return { ok: false, reason: 'parse' };
    const serialized = JSON.stringify(state);
    if (!parseImport(serialized)) return { ok: false, reason: 'parse' };
    storage.setItem(STORAGE_KEY, serialized);
    return { ok: storage.getItem(STORAGE_KEY) === serialized };
  } catch (error) {
    const isQuota = error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, reason: isQuota ? 'quota' : 'unknown' };
  }
}

/** Explicit recovery archives exact original bytes; never replace a different archive. */
export function replacePrimaryAfterRecovery(state: AppState): PersistResult {
  const storage = readStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null || parseImport(raw)) return persistState(state);
    const archive = storage.getItem(RECOVERY_KEY);
    if (archive !== null && archive !== raw) return { ok: false, reason: 'parse' };
    const serialized = JSON.stringify(state);
    if (!parseImport(serialized)) return { ok: false, reason: 'parse' };
    if (archive === null) storage.setItem(RECOVERY_KEY, raw);
    if (storage.getItem(RECOVERY_KEY) !== raw) return { ok: false, reason: 'parse' };
    storage.setItem(STORAGE_KEY, serialized);
    return { ok: storage.getItem(STORAGE_KEY) === serialized };
  } catch { return { ok: false, reason: 'unknown' }; }
}

export function getRecoveryRaw(): string | null {
  const storage = readStorage();
  try {
    const primary = storage?.getItem(STORAGE_KEY) ?? null;
    return primary !== null && !parseImport(primary) ? primary : storage?.getItem(RECOVERY_KEY) ?? null;
  } catch { return null; }
}

export function readBackup(): AppState | null {
  const storage = readStorage();
  if (!storage) return null;
  try {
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

export function removeStoredState(): boolean {
  const storage = readStorage();
  if (!storage) return false;
  try {
    // Explicit user deletion only. Remove primary last, so a failed auxiliary deletion cannot discard it.
    storage.removeItem(BACKUP_KEY);
    storage.removeItem(RECOVERY_KEY);
    if (storage.getItem(BACKUP_KEY) !== null || storage.getItem(RECOVERY_KEY) !== null) return false;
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
    const canonical = (value: unknown): string => {
      if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
      if (value !== null && typeof value === 'object') return '{' + Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => JSON.stringify(key) + ':' + canonical(item)).join(',') + '}';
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

export function downloadExport(state: AppState): void {
  downloadText(JSON.stringify(buildExport(state), null, 2), 'axies-backup');
}

export function downloadRecovery(): boolean {
  const raw = getRecoveryRaw();
  if (raw === null) return false;
  downloadText(raw, 'axies-recovery-original');
  return true;
}

function downloadText(text: string, prefix: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `${prefix}-${stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
