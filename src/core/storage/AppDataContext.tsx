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
  resetSettings: () => void;
  setGameSettings: (gameId: string, settings: GameSettings) => void;
  saveProfile: (profile: Profile) => boolean;
  addRecord: (record: ScoreRecord) => RunSaveStatus;
  toggleFavorite: (gameId: string) => boolean;
  exportData: () => boolean;
  blockedJournal: string | null;
  journalRecoveryAvailable: boolean;
  exportJournalRecovery: () => boolean;
  recoverJournal: (expectedJournal: string) => boolean;
  importData: (text: string) => boolean;
  restoreBackup: () => boolean;
  recoveryAvailable: boolean;
  exportRecovery: () => boolean;
  clearAll: () => boolean;
}

const AppDataContext = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadState());
  const [state, setState] = useState<AppState>(initial.state);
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

  // Persist after any change. Failures are surfaced through `storageOk`.
  useEffect(() => {
    if (lastPersisted.current === state) return;
    if (primaryRaw.current === undefined) { setStorageOk(false); return; }
    const result = persistState(state, primaryRaw.current);
    if (result.ok && result.raw !== undefined) { lastPersisted.current = state; primaryRaw.current = result.raw; }
    setStorageOk(result.ok);
    if (result.reason === 'parse') setRecoveryAvailable(getRecoveryRaw() !== null);
    refreshJournal();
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
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      updatedAt: Date.now(),
    }));
  }, []);

  const resetSettings = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: createDefaultSettings(),
      updatedAt: Date.now(),
    }));
  }, []);

  const setGameSettings = useCallback((gameId: string, settings: GameSettings) => {
    setState((prev) => ({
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
  }, []);

  const saveProfile = useCallback((profile: Profile): boolean => {
    if (primaryRaw.current === undefined) {
      setStorageOk(false);
      return false;
    }
    const next: AppState = {
      ...state,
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
    setState(next);
    return true;
  }, [state, refreshJournal]);

  const addRecord = useCallback((record: ScoreRecord): RunSaveStatus => {
    const result = saveRunRecord(state, record, primaryRaw.current);
    if (result.status === 'saved') {
      primaryRaw.current = result.raw;
      lastPersisted.current = result.state;
      setState(result.state);
      setStorageOk(true);
    } else if (result.status === 'failed') {
      setStorageOk(false);
      setRecoveryAvailable(getRecoveryRaw() !== null);
      refreshJournal();
    }
    return result.status;
  }, [state, refreshJournal]);

  const toggleFavorite = useCallback((gameId: string) => {
    let added = false;
    setState((prev) => {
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
  }, []);

  const exportData = useCallback(() => downloadExport(state), [state]);

  const recoverJournal = useCallback((expectedJournal: string) => {
    if (primaryRaw.current === undefined || !archiveBlockedJournal(primaryRaw.current, expectedJournal)) {
      refreshJournal();
      setStorageOk(false);
      return false;
    }
    const loaded = loadState();
    primaryRaw.current = loaded.primaryRaw;
    lastPersisted.current = loaded.state;
    setState(loaded.state);
    setStorageOk(loaded.storageOk);
    setBackupAvailable(readBackup() !== null);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    refreshJournal();
    return true;
  }, [refreshJournal]);

  const importData = useCallback((text: string) => {
    const next = parseImport(text);
    if (!next) return false;
    if (primaryRaw.current === undefined) return false;
    const replacement = { ...next, updatedAt: Date.now() };
    const result = replaceStateWithBackup(state, replacement, primaryRaw.current);
    if (!result.ok || result.raw === undefined) { setBackupAvailable(readBackup() !== null); setStorageOk(false); refreshJournal(); return false; }
    primaryRaw.current = result.raw;
    setBackupAvailable(true);
    lastPersisted.current = replacement;
    setStorageOk(true);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    setState(replacement);
    refreshJournal();
    return true;
  }, [state, refreshJournal]);

  const restoreBackup = useCallback(() => {
    const backup = readBackup();
    if (!backup || primaryRaw.current === undefined) return false;
    const replacement = { ...backup, updatedAt: Date.now() };
    const result = replaceStateWithBackup(state, replacement, primaryRaw.current);
    if (!result.ok || result.raw === undefined) { setStorageOk(false); refreshJournal(); return false; }
    primaryRaw.current = result.raw;
    setBackupAvailable(true);
    lastPersisted.current = replacement;
    setStorageOk(true);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    setState(replacement);
    refreshJournal();
    return true;
  }, [state, refreshJournal]);

  const clearAll = useCallback(() => {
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
    setState(empty);
    setBackupAvailable(false);
    setRecoveryAvailable(false);
    refreshJournal();
    setStorageOk(true);
    return true;
  }, [refreshJournal]);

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
