import { expect, test } from '@playwright/test';

test('a stale second tab cannot overwrite a newer language preference', async ({ page, context }) => {
  await page.goto('/settings');
  const first = page.locator('#settings-language');
  await expect(first).toHaveValue('system');
  const other = await context.newPage();
  try {
    await other.goto('/settings');
    const second = other.locator('#settings-language');
    await expect(second).toHaveValue('system');
    await first.selectOption('ja');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('ja');
    await second.selectOption('de');
    await expect(second).toHaveValue('de');
    await expect(other.locator('html')).toHaveAttribute('lang', 'de');
    expect(await other.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('ja');
    await other.reload();
    await expect(second).toHaveValue('ja');
    await expect(other.locator('html')).toHaveAttribute('lang', 'ja');
  } finally { await other.close(); }
});

test('a corrupt primary stays byte-for-byte intact until explicit recovery', async ({ page }) => {
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  const raw = '{not valid json';
  await page.evaluate((broken) => {
    const current = localStorage.getItem('axies.state.v1')!;
    localStorage.setItem('axies.state.backup', current);
    localStorage.setItem('axies.state.v1', broken);
  }, raw);
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('ja');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  expect(await page.evaluate(() => localStorage.getItem('axies.state.v1'))).toBe(raw);
  await page.goto('/profile');
  await page.getByRole('button', { name: "Restore backup", exact: true }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('axies.state.recovery.raw'))).toBe(raw);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}'));
  expect(state.settings.language).toBe('en');
  expect(await page.evaluate(() => localStorage.getItem('axies.state.import.pending'))).toBeNull();
});
