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

test('origin-wide write lock serializes two tabs that begin with the same snapshot', async ({ page, context }) => {
  await page.goto('/settings');
  const other = await context.newPage();
  try {
    await other.goto('/settings');
    const supported = await page.evaluate(() => Boolean(navigator.locks?.request));
    test.skip(!supported, 'Web Locks unavailable; stale-snapshot fallback covered separately');
    // Hold the same lock externally so both UI changes queue before either may write.
    await page.evaluate(() => {
      const host = window as unknown as { axiesRelease?: () => void; axiesLockHeld?: boolean };
      void navigator.locks.request('axies-state-write-v1', () => new Promise<void>(resolve => {
        host.axiesRelease = resolve;
        host.axiesLockHeld = true;
      }));
    });
    await expect.poll(() => page.evaluate(() => (window as unknown as { axiesLockHeld?: boolean }).axiesLockHeld)).toBe(true);
    try {
      await Promise.all([
        page.locator('#settings-language').selectOption('ja'),
        other.locator('#settings-language').selectOption('de'),
      ]);
      expect(await page.evaluate(() => localStorage.getItem('axies.state.v1'))).toBeNull();
    } finally {
      await page.evaluate(() => (window as unknown as { axiesRelease?: () => void }).axiesRelease?.());
    }
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toMatch(/^(ja|de)$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(other.locator('html')).toHaveAttribute('lang', 'de');
    const winning = await page.evaluate(() => localStorage.getItem('axies.state.v1'));
    const loser = JSON.parse(winning!).settings.language === 'ja' ? other : page;
    await loser.locator('#settings-language').selectOption('en');
    await expect(loser.locator('html')).toHaveAttribute('lang', 'en');
    expect(await page.evaluate(() => localStorage.getItem('axies.state.v1'))).toBe(winning);
  } finally { await other.close(); }
});
