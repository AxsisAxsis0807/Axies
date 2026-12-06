import type { Locale } from '@/core/i18n/localeConfig';
import { en, type MessageKey } from './en';

export type Catalog = Record<MessageKey, string>;

/** Only the fallback is in the initial bundle. All other catalogs have separate chunks. */
const loaders: Record<Locale, () => Promise<Catalog>> = {
  en: () => Promise.resolve(en),
  "ja": () => import('./ja').then((module) => module.ja),
  "es": () => import('./es').then((module) => module.es),
  "pt-BR": () => import('./pt-BR').then((module) => module.ptBR),
  "zh-Hans": () => import('./zh-Hans').then((module) => module.zhHans),
  "zh-Hant": () => import('./zh-Hant').then((module) => module.zhHant),
  "ko": () => import('./ko').then((module) => module.ko),
  "de": () => import('./de').then((module) => module.de),
  "fr": () => import('./fr').then((module) => module.fr),
  "ru": () => import('./ru').then((module) => module.ru),
  "id": () => import('./id').then((module) => module.id),
  "hi": () => import('./hi').then((module) => module.hi),
  "ar": () => import('./ar').then((module) => module.ar),
  "tr": () => import('./tr').then((module) => module.tr),
  "vi": () => import('./vi').then((module) => module.vi),
};

const loaded = new Map<Locale, Catalog>([['en', en]]);
const pending = new Map<Locale, Promise<Catalog>>();

export function getLoadedCatalog(locale: Locale): Catalog | undefined {
  return loaded.get(locale);
}

export function loadCatalog(locale: Locale): Promise<Catalog> {
  const existing = loaded.get(locale);
  if (existing) return Promise.resolve(existing);
  const inFlight = pending.get(locale);
  if (inFlight) return inFlight;
  const promise = loaders[locale]().then((catalog) => {
    loaded.set(locale, catalog);
    return catalog;
  }).finally(() => pending.delete(locale));
  pending.set(locale, promise);
  return promise;
}
