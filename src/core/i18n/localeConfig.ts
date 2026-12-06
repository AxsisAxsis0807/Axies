/** Planned market coverage; only complete, reviewed catalogs may be enabled. */
export const LOCALE_TARGETS = [
  { id: 'en', label: 'English', direction: 'ltr' },
  { id: 'ja', label: '日本語', direction: 'ltr' },
  { id: 'es', label: 'Español', direction: 'ltr' },
  { id: 'pt-BR', label: 'Português (Brasil)', direction: 'ltr' },
  { id: 'zh-Hans', label: '简体中文', direction: 'ltr' },
  { id: 'zh-Hant', label: '繁體中文', direction: 'ltr' },
  { id: 'ko', label: '한국어', direction: 'ltr' },
  { id: 'de', label: 'Deutsch', direction: 'ltr' },
  { id: 'fr', label: 'Français', direction: 'ltr' },
  { id: 'ru', label: 'Русский', direction: 'ltr' },
  { id: 'id', label: 'Bahasa Indonesia', direction: 'ltr' },
  { id: 'hi', label: 'हिन्दी', direction: 'ltr' },
  { id: 'ar', label: 'العربية', direction: 'rtl' },
  { id: 'tr', label: 'Türkçe', direction: 'ltr' },
  { id: 'vi', label: 'Tiếng Việt', direction: 'ltr' },
] as const;

export type TargetLocale = (typeof LOCALE_TARGETS)[number]['id'];
// Keep disabled locales out of the UI and persisted settings until their catalogs are ready.
export const ENABLED_LOCALES = ['en', 'ja', 'es', 'pt-BR', 'zh-Hans', 'zh-Hant', 'ko', 'de', 'fr', 'ru', 'id', 'hi', 'ar', 'tr', 'vi'] as const satisfies readonly TargetLocale[];
export type Locale = (typeof ENABLED_LOCALES)[number];
export const LANGUAGE_PREFERENCES = ['system', ...ENABLED_LOCALES] as const;
export type LanguagePreference = (typeof LANGUAGE_PREFERENCES)[number];

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (ENABLED_LOCALES as readonly string[]).includes(value);
}

export const LOCALES = LOCALE_TARGETS.flatMap((item) =>
  isLocale(item.id) ? [{ id: item.id, label: item.label }] : [],
);

export function localeDirection(locale: TargetLocale): 'ltr' | 'rtl' {
  return LOCALE_TARGETS.find((item) => item.id === locale)?.direction ?? 'ltr';
}

/** Match BCP 47 tags without geolocation, IP lookup or network requests. */
export function matchTargetLocale(candidate: string): TargetLocale | undefined {
  const parts = candidate.trim().replace(/_/g, '-').toLowerCase().split('-');
  const language = parts[0];
  if (language === 'zh') {
    // Explicit script takes precedence over region; ignore extensions.
    const script = parts[1];
    if (script === 'hant') return 'zh-Hant';
    if (script === 'hans') return 'zh-Hans';
    return ['tw', 'hk', 'mo'].includes(parts[1] ?? '') ? 'zh-Hant' : 'zh-Hans';
  }
  if (language === 'pt') return 'pt-BR';
  const normalized = language === 'in' ? 'id' : language;
  return LOCALE_TARGETS.find((item) => item.id === normalized)?.id;
}

export function matchPreferredLocale<T extends TargetLocale>(
  candidates: readonly string[],
  available: readonly T[],
): T | 'en' {
  for (const candidate of candidates) {
    const target = matchTargetLocale(candidate);
    const supported = available.find((id) => id === target);
    if (supported) return supported;
  }
  return 'en';
}

export function detectLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  return matchPreferredLocale(candidates, ENABLED_LOCALES);
}

export function resolveLocale(preference: string, systemLocale: Locale): Locale {
  return isLocale(preference) ? preference : systemLocale;
}
