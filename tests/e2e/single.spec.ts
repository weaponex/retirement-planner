// CUJ 8 (Stage S, SS13): a widowed person plans alone. Removing spouse 2 is refused
// while spouse 2 owns an account, with a link to it; once it is removed, the
// plan is for one person, with a CPP survivor benefit, one person's tax and no
// survivor section on the Estate tab.
import { expect, test } from '@playwright/test';
import { openApp, openSection, tab, waitForResults } from './helpers';

test('a widowed person plans alone', async ({ page }) => {
  await openApp(page);

  // Spouse 2 owns something: the switch is refused, with a link to it.
  await tab(page, 'Savings');
  await openSection(page, 'Accounts');
  await page.getByLabel("Spouse 2's TFSA balance").fill('10000');
  await tab(page, 'Household');
  await page.getByRole('button', { name: 'Remove Spouse 2' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove Spouse 2' }).click();
  const refusal = page.getByRole('alert');
  await expect(refusal).toContainText('owned by spouse 2');
  await refusal.getByRole('button', { name: "Spouse 2's TFSA" }).click();
  await page.getByRole('button', { name: "Remove Spouse 2's TFSA" }).click();

  // Now the plan is for one person.
  await tab(page, 'Household');
  await page.getByRole('button', { name: 'Remove Spouse 2' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove Spouse 2' }).click();
  await expect(page.getByRole('region', { name: 'Spouse 2' })).toHaveCount(0);
  const you = page.getByRole('region', { name: 'You' });
  const born = 1958;
  await you.getByLabel('Name').fill('Pat');
  await you.getByLabel('Birth month').selectOption('6');
  await you.getByLabel('Birth year').fill(String(born));
  await you.getByText('Female', { exact: true }).click();
  await you.getByLabel('Retires at age').selectOption('retired');
  await you.getByLabel('CPP at 70 (monthly estimate)', { exact: true }).fill('900');
  await page
    .getByRole('region', { name: 'Paid to you as a survivor' })
    .getByLabel(/^CPP survivor benefit/)
    .fill('600');

  await tab(page, 'Spending');
  await page.getByText('One total', { exact: true }).click();
  await page.getByLabel('Monthly spending in the active years').fill('3500');
  await tab(page, 'Savings');
  await openSection(page, 'Accounts');
  await page.getByLabel("Pat's RRSP balance").fill('400000');

  // Results show one person's tax.
  await waitForResults(page);
  await page.getByRole('tab', { name: 'Tax', exact: true }).click();
  const charts = page.getByRole('region', { name: 'Charts' });
  await charts.getByText('View as table', { exact: true }).click();
  await expect(charts.locator('table.chart-table thead th')).toHaveText(['Year', 'Pat']);

  // No survivor section on the Estate tab.
  await tab(page, 'Estate');
  await expect(page.getByRole('heading', { name: 'What you leave behind' })).toBeVisible();
  await expect(page.getByText('When one of you dies')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^How tax, benefits and probate/ })).toBeVisible();
});
