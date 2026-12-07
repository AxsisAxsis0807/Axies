import { expect, test } from '@playwright/test';

test('full history stays readable across repeated statistics, profile and ranking navigation', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  const original = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('axies.state.v1')!);
    state.records = Array.from({ length: 2000 }, (_, i) => ({
      id: 'capacity-' + i, gameId: 'reaction', slug: 'reaction-time',
      score: 180 + (i % 150), unit: 'ms', lowerIsBetter: true,
      inputMethod: 'mouse', deviceClass: 'desktop', difficulty: 'EASY',
      durationSec: 20, rulesVersion: '1.1.0', gameVersion: '1.0.0',
      validTrials: 5, invalidTrials: 0, metrics: [], settings: { trials: '5' },
      playedAt: 1700000000000 + i, sessionMs: 8000,
    }));
    const raw = JSON.stringify(state);
    localStorage.setItem('axies.state.v1', raw);
    return raw;
  });
  for (let iteration = 0; iteration < 3; iteration++) {
    await page.goto('/statistics');
    const trend = page.getByRole('img', { name: /Score trend: 2000 runs/ });
    await expect(trend).toBeVisible();
    await expect(trend.locator('circle')).toHaveCount(2000);
    await page.goto('/leaderboards?game=reaction-time');
    await expect(page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'Grandmaster', exact: true }) })).toHaveCount(1);
    await expect(page.getByRole('cell', { name: '180 ms', exact: true })).toBeVisible();
    await page.goto('/profile');
    await expect(page.getByText('Grandmaster', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('axies.state.v1'))).toBe(original);
  }
  expect(errors).toEqual([]);
});
