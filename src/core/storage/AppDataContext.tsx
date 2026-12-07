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
import type { GameSettings, ScoreRecord } from '@/core/types';
import { withStorageWriteLock } from '@/core/storage/writeLock';
import type { AppState, Profile, Settings } from '@/core/storage/schema';
import {
  createInitialState,
  createDefaultSettings,
  sanitizeGameSettings,
} from '@/core/storage/schema';
import {
  downloadExport,
  downloadRecovery,
  downloadJournalRecovery,
  getBlockedJournalRaw,
  getJournalRecoveryRaw,
  archiveBlockedJournal,
  getRecoveryRaw,
  replaceStateWithBackup,
  loadState,
  parseImport,
  persistState,
  saveRunRecord,
  type RunSaveStatus,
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
  recoveredFromBackup: boolean;
  backupAvailable: boolean;
  updateSettings: (patch: Partial<Settings>) => void;
  setLanguage: (language: Settings['language']) => Promise<boolean>;
  resetSettings: () => Promise<boolean>;
  setGameSettings: (gameId: string, settings: GameSettings) => void;
  saveProfile: (profile: Profile) => Promise<boolean>;
  addRecord: (record: ScoreRecord) => Promise<RunSaveStatus>;
  toggleFavorite: (gameId: string) => Promise<'added' | 'removed' | 'failed'>;
  exportData: () => boolean;
  blockedJournal: string | null;
  journalRecoveryAvailable: boolean;
  exportJournalRecovery: () => boolean;
  recoverJournal: (expectedJournal: string) => Promise<boolean>;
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
  const currentState = useRef(initial.state);
  // Update the in-memory snapshot synchronously so queued writes cannot use stale React closures.
  const applyState = useCallback((next: AppState | ((previous: AppState) => AppState)) => {
    const value = typeof next === 'function' ? next(currentState.current) : next;
    currentState.current = value;
    setState(value);
  }, []);
  const [storageOk, setStorageOk] = useState(initial.storageOk);
  const [recoveredFromBackup] = useState(initial.recoveredFromBackup);
  const [backupAvailable, setBackupAvailable] = useState(() => readBackup() !== null);
  const lastPersisted = useRef(state);
  const primaryRaw = useRef(initial.primaryRaw);
  const [recoveryAvailable, setRecoveryAvailable] = useState(() => getRecoveryRaw() !== null);
  const [blockedJournal, setBlockedJournal] = useState(getBlockedJournalRaw);
  const [journalRecoveryAvailable, setJournalRecoveryAvailable] = useState(() => getJournalRecoveryRaw() !== null);
  const refreshJournal = useCallback(() => {
    setBlockedJournal(getBlockedJournalRaw());
    setJournalRecoveryAvailable(getJournalRecoveryRaw() !== null);
  }, []);

  // Persist optimistic settings only if this snapshot is still current when the lock is granted.
  useEffect(() => {
    if (lastPersisted.current === state) return;
    let active = true;
    void withStorageWriteLock(() => {
      if (!active || currentState.current !== state || lastPersisted.current === state) return true;
      if (primaryRaw.current === undefined) return false;
      const result = persistState(state, primaryRaw.current);
      if (result.ok && result.raw !== undefined) {
        lastPersisted.current = state;
        primaryRaw.current = result.raw;
      }
      if (result.reason === 'parse') setRecoveryAvailable(getRecoveryRaw() !== null);
      return result.ok;
    }, false).then(ok => {
      if (!active || currentState.current !== state) return;
      setStorageOk(ok);
      refreshJournal();
    });
    return () => { active = false; };
  }, [state, refreshJournal]);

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
    applyState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      updatedAt: Date.now(),
    }));
  }, [applyState]);

  // Explicit actions that display a success notice must commit before changing the UI.
  const commitMutation = useCallback(<T,>(mutate: (previous: AppState) => { next: AppState; value: T }, failure: T): Promise<T> =>
    withStorageWriteLock<T>(() => {
      if (primaryRaw.current === undefined) return failure;
      const { next, value } = mutate(currentState.current);
      const result = persistState(next, primaryRaw.current);
      if (!result.ok || result.raw === undefined) {
        if (result.reason === 'parse') setRecoveryAvailable(getRecoveryRaw() !== null);
        return failure;
      }
      primaryRaw.current = result.raw;
      lastPersisted.current = next;
      applyState(next);
      return value;
    }, failure).then(result => {
      setStorageOk(result !== failure);
      refreshJournal();
      return result;
    }), [applyState, refreshJournal]);

  // Do not publish a new language as active while its durable write is pending.
  // On a failed write, preserve session-only language switching and its storage warning.
  const setLanguage = useCallback(async (language: Settings['language']) => {
    const previousLanguage = currentState.current.settings.language;
    const saved = await commitMutation(previous => ({
      next: { ...previous, settings: { ...previous.settings, language }, updatedAt: Date.now() },
      value: true,
    }), false);
    if (!saved && currentState.current.settings.language === previousLanguage) {
      updateSettings({ language });
    }
    return saved;
  }, [commitMutation, updateSettings]);

  const resetSettings = useCallback(() => commitMutation(previous => ({
    next: { ...previous, settings: createDefaultSettings(), updatedAt: Date.now() },
    value: true,
  }), false), [commitMutation]);

  const setGameSettings = useCallback((gameId: string, settings: GameSettings) => {
    applyState((prev) => ({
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
  }, [applyState]);

  const saveProfile = useCallback((profile: Profile) => withStorageWriteLock<boolean>(() => {
    if (primaryRaw.current === undefined) {
      setStorageOk(false);
      return false;
    }
    const next: AppState = {
      ...currentState.current,
      profile: {
        displayName: profile.displayName.trim().slice(0, 32),
        avatar: profile.avatar,
      },
      updatedAt: Date.now(),
    };
    const result = persistState(next, primaryRaw.current);
    if (!result.ok || result.raw === undefined) {
      setStorageOk(false);
      if (result.reason === 'parse') setRecoveryAvailable(getRecoveryRaw() !== null);
      refreshJournal();
      return false;
    }
    primaryRaw.current = result.raw;
    lastPersisted.current = next;
    setStorageOk(true);
    applyState(next);
    return true;
  }, false).then(result => {
    if (!result) { setStorageOk(false); refreshJournal(); }
    return result;
  }), [applyState, refreshJournal]);

  const addRecord = useCallback((record: ScoreRecord) => withStorageWriteLock<RunSaveStatus>(() => {
    const result = saveRunRecord(currentState.current, record, primaryRaw.current);
    if (result.status === 'saved') {
      primaryRaw.current = result.raw;
      lastPersisted.current = result.state;
      applyState(result.state);
      setStorageOk(true);
    } else if (result.status === 'failed') {
      setStorageOk(false);
      setRecoveryAvailable(getRecoveryRaw() !== null);
      refreshJournal();
    }
    return result.status;
  }, 'failed' as RunSaveStatus).then(result => {
    if (result === 'failed') { setStorageOk(false); refreshJournal(); }
    return result;
  }), [applyState, refreshJournal]);

  const toggleFavorite = useCallback((gameId: string) =>
    commitMutation<'added' | 'removed' | 'failed'>(previous => {
      const exists = previous.favorites.includes(gameId);
      return {
        next: {
          ...previous,
          favorites: exists
            ? previous.favorites.filter(id => id !== gameId)
            : [...previous.favorites, gameId],
          updatedAt: Date.now(),
        },
        value: exists ? 'removed' : 'added',
      };
    }, 'failed'), [commitMutation]);

  const exportData = useCallback(() => downloadExport(state), [state]);

  const recoverJournal = useCallback((expectedJournal: string) => withStorageWriteLock<boolean>(() => {
    if (primaryRaw.current === undefined || !archiveBlockedJournal(primaryRaw.current, expectedJournal)) {
      refreshJournal();
      setStorageOk(false);
      return false;
    }
    const loaded = loadState();
    primaryRaw.current = loaded.primaryRaw;
    lastPersisted.current = loaded.state;
    applyState(loaded.state);
    setStorageOk(loaded.storageOk);
    setBackupAvailable(readBackup() !== null);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    refreshJournal();
    return true;
  }, false).then(result => {
    if (!result) { setStorageOk(false); refreshJournal(); }
    return result;
  }), [applyState, refreshJournal]);

  const importData = useCallback(async (text: string) => {
    const next = parseImport(text);
    if (!next) return false;
    return withStorageWriteLock<boolean>(() => {
    if (primaryRaw.current === undefined) return false;
    const replacement = { ...next, updatedAt: Date.now() };
    const result = replaceStateWithBackup(currentState.current, replacement, primaryRaw.current);
    if (!result.ok || result.raw === undefined) { setBackupAvailable(readBackup() !== null); setStorageOk(false); refreshJournal(); return false; }
    primaryRaw.current = result.raw;
    setBackupAvailable(true);
    lastPersisted.current = replacement;
    setStorageOk(true);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    applyState(replacement);
    refreshJournal();
    return true;
  }, false).then(result => {
    if (!result) { setStorageOk(false); refreshJournal(); }
    return result;
    });
  }, [applyState, refreshJournal]);

  const restoreBackup = useCallback(() => withStorageWriteLock<boolean>(() => {
    const backup = readBackup();
    if (!backup || primaryRaw.current === undefined) return false;
    const replacement = { ...backup, updatedAt: Date.now() };
    const result = replaceStateWithBackup(currentState.current, replacement, primaryRaw.current);
    if (!result.ok || result.raw === undefined) { setStorageOk(false); refreshJournal(); return false; }
    primaryRaw.current = result.raw;
    setBackupAvailable(true);
    lastPersisted.current = replacement;
    setStorageOk(true);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    applyState(replacement);
    refreshJournal();
    return true;
  }, false).then(result => {
    if (!result) { setStorageOk(false); refreshJournal(); }
    return result;
  }), [applyState, refreshJournal]);

  const clearAll = useCallback(() => withStorageWriteLock<boolean>(() => {
    if (primaryRaw.current === undefined || !removeStoredState(primaryRaw.current)) {
      setStorageOk(false);
      setBackupAvailable(readBackup() !== null);
      setRecoveryAvailable(getRecoveryRaw() !== null);
      refreshJournal();
      return false;
    }
    const empty = createInitialState();
    primaryRaw.current = null;
    lastPersisted.current = empty;
    applyState(empty);
    setBackupAvailable(false);
    setRecoveryAvailable(false);
    refreshJournal();
    setStorageOk(true);
    return true;
  }, false).then(result => {
    if (!result) { setStorageOk(false); refreshJournal(); }
    return result;
  }), [applyState, refreshJournal]);

  const value = useMemo<AppDataValue>(
    () => ({
      state,
      settings: state.settings,
      profile: state.profile,
      records: state.records,
      favorites: state.favorites,
      storageOk,
      recoveredFromBackup,
      backupAvailable,
      updateSettings,
      setLanguage,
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
      blockedJournal,
      journalRecoveryAvailable,
      exportJournalRecovery: downloadJournalRecovery,
      recoverJournal,
      clearAll,
    }),
    [
      state,
      storageOk,
      recoveredFromBackup,
      backupAvailable,
      updateSettings,
      setLanguage,
      resetSettings,
      setGameSettings,
      saveProfile,
      addRecord,
      toggleFavorite,
      exportData,
      importData,
      restoreBackup,
      recoveryAvailable,
      blockedJournal,
      journalRecoveryAvailable,
      recoverJournal,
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
