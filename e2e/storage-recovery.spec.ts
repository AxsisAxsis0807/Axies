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


test('profile save acknowledges durable writes and rejects a stale tab without a success notice', async ({ page, context }) => {
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  await page.goto('/profile');
  const other = await context.newPage();
  try {
    await other.goto('/profile');
    await page.locator('#profile-name').fill('First profile');
    await page.getByRole('button', { name: 'Save name', exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').profile?.displayName)).toBe('First profile');
    await other.locator('#profile-name').fill('Stale profile');
    await other.getByRole('button', { name: 'Save name', exact: true }).click();
    await expect(other.getByText('Could not save to this browser’s storage.', { exact: true })).toBeVisible();
    await expect(other.getByText('Saved', { exact: true })).toHaveCount(0);
    await expect(other.locator('#profile-name')).toHaveValue('Stale profile');
    expect(await other.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').profile?.displayName)).toBe('First profile');
  } finally { await other.close(); }
});

test('blocked import journal recovery archives bytes and re-enables saving', async ({ page }) => {
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  const primary = await page.evaluate(() => {
    localStorage.setItem('axies.state.import.pending', '{broken journal');
    return localStorage.getItem('axies.state.v1');
  });
  await page.goto('/profile');
  await expect(page.getByText('Unavailable — results are session-only', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Recover blocked import', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Recover blocked import', exact: true }).click();
  // Recovery acquires the storage lock asynchronously. Wait for the UI's success boundary,
  // then verify all three persisted values; never treat an early read as completion.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('axies.state.v1'))).toBe(primary);
  expect(await page.evaluate(() => localStorage.getItem('axies.state.import.pending'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('axies.state.import.recovery.raw'))).toBe('{broken journal');
  await page.locator('#profile-name').fill('Recovered profile');
  await page.getByRole('button', { name: 'Save name', exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').profile?.displayName)).toBe('Recovered profile');
});

test('a cooperating writer waits for the origin storage lock and cannot overwrite a newer tab', async ({ page, context }) => {
  await page.goto('/settings');
  const supported = await page.evaluate(() => Boolean(navigator.locks?.request));
  test.skip(!supported, 'Web Locks unavailable; legacy compare-before-write is not atomic');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  await page.goto('/profile');
  const other = await context.newPage();
  try {
    await other.goto('/profile');
    await page.evaluate(() => new Promise<void>(resolve => {
      void navigator.locks.request('axies.state.write.v1', async () => {
        const release = new Promise<void>(done => { Object.assign(window, { axiesTestRelease: done }); });
        resolve();
        await release;
        const raw = JSON.parse(localStorage.getItem('axies.state.v1')!);
        raw.profile.displayName = 'Locked writer';
        localStorage.setItem('axies.state.v1', JSON.stringify(raw));
      });
    }));
    await other.locator('#profile-name').fill('Stale writer');
    await other.getByRole('button', { name: 'Save name', exact: true }).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).profile.displayName)).not.toBe('Stale writer');
    await page.evaluate(() => (window as unknown as { axiesTestRelease: () => void }).axiesTestRelease());
    await expect(other.getByText('Could not save to this browser’s storage.', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).profile.displayName)).toBe('Locked writer');
  } finally { await page.evaluate(() => (window as unknown as { axiesTestRelease?: () => void }).axiesTestRelease?.()); await other.close(); }
});


test('IndexedDB fallback serializes competing writes when Web Locks is unavailable', async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined }));
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  await page.goto('/profile');
  const other = await context.newPage();
  try {
    await other.goto('/profile');
    await page.locator('#profile-name').fill('First fallback writer');
    await other.locator('#profile-name').fill('Second fallback writer');
    await Promise.all([
      page.getByRole('button', { name: 'Save name', exact: true }).click(),
      other.getByRole('button', { name: 'Save name', exact: true }).click(),
    ]);
    const saved = await Promise.race([
      page.getByText('Saved', { exact: true }).waitFor({ state: 'visible' }).then(() => 'First fallback writer'),
      other.getByText('Saved', { exact: true }).waitFor({ state: 'visible' }).then(() => 'Second fallback writer'),
    ]);
    const loser = saved === 'First fallback writer' ? other : page;
    await expect(loser.getByText('Could not save to this browser’s storage.', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).profile.displayName)).toBe(saved);
    expect(await page.evaluate(() => Boolean(navigator.locks))).toBe(false);
    expect(await page.evaluate(() => new Promise<boolean>(resolve => {
      const request = indexedDB.open('axies-write-coordination', 1);
      request.onsuccess = () => { const result = request.result.objectStoreNames.contains('exclusive'); request.result.close(); resolve(result); };
      request.onerror = () => resolve(false);
    }))).toBe(true);
  } finally { await other.close(); }
});

test('restoring a backup refreshes the visible profile draft without a reload', async ({ page }) => {
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('axies.state.v1')!);
    state.profile = { displayName: 'Restored name', avatar: '◆' };
    localStorage.setItem('axies.state.backup', JSON.stringify(state));
    state.profile = { displayName: 'Current name', avatar: '◎' };
    localStorage.setItem('axies.state.v1', JSON.stringify(state));
  });
  await page.goto('/profile');
  await expect(page.locator('#profile-name')).toHaveValue('Current name');
  await page.locator('#profile-name').fill('Unsaved draft');
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await expect(page.locator('#profile-name')).toHaveValue('Restored name');
  await expect(page.getByRole('button', { name: /◆$/ })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).profile.displayName)).toBe('Restored name');
});

test('favorite notices follow durable writes; stale tabs retain the previous selection', async ({ page, context }) => {
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  await page.goto('/games/reaction-time');
  const other = await context.newPage();
  try {
    await other.goto('/games/reaction-time');
    const add = page.getByRole('button', { name: 'Add Reaction Time to favorites', exact: true });
    const stale = other.getByRole('button', { name: 'Add Reaction Time to favorites', exact: true });
    await add.click();
    await expect(page.getByText('Added to favorites.', { exact: true })).toBeVisible();
    const remove = page.getByRole('button', { name: 'Remove Reaction Time from favorites', exact: true });
    await expect(remove).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).favorites)).toEqual(['reaction']);
    await stale.click();
    await expect(other.getByText('Could not save to this browser’s storage.', { exact: true })).toBeVisible();
    await expect(other.getByText('Added to favorites.', { exact: true })).toHaveCount(0);
    await expect(stale).toHaveAttribute('aria-pressed', 'false');
    await remove.click();
    await expect(page.getByText('Removed from favorites.', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).favorites)).toEqual([]);
  } finally { await other.close(); }
});

test('a stale reset cannot report success or discard a newer profile', async ({ page, context }) => {
  await page.goto('/settings');
  await page.locator('#settings-language').selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  const other = await context.newPage();
  try {
    await other.goto('/settings');
    await expect(other.locator('#settings-language')).toHaveValue('en');
    await page.goto('/profile');
    await page.locator('#profile-name').fill('Newer profile');
    await page.getByRole('button', { name: 'Save name', exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    const latest = await page.evaluate(() => localStorage.getItem('axies.state.v1'));
    await other.getByRole('button', { name: 'Reset preferences', exact: true }).click();
    await expect(other.getByText('Could not save to this browser’s storage.', { exact: true })).toBeVisible();
    await expect(other.getByText('Preferences reset.', { exact: true })).toHaveCount(0);
    await expect(other.locator('#settings-language')).toHaveValue('en');
    expect(await other.evaluate(() => localStorage.getItem('axies.state.v1'))).toBe(latest);
    await other.reload();
    await other.getByRole('button', { name: 'Reset preferences', exact: true }).click();
    await expect(other.locator('#settings-language')).toHaveValue('system');
    await expect.poll(() => other.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).settings.language)).toBe('system');
    expect(await other.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).profile.displayName)).toBe('Newer profile');
  } finally { await other.close(); }
});

test('language becomes active only after its coordinated write succeeds', async ({ page }) => {
  await page.goto('/settings');
  const picker = page.locator('#settings-language');
  await picker.selectOption('en');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').settings?.language)).toBe('en');
  await expect(picker).toBeEnabled();
  const supported = await page.evaluate(() => Boolean(navigator.locks?.request));
  test.skip(!supported, 'Web Locks contention test; IndexedDB fallback is covered separately');
  try {
    await page.evaluate(() => new Promise<void>(resolve => {
      void navigator.locks.request('axies.state.write.v1', async () => {
        const release = new Promise<void>(done => { Object.assign(window, { axiesLanguageRelease: done }); });
        resolve();
        await release;
      });
    }));
    await picker.selectOption('fr');
    await expect(picker).toBeDisabled();
    expect(await page.locator('html').getAttribute('lang')).toBe('en');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).settings.language)).toBe('en');
    await page.evaluate(() => (window as unknown as { axiesLanguageRelease: () => void }).axiesLanguageRelease());
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1')!).settings.language)).toBe('fr');
    await page.reload();
    await expect(picker).toHaveValue('fr');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  } finally {
    await page.evaluate(() => (window as unknown as { axiesLanguageRelease?: () => void }).axiesLanguageRelease?.());
  }
});
