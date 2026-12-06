import type { Locale } from '@/core/i18n/localeConfig';
import { en, type MessageKey } from './en';
import { ja } from './ja';
import { es } from './es';
import { ptBR } from './pt-BR';
import { zhHans } from './zh-Hans';
import { zhHant } from './zh-Hant';
import { ko } from './ko';
import { de } from './de';
import { fr } from './fr';
import { ru } from './ru';
import { id } from './id';
import { hi } from './hi';
import { ar } from './ar';
import { tr } from './tr';
import { vi } from './vi';

/** Every enabled locale must provide every canonical message key. */
export const CATALOGS: Record<Locale, Record<MessageKey, string>> = {
  en, ja, es, 'pt-BR': ptBR, 'zh-Hans': zhHans, 'zh-Hant': zhHant, ko, de, fr, ru, id, hi, ar, tr, vi,
};
