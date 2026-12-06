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
  MAX_RECORDS,
  sanitizeGameSettings,
} from '@/core/storage/schema';
import {
  downloadExport,
  downloadRecovery,
  getRecoveryRaw,
  replacePrimaryAfterRecovery,
  loadState,
  parseImport,
  persistState,
  readBackup,
  removeStoredState,
  writeBackup,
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
  saveProfile: (profile: Profile) => void;
  addRecord: (record: ScoreRecord) => void;
  toggleFavorite: (gameId: string) => boolean;
  exportData: () => void;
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
  const [recoveryAvailable, setRecoveryAvailable] = useState(() => getRecoveryRaw() !== null);

  // Persist after any change. Failures are surfaced through `storageOk`.
  useEffect(() => {
    if (lastPersisted.current === state) return;
    const result = persistState(state);
    if (result.ok) lastPersisted.current = state;
    setStorageOk(result.ok);
    if (result.reason === 'parse') setRecoveryAvailable(getRecoveryRaw() !== null);
  }, [state]);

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

  const saveProfile = useCallback((profile: Profile) => {
    setState((prev) => ({
      ...prev,
      profile: {
        displayName: profile.displayName.trim().slice(0, 32),
        avatar: profile.avatar,
      },
      updatedAt: Date.now(),
    }));
  }, []);

  const addRecord = useCallback((record: ScoreRecord) => {
    setState((prev) => ({
      ...prev,
      records: [...prev.records, record].slice(-MAX_RECORDS),
      updatedAt: Date.now(),
    }));
  }, []);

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

  const exportData = useCallback(() => {
    downloadExport(state);
  }, [state]);

  const importData = useCallback((text: string) => {
    const next = parseImport(text);
    if (!next) return false;
    if (!writeBackup(state)) return false;
    setBackupAvailable(true);
    const replacement = { ...next, updatedAt: Date.now() };
    if (!replacePrimaryAfterRecovery(replacement).ok) return false;
    lastPersisted.current = replacement;
    setStorageOk(true);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    setState(replacement);
    return true;
  }, [state]);

  const restoreBackup = useCallback(() => {
    const backup = readBackup();
    if (!backup) return false;
    const replacement = { ...backup, updatedAt: Date.now() };
    if (!replacePrimaryAfterRecovery(replacement).ok) return false;
    lastPersisted.current = replacement;
    setStorageOk(true);
    setRecoveryAvailable(getRecoveryRaw() !== null);
    setState(replacement);
    return true;
  }, []);

  const clearAll = useCallback(() => {
    if (!removeStoredState()) {
      setStorageOk(false);
      setBackupAvailable(readBackup() !== null);
      setRecoveryAvailable(getRecoveryRaw() !== null);
      return false;
    }
    const empty = createInitialState();
    lastPersisted.current = empty;
    setState(empty);
    setBackupAvailable(false);
    setRecoveryAvailable(false);
    setStorageOk(true);
    return true;
  }, []);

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
