// The two cases from user feedback (Stage HC): sell the home after a downsize, and rent out the
// home, live elsewhere, then sell it. Entered on a computer and on a phone.
import { expect, test, type Page } from '@playwright/test';
import { addAsset, enterCouple, openApp, tab, waitForResults } from './helpers';

async function planHome(page: Page) {
  await openApp(page);
  await enterCouple(page);
  await addAsset(page, 'home', { value: '900000' });
  await tab(page, 'Future plans');
  await page.getByRole('button', { name: '+ Add a future plan' }).click();
  await page.getByRole('menuitem', { name: 'Sell, downsize or rent out' }).click();
  await page.getByRole('menuitem', { name: 'Home' }).click();
  return page.getByRole('dialog');
}

async function bothCases(page: Page) {
  const sheet = await planHome(page);
  await sheet.getByText('Downsize', { exact: true }).click();
  await sheet.getByRole('spinbutton', { name: 'Year' }).fill('2036');
  await sheet.getByLabel('Price', { exact: true }).fill('500000');
  await sheet.getByText('Sell the next home too').click();
  await sheet.getByRole('spinbutton', { name: 'Year' }).nth(1).fill('2050');
  await sheet.getByText('We’ll pay rent', { exact: true }).click();
  await sheet.getByLabel('Rent you pay').fill('2500');
  expect(await sheet.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('button', { name: /Downsize the Home/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Sell the next home/ })).toBeVisible();
  await waitForResults(page);
  const legacy = page.locator('.goal-card').nth(1);
  const downsized = await legacy.textContent();

  // The same home, rented out instead, with the same years.
  await tab(page, 'Future plans');
  await page.getByRole('button', { name: /Downsize the Home/ }).click();
  await sheet.getByText('Rent it out', { exact: true }).click();
  await sheet.getByLabel('Rent you collect').fill('3000');
  await expect(sheet.getByText(/growth up to 2036 is tax-free/)).toBeVisible();
  expect(await sheet.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('A rental since 2036')).toBeVisible();
  await waitForResults(page);
  await expect(legacy).not.toHaveText(downsized ?? '');
}

test('sell after a downsize, then rent out the home and sell it', async ({ page }) => {
  await bothCases(page);
});

test('a home left with nowhere to live is named, and one tap answers it', async ({ page }) => {
  const sheet = await planHome(page);
  await sheet.getByRole('spinbutton', { name: 'Year' }).fill('2036');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('No home from 2036, and no rent counted')).toBeVisible();
  await page.getByRole('button', { name: 'We won’t pay for housing' }).click();
  await expect(page.getByText('No home from 2036, and no rent counted')).toBeHidden();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('both cases can be entered', async ({ page }) => {
    await bothCases(page);
  });
});
