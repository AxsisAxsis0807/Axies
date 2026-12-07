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
import { getLoadedCatalog, loadCatalog, type Catalog } from '@/locales/loadCatalog';
import { useAppData } from '@/core/storage/AppDataContext';

import { detectLocale, resolveLocale, localeDirection, type Locale } from './localeConfig';

export { detectLocale, resolveLocale, LOCALES } from './localeConfig';
export type { Locale } from './localeConfig';

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const raw = getLoadedCatalog(locale)?.[key] ?? en[key] ?? key;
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

  const requestedLocale = resolveLocale(settings.language, systemLocale);
  const [active, setActive] = useState<{ locale: Locale; catalog: Catalog } | null>(() => {
    const catalog = getLoadedCatalog(requestedLocale);
    return catalog ? { locale: requestedLocale, catalog } : null;
  });
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const locale = active?.locale ?? 'en';

  useEffect(() => {
    let current = true;
    setLoadError(false);
    const cached = getLoadedCatalog(requestedLocale);
    if (cached) {
      setActive((previous) => previous?.locale === requestedLocale ? previous : { locale: requestedLocale, catalog: cached });
    } else {
      void loadCatalog(requestedLocale).then((catalog) => {
        if (current) setActive({ locale: requestedLocale, catalog });
      }).catch(() => {
        if (!current) return;
        setLoadError(true);
        setActive((previous) => previous ?? { locale: 'en', catalog: en });
      });
    }
    return () => { current = false; };
  }, [requestedLocale, retry]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeDirection(locale);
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

  if (!active) return <div role="status" aria-busy="true" aria-label={en['common.loading']} className="grid min-h-dvh place-items-center bg-bg text-ink"><span className="animate-pulse font-semibold">AXIES</span></div>;
  return (
    <I18nContext.Provider value={value}>
      {loadError ? <div role="alert" className="flex flex-wrap items-center justify-center gap-2 border-b border-line bg-card p-2 text-sm text-ink">
        <span>{t('common.loadErrorBody')}</span>
        <button type="button" className="rounded-control border border-line px-3 py-2" onClick={() => setRetry((value) => value + 1)}>{t('common.tryAgain')}</button>
      </div> : null}
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
