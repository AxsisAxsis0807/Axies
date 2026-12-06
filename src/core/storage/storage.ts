import type { AppState } from '@/core/storage/schema';
import { createInitialState, migrateState, sanitizeState } from '@/core/storage/schema';

export const STORAGE_KEY = 'axies.state.v1';
export const BACKUP_KEY = 'axies.state.backup';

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
}

export function loadState(): LoadResult {
  const storage = getStorage();
  if (!storage) {
    return { state: createInitialState(), storageOk: false, recoveredFromBackup: false };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createInitialState(), storageOk: true, recoveredFromBackup: false };
    }
    return { state: migrateState(JSON.parse(raw)), storageOk: true, recoveredFromBackup: false };
  } catch {
    // Corrupt primary record: try the last import backup before giving up.
    const backup = readBackup();
    if (backup) {
      return { state: backup, storageOk: true, recoveredFromBackup: true };
    }
    return { state: createInitialState(), storageOk: false, recoveredFromBackup: false };
  }
}

export function persistState(state: AppState): PersistResult {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    const isQuota =
      error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, reason: isQuota ? 'quota' : 'unknown' };
  }
}

export function readBackup(): AppState | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(BACKUP_KEY);
    if (!raw) return null;
    return sanitizeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeBackup(state: AppState): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(BACKUP_KEY, JSON.stringify(state));
  } catch {
    // Backup is best effort; the validated import still proceeds.
  }
}

export function removeStoredState(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(BACKUP_KEY);
  } catch {
    // Ignore.
  }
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
export function parseImport(text: string): AppState | null {
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    const candidate = 'state' in record ? record.state : parsed;
    if (typeof candidate !== 'object' || candidate === null) return null;
    const shape = candidate as Record<string, unknown>;
    if (!Array.isArray(shape.records) || !Array.isArray(shape.favorites)) return null;
    return sanitizeState(candidate);
  } catch {
    return null;
  }
}

export function downloadExport(state: AppState): void {
  const payload = buildExport(state);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `axies-backup-${stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
