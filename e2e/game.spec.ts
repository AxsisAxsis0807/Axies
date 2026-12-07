import { expect, test } from '@playwright/test';

test('completes a Reaction Time run and records the score', async ({ page }) => {
  await page.goto('/games/reaction-time');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Reaction Time');
  await page.getByRole('link', { name: 'Start measured run', exact: true }).click();

  await expect(page).toHaveURL(/\/games\/reaction-time\/play$/);
  await page.getByRole('button', { name: 'Start', exact: true }).click();

  for (let trial = 0; trial < 5; trial += 1) {
    const tapButton = page.getByRole('button', { name: 'Tap now.' });
    await expect(tapButton).toBeVisible({ timeout: 15_000 });
    // Exercise a valid reaction, not the game's intentional <120ms rejection path.
    await page.waitForTimeout(200);
    await tapButton.click();
    if (trial < 4) {
      await expect(page.getByRole('button', { name: 'Wait for green — do not tap early.' })).toBeVisible();
    }
  }

  await expect(page.getByText('Run complete', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Reaction Time', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run again', exact: true })).toBeVisible();
  await expect(page.getByText('New personal best')).toBeVisible();
  await expect(page.getByText('Valid trials')).toBeVisible();

  const stored = await page.evaluate(() => localStorage.getItem('axies.state.v1'));
  expect(stored).not.toBeNull();
  expect(stored).toContain('reaction');

  await page.goto('/leaderboards?game=reaction-time');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Individual leaderboards');
  await expect(page.getByRole('cell', { name: /ms/ }).first()).toBeVisible();
});

test('invalidates a run when the page loses focus', async ({ page }) => {
  await page.goto('/games/reaction-time/play');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Tap now.' })).toBeVisible({ timeout: 15_000 });

  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByRole('heading', { name: 'Run invalidated' })).toBeVisible();
  await expect(page.getByText('The run was invalidated')).toBeVisible();
});

test('aborts an active run without saving', async ({ page }) => {
  await page.goto('/games/tap-speed/play');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Stop test' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Discard run' }).click();
  await expect(page).toHaveURL(/\/games\/tap-speed$/);
  const stored = await page.evaluate(() => localStorage.getItem('axies.state.v1'));
  expect(stored === null || !stored.includes('tapspeed')).toBe(true);
});

test('Tap Speed ends at the selected duration and records mixed input', async ({ page }) => {
  await page.goto('/games/tap-speed/play');
  await page.locator('details summary').click();
  await page.locator('#setting-duration').selectOption('5');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const panel = page.getByRole('button', { name: 'Tap here or press Space.' });
  await expect(panel).toBeVisible({ timeout: 10000 });
  await panel.click();
  await page.keyboard.press('Space');
  await expect(page.getByText('Run complete', { exact: true })).toBeVisible({ timeout: 10000 });
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').records ?? []);
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({ gameId: 'tapspeed', inputMethod: 'mixed', durationSec: 5, validTrials: 2, rulesVersion: '1.1.0' });
  expect(records[0].sessionMs).toBeLessThan(9000);
});

test('full record history is preserved and the unsaved result offers a separate export', async ({ page }) => {
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('axies.state.v1')!);
    state.records = Array.from({ length: 2000 }, (_, index) => ({
      id: 'existing-' + index, gameId: 'reaction', slug: 'reaction-time',
      score: 215, unit: 'ms', lowerIsBetter: true, inputMethod: 'mouse', deviceClass: 'desktop',
      difficulty: 'EASY', durationSec: 20, rulesVersion: '1.0.0', gameVersion: '1.0.0',
      validTrials: 5, invalidTrials: 0, metrics: [], settings: { trials: '5' },
      playedAt: 1700000000000 + index, sessionMs: 8000,
    }));
    state.settings.gameSettings.tapspeed = { duration: '5' };
    localStorage.setItem('axies.state.v1', JSON.stringify(state));
  });
  await page.goto('/games/tap-speed/play');
  const original = await page.evaluate(() => localStorage.getItem('axies.state.v1'));
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const panel = page.getByRole('button', { name: 'Tap here or press Space.' });
  await expect(panel).toBeVisible({ timeout: 10000 });
  await panel.click();
  await expect(page.getByText('Run complete', { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('alert')).toContainText('Existing records are preserved');
  await expect(page.getByText('Saved to this device.', { exact: true })).toHaveCount(0);
  await expect(page.getByText('New personal best', { exact: true })).toHaveCount(0);
  const exportButton = page.getByRole('button', { name: 'Export this run only (JSON)', exact: true });
  await expect(exportButton).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await exportButton.click();
  const download = await downloadPromise;
  expect(await download.failure()).toBeNull();
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  expect(payload.app).toBe('AXIES');
  expect(payload.state.records).toHaveLength(1);
  expect(payload.state.records[0]).toMatchObject({ gameId: 'tapspeed', validTrials: 1, durationSec: 5 });
  expect(await page.evaluate(() => localStorage.getItem('axies.state.v1'))).toBe(original);
});
