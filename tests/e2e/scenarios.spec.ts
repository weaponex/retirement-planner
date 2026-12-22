// Saved scenarios (Stage SC, SC17): the sample plan named as a first scenario
// with Create Scenario, a clone renamed "Sell the cottage" with one change, the
// comparison on Results with its two tables' columns lined up, loading back and
// forth, a reload that finds every scenario, and an export and import of them
// all. On a phone the controls fit and the comparison has no sideways scroll.
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { tab, waitForResults, planButton } from './helpers';

const head = (page: Page) => page.locator('.app-header .scenario-name-head');

async function createAndClone(page: Page) {
  await page.getByRole('button', { name: 'Create Scenario' }).click();
  await page.getByLabel('Scenario name').fill('Keep the cottage');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(head(page)).toHaveText('Keep the cottage');
  await page.getByRole('button', { name: 'Manage Scenarios' }).click();
  const dialog = page.getByRole('dialog', { name: 'Manage Scenarios' });
  await dialog.getByRole('button', { name: 'Clone Keep the cottage' }).click();
  await dialog.getByLabel('Name for Scenario 2').fill('Sell the cottage');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await dialog.getByRole('button', { name: 'Load Sell the cottage' }).click();
  await expect(head(page)).toHaveText('Sell the cottage');
}

test('create, clone, compare, load, reload, export and import scenarios', async ({ page }) => {
  await page.goto('./');
  // The landing page offers no scenario, Settings or Export.
  await expect(page.getByRole('button', { name: /Scenario/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Export', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await waitForResults(page);
  await expect(page.getByText('Scenario 1')).toHaveCount(0);
  await createAndClone(page);

  // Two scenarios: the key in the header and the mark on shared fields (UX8).
  await expect(page.locator('.shared-key')).toHaveText('Same in every scenario');
  await tab(page, 'Household');
  const name = page.getByRole('region', { name: 'Spouse 1' }).getByLabel('Name');
  await expect(name).toHaveAccessibleDescription('Same in every scenario');

  // One change in the copy.
  await tab(page, 'Estate');
  const goal = page.getByLabel('Legacy goal', { exact: true });
  await goal.fill('750000');
  await goal.press('Tab');

  // The comparison on Results, its two tables' scenario columns lined up.
  await tab(page, 'Results');
  const compare = page.getByRole('region', { name: 'Compare scenarios' });
  await expect(compare).toContainText('Sell the cottage (open)');
  await expect(compare).toContainText('Keep the cottage');
  const differs = compare.getByRole('table', { name: 'What differs: Estate' });
  await expect(differs).toContainText('Legacy goal');
  await expect(compare).not.toContainText('Working out…', { timeout: 20_000 });
  const lefts = async (name: string | RegExp) =>
    (await compare.getByRole('table', { name }).locator('thead th').all()).map(
      async (th) => (await th.boundingBox())!.x,
    );
  const top = await Promise.all(await lefts('Each scenario’s outcome, today’s dollars'));
  const bottom = await Promise.all(await lefts('What differs: Estate'));
  expect(bottom.length).toBe(top.length);
  bottom.forEach((x, i) => expect(Math.abs(x - top[i]!)).toBeLessThan(1));

  // Loading back and forth keeps each scenario's own value.
  const dialog = page.getByRole('dialog', { name: 'Manage Scenarios' });
  await page.getByRole('button', { name: 'Manage Scenarios' }).click();
  await dialog.getByRole('button', { name: 'Load Keep the cottage' }).click();
  await tab(page, 'Estate');
  await expect(page.getByLabel('Legacy goal', { exact: true })).not.toHaveValue(/750,?000/);
  await page.getByRole('button', { name: 'Manage Scenarios' }).click();
  await dialog.getByRole('button', { name: 'Load Sell the cottage' }).click();
  await expect(page.getByLabel('Legacy goal', { exact: true })).toHaveValue(/750,?000/);

  // A reload finds every scenario.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v2') ?? ''))
    .toContain('Sell the cottage');
  await page.reload();
  await expect(head(page)).toHaveText('Sell the cottage');

  // Export and import every scenario.
  const exported = page.waitForEvent('download');
  await planButton(page, 'Export');
  const file = await (await exported).path();
  const saved = JSON.parse(await readFile(file, 'utf8'));
  expect(saved.scenarios.map((s: { name: string }) => s.name)).toEqual([
    'Keep the cottage',
    'Sell the cottage',
  ]);
  await planButton(page, 'Start a new plan');
  await page.getByRole('dialog').getByRole('button', { name: 'Start a new plan' }).click();
  // New's first step; Back shows the landing page with Import (UX4).
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.locator('input[type="file"]').first().setInputFiles(file);
  await expect(head(page)).toHaveText('Sell the cottage');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 393, height: 852 } });

  test('the scenario controls fit and the comparison has no sideways scroll', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    await waitForResults(page);
    await createAndClone(page);
    await expect(page.getByRole('button', { name: 'Manage Scenarios' })).toBeVisible();
    await tab(page, 'Results');
    await expect(page.getByRole('region', { name: 'Compare scenarios' })).toBeVisible();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(wide).toBe(false);
  });
});
