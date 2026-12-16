// Saved scenarios (Stage SC): the sample plan, a copy renamed "Sell the
// cottage" with one change, the comparison on Results, switching back and
// forth, a reload that finds every scenario, and an export and import of them
// all. On a phone the name shows and the comparison has no sideways scroll.
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { tab, waitForResults } from './helpers';

test('save, compare, switch, reload, export and import scenarios', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await waitForResults(page);

  // A copy of the plan, renamed at once.
  await page.getByRole('button', { name: /^Scenario: Scenario 1/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Scenarios' });
  await dialog.getByRole('button', { name: 'New scenario (a copy of Scenario 1)' }).click();
  await dialog.getByLabel('Name for Scenario 2').fill('Sell the cottage');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('button', { name: /^Scenario: Sell the cottage/ })).toBeVisible();

  // One change in the copy.
  await tab(page, 'Estate');
  const goal = page.getByLabel('Legacy goal');
  await goal.fill('750000');
  await goal.press('Tab');

  // The comparison on Results.
  await tab(page, 'Results');
  const compare = page.getByRole('region', { name: 'Compare scenarios' });
  await expect(compare).toContainText('Sell the cottage (open)');
  await expect(compare).toContainText('Scenario 1');
  await expect(compare.getByRole('table', { name: 'What differs: Estate' })).toContainText(
    'Legacy goal',
  );
  await expect(compare).not.toContainText('Working out…', { timeout: 20_000 });

  // Switching back and forth keeps each scenario's own value.
  await page.getByRole('button', { name: /^Scenario: Sell the cottage/ }).click();
  await dialog.getByRole('button', { name: 'Open' }).click();
  await tab(page, 'Estate');
  await expect(page.getByLabel('Legacy goal')).not.toHaveValue(/750,?000/);
  await page.getByRole('button', { name: /^Scenario: Scenario 1/ }).click();
  await dialog.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByLabel('Legacy goal')).toHaveValue(/750,?000/);

  // A reload finds every scenario.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v2') ?? ''))
    .toContain('Sell the cottage');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Scenario: Sell the cottage/ })).toBeVisible();

  // Export and import every scenario.
  const exported = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const file = await (await exported).path();
  const saved = JSON.parse(await readFile(file, 'utf8'));
  expect(saved.scenarios.map((s: { name: string }) => s.name)).toEqual([
    'Scenario 1',
    'Sell the cottage',
  ]);
  await page.getByRole('button', { name: 'Start a new plan' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start a new plan' }).click();
  await page.locator('input[type="file"]').first().setInputFiles(file);
  await expect(page.getByRole('button', { name: /^Scenario: Sell the cottage/ })).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 393, height: 852 } });

  test('the scenario name shows and the comparison has no sideways scroll', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'I understand' }).click();
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    await waitForResults(page);
    await page.getByRole('button', { name: /^Scenario: Scenario 1/ }).click();
    await page
      .getByRole('dialog', { name: 'Scenarios' })
      .getByRole('button', { name: /New scenario/ })
      .click();
    await page
      .getByRole('dialog', { name: 'Scenarios' })
      .getByRole('button', { name: 'Done' })
      .click();
    await expect(page.getByRole('button', { name: /^Scenario: Scenario 2/ })).toBeVisible();
    await tab(page, 'Results');
    await expect(page.getByRole('region', { name: 'Compare scenarios' })).toBeVisible();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(wide).toBe(false);
  });
});
