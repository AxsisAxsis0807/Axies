import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { CATALOGS } from '../src/locales/catalogs';

const locales = [
  ['en-US', 'en'], ['ja-JP', 'ja'], ['es-MX', 'es'], ['pt-BR', 'pt-BR'],
  ['zh-CN', 'zh-Hans'], ['zh-TW', 'zh-Hant'], ['ko-KR', 'ko'], ['de-DE', 'de'],
  ['fr-FR', 'fr'], ['ru-RU', 'ru'], ['id-ID', 'id'], ['hi-IN', 'hi'],
  ['ar-SA', 'ar'], ['tr-TR', 'tr'], ['vi-VN', 'vi'],
] as const;

for (const [deviceLocale, locale] of locales) {
  test.describe(deviceLocale, () => {
    test.use({ locale: deviceLocale, acceptDownloads: true });
    test('localized live run, result conditions and PNG export at 320px', async ({ page }) => {
      const catalog = CATALOGS[locale];
      await page.setViewportSize({ width: 320, height: 844 });
      await page.emulateMedia({ colorScheme: locale === 'ar' || locale === 'de' ? 'light' : 'dark' });
      await page.goto('/games/tap-speed/play');
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(catalog['game.taps.name']);
      await page.getByRole('button', { name: catalog['play.start'], exact: true }).click();
      const surface = page.getByTestId('physical-game-surface');
      const tap = surface.getByRole('button', { name: catalog['game.taps.hint'], exact: true });
      await expect(tap).toBeVisible();
      await expect(surface).toHaveAttribute('dir', 'ltr');
      await tap.click();
      await tap.click();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
      await expect(page.getByText(catalog['result.eyebrow'], { exact: true })).toBeVisible({ timeout: 15000 });
      const conditions = page.getByTestId('result-conditions');
      await expect(conditions).toContainText(catalog['common.difficulty']);
      await expect(conditions).toContainText(catalog['option.sec5']);
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
      const ratios = [
        ['result.square', 1080, 1080],
        ...(locale === 'ar' || locale === 'ja' ? [['result.portrait', 1080, 1920], ['result.landscape', 1920, 1080]] as const : []),
      ] as const;
      for (const [key, width, height] of ratios) {
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          page.getByRole('button', { name: catalog[key], exact: true }).click(),
        ]);
        const file = await download.path();
        expect(file).not.toBeNull();
        const bytes = await readFile(file!);
        expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
        expect(bytes.readUInt32BE(16)).toBe(width);
        expect(bytes.readUInt32BE(20)).toBe(height);
      }
    });
  });
}

test.describe('catalog load failure', () => {
  test.use({ locale: 'en-US' });
  test('retains coherent English UI and reloads the requested language after a failed chunk', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const chunk = /\/(?:assets\/ja-[^/]+\.js|src\/locales\/ja\.ts)(?:\?.*)?$/;
    await page.route(chunk, route => route.abort());
    await page.locator('#settings-language').selectOption('ja');
    const alert = page.getByRole('alert').filter({ hasText: CATALOGS.en['common.loadErrorBody'] });
    await expect(alert).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('ja');
    await page.unroute(chunk);
    await alert.getByRole('button', { name: CATALOGS.en['common.tryAgain'], exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(CATALOGS.ja['settings.title']);
  });
});
