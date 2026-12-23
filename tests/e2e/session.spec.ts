// A whole session in a real browser: enter a plan that runs short, edit it
// fast while it updates, export it, reload the page (the plan was saved in the
// browser, stage 7), clear the browser's storage and import the file (CUJ 5)
// and get the same results, download the audit workbook, move the
// year with the keyboard, and check every tab at phone width.
import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { enterCouple, openApp, tab, waitForResults, planButton } from './helpers';

const TABS = [
  'Household',
  'Savings',
  'Assets',
  'Spending',
  'Retirement income',
  'Estate',
  'Results',
];

/** The Results page's text, to compare two runs of the same plan (a loaded plan has no change summary). */
async function headline(page: Page) {
  await waitForResults(page);
  // The warnings' tips arrive in their own message after the result; wait for them.
  await expect(page.getByText('Finding tips…')).toHaveCount(0);
  // The what-ifs arrive in their own message (WI1); wait for Goal 3.
  await expect(page.getByText('Working out the what-ifs…')).toHaveCount(0);
  const text = await page.locator('main').evaluate((main) => {
    const copy = main.cloneNode(true) as HTMLElement;
    document.body.append(copy);
    const t = copy.innerText;
    copy.remove();
    return t;
  });
  return text;
}

test('a session: short plan, fast edits, export, reload, import, audit, keyboard', async ({
  page,
}) => {
  await openApp(page);
  await enterCouple(page, { monthly: 15000, rrsp: 300000 });
  await waitForResults(page);
  await expect(page.getByText(/money runs out at/)).toBeVisible();

  // Typing quickly: only the last value counts, and the results catch up.
  await tab(page, 'Spending');
  const monthly = page.getByLabel('Monthly spending in the active years');
  for (const v of ['9000', '12000', '7000', '14000']) await monthly.fill(v);
  const before = await headline(page);

  // Export; the plan also saves in the browser a second after the last edit.
  const exported = page.waitForEvent('download');
  await planButton(page, 'Export');
  const file = await (await exported).path();
  expect(
    JSON.parse(await readFile(file, 'utf8')).scenarios[0].inputs.spending.monthlyTotalToday,
  ).toBe(14000);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('rp.plan.v4') ?? ''))
    .toContain('"monthlyTotalToday":14000');

  // Reload: the saved plan comes back, with the same results.
  await page.reload();
  await tab(page, 'Results');
  expect(await headline(page)).toBe(before);

  // CUJ 5: the browser's storage is cleared; the plan is gone until the file is imported.
  await page.evaluate(() => localStorage.removeItem('rp.plan.v4'));
  await page.reload();
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible();
  await page.locator('input[type="file"]').first().setInputFiles(file);
  expect(await headline(page)).toBe(before);

  // The audit workbook is a zip (an .xlsx) named after the couple and the time.
  const audit = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download the audit workbook (.xlsx)' }).click();
  const dl = await audit;
  expect(dl.suggestedFilename()).toMatch(
    /^retirement-plan-audit-Alex-and-Sam-\d{4}-\d{2}-\d{2}-\d{6}\.xlsx$/,
  );
  const bytes = await readFile(await dl.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  expect(bytes.byteLength).toBeGreaterThan(10_000);

  // The year moves with the keyboard and stops at the ends; the breakdown follows.
  await tab(page, 'Retirement income');
  const slider = page.locator('#year-slider');
  await slider.focus();
  await page.keyboard.press('Home');
  const first = Number(await slider.inputValue());
  await page.keyboard.press('ArrowLeft');
  expect(Number(await slider.inputValue())).toBe(first);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('table', { name: `${first + 1} breakdown` })).toBeVisible();
  await page.keyboard.press('End');
  const last = Number(await slider.inputValue());
  await page.keyboard.press('ArrowRight');
  expect(Number(await slider.inputValue())).toBe(last);
  await expect(page.getByRole('table', { name: `${last} breakdown` })).toBeVisible();
  const check = await page.locator('.breakdown-check').innerText();
  const [a, b, c] = [...check.matchAll(/\$([\d,]+)/g)].map((m) => Number(m[1]!.replace(/,/g, '')));
  expect(Math.abs(a! + b! - c!)).toBeLessThanOrEqual(1);
});

test('every tab fits a phone screen with no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openApp(page);
  await enterCouple(page);
  await waitForResults(page);
  for (const name of TABS) {
    await tab(page, name);
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide, name).toBeLessThanOrEqual(1);
  }
});

test('tabbing into a money box replaces its number; clicking keeps it', async ({ page }) => {
  await openApp(page);
  await enterCouple(page);
  // Moves focus to the control just before `box`, then presses Tab.
  const tabInto = async (box: Locator) => {
    await box.evaluate((el) => {
      const all = [...document.querySelectorAll<HTMLElement>('button, input, select, a[href]')];
      const before = all.slice(0, all.indexOf(el as HTMLElement)).filter((x) => x.tabIndex >= 0);
      before.at(-1)!.focus();
    });
    await page.keyboard.press('Tab');
    await expect(box).toBeFocused();
  };
  const replaces = async (box: Locator, typed: string) => {
    await box.blur();
    await expect(box).toHaveValue(/,/);
    await tabInto(box);
    await page.keyboard.type(typed);
    await expect(box).toHaveValue(typed);
  };
  await replaces(page.getByLabel("Alex's RRSP balance"), '7000');
  // A click puts the cursor in the number, so typing adds to it.
  const balance = page.getByLabel("Alex's RRSP balance");
  await balance.blur();
  await expect(balance).toHaveValue('7,000');
  await balance.click();
  await page.keyboard.press('End');
  await page.keyboard.type('5');
  await expect(balance).toHaveValue('70005');

  await tab(page, 'Household');
  await replaces(page.getByLabel('CPP at 70 (monthly estimate)', { exact: true }).first(), '900');
  await tab(page, 'Estate');
  const goal = page.getByLabel('Legacy goal', { exact: true });
  await goal.fill('250000');
  await goal.blur();
  await replaces(goal, '9000');
});
