// "How this works" (HW6, HW7): from a goal to its entry and back to the same
// chart, with the browser's Back too; nothing scrolls sideways on a phone.
import { expect, test, type Page } from '@playwright/test';

async function results(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: /Look around with a sample/ }).click();
  await page
    .getByRole('navigation', { name: 'Plan' })
    .getByRole('button', { name: /^Results/ })
    .click();
  await expect(page.getByText('GOAL 3')).toBeVisible();
}

async function thereAndBack(page: Page) {
  await results(page);
  await page.getByRole('tab', { name: 'Estate' }).click();
  const link = page.getByRole('button', { name: /^Tax at the last death/ }).first();
  await link.click();
  const how = page.getByRole('dialog', { name: 'How this works' });
  const heading = how.getByRole('heading', { name: /^Tax and probate/ });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  expect(await how.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await how.getByRole('button', { name: 'Close' }).click();
  await expect(how).toHaveCount(0);
  await expect(link).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Estate' })).toHaveAttribute('aria-selected', 'true');

  // Back closes the page and stays in the app.
  await link.click();
  await expect(how).toBeVisible();
  await page.waitForTimeout(50);
  await page.goBack();
  await expect(how).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Estate' })).toHaveAttribute('aria-selected', 'true');
}

test('from a goal to its entry and back to the same chart', async ({ page }) => {
  await thereAndBack(page);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('the entry opens in view, fits, and Back returns to Results', async ({ page }) => {
    await thereAndBack(page);
  });
});
