import { describe, expect, it } from 'vitest';
import { en } from '@/locales/en';
import { CATALOGS } from '@/locales/catalogs';
import { ENABLED_LOCALES } from '@/core/i18n/localeConfig';

describe('locales', () => {
  it('includes exactly the enabled catalogs', () => {
    expect(Object.keys(CATALOGS).sort()).toEqual([...ENABLED_LOCALES].sort());
  });
  for (const locale of ENABLED_LOCALES) {
    describe(locale, () => {
      const catalog = CATALOGS[locale];
      it('covers the same message keys', () => {
        expect(Object.keys(catalog).sort()).toEqual(Object.keys(en).sort());
      });
      it('has no empty translations', () => {
        for (const [key, value] of Object.entries(catalog)) {
          expect(value.trim(), key).not.toBe('');
        }
      });
      it('keeps interpolation placeholders in sync', () => {
        const placeholders = (value: string) =>
          [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
        for (const [key, value] of Object.entries(en)) {
          expect(placeholders(catalog[key as keyof typeof en]), key).toEqual(placeholders(value));
        }
      });
    });
  }
});
