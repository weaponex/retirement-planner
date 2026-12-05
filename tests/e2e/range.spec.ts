// Stage R (R5, R7): after the main results and the tips, the Worker works out
// the range of outcomes in the background and the Results tab shows it.
import { expect, test } from '@playwright/test';
import { enterCouple, openApp, tab, waitForResults } from './helpers';

/** 500 runs take several seconds in the Worker. */
const RANGE_TIMEOUT = 60_000;

test('the range of outcomes arrives after the results, with a chart and a table', async ({
  page,
}) => {
  test.setTimeout(RANGE_TIMEOUT + 30_000);
  await openApp(page);
  await enterCouple(page, { monthly: 5000, rrsp: 600000 });
  await waitForResults(page);
  await tab(page, 'Results');
  const range = page.getByRole('region', { name: 'Range of outcomes' });
  await expect(range).toContainText(/Spending covered to the end in \d+ of 100 runs/, {
    timeout: RANGE_TIMEOUT,
  });
  await expect(range).toContainText('500 runs.');
  await expect(range.locator('.recharts-surface')).toBeVisible();
  await range.getByLabel('View as table').check();
  await expect(range.getByRole('table')).toContainText('Median');
});
