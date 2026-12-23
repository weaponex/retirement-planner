// The landing page (UX4): the first visit shows it with its images and makes
// no request outside the app; New makes a couple with names; Sample loads the
// sample; "How this works" opens; nothing scrolls sideways on a phone.
import { expect, test } from '@playwright/test';

test('the landing page: first visit, New, How this works', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost:')) outside.push(r.url());
  });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /Sketch your retirement/ })).toBeVisible();
  const images = page.getByRole('img');
  await expect(images).toHaveCount(3);
  for (const img of await images.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(100);
  }

  await page.getByRole('contentinfo').getByRole('button', { name: 'How this works' }).click();
  await expect(page.getByRole('dialog', { name: 'How this works' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('button', { name: /^The two of us/ }).click();
  await page.getByLabel('First name').fill('Robin');
  await page.getByLabel('Second name').fill('Kai');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('.household-names')).toHaveText('Robin and Kai');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v3') ?? ''))
    .toContain('Kai');
  await page.reload();
  await expect(page.locator('.household-names')).toHaveText('Robin and Kai');
  expect(outside).toEqual([]);
});

test('the logo shows, and the tab and home-screen icons load (UX15)', async ({ page }) => {
  await page.goto('./');
  const logo = page.locator('.app-header .logo');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  for (const rel of ['icon', 'apple-touch-icon']) {
    const href = await page.locator(`link[rel="${rel}"]`).getAttribute('href');
    const reply = await page.request.get(new URL(href!, page.url()).href);
    expect(reply.headers()['content-type']).toMatch(/^image\//);
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 393, height: 852 } });

  test('the landing page fits, and Sample loads the sample', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { name: /Sketch your retirement/ })).toBeVisible();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(393);
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    await expect(page.locator('.phone-title')).toHaveText('Alex and Sam');
  });
});
