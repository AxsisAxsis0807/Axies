import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { withStorageWriteLock } from '@/core/storage/writeLock';
import type { GameSettings, ScoreRecord } from '@/core/types';
import type { AppState, Profile, Settings } from '@/core/storage/schema';
import {
  createInitialState,
  createDefaultSettings,
  MAX_RECORDS,
  sanitizeGameSettings,
} from '@/core/storage/schema';
import {
  STORAGE_KEY,
  BACKUP_KEY,
  RECOVERY_KEY,
  IMPORT_JOURNAL_KEY,
  downloadExport,
  downloadRecovery,
  getRecoveryRaw,
  replaceStateWithBackup,
  loadState,
  parseImport,
  persistState,
  readBackup,
  removeStoredState,
} from '@/core/storage/storage';

interface AppDataValue {
  state: AppState;
  settings: Settings;
  profile: Profile;
  records: ScoreRecord[];
  favorites: string[];
  storageOk: boolean;
  storagePending: boolean;
  storageBusy: boolean;
  recoveredFromBackup: boolean;
  backupAvailable: boolean;
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  setGameSettings: (gameId: string, settings: GameSettings) => void;
  saveProfile: (profile: Profile) => void;
  addRecord: (record: ScoreRecord) => void;
  toggleFavorite: (gameId: string) => boolean;
  exportData: () => void;
  importData: (text: string) => Promise<boolean>;
  restoreBackup: () => Promise<boolean>;
  recoveryAvailable: boolean;
  exportRecovery: () => boolean;
  clearAll: () => Promise<boolean>;
}

const AppDataContext = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadState());
  const [state, setState] = useState<AppState>(initial.state);
  const stateRef = useRef(state);
  const busyRef = useRef(false);
  const [storageBusy, setStorageBusy] = useState(false);
  const [storagePending, setStoragePending] = useState(false);
  const [storageOk, setStorageOk] = useState(initial.storageOk);
  const [recoveredFromBackup] = useState(initial.recoveredFromBackup);
  const [backupAvailable, setBackupAvailable] = useState(() => readBackup() !== null);
  const lastPersisted = useRef(state);
  const primaryRaw = useRef(initial.primaryRaw);
  const [recoveryAvailable, setRecoveryAvailable] = useState(() => getRecoveryRaw() !== null);

  // Update the ref synchronously so a queued destructive operation cannot erase a newer edit.
  const updateState = useCallback((update: (previous: AppState) => AppState) => {
    const next = update(stateRef.current);
    stateRef.current = next;
    setStoragePending(true);
    setState(next);
  }, []);

  useEffect(() => {
    if (lastPersisted.current === state) return;
    let current = true;
    void withStorageWriteLock(() => {
      if (!current || stateRef.current !== state) return false;
      if (primaryRaw.current === undefined) return false;
      const result = persistState(state, primaryRaw.current);
      if (result.ok && result.raw !== undefined) {
        lastPersisted.current = state;
        primaryRaw.current = result.raw;
      }
      if (result.reason === 'parse') setRecoveryAvailable(getRecoveryRaw() !== null);
      return result.ok;
    }, false).then(ok => {
      if (current && stateRef.current === state) {
        setStorageOk(ok);
        setStoragePending(false);
      }
    });
    return () => { current = false; };
  }, [state]);

  // Notify a stale tab immediately, without replacing its unsaved session data.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) return;
      if (event.key === STORAGE_KEY || event.key === null) {
        if (event.newValue !== primaryRaw.current) setStorageOk(false);
      }
      if (event.key === null || [BACKUP_KEY, RECOVERY_KEY, IMPORT_JOURNAL_KEY, STORAGE_KEY].includes(event.key)) {
        setBackupAvailable(readBackup() !== null);
        setRecoveryAvailable(getRecoveryRaw() !== null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Apply theme, motion and focus-ring preferences to the document.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved =
        state.settings.theme === 'system'
          ? media.matches
            ? 'dark'
            : 'light'
          : state.settings.theme;
      document.documentElement.dataset.theme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute('content', resolved === 'dark' ? '#0B0E15' : '#F3F5FB');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [state.settings.theme]);

  useEffect(() => {
    document.documentElement.dataset.motion = state.settings.motion;
  }, [state.settings.motion]);

  useEffect(() => {
    if (state.settings.focusRings) {
      document.documentElement.dataset.focusRings = 'always';
    } else {
      delete document.documentElement.dataset.focusRings;
    }
  }, [state.settings.focusRings]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      updatedAt: Date.now(),
    }));
  }, [updateState]);

  const resetSettings = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      settings: createDefaultSettings(),
      updatedAt: Date.now(),
    }));
  }, [updateState]);

  const setGameSettings = useCallback((gameId: string, settings: GameSettings) => {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        gameSettings: {
          ...prev.settings.gameSettings,
          [gameId]: sanitizeGameSettings({ [gameId]: settings })[gameId] ?? {},
        },
      },
      updatedAt: Date.now(),
    }));
  }, [updateState]);

  const saveProfile = useCallback((profile: Profile) => {
    updateState((prev) => ({
      ...prev,
      profile: {
        displayName: profile.displayName.trim().slice(0, 32),
        avatar: profile.avatar,
      },
      updatedAt: Date.now(),
    }));
  }, [updateState]);

  const addRecord = useCallback((record: ScoreRecord) => {
    updateState((prev) => ({
      ...prev,
      records: [...prev.records, record].slice(-MAX_RECORDS),
      updatedAt: Date.now(),
    }));
  }, [updateState]);

  const toggleFavorite = useCallback((gameId: string) => {
    let added = false;
    updateState((prev) => {
      const exists = prev.favorites.includes(gameId);
      added = !exists;
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== gameId)
          : [...prev.favorites, gameId],
        updatedAt: Date.now(),
      };
    });
    return added;
  }, [updateState]);

  const exportData = useCallback(() => {
    downloadExport(stateRef.current);
  }, []);

  const applyReplacement = useCallback((replacement: AppState, raw: string | null) => {
    primaryRaw.current = raw;
    stateRef.current = replacement;
    lastPersisted.current = replacement;
    setState(replacement);
    setStoragePending(false);
    setStorageOk(true);
    setBackupAvailable(readBackup() !== null);
    setRecoveryAvailable(getRecoveryRaw() !== null);
  }, []);

  const exclusiveAction = useCallback(async (action: (current: AppState, raw: string | null) => boolean) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setStorageBusy(true);
    const snapshot = stateRef.current;
    try {
      return await withStorageWriteLock(() => {
        if (stateRef.current !== snapshot || primaryRaw.current === undefined) return false;
        return action(snapshot, primaryRaw.current);
      }, false);
    } finally {
      busyRef.current = false;
      setStorageBusy(false);
    }
  }, []);

  const importData = useCallback(async (text: string) => {
    const next = parseImport(text);
    if (!next) return false;
    return exclusiveAction((current, raw) => {
      const replacement = { ...next, updatedAt: Date.now() };
      const result = replaceStateWithBackup(current, replacement, raw);
      if (!result.ok || result.raw === undefined) { setBackupAvailable(readBackup() !== null); return false; }
      applyReplacement(replacement, result.raw);
      return true;
    });
  }, [exclusiveAction, applyReplacement]);

  const restoreBackup = useCallback(() => exclusiveAction((current, raw) => {
    const backup = readBackup();
    if (!backup) return false;
    const replacement = { ...backup, updatedAt: Date.now() };
    const result = replaceStateWithBackup(current, replacement, raw);
    if (!result.ok || result.raw === undefined) return false;
    applyReplacement(replacement, result.raw);
    return true;
  }), [exclusiveAction, applyReplacement]);

  const clearAll = useCallback(() => exclusiveAction((_current, raw) => {
    if (!removeStoredState(raw)) {
      setStorageOk(false);
      setBackupAvailable(readBackup() !== null);
      setRecoveryAvailable(getRecoveryRaw() !== null);
      return false;
    }
    applyReplacement(createInitialState(), null);
    return true;
  }), [exclusiveAction, applyReplacement]);

  const value = useMemo<AppDataValue>(
    () => ({
      state,
      settings: state.settings,
      profile: state.profile,
      records: state.records,
      favorites: state.favorites,
      storageOk,
      storagePending,
      storageBusy,
      recoveredFromBackup,
      backupAvailable,
      updateSettings,
      resetSettings,
      setGameSettings,
      saveProfile,
      addRecord,
      toggleFavorite,
      exportData,
      importData,
      restoreBackup,
      recoveryAvailable,
      exportRecovery: downloadRecovery,
      clearAll,
    }),
    [
      state,
      storageOk,
      storagePending,
      storageBusy,
      recoveredFromBackup,
      backupAvailable,
      updateSettings,
      resetSettings,
      setGameSettings,
      saveProfile,
      addRecord,
      toggleFavorite,
      exportData,
      importData,
      restoreBackup,
      recoveryAvailable,
      clearAll,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider');
  return value;
}
