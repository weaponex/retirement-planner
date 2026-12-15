// CUJ 1 with the sample plan (stage 7): a first visit loads the made-up
// couple, sees results, and finds the plan again after a reload, saved in the
// browser. A rule value changed in Settings survives the reload too. Starting
// a new plan then empties it, and the empty plan is what a reload finds.
import { expect, test } from '@playwright/test';
import { tab, waitForResults } from './helpers';

test('the sample plan loads, runs and is still there after a reload', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await expect(page.locator('.household-names')).toHaveText('Alex and Sam');
  await waitForResults(page);
  await tab(page, 'Results');
  await expect(page.locator('.goal-card').first()).toContainText('Your spending is covered in all');

  await tab(page, 'Assets');
  await expect(page.getByText('Home', { exact: true }).first()).toBeVisible();

  // The results bar shows on a desktop too (RA6).
  const bar = page.getByRole('button', { name: /Open Results$/ });
  await expect(bar).toBeVisible();
  await expect(bar).toContainText('Spending covered');
  // On a long tab it stays at the bottom of the window while the page scrolls.
  await tab(page, 'Household');
  const box = (await bar.boundingBox())!;
  expect(Math.round(box.y + box.height)).toBe(page.viewportSize()!.height);

  // A rule value changed in Settings is part of the saved plan.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Rule sections' })
    .getByRole('button', { name: /^RRSP, RRIF, LIRA and LIF/ })
    .click();
  const row = page.locator('[data-key="federal.tfsa.annual_limit"]');
  await row.getByLabel('New TFSA room each year').fill('7500');
  await row.getByLabel('New TFSA room each year').press('Enter');
  await expect(row).toContainText('Changed');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v1') ?? ''))
    .toContain('federal.tfsa.annual_limit');

  await page.reload();
  await expect(page.locator('.household-names')).toHaveText('Alex and Sam');
  await expect(page.getByRole('button', { name: /Tax year \d+ · 1 value changed/ })).toBeVisible();

  // Starting a new plan empties it, Settings changes included, for good.
  await page.getByRole('button', { name: 'Start a new plan' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start a new plan' }).click();
  await expect(
    page.getByRole('heading', { name: /Plan your retirement in Ontario/ }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v1') ?? ''))
    .not.toContain('Alex');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: /Plan your retirement in Ontario/ }),
  ).toBeVisible();
  await expect(page.locator('.household-names')).toHaveCount(0);
});
