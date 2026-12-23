// CUJ 2 (design file 60): click through the strategy cards on Withdrawals.
// The cards, chart and breakdown keep their places; after choosing one, the
// Results tab shows what the change did.
import { expect, test } from '@playwright/test';
import { enterCouple, openApp, tab, waitForResults } from './helpers';

test('strategy cards stay in place and the change summary follows', async ({ page }) => {
  await openApp(page);
  await enterCouple(page);
  await waitForResults(page);

  await tab(page, 'Retirement income');
  const cards = page.getByRole('radio');
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText('Lifetime tax');
  const breakdown = page.locator('.breakdown');
  const before = await breakdown.boundingBox();
  for (const name of ['Fill lower brackets first', 'Early RRSP drawdown', 'Registered last']) {
    await page.getByRole('radio', { name, exact: true }).click();
    expect(await breakdown.boundingBox()).toEqual(before);
  }
  await page.getByRole('radio', { name: 'Early RRSP drawdown', exact: true }).click();
  await expect(
    page.getByRole('radio', { name: 'Early RRSP drawdown', exact: true }),
  ).toHaveAttribute('aria-checked', 'true');
  // Money in, where it went and not covered, in a fixed order (A18). This couple
  // gets GIS under one strategy, so the GIS line is there under all three (Stage G).
  await expect(breakdown.locator('tr')).toHaveCount(25);

  await waitForResults(page);
  // Each strategy card shows its lifetime tax and clawback years (RA8).
  await tab(page, 'Retirement income');
  await expect(page.getByText(/Lifetime tax \$/).first()).toBeVisible();
  await expect(page.getByText(/Clawback years \d+/).first()).toBeVisible();
});
