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
  await page.getByRole('menuitem', { name: 'Sell or downsize' }).click();
  await page.getByRole('menuitem', { name: 'Home' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByText('Downsize', { exact: true }).click();
  await sheet.getByRole('spinbutton', { name: 'Year' }).fill('2041');
  await sheet.getByLabel('New home’s price (today’s $)').fill('600000');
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
