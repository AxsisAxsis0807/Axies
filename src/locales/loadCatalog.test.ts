import { describe, expect, it } from 'vitest';
import { ENABLED_LOCALES } from '@/core/i18n/localeConfig';
import { en } from './en';
import { getLoadedCatalog, loadCatalog } from './loadCatalog';

describe('lazy catalog loading', () => {
  it('loads each locale completely and caches it', async () => {
    for (const locale of ENABLED_LOCALES) {
      const catalog = await loadCatalog(locale);
      expect(Object.keys(catalog).sort()).toEqual(Object.keys(en).sort());
      expect(getLoadedCatalog(locale)).toBe(catalog);
      expect(await loadCatalog(locale)).toBe(catalog);
    }
  });
});
