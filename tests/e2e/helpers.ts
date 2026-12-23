// Shared steps for the journey tests: a made-up couple entered through the
// screens, as a user would (the sample plan has its own journey, `sample.spec.ts`).
import { expect, type Page } from '@playwright/test';

export interface Couple {
  birthYears?: [number, number];
  targets?: [number, number];
  monthly?: number;
  rrsp?: number;
}

/**
 * Opens the app on the landing page and starts (UX4): `new` (the default) takes
 * New's two steps for a couple with no names; `sample` loads the sample plan.
 */
export async function openApp(page: Page, { start = 'new' }: { start?: 'new' | 'sample' } = {}) {
  await page.goto('./');
  if (start === 'sample') {
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    return;
  }
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('button', { name: /^The two of us/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
}

/** Clicks a plan button (New, Sample, Import, Export, Settings), opening the ⋯ menu first when it is folded (PH1, UX14). */
export async function planButton(page: Page, name: string) {
  const toggle = page.getByRole('button', { name: 'Plan menu' });
  if ((await toggle.isVisible()) && (await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click();
  }
  await page.getByRole('button', { name, exact: true }).click();
}

export async function tab(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Plan' }).getByRole('button', { name }).click();
}

/** Opens a closed section on the current tab (every section starts closed, AR2-S6). */
export async function openSection(page: Page, title: string) {
  await page.getByRole('button', { name: new RegExp(`^${title}`), expanded: false }).click();
}

/** Enters a minimal, complete plan: two retired spouses, born in Canada, an RRSP and one spending total. */
export async function enterCouple(page: Page, c: Couple = {}) {
  const [b0, b1] = c.birthYears ?? [1961, 1963];
  await tab(page, 'Household');
  const spouse = (i: number) => page.getByRole('region', { name: `Spouse ${i + 1}` });
  for (const [i, name, born, month, sex, cpp] of [
    [0, 'Alex', b0, '4', 'M', '1400'],
    [1, 'Sam', b1, '9', 'F', '1000'],
  ] as const) {
    // A phone shows one spouse at a time (IF5).
    const who = page.getByRole('group', { name: 'Whose details' });
    if (await who.isVisible()) await who.locator('label').nth(i).click();
    const s = spouse(i);
    await s.getByLabel('Name').fill(name);
    await s.getByLabel('Birth month').selectOption(month);
    await s.getByLabel('Birth year').fill(String(born));
    await s.getByText(sex === 'F' ? 'Female' : 'Male', { exact: true }).click();
    // Already retired: retires this year (UX9's picker).
    await s.getByLabel('Retires at age').selectOption('retired');
    if (c.targets) {
      await s.getByLabel(/^Life expectancy target/).selectOption(String(c.targets[i]));
    }
    await s.getByLabel('CPP at 70 (monthly estimate)', { exact: true }).fill(cpp);
  }

  await tab(page, 'Spending');
  await page.getByText('One total', { exact: true }).click();
  await page.getByLabel('Monthly spending in the active years').fill(String(c.monthly ?? 5000));

  await tab(page, 'Savings');
  await openSection(page, 'Accounts');
  // Every plan starts with each spouse's RRSP, TFSA, LIRA and non-registered account.
  await page.getByLabel("Alex's RRSP balance").fill(String(c.rrsp ?? 500000));
}

/** Waits until the Results tab's badge says the results are up to date. */
export async function waitForResults(page: Page) {
  await tab(page, 'Results');
  await expect(page.getByRole('status')).toHaveText('Up to date · updates as you edit', {
    timeout: 15_000,
  });
}

/** Adds an owned asset of `kind` on the Assets tab, owned now at `value`. */
export async function addAsset(page: Page, kind: string, a: { value: string }) {
  const names: Record<string, string> = {
    home: 'Home',
    cottage: 'Cottage or second home',
    rental: 'Rental property',
    vehicle: 'Vehicle',
    other: 'Other asset',
  };
  await tab(page, 'Assets');
  await page
    .getByRole('group', { name: 'Add asset' })
    .getByRole('button', { name: names[kind]!, exact: true })
    .click();
  await page.getByLabel('Value today').fill(a.value);
  await page.getByRole('button', { name: 'Done' }).click();
}
