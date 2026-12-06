import { test, expect } from '@playwright/test';

const routes = ['/', '/explore', '/leaderboards', '/statistics', '/profile', '/favorites',
  '/settings', '/help', '/about', '/games/reaction-time', '/games/beat-accuracy/play'];

for (const locale of ['en-US', 'ja-JP']) {
  test.describe(locale, () => {
    test.use({ locale });
    for (const width of [320, 390, 768, 1024, 1440]) {
      test(`localized layout at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        for (const path of routes) {
          await page.goto(path);
          await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2));
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expect.poll(() => page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth
          ), { message: `${locale} ${width}px ${path}` }).toBeLessThanOrEqual(1);
        }
      });
    }
  });
}

test.describe('system preference', () => {
  test.use({ locale: 'ja-JP' });
  test('uses device language, preserves manual override, and restores system mode', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await page.locator('#settings-language').selectOption('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('#settings-language').selectOption('system');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  });
});
