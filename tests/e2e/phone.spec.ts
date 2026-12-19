// The phone layout (stage PH, decisions PH1 to PH9) in a real browser at a
// phone's width: no screen scrolls sideways, the tabs and the results bar stay
// in view, the plan menu works, and an editor opens full screen. Every
// Settings section fits too, with no table cut off on the right.
import { expect, test } from '@playwright/test';
import { tab, waitForResults } from './helpers';

test.use({ viewport: { width: 375, height: 812 } });

const TABS = [
  'Household',
  'Savings',
  'Assets',
  'Spending',
  'Retirement income',
  'Estate',
  'Results',
];

test('the sample plan on a phone', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await waitForResults(page);

  // PH1: the app name and the menu button on one line, the plan buttons behind the menu;
  // the scenario control on a second line (SC17).
  const header = await page.locator('.app-header').boundingBox();
  expect(header!.height).toBeLessThan(115);
  const name = await page.locator('.app-name').boundingBox();
  const menu = await page.getByRole('button', { name: 'Plan menu' }).boundingBox();
  expect(Math.abs(name!.y + name!.height / 2 - (menu!.y + menu!.height / 2))).toBeLessThan(4);
  await expect(page.getByRole('button', { name: 'Export' })).toBeHidden();
  await page.getByRole('button', { name: 'Plan menu' }).click();
  await expect(page.getByRole('button', { name: 'Export' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Export' })).toBeHidden();

  for (const name of TABS) {
    await tab(page, name);
    // Nothing on any tab makes the page scroll sideways.
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide, `${name} is wider than the phone`).toBeLessThanOrEqual(375);
  }

  // PH2 and PH3: the tabs stay at the top and the results bar at the bottom.
  await tab(page, 'Spending');
  await page.evaluate(() => window.scrollTo(0, 1500));
  const tabs = await page.getByRole('navigation', { name: 'Plan' }).boundingBox();
  expect(tabs!.y).toBeLessThanOrEqual(1);
  const bar = page.getByRole('button', { name: /Open Results$/ });
  await expect(bar).toContainText('Spending covered');
  const box = await bar.boundingBox();
  // In view at the bottom: stuck to the screen's edge on a long tab, under the content on a short one.
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(812);

  // PH5: a spending group opens full screen; the back gesture closes it.
  await page.getByRole('button', { name: /^Edit Travel/ }).click();
  const editor = page.getByRole('dialog', { name: 'Travel' });
  await expect(editor).toBeVisible();
  const full = await editor.boundingBox();
  expect(full!.width).toBe(375);
  await page.waitForTimeout(50);
  await page.goBack();
  await expect(editor).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Plan' })).toBeVisible();

  await bar.click();
  await expect(page.locator('.goal-card').first()).toContainText('Every year to');
});

test('every Settings section fits a phone, with nothing cut off on the right', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'I understand' }).click();
  // Settings is in the plan menu once a plan is open (SC17).
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Plan menu' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const picker = page.locator('select', { has: page.locator('option', { hasText: 'Income tax' }) });
  const sections = await picker.locator('option').allInnerTexts();
  expect(sections.length).toBeGreaterThan(5);
  for (const name of sections) {
    await picker.selectOption({ label: name });
    // Nothing reaches past the screen's right edge, and no table needs a sideways scroll.
    const cut = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const past = [...document.querySelectorAll('.settings-body *')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > w + 0.5;
      }).length;
      const scrolls = [...document.querySelectorAll('.settings-body .scroll-x')].filter(
        (el) => el.scrollWidth > el.clientWidth + 1,
      ).length;
      return past + scrolls;
    });
    expect(cut, `${name} is cut off on a phone`).toBe(0);
  }
});
