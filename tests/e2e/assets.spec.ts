// CUJ 7 (Stage A): downsize the home and see it everywhere: the downsize
// year's breakdown on Withdrawals shows the sale and the purchase, and the
// after-tax legacy changes on Results.
import { expect, test } from '@playwright/test';
import { addAsset, enterCouple, openApp, tab, waitForResults } from './helpers';

test('a downsize shows in the breakdown and changes the legacy', async ({ page }) => {
  await openApp(page);
  await enterCouple(page);
  await addAsset(page, 'home', { value: '1200000' });
  await waitForResults(page);
  const legacy = page.locator('.goal-card').nth(1);
  const before = await legacy.textContent();

  // A downsize is added on Future plans (Stage EV, EV2) and edited in its sheet.
  await tab(page, 'Future plans');
  await page.getByRole('button', { name: '+ Add a future plan' }).click();
  await page.getByRole('menuitem', { name: 'Sell, downsize or rent out' }).click();
  await page.getByRole('menuitem', { name: 'Home' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByText('Downsize', { exact: true }).click();
  await sheet.getByRole('spinbutton', { name: 'Year' }).fill('2041');
  await sheet.getByLabel('Price', { exact: true }).fill('600000');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('To a $600,000 home')).toBeVisible();

  await waitForResults(page);
  await expect(legacy).not.toHaveText(before ?? '');

  await tab(page, 'Retirement income');
  await page.getByRole('slider', { name: 'Year' }).fill('2041');
  const breakdown = page.getByRole('table', { name: '2041 breakdown' });
  await expect(breakdown).toBeVisible();
  await expect(breakdown.getByRole('row', { name: /^Sales/ })).not.toContainText('$0');
  await expect(breakdown.getByRole('row', { name: /^Purchases/ })).not.toContainText('$0');
});

test('a purchase that can’t be paid is left out, and says so (PU1)', async ({ page }) => {
  await openApp(page);
  await enterCouple(page);
  await tab(page, 'Future plans');
  await page.getByRole('button', { name: '+ Add a future plan' }).click();
  await page.getByRole('menuitem', { name: 'Buy a property' }).click();
  await page.getByRole('menuitem', { name: 'Cottage or second home' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('spinbutton', { name: 'Year' }).first().fill('2032');
  await sheet.getByLabel('Price', { exact: true }).fill('5000000');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await waitForResults(page);
  await expect(page.getByText(/short years come from: buying/)).toBeVisible();
  await tab(page, 'Future plans');
  await expect(page.getByText('Can’t be paid · left out')).toBeVisible();
});

test('a saved plan whose downsize costs too much opens, and names the price (PU4)', async ({
  page,
}) => {
  await openApp(page);
  await enterCouple(page);
  await addAsset(page, 'home', { value: '800000' });
  await tab(page, 'Future plans');
  await page.getByRole('button', { name: '+ Add a future plan' }).click();
  await page.getByRole('menuitem', { name: 'Sell, downsize or rent out' }).click();
  await page.getByRole('menuitem', { name: 'Home' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByText('Downsize', { exact: true }).click();
  await sheet.getByRole('spinbutton', { name: 'Year' }).fill('2041');
  await sheet.getByLabel('Price', { exact: true }).fill('900000');
  await expect(sheet.getByText(/^Use \$800,000 or less/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v4') ?? ''))
    .toContain('900000');

  await page.reload();
  await tab(page, 'Results');
  await expect(page.getByText(/downsize price: Use \$800,000 or less/).first()).toBeVisible();
  await tab(page, 'Future plans');
  await page.getByRole('button', { name: /Downsize the/ }).click();
  // Focusing the box takes the commas out, so it is cleared once it has focus.
  const price = page.getByRole('dialog').getByLabel('Price', { exact: true });
  await price.click();
  await price.fill('800000');
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();
  await waitForResults(page);
});
