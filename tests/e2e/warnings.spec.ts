// Warnings and tips on Results (design: Warnings, Warning contract M1; stage
// 6): a missed legacy goal shows as a warning with tips that link to their
// inputs, the badge counts the warnings, and clearing the goal clears the
// warning (the change summary line was removed, RA8).
import { expect, test } from '@playwright/test';
import { enterCouple, openApp, tab, waitForResults } from './helpers';

test('a warning lists its tips, links to an input, and clears when the goal is lowered', async ({
  page,
}) => {
  await openApp(page);
  await enterCouple(page);
  await tab(page, 'Estate');
  await page.getByLabel('Legacy goal', { exact: true }).fill('5000000');
  await waitForResults(page);

  const card = page.getByRole('region', { name: 'Warnings' });
  await card.getByRole('button', { name: /^Warnings/ }).click();
  const warning = card.locator('[data-warning="legacy_missed"]');
  await expect(warning).toContainText('Legacy goal missed');
  await expect(warning).toContainText('Under these assumptions');
  // Tips follow in the Worker's second message.
  await expect(warning.getByText('What moves it most:')).toBeVisible({ timeout: 15_000 });
  const count = await card.locator('[data-warning]').count();
  await expect(
    page.getByRole('navigation', { name: 'Plan' }).locator('.badge-warnings'),
  ).toHaveText(String(count));
  if (process.env.WARNINGS_SHOT) await card.screenshot({ path: process.env.WARNINGS_SHOT });

  await warning.locator('.warning-tips button').first().click();
  await expect(page.locator(':focus')).toBeVisible();

  await tab(page, 'Estate');
  const goal = page.getByLabel('Legacy goal', { exact: true });
  await goal.click(); // focus first: focusing redraws the field with its plain value
  await goal.fill('0');
  await expect(goal).toHaveValue('0');
  await waitForResults(page);
  await expect(card.locator('[data-warning="legacy_missed"]')).toHaveCount(0);
});
