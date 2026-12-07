import { expect, test } from '@playwright/test';

test('confirmation dialog contains keyboard focus and restores the trigger on close', async ({ page }) => {
  await page.goto('/profile');
  const trigger = page.getByRole('button', { name: 'Delete all local data', exact: true });
  await trigger.focus();
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Delete all local data?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  await expect(page.locator('#root')).toHaveAttribute('inert', '');
  const close = dialog.getByRole('button', { name: 'Close', exact: true });
  const last = dialog.getByRole('button', { name: 'Delete everything', exact: true });
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
  await expect(trigger).toBeFocused();
});

test('mobile menu is scrollable and stays inside a short viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await page.goto('/');
  await page.getByRole('button', { name: /menu/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const layout = await dialog.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, viewport: innerHeight, scroll: element.scrollHeight > element.clientHeight };
  });
  expect(layout.top).toBeGreaterThanOrEqual(0);
  expect(layout.bottom).toBeLessThanOrEqual(layout.viewport + 1);
  expect(layout.scroll).toBe(true);
  await dialog.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(dialog).toHaveCount(0);
});
