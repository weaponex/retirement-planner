// Dark mode in the built app (UX26): the page is dark from its first draw on a
// dark device, the menu overrides it, and the choice survives a reload.
import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

const LIGHT = 'rgb(245, 248, 252)';
const DARK = 'rgb(10, 15, 28)';

test('follows the device, then the choice in the menu', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openApp(page, { start: 'sample' });
  const body = page.locator('body');
  await expect(body).toHaveCSS('background-color', DARK);

  await page.getByRole('button', { name: 'Plan menu' }).click();
  await page.getByText('Light', { exact: true }).click();
  await expect(body).toHaveCSS('background-color', LIGHT);
  // The plan is saved a moment after it loads.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v4') ?? ''))
    .toContain('Alex');
  await page.reload();
  await expect(body).toHaveCSS('background-color', LIGHT);

  await page.getByRole('button', { name: 'Plan menu' }).click();
  await page.getByText('Automatic', { exact: true }).click();
  await expect(body).toHaveCSS('background-color', DARK);
});

test('a dialog covers the results bar', async ({ page }) => {
  await openApp(page, { start: 'sample' });
  await page.getByRole('button', { name: 'Name this scenario' }).click();
  const covered = await page.locator('.results-bar').evaluate((bar) => {
    const r = bar.getBoundingClientRect();
    return !bar.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  expect(covered).toBe(true);
});

test('is dark before the app has loaded', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  // The app's own script never arrives; the page's colours must not wait for it.
  await page.route(/assets\/index-.*\.js$/, (route) => route.abort());
  await page.goto('./');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK);
});
