import { test, expect } from '@playwright/test';

test('ad-disabled application does not request third-party resources', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  const record = (url: string) => {
    const target = new URL(url);
    if (['http:', 'https:', 'ws:', 'wss:'].includes(target.protocol) && target.origin !== origin) {
      external.push(target.origin);
      return true;
    }
    return false;
  };
  page.on('websocket', socket => { record(socket.url()); });
  await context.route('**/*', async route => {
    if (record(route.request().url())) await route.abort();
    else await route.continue();
  });
  for (const path of ['/', '/explore', '/leaderboards', '/statistics', '/profile', '/favorites', '/settings', '/help', '/about', '/games/reaction-time', '/games/beat-accuracy/play']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (process.env.E2E_BUILT === '1') await expect(page.locator('[data-ad-slot]')).toHaveCount(0);
  }
  expect(external).toEqual([]);
});

test('built static CSP blocks unapproved inline scripts', async ({ page }) => {
  test.skip(process.env.E2E_BUILT !== '1', 'CSP fallback is applied only to built output');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /script-src 'self'/);
  const executed = await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'document.documentElement.dataset.axiesCspProbe = "executed"';
    document.head.appendChild(script);
    script.remove();
    return document.documentElement.dataset.axiesCspProbe;
  });
  expect(executed).toBeUndefined();
});
