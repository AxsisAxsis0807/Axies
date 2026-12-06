import { expect, test, type Page } from '@playwright/test';

const ROUTES = [
  { path: '/', heading: /Pick a game/i },
  { path: '/explore', heading: /Explore/i },
  { path: '/leaderboards', heading: /Individual leaderboards/i },
  { path: '/statistics', heading: /Statistics/i },
  { path: '/profile', heading: /Profile/i },
  { path: '/favorites', heading: /Favorites/i },
  { path: '/settings', heading: /Settings/i },
  { path: '/help', heading: /Help/i },
  { path: '/about', heading: /About AXIES/i },
  { path: '/games/reaction-time', heading: /Reaction Time/i },
  { path: '/games/four-key-accuracy', heading: /4-Key Accuracy/i },
];

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.describe('routes', () => {
  for (const route of ROUTES) {
    test(`renders ${route.path}`, async ({ page }) => {
      const errors = collectPageErrors(page);
      await page.goto(route.path);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(route.heading);
      expect(errors).toEqual([]);
    });
  }

  test('renders the 404 page', async ({ page }) => {
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found/i);
  });

  test('starts directly from the home library', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'General', exact: true }).getByRole('link', { name: 'Reaction Time', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Beat Accuracy', exact: true }).click();
    await expect(page).toHaveURL(/\/games\/beat-accuracy\/play$/);
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  });

  test('navigates from a game card to its detail page', async ({ page }) => {
    await page.goto('/explore');
    await page.getByRole('link', { name: 'Details for Reaction Time', exact: true }).first().click();
    await expect(page).toHaveURL(/\/games\/reaction-time$/);
    await expect(page.getByRole('link', { name: 'Start measured run', exact: true })).toBeVisible();
  });
});

test.describe('responsive layout', () => {
  const sizes = [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ];

  for (const size of sizes) {
    test(`no horizontal overflow at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      for (const path of ['/', '/explore', '/leaderboards', '/settings']) {
        await page.goto(path);
        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          return doc.scrollWidth - doc.clientWidth;
        });
        expect(overflow, `${path} overflows at ${size.width}px`).toBeLessThanOrEqual(1);
      }
    });
  }

  test('shows bottom navigation on phones and sidebar on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  });
});

test.describe('preferences', () => {
  test('switches language and persists it', async ({ page }) => {
    await page.goto('/settings');
    await page.getByLabel('Language').selectOption('ja');
    await expect(page.getByRole('link', { name: 'ホーム' }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'ホーム' }).first()).toBeVisible();
  });

  test('switches theme and persists it', async ({ page }) => {
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Light' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('initialises preferences from system setting by default', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
