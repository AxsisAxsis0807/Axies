import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type MessageKey } from '@/locales/en';
import { ja } from '@/locales/ja';
import { useAppData } from '@/core/storage/AppDataContext';

export type Locale = 'en' | 'ja';

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ja', label: '日本語' },
];

const CATALOGS: Record<Locale, Record<MessageKey, string>> = { en, ja };

export function detectLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = [navigator.language, ...(navigator.languages ?? [])];
  for (const candidate of candidates) {
    if (candidate?.toLowerCase().startsWith('ja')) return 'ja';
    if (candidate?.toLowerCase().startsWith('en')) return 'en';
  }
  return 'en';
}

export function resolveLocale(preference: string, systemLocale: Locale): Locale {
  if (preference === 'en' || preference === 'ja') return preference;
  return systemLocale;
}

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const raw = CATALOGS[locale][key] ?? en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

interface I18nValue {
  locale: Locale;
  systemLocale: Locale;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDate: (timestamp: number, options?: Intl.DateTimeFormatOptions) => string;
  formatDateTime: (timestamp: number, options?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const { settings } = useAppData();
  const [systemLocale, setSystemLocale] = useState<Locale>(detectLocale);

  useEffect(() => {
    const onLanguageChange = () => setSystemLocale(detectLocale());
    window.addEventListener('languagechange', onLanguageChange);
    return () => window.removeEventListener('languagechange', onLanguageChange);
  }, []);

  const locale = resolveLocale(settings.language, systemLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) => {
      try {
        return new Intl.NumberFormat(locale, options).format(value);
      } catch {
        return String(value);
      }
    },
    [locale],
  );

  const formatDate = useCallback(
    (timestamp: number, options?: Intl.DateTimeFormatOptions) => {
      try {
        return new Intl.DateTimeFormat(locale, options ?? { dateStyle: 'medium' }).format(
          new Date(timestamp),
        );
      } catch {
        return new Date(timestamp).toISOString().slice(0, 10);
      }
    },
    [locale],
  );

  const formatDateTime = useCallback(
    (timestamp: number, options?: Intl.DateTimeFormatOptions) => {
      try {
        return new Intl.DateTimeFormat(
          locale,
          options ?? { dateStyle: 'medium', timeStyle: 'short' },
        ).format(new Date(timestamp));
      } catch {
        return new Date(timestamp).toISOString();
      }
    },
    [locale],
  );

  const value = useMemo<I18nValue>(
    () => ({ locale, systemLocale, t, formatNumber, formatDate, formatDateTime }),
    [locale, systemLocale, t, formatNumber, formatDate, formatDateTime],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
