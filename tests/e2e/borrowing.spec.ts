// Stage D (DD15): a retired couple whose savings run out adds a reverse
// mortgage on the home. The shortfall clears, the warning names the years it
// borrows in, and the after-tax legacy falls by what is owed.
import { expect, test } from '@playwright/test';
import { addAsset, enterCouple, openApp, tab, waitForResults } from './helpers';

test('a reverse mortgage covers a shortfall, with a warning and a smaller legacy', async ({
  page,
}) => {
  await openApp(page);
  await enterCouple(page, { monthly: 6500, rrsp: 300000 });
  await addAsset(page, 'home', { value: '2000000' });
  await waitForResults(page);

  const spending = page.locator('.goal-card').first();
  const legacy = page.locator('.goal-card').nth(1);
  await expect(spending).toContainText('Short from');
  const before = await legacy.textContent();

  await tab(page, 'Assets');
  await page.getByRole('button', { name: /^Edit / }).click();
  await page.getByLabel('Borrow against it', { exact: true }).selectOption('reverse_mortgage');
  const loan = page.getByRole('group', { name: 'Borrowing against it' });
  await loan.getByLabel('Limit').fill('55');
  await loan.getByLabel('Interest rate').fill('6.5');
  await loan.getByLabel('Opens from age').fill('60');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText(/Reverse mortgage from age 60/)).toBeVisible();

  await waitForResults(page);
  await expect(spending).toContainText('Every year to');
  await expect(legacy).not.toHaveText(before ?? '');

  const warnings = page.getByRole('region', { name: 'Warnings' });
  await warnings.getByRole('button', { name: /^Warnings/ }).click();
  const warning = warnings.locator('[data-warning="borrows_against_property"]');
  await expect(warning).toContainText('Borrows against property');
  await expect(warning).toContainText(/first in \d{4}/);
  const first = /first in (\d{4})/.exec((await warning.textContent()) ?? '')![1]!;

  // The first year's breakdown counts it as money in; the estate takes off what is owed.
  await tab(page, 'Retirement income');
  await page.getByRole('slider', { name: 'Year' }).fill(first);
  const breakdown = page.getByRole('table', { name: `${first} breakdown` });
  await expect(
    breakdown.getByRole('row', { name: /^Borrowed against property/ }),
  ).not.toContainText('—');
  await tab(page, 'Estate');
  await page.getByRole('button', { name: 'See how it adds up' }).click();
  await page.getByLabel('View as table').check();
  await expect(
    page
      .getByRole('region', { name: 'Charts' })
      .getByRole('row', { name: /^HELOC and reverse mortgage/ }),
  ).toBeVisible();
});
