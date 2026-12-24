// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { singleScenario } from '../../src/state/scenarios';
import { setAt } from '../../src/state/draft';
import { money } from '../../src/state/format';
import { RUN_DELAY_MS } from '../../src/state/store';
import { bundledConfig } from '../../src/ui/config';
import { SECTIONS } from '../../src/ui/settings/SettingsScreen';
import { completePlan, singlePlan } from './helpers/draftPlan';
import { estateMoney } from '../../src/ui/charts/charts';
import { renderApp } from './helpers/renderApp';

beforeEach(() => {
  vi.useFakeTimers();
  // Recharts measures its container; happy-dom has no layout.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
/** Undoes markUnchecked after each test. */
const restores: (() => void)[] = [];
/**
 * Marks one bundled default as not yet checked, for the tests of the notice
 * and the Settings filter (every bundled default is validated).
 */
function markUnchecked(key: string) {
  const v = bundledConfig().entries.get(key)!.validation as Record<string, string>;
  const old = { ...v };
  for (const k of Object.keys(v)) delete v[k];
  v.status = 'unvalidated';
  restores.push(() => {
    delete v.status;
    Object.assign(v, old);
  });
}

afterEach(() => {
  restores.splice(0).forEach((r) => r());
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

const nav = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Plan' })).getByRole('button', {
      name: new RegExp(`^${name}`),
    }),
  );
const open = (title: string) =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${title}`) }));
/** Lets the 500 ms pause pass, so the store sends the run. */
const settle = () => act(() => vi.advanceTimersByTime(RUN_DELAY_MS));
/** Opens a Settings section from the section list (AR2-T1). */
const section = (title: string) =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Rule sections' })).getByRole('button', {
      name: new RegExp(`^${title}`),
    }),
  );
const spouse = (i: number) => screen.getByRole('region', { name: `Spouse ${i + 1}` });
/** New on the landing page, then its two steps: a couple, no names (UX4). */
const newPlan = () => {
  fireEvent.click(screen.getByRole('button', { name: 'New' }));
  fireEvent.click(screen.getByRole('button', { name: /^The two of us/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
};

describe('the app shell', () => {
  it('opens an empty plan on the landing page, then the Household tab', () => {
    const { store } = renderApp();
    expect(screen.getByRole('heading', { name: /Sketch your retirement/ })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Plan' })).toBeNull();
    newPlan();
    expect(screen.getByRole('region', { name: 'Spouse 1' })).toBeTruthy();
    expect(screen.getByText('Incomplete')).toBeTruthy();
    nav('Results');
    expect(screen.getByRole('status').textContent).toContain('Enter the missing details');
    fireEvent.click(screen.getByRole('button', { name: 'Birth year, Spouse 1: not entered yet' }));
    expect(store.getState()).toMatchObject({ view: 'household', focus: 'spouses.0.birthYear' });
    // Under the field, the message drops the field's name, which the label shows (RA5).
    const field = document.querySelector('[data-path="spouses.0.birthYear"]')!;
    expect(field.querySelector('.message')!.textContent).toBe('Not entered yet');
  });

  it('shows the household names and the notice, which opens Settings (UX7)', () => {
    markUnchecked('federal.payroll.ei.rate');
    const { store } = renderApp(completePlan());
    expect(screen.getByText('Alex and Sam')).toBeTruthy();
    // No tax-year chip: notices show only when they apply.
    expect(screen.queryByRole('button', { name: /Tax year/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'See Settings' }));
    expect(store.getState().view).toBe('settings');
    expect(screen.queryByRole('button', { name: 'Load sample plan' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back to plan' }));
    expect(
      (screen.getByRole('button', { name: 'Load sample plan' }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('loads the sample plan at once into an empty plan, and after confirming over one (stage 7)', () => {
    const { store } = renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Sample' }));
    expect(store.getState().inputs.spouses.map((x) => x.name)).toEqual(['Alex', 'Sam']);
    expect(store.getState().missing).toEqual([]);
    store.getState().setInput('spouses.0.name', 'Robin');
    fireEvent.click(screen.getByRole('button', { name: 'Load sample plan' }));
    expect(screen.getByRole('dialog', { name: 'Replace this plan with the sample?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.getState().inputs.spouses[0]!.name).toBe('Robin');
    fireEvent.click(screen.getByRole('button', { name: 'Load sample plan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Replace the plan' }));
    expect(store.getState().inputs.spouses[0]!.name).toBe('Alex');
  });

  it('starts a new plan after confirming, on New’s first step', () => {
    const { store } = renderApp(completePlan());
    store.getState().setRule('federal.tfsa.annual_limit', 7500);
    nav('Spending');
    fireEvent.click(screen.getByRole('button', { name: 'Start a new plan' }));
    expect(screen.getByRole('dialog', { name: 'Start a new plan?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.getState().inputs.spouses[0]!.name).toBe('Alex');
    fireEvent.click(screen.getByRole('button', { name: 'Start a new plan' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Start a new plan' }),
    );
    expect(store.getState().inputs.spouses.every((x) => x.birthYear === null)).toBe(true);
    expect(store.getState().inputs.ruleOverrides).toEqual({});
    expect(store.getState().view).toBe('household');
    expect(screen.getByRole('heading', { name: 'Who is the plan for?' })).toBeTruthy();
  });

  it('says when the browser can’t keep the plan, and offers another tab’s save (stage 7)', () => {
    const { store } = renderApp(completePlan());
    act(() => store.getState().setSaveProblem({ kind: 'not_kept' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText(/can wipe saved plans when it runs low on space/)).toBeTruthy();
    act(() => store.getState().setSaveProblem({ kind: 'failed' }));
    expect(screen.getByRole('alert').textContent).toMatch(/couldn’t save this plan/);
    act(() => store.getState().setSaveProblem(undefined));
    const theirs = setAt(completePlan(), 'spouses.0.name', 'Jo');
    act(() => store.getState().offerOtherTab(singleScenario(theirs)));
    expect(screen.getByRole('alert').textContent).toMatch(/changed in another tab/);
    fireEvent.click(screen.getByRole('button', { name: 'Reload it' }));
    expect(store.getState().inputs.spouses[0]!.name).toBe('Jo');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Household', () => {
  it('writes inputs, fills the life expectancy target and explains its default', () => {
    const { store } = renderApp();
    newPlan();
    const s = within(spouse(0));
    fireEvent.change(s.getByLabelText('Name'), { target: { value: 'Alex' } });
    expect((s.getByLabelText('Retires at age') as HTMLSelectElement).disabled).toBe(true);
    fireEvent.change(s.getByLabelText('Birth year'), { target: { value: '1961' } });
    fireEvent.change(s.getByLabelText('Birth month'), { target: { value: '4' } });
    fireEvent.click(s.getByLabelText('Male'));
    expect(store.getState().inputs.spouses[0].lifeExpectancyTarget).toBeGreaterThan(65);
    expect(s.getAllByText(/about 1 in 4 people of your sex/).length).toBeGreaterThan(0);
    fireEvent.click(s.getByLabelText('Female'));
    expect(store.getState().inputs.spouses[0].sexAtBirth).toBe('F');
    // The picker offers only ages that fit (UX9): "Already retired", then next year's age on.
    fireEvent.change(s.getByLabelText('Retires at age'), { target: { value: '70' } });
    expect(store.getState().inputs.spouses[0].retirementYear).toBe(2031);
    fireEvent.change(s.getByLabelText('Retires at age'), { target: { value: 'retired' } });
    expect(store.getState().inputs.spouses[0].retirementYear).toBe(2026);
    fireEvent.change(s.getByLabelText('Retires at age'), { target: { value: '' } });
    expect(store.getState().inputs.spouses[0].retirementYear).toBeNull();
    fireEvent.change(s.getByLabelText('Birth month'), { target: { value: '' } });
    fireEvent.change(s.getByLabelText('Birth year'), { target: { value: '' } });
    expect(store.getState().inputs.spouses[0]).toMatchObject({
      birthMonth: null,
      birthYear: null,
    });
  });

  it('shows the CPP default at the start age, takes an estimate, and works out pay from gross', () => {
    const { store } = renderApp();
    newPlan();
    const s = within(spouse(1));
    const cpp = s.getByLabelText('CPP at 70 (monthly estimate)') as HTMLInputElement;
    expect(cpp.value).not.toBe('');
    expect(s.getByText(/Blank uses the average CPP/)).toBeTruthy();
    fireEvent.focus(cpp);
    expect(cpp.value).toBe('');
    fireEvent.change(cpp, { target: { value: '1,250' } });
    fireEvent.blur(cpp);
    expect(store.getState().inputs.spouses[1]!.cppAtStartToday).toBe(1250);
    expect(s.queryByText(/Blank uses the average CPP/)).toBeNull();
    // The arrival year is asked only of someone born elsewhere (IF5).
    expect(s.queryByLabelText('Year you arrived in Canada')).toBeNull();
    fireEvent.click(s.getByLabelText('No'));
    expect(s.getByText(/Counted as born in Canada until a year is entered/)).toBeTruthy();
    fireEvent.change(s.getByLabelText('Year you arrived in Canada'), { target: { value: '1995' } });
    expect(store.getState().inputs.spouses[1]!.arrivedInCanadaYear).toBe(1995);
    fireEvent.click(s.getByLabelText('Yes'));
    expect(store.getState().inputs.spouses[1]!.arrivedInCanadaYear).toBeNull();
    fireEvent.change(s.getByLabelText('Gross yearly pay while working'), {
      target: { value: '90000' },
    });
    expect(store.getState().inputs.spouses[1]!.grossPayToday).toBe(90_000);
    expect(s.getByText(/Take-home \$[\d,]+ a year · marginal rate \d+\.\d%/)).toBeTruthy();
  });

  it('replaces an estimate entered at 65 with one at the start age', () => {
    const { store } = renderApp(completePlan());
    const cpp = within(spouse(0)).getByLabelText(
      'CPP at 70 (monthly estimate)',
    ) as HTMLInputElement;
    // $1,000 at 65, moved to 70 with the config's late-start rate.
    expect(cpp.value).toMatch(/^1,\d{3}$/);
    fireEvent.focus(cpp);
    expect(Number(cpp.value)).toBeGreaterThan(1000);
    fireEvent.change(cpp, { target: { value: '1100' } });
    expect(store.getState().inputs.spouses[0]).toMatchObject({ cppAtStartToday: 1100 });
    expect(store.getState().inputs.spouses[0].cppAt65Today).toBeUndefined();
  });
});

describe('Savings', () => {
  it('starts with each account, takes balances in the table, and edits an account', () => {
    const { store } = renderApp();
    newPlan();
    nav('Savings');
    open('Accounts');
    expect(screen.queryByText(/New TFSA room each year/)).toBeNull();
    const balance = screen.getByLabelText("Spouse 1's RRSP balance") as HTMLInputElement;
    fireEvent.focus(balance);
    fireEvent.change(balance, { target: { value: '400,000' } });
    fireEvent.blur(balance);
    expect(store.getState().inputs.accounts[0]!.balanceToday).toBe(400_000);
    expect(balance.value).toBe('400,000');
    fireEvent.change(balance, { target: { value: '' } });
    expect(store.getState().inputs.accounts[0]!.balanceToday).toBe(0);
    expect(screen.getAllByText('Balanced').length).toBe(8);
    fireEvent.click(screen.getByRole('button', { name: "Edit Spouse 1's LIRA" }));
    fireEvent.click(screen.getByLabelText('Unlock 50% into the RRSP when it becomes a LIF'));
    expect(store.getState().inputs.accounts[2]!.lifUnlock50).toBe(true);
    expect(screen.getByText(/Becomes a LIF at 71 · unlock 50%: yes/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Growth'));
    expect(store.getState().inputs.accounts[2]!.mixId).toBe('growth');
    fireEvent.click(screen.getByLabelText('Custom'));
    fireEvent.change(screen.getByLabelText('Bonds share'), { target: { value: '45' } });
    expect(store.getState().inputs.accounts[2]!.mix!.bonds).toBe(45);
    fireEvent.change(screen.getByLabelText('Cash and GICs share, percent'), {
      target: { value: 'x' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByRole('button', { name: "Edit Spouse 1's Non-registered" }));
    fireEvent.change(screen.getByLabelText('Original cost'), { target: { value: '60000' } });
    expect(store.getState().inputs.accounts[3]!.originalCostToday).toBe(60_000);
    expect(screen.getByText(/Original cost \$60,000/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    // Removed from its row (AR2-S3).
    fireEvent.click(screen.getByRole('button', { name: "Remove Spouse 1's Non-registered" }));
    expect(store.getState().inputs.accounts.some((a) => a.id === 'nonreg-0-1')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: "Remove Spouse 2's TFSA" }));
    expect(store.getState().inputs.accounts.some((a) => a.id === 'tfsa-1-1')).toBe(false);
  });

  it('adds an account of a chosen type and owner', () => {
    const { store } = renderApp();
    newPlan();
    nav('Savings');
    open('Accounts');
    fireEvent.click(screen.getByRole('button', { name: 'Add account' }));
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'tfsa' } });
    fireEvent.change(screen.getAllByLabelText('Owner')[0]!, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(store.getState().inputs.accounts.at(-1)).toMatchObject({
      id: 'tfsa-1-2',
      mixId: 'balanced',
    });
    expect(screen.getByLabelText('Unused room today')).toBeTruthy();
    expect(screen.getAllByText(/Unused room today \$0/).length).toBeGreaterThan(2);
  });

  it('adds a DB pension with fixed indexing, and a DC pension held as a LIRA', () => {
    const { store } = renderApp(completePlan());
    nav('Savings');
    open('Workplace pensions');
    expect(screen.getByText(/^Add a pension/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add pension' }));
    expect(screen.getByText(/^Add another pension/)).toBeTruthy();
    expect(document.querySelectorAll('.entry')).toHaveLength(1);
    expect(screen.queryByLabelText('Yearly increase')).toBeNull();
    fireEvent.change(screen.getByLabelText('Indexing'), { target: { value: 'fixed' } });
    expect(screen.getByLabelText('Yearly increase')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Indexing'), { target: { value: 'none' } });
    expect(screen.getByText('As on the statement, at the start age')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove this pension' }));
    expect(store.getState().inputs.dbPensions).toEqual([]);
    fireEvent.change(screen.getByLabelText('Pension type'), { target: { value: 'dc' } });
    fireEvent.change(screen.getByLabelText('Owner'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add pension' }));
    const dc = store.getState().inputs.accounts.at(-1)!;
    expect(dc).toMatchObject({ type: 'lira', owner: 1, dcPension: true });
    expect(screen.getByRole('dialog', { name: 'Sam: defined contribution pension' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Value today'), { target: { value: '120000' } });
    expect(store.getState().inputs.accounts.at(-1)!.balanceToday).toBe(120_000);
    fireEvent.click(screen.getByLabelText('Unlock 50% into the RRSP when it becomes a LIF'));
    fireEvent.click(screen.getByRole('button', { name: 'Remove this pension' }));
    expect(store.getState().inputs.accounts.some((a) => a.dcPension)).toBe(false);
  });

  it('overrides a return, sets a custom fee, turns rebalancing off and links inflation', () => {
    const { store } = renderApp(completePlan());
    nav('Savings');
    open('Returns and fees');
    const ret = screen.getByLabelText('Bonds expected return, percent');
    fireEvent.focus(ret);
    fireEvent.change(ret, { target: { value: '4' } });
    expect(store.getState().inputs.investing.returnOverride).toEqual({ bonds: 0.04 });
    expect(screen.getByText(/^Default \d/)).toBeTruthy();
    fireEvent.change(ret, { target: { value: '' } });
    fireEvent.blur(ret);
    expect(store.getState().inputs.investing.returnOverride).toEqual({});
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Yearly fees' })).getByLabelText('Custom'),
    );
    expect(store.getState().inputs.investing.feeLevel).toBe('custom');
    expect(screen.getByLabelText('Yearly fee')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Rebalance once a year/));
    expect(store.getState().inputs.investing.rebalance).toBe(false);
    expect(screen.getByText('Not rebalanced')).toBeTruthy();
    open('As you get older');
    expect(screen.getByText(/nothing moves money between classes/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(store.getState()).toMatchObject({ view: 'settings', focus: 'market.inflation' });
  });

  it('chooses a shape and has no placement section', () => {
    const { store } = renderApp(completePlan());
    nav('Savings');
    expect(screen.queryByRole('button', { name: /^Which account holds what/ })).toBeNull();
    open('As you get older');
    const about = screen.getByRole('button', { name: /^About these choices/ });
    const last = screen.getByText('Safer around retirement', { exact: true });
    expect(last.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByText('Get safer gradually', { exact: true }));
    expect(store.getState().inputs.investing.shapeId).toBe('gradual_shift');
  });
});

describe('Spending', () => {
  it('enters categories, a different later amount and the phases, with the O28 note', () => {
    const { store } = renderApp(setAt(completePlan(), 'spending.mode', 'by_category'));
    nav('Spending');
    open('Home and utilities');
    fireEvent.change(screen.getByLabelText('Hydro'), { target: { value: '150' } });
    open('Food and drink');
    expect(screen.queryByLabelText('Hydro')).toBeNull();
    fireEvent.change(screen.getByLabelText('Groceries'), { target: { value: '900' } });
    expect(store.getState().inputs.spending.categories.groceries!.monthlyToday).toBe(900);
    expect(screen.getByText('1 of 4 used')).toBeTruthy();
    const row = screen.getByLabelText('Groceries').closest('.category') as HTMLElement;
    fireEvent.click(within(row).getByRole('button', { name: 'Different later?' }));
    expect(store.getState().inputs.spending.categories.groceries!.laterOverrideToday).toEqual([
      630, 540,
    ]);
    fireEvent.change(within(row).getByLabelText('Groceries, later years, per month'), {
      target: { value: '2000' },
    });
    expect(screen.getByText(/Later-years spending is above slower-years spending/)).toBeTruthy();
    expect(screen.getByText('Groceries differs later')).toBeTruthy();
    fireEvent.click(within(row).getByRole('button', { name: 'Use the usual change' }));
    expect(
      store.getState().inputs.spending.categories.groceries!.laterOverrideToday,
    ).toBeUndefined();
    fireEvent.change(screen.getByLabelText('Slower years share of active years'), {
      target: { value: '100' },
    });
    expect(screen.getAllByText('Same as active years').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Later years start age'), {
      target: { value: '' },
    });
    expect(store.getState().inputs.spending.phases[1].fromYear).toBeNull();
    open('Food and drink');
    expect(screen.queryByLabelText('Groceries')).toBeNull();
    fireEvent.click(screen.getByLabelText('One total'));
    fireEvent.change(screen.getByLabelText('Monthly spending in the active years'), {
      target: { value: '4,000' },
    });
    expect(store.getState().inputs.spending.monthlyTotalToday).toBe(4000);
  });
});

describe('Care at the end of life (Stage C, C1, C5, C6)', () => {
  it('starts at the basic-room co-payment, shows the years, and adds a Care stage', () => {
    const { store } = renderApp(completePlan());
    nav('Spending');
    fireEvent.click(screen.getByLabelText('Plan for care, Alex'));
    const care = store.getState().inputs.spouses[0]!.care!;
    expect(care.monthlyToday).toBeCloseTo(2129.17, 2);
    fireEvent.change(screen.getByLabelText('Years of care before the death age'), {
      target: { value: '3' },
    });
    expect(store.getState().inputs.spouses[0]!.care!.years).toBe(3);
    expect(screen.getByText(/Care from 2051 to 2053/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Show the breakdown/, expanded: false }));
    const table = within(screen.getByRole('table', { name: 'Monthly spending in each stage' }));
    expect(table.getAllByRole('columnheader').some((h) => h.textContent!.startsWith('Care'))).toBe(
      true,
    );
    expect(table.getByRole('row', { name: /^Long-term care/ }).textContent).toContain('$2,129');
    fireEvent.click(screen.getByLabelText('Plan for care, Alex'));
    expect(store.getState().inputs.spouses[0]!.care).toBeUndefined();
  });

  it('offers selling a home when care starts once a care period is planned', () => {
    let plan = setAt(completePlan(), 'ownedAssets', [
      {
        id: 'home-1',
        kind: 'home',
        name: 'Family home',
        owner: 'joint',
        owned: 'now',
        valueToday: 800_000,
        growth: { mode: 'inflation' },
      },
    ]);
    plan = setAt(plan, 'spouses.1.care', { years: 2, monthlyToday: 3_000 });
    const { store } = renderApp(plan);
    // A sale is added on Future plans (Stage EV, EV2) and opens in its sheet.
    nav('Future plans');
    fireEvent.click(screen.getByRole('button', { name: '+ Add a future plan' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sell, downsize or rent out' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Family home' }));
    fireEvent.change(screen.getByLabelText('When'), { target: { value: 'whenCareStarts' } });
    expect(store.getState().inputs.ownedAssets[0]!.sale).toEqual({ whenCareStarts: true });
    expect(
      screen.getByText('Sold on January 1, 2057, when nobody is left living at home.'),
    ).toBeTruthy();
  });
});

describe('What if (WI1 to WI11)', () => {
  it('waits for the what-ifs in Goal 3', () => {
    renderApp(completePlan());
    nav('Results');
    expect(screen.getByText('Pass the stress test')).toBeTruthy();
    expect(screen.getAllByText('Working out the what-ifs…').length).toBeGreaterThan(0);
  });

  it('shows Goal 3 and opens a stress test tab with the plan and that test', () => {
    renderApp(completePlan(), { stressTests: true });
    nav('Results');
    const list = within(screen.getByRole('list', { name: 'Stress tests' }));
    expect(list.getAllByRole('listitem').map((li) => li.textContent!.replace(/[✓✗]/g, ''))).toEqual(
      expect.arrayContaining([
        // The tile names the tests (UX10); what each changes is on its tab.
        expect.stringMatching(/^Stagflation/),
        expect.stringMatching(/^Bad timing/),
        expect.stringMatching(/^Lifestyle creep/),
      ]),
    );
    const goal = screen.getByText('Pass the stress test').closest('article')!;
    expect(goal.textContent).toMatch(
      goal.className.includes('missed')
        ? /\d of 3\. On these numbers, \d fall short\./
        : /3 of 3\. On these numbers, your spending and legacy goal hold up in every test\./,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    const open = ['Stagflation', 'Bad timing', 'Lifestyle creep'].find(
      (n) => screen.getByRole('tab', { name: n }).getAttribute('aria-selected') === 'true',
    );
    expect(open).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Bad timing' }));
    const rows = within(
      screen.getByRole('table', { name: /Each stress test’s outcome/ }),
    ).getAllByRole('row');
    expect(
      rows.slice(1).map((r) => r.querySelector('th')!.textContent!.replace(/[✓✗]/g, '').trim()),
    ).toEqual(['Your plan', 'Bad timing']);
    expect(screen.getByText(/Can your savings take a crash/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('View as table'));
    const byYear = screen.getByRole('table', { name: /Total savings by year/ });
    expect(within(byYear).getAllByRole('row').length).toBeGreaterThan(10);
  });

  it('never calls a stress test a scenario (SC5)', () => {
    renderApp(completePlan(), { stressTests: true });
    nav('Results');
    const goal = screen.getByText('Pass the stress test').closest('article')!;
    expect(goal.textContent).not.toMatch(/scenario/i);
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    const panel = screen.getByRole('region', { name: 'Charts' });
    expect(panel.textContent).not.toMatch(/scenario/i);
    expect(panel.innerHTML).not.toMatch(/scenario/i);
  });

  it('misses Goal 3 when a what-if leaves less than the legacy goal', () => {
    const { store } = renderApp(setAt(completePlan(), 'estate.legacyGoalToday', 100_000_000), {
      stressTests: true,
    });
    nav('Results');
    const goal = screen.getByText('Pass the stress test').closest('article')!;
    expect(goal.className).toContain('missed');
    expect(goal.textContent).toContain('0 of 3. On these numbers, 3 fall short.');
    expect(goal.textContent).toMatch(/below goal/);
    expect(store.getState().stressTests).toHaveLength(4);
  });
});

describe('held chart scales', () => {
  /** The income chart's top gridline label, e.g. "$90k". */
  const topLabel = (label: RegExp) =>
    [...screen.getByRole('img', { name: label }).querySelectorAll('text')]
      .map((t) => t.textContent)
      .filter((t) => /^\$\d/.test(t ?? ''))
      .at(-1);

  it('keeps both scales when amounts fall, shares them with Results, and starts again on a load', () => {
    const { store } = renderApp(completePlan());
    nav('Retirement income');
    settle();
    const tops = store.getState().chartTops;
    expect(tops.income).toBeGreaterThan(0);
    expect(tops.accounts).toBeGreaterThan(0);
    const label = topLabel(/^Yearly money by source/);

    // A smaller RRSP: less to draw each year and smaller balances.
    act(() => store.getState().setInput('accounts.0.balanceToday', 100_000));
    settle();
    expect(store.getState().chartTops).toEqual(tops);
    expect(topLabel(/^Yearly money by source/)).toBe(label);

    // Results draws the same scale.
    nav('Results');
    fireEvent.click(screen.getByRole('tab', { name: 'Income by source' }));
    expect(topLabel(/^Yearly money by source/)).toBe(label);

    act(() => store.getState().loadPlan(completePlan()));
    expect(store.getState().chartTops).toEqual({});
  });
});

describe('Withdrawals', () => {
  it('shows the setup sections, the cards, each options row and the Learn more dialog', () => {
    const { store } = renderApp(completePlan());
    nav('Retirement income');
    open('When to start CPP and OAS');
    fireEvent.change(screen.getByLabelText('Alex: CPP at'), { target: { value: '70' } });
    expect(store.getState().inputs.spouses[0].cppStartAge).toBe(70);
    expect(screen.getByText(/CPP can start from/)).toBeTruthy();
    open('Converting RRSP and LIRA');
    fireEvent.change(screen.getByLabelText('Alex: RRSP to RRIF at'), { target: { value: '65' } });
    expect(store.getState().inputs.accounts[0]!.conversionAge).toBe(65);
    // Splitting is only in Settings (AR2-W1).
    expect(screen.queryByRole('button', { name: /^Pension income splitting/ })).toBeNull();
    settle();
    const cards = screen.getAllByRole('radio', { name: /Registered last|Fill lower|Early RRSP/ });
    expect(cards).toHaveLength(3);
    expect(screen.getByText('The others compare to this')).toBeTruthy();
    // The row stays, so nothing below the cards moves between strategies.
    expect(screen.getByText('No settings for this strategy.')).toBeTruthy();
    fireEvent.click(cards[1]!);
    expect(store.getState().inputs.withdrawal.strategyId).toBe('fill_brackets');
    fireEvent.click(screen.getByRole('button', { name: /Under OAS clawback/ }));
    expect(store.getState().inputs.withdrawal.bracketLevel).toBe('oas_threshold');
    fireEvent.click(cards[2]!);
    expect(screen.getByText(/Draw-down years|No draw-down years/)).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Learn more about Fill lower brackets first' }),
    );
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Choosing the level: the top of the first bracket \(\$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Use this strategy' }));
    expect(store.getState().inputs.withdrawal.strategyId).toBe('fill_brackets');
    settle();
    fireEvent.click(
      screen.getByRole('button', { name: 'Learn more about Fill lower brackets first' }),
    );
    expect(screen.getByRole('button', { name: 'Keep this strategy' })).toBeTruthy();
    expect(screen.getByText(/In your plan:/)).toBeTruthy();
    const closeDialog = () =>
      fireEvent.click(
        within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Close' })[0]!,
      );
    closeDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Learn more about Registered last' }));
    expect(screen.getByText(/The other strategies are compared with it/)).toBeTruthy();
    closeDialog();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'How to read this chart' }));
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2030' } });
    expect(screen.getByText(/2030 · ages 69 \/ 67/)).toBeTruthy();
  });

  it('shows draw-down years when CPP and OAS start late', () => {
    let d = completePlan();
    d = setAt(d, 'spouses.0.cppStartAge', 70);
    d = setAt(d, 'spouses.0.oasStartAge', 70);
    d = setAt(d, 'withdrawal.strategyId', 'early_rrsp');
    renderApp(d);
    nav('Retirement income');
    expect(screen.getByText(/Draw-down years/)).toBeTruthy();
    expect(screen.getAllByText(/until both of you receive CPP and OAS/).length).toBe(1);
  });
});

describe('Estate', () => {
  it('names the first death, takes the legacy goal and opens the Estate chart (UX20)', () => {
    const { store } = renderApp(completePlan());
    nav('Estate');
    expect(screen.getByText('The plan has Alex dying first, at 92 in 2053.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Legacy goal/), { target: { value: '100000' } });
    expect(store.getState().inputs.estate.legacyGoalToday).toBe(100_000);
    // The rules are on "How this works"; the result is one line with its way to the chart.
    expect(screen.queryByText(/per \$1,000/)).toBeNull();
    settle();
    expect(screen.getByText(/^The plan leaves/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'See how it adds up' }));
    expect(store.getState().view).toBe('results');
    expect(screen.getByRole('tab', { name: 'Estate' }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('Results', () => {
  it('shows the goals, the change summary and every chart, as a chart or a table', () => {
    const { store } = renderApp(setAt(completePlan(), 'estate.legacyGoalToday', 50_000));
    nav('Results');
    expect(screen.getByRole('status').textContent).toContain('Up to date');
    expect(screen.getByText('Spending covered every year')).toBeTruthy();
    expect(screen.getByText('Leave $50,000 after tax')).toBeTruthy();
    act(() => store.getState().setInput('estate.survivorPct', 80));
    settle();
    expect(store.getState().summary?.edit).toMatch(/Survivor spending/);
    for (const chart of ['Balances', 'Income by source', 'Tax by spouse', 'Estate']) {
      fireEvent.click(screen.getByRole('tab', { name: chart }));
      fireEvent.click(screen.getByLabelText('View as table'));
      expect(screen.getByRole('table')).toBeTruthy();
      fireEvent.click(screen.getByLabelText('View as table'));
    }
    expect(screen.getByText(/The final return’s tax covers/)).toBeTruthy();
    // The Estate chart switches between today's dollars and the estate's own (RA10).
    const estate = store.getState().result!.estate;
    const legacyCell = () =>
      screen.getByRole('row', { name: /After-tax legacy/ }).textContent ?? '';
    fireEvent.click(screen.getByLabelText('View as table'));
    expect(legacyCell()).toContain(money(estate.afterTaxLegacyToday));
    const charts = within(screen.getByRole('region', { name: 'Charts' }));
    fireEvent.click(charts.getByLabelText(`${estate.year} dollars`));
    expect(legacyCell()).toContain(money(estate.afterTaxLegacyToday * estate.toFuture));
    fireEvent.click(screen.getByLabelText('View as table'));
    expect(screen.getByText(/the amounts as they will be then/)).toBeTruthy();
    // Goal 2 shares the choice (RA11): it now shows the legacy in the same dollars.
    const goalCard = screen.getByText('GOAL 2').closest('article')!;
    const goal = within(goalCard);
    const stat = () => goalCard.querySelector('.goal-stat')!.textContent;
    const future = estateMoney(estate.afterTaxLegacyToday * estate.toFuture);
    expect(stat()).toBe(future);
    expect((goal.getByLabelText(`${estate.year} dollars`) as HTMLInputElement).checked).toBe(true);
    // Switching back on the goal card switches the chart too.
    fireEvent.click(goal.getByLabelText('Today’s dollars'));
    expect(stat()).toBe(estateMoney(estate.afterTaxLegacyToday));
    expect((charts.getByLabelText('Today’s dollars') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Change spending' }));
    expect(store.getState().view).toBe('spending');
  });

  it('shows a shortfall banner and a missed legacy goal', () => {
    let d = setAt(completePlan(), 'spending.monthlyTotalToday', 20_000);
    d = setAt(d, 'estate.legacyGoalToday', 5_000_000);
    const { store } = renderApp(d);
    nav('Results');
    expect(screen.getAllByText('Missed')).toHaveLength(2);
    expect(screen.getByText(/money runs out at/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Warnings/ }));
    expect(screen.getAllByText(/less than your .* goal, after tax/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Short from \d{4}/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Change goal' }));
    expect(store.getState().view).toBe('estate');
  });

  it('lists warnings with their tips and links, and counts them on the badge', () => {
    let d = setAt(completePlan(), 'estate.legacyGoalToday', 5_000_000);
    d = setAt(d, 'investing.returnOverride.us_equity', 0.2);
    const { store } = renderApp(d);
    nav('Results');
    const card = screen.getByRole('region', { name: 'Warnings' });
    const warnings = store.getState().result!.warnings;
    // Folded at first, with how many and what they are (UX21).
    const fold = within(card).getByRole('button', { name: /^Warnings/, expanded: false });
    expect(fold.textContent).toContain(warnings[0]!.title);
    fireEvent.click(fold);
    expect(warnings.map((w) => w.code)).toEqual(
      expect.arrayContaining(['legacy_missed', 'optimistic_returns']),
    );
    for (const w of warnings) expect(within(card).getByText(w.title)).toBeTruthy();
    const badge = within(screen.getByRole('navigation', { name: 'Plan' })).getByText(
      String(warnings.length),
    );
    expect(badge.className).toContain('badge-warnings');
    // A tip names its change and links to its input.
    const tips = store.getState().tips!.byWarning['legacy_missed'] ?? [];
    expect(tips.length).toBeGreaterThan(0);
    expect(within(card).getByText(tips[0]!.text, { exact: false })).toBeTruthy();
    fireEvent.click(within(card).getByRole('button', { name: 'Review returns' }));
    expect(store.getState()).toMatchObject({ view: 'savings', focus: 'investing.returnOverride' });
    expect(document.querySelector('[data-path="investing.returnOverride"]')).toBeTruthy();
  });

  it('says when there are no warnings (UX21)', () => {
    const { store } = renderApp(completePlan());
    nav('Results');
    act(() => store.setState({ result: { ...store.getState().result!, warnings: [] } }));
    expect(screen.getByRole('region', { name: 'Warnings' }).textContent).toContain('No warnings');
  });

  it('says it is finding tips until they arrive', () => {
    const { store } = renderApp(setAt(completePlan(), 'estate.legacyGoalToday', 5_000_000));
    nav('Results');
    act(() => store.setState({ tips: undefined }));
    fireEvent.click(screen.getByRole('button', { name: /^Warnings/ }));
    expect(screen.getAllByText('Finding tips…').length).toBeGreaterThan(0);
  });

  it('shows the safety-check error with its details', () => {
    renderApp(completePlan(), { fail: true });
    nav('Results');
    expect(screen.getByText('The calculation failed a safety check')).toBeTruthy();
    expect(screen.getByText('Error')).toBeTruthy();
    expect(screen.getByText(/Message: boom/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy details' }));
  });

  it('marks results as updating until the next run arrives', () => {
    const { store } = renderApp(completePlan());
    nav('Results');
    act(() => store.getState().setInput('estate.survivorPct', 75));
    expect(screen.getAllByText('Updating…').length).toBeGreaterThan(0);
    expect(screen.getByText('Updating')).toBeTruthy();
    settle();
    expect(screen.queryByText('Updating')).toBeNull();
  });
});

describe('Settings', () => {
  it('changes a rule value, rejects a bad one, resets it, and resets all', () => {
    const { store } = renderApp(completePlan());
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    section('Old Age Security');
    const key = 'federal.oas.recovery.threshold';
    const row = document.querySelector(`[data-key="${key}"]`) as HTMLElement;
    const input = within(row).getByLabelText('Clawback starts above');
    fireEvent.change(input, { target: { value: 'abc' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(within(row).getByText('Enter a number')).toBeTruthy();
    fireEvent.change(input, { target: { value: '-5' } });
    fireEvent.blur(input);
    expect(within(row).getAllByRole('alert').length).toBeGreaterThan(0);
    fireEvent.change(input, { target: { value: '50,000' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(store.getState().inputs.ruleOverrides![key]!.value).toBe(50_000);
    expect(within(row).getByText('Changed')).toBeTruthy();
    expect(
      screen.getByText(/You’ve changed 1 value from its default: Clawback starts above/),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to plan' }));
    expect(screen.getByText(/You changed 1 rule value ·/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Review in Settings' }));
    section('Old Age Security');
    const rowNow = () => document.querySelector(`[data-key="${key}"]`) as HTMLElement;
    const inputNow = () => within(rowNow()).getByLabelText('Clawback starts above');
    expect((inputNow() as HTMLInputElement).value).toBe('50,000');
    fireEvent.click(within(rowNow()).getByRole('button', { name: 'Reset' }));
    expect(store.getState().inputs.ruleOverrides).toEqual({});
    fireEvent.change(inputNow(), { target: { value: '60000' } });
    fireEvent.keyDown(inputNow(), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Reset it' }));
    expect(store.getState().inputs.ruleOverrides).toEqual({});
    fireEvent.change(inputNow(), { target: { value: '60000' } });
    fireEvent.keyDown(inputNow(), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: /Reset all to \d+ defaults/ }));
    expect(store.getState().inputs.ruleOverrides).toEqual({});
  });

  it('takes rates in percent, returns to the default, marks stale overrides, and links returns to Savings', () => {
    const d = {
      ...completePlan(),
      ruleOverrides: { 'ontario.probate.rate': { value: 0.02, defaultTaxYear: 2025 } },
    };
    const { store } = renderApp(d);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    section('Estate');
    const probate = document.querySelector('[data-key="ontario.probate.rate"]') as HTMLElement;
    expect(within(probate).getByText(/set against 2025 defaults/)).toBeTruthy();
    const probateInput = within(probate).getByLabelText('Probate rate, percent');
    fireEvent.change(probateInput, { target: { value: '1.5' } });
    fireEvent.blur(probateInput);
    expect(store.getState().inputs.ruleOverrides).toEqual({});
    section('Investments');
    const inflation = document.querySelector('[data-key="market.inflation"]') as HTMLElement;
    fireEvent.change(within(inflation).getByLabelText('Inflation, percent'), {
      target: { value: '3' },
    });
    fireEvent.keyDown(within(inflation).getByLabelText('Inflation, percent'), { key: 'Enter' });
    expect(store.getState().inputs.ruleOverrides!['market.inflation']!.value).toBe(0.03);
    fireEvent.click(screen.getByRole('button', { name: 'Change returns on the Savings tab' }));
    expect(store.getState().view).toBe('savings');
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    section('Income tax');
    expect(screen.getAllByText('Federal brackets').length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'Federal' })).toBeTruthy();
    section('RRSP, RRIF, LIRA and LIF');
    expect(screen.getByText(/RRIF and LIF minimum withdrawal/)).toBeTruthy();
  });

  it('scrolls to a rule an Edit link points to', () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { store } = renderApp(completePlan());
    act(() => store.getState().setView('settings', 'market.inflation'));
    expect(scroll).toHaveBeenCalled();
    expect(document.querySelector('[data-key="market.inflation"]')!.className).toContain('focused');
  });
});

describe('the stage 5 review screens', () => {
  it('takes one amount for a spending group and names it in the change summary', () => {
    const { store } = renderApp(setAt(completePlan(), 'spending.mode', 'by_category'));
    nav('Spending');
    open('Home and utilities');
    fireEvent.change(screen.getByLabelText('Hydro'), { target: { value: '150' } });
    fireEvent.change(screen.getByLabelText('Home and utilities, one amount for the group'), {
      target: { value: '3000' },
    });
    expect(store.getState().inputs.spending.groupsMonthlyToday).toEqual({ home: 3000 });
    expect(store.getState().inputs.spending.categories.hydro!.monthlyToday).toBe(0);
    expect(screen.getByText('One amount')).toBeTruthy();
    expect(screen.getByText('$3,000/mo')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Home and utilities, one amount for the group'), {
      target: { value: '' },
    });
    expect(store.getState().inputs.spending.groupsMonthlyToday).toEqual({});
  });

  it('names what is missing where the Withdrawals chart would be', () => {
    const { store } = renderApp();
    newPlan();
    nav('Retirement income');
    expect(
      screen.getByText(/The chart and the comparison appear once these are filled in/),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Birth year, Spouse 1' }));
    expect(store.getState()).toMatchObject({ view: 'household', focus: 'spouses.0.birthYear' });
  });

  it('moves the Results year sliders and shows that year', () => {
    const plan = completePlan();
    renderApp({
      ...plan,
      accounts: [
        ...plan.accounts,
        {
          id: 'lira-0-1',
          owner: 0,
          type: 'lira',
          balanceToday: 100_000,
          annualContributionToday: 0,
          conversionAge: 71,
          lifUnlock50: false,
          dcPension: true,
        },
      ],
    });
    nav('Results');
    const slider = screen.getByLabelText('Year', { selector: '#balances-year' });
    fireEvent.change(slider, { target: { value: '2030' } });
    // RRSP and a DC pension are separate bands; empty bands are left out (AR2-R3, AR2-R4).
    expect(
      screen.getByText(/RRSP \/ RRIF \$[\d,]+ · Workplace pension \(DC\) \$[\d,]+ · /),
    ).toBeTruthy();
    expect(screen.queryByText(/LIRA \/ LIF \$/)).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Income by source' }));
    const income = screen.getByLabelText('Year', { selector: '#income-year' });
    fireEvent.change(income, { target: { value: '2031' } });
    // The same breakdown as on Withdrawals, for the chosen year (A18).
    const table = screen.getByRole('table', { name: '2031 breakdown' });
    expect(table.textContent).toContain('Total in');
    expect(table.textContent).toContain('Not covered (shortfall)');
    // The audit workbook download sits under the charts (A17).
    expect(
      screen.getByRole('button', { name: 'Download the audit workbook (.xlsx)' }),
    ).toBeTruthy();
  });
});

describe('the second stage 5 review screens', () => {
  it('uses one account mix for every account from its toggle', () => {
    const { store } = renderApp();
    newPlan();
    nav('Savings');
    open('Accounts');
    fireEvent.click(screen.getByRole('button', { name: "Edit Spouse 1's RRSP" }));
    fireEvent.click(screen.getByLabelText('Growth'));
    fireEvent.click(screen.getByLabelText(/Use this mix for every account/));
    expect(screen.getByText(/Every account follows this mix/)).toBeTruthy();
    expect(screen.getByText(/· used for every account/)).toBeTruthy();
    expect(store.getState().inputs.accounts.every((a) => a.mixId === 'growth')).toBe(true);
    fireEvent.click(screen.getByLabelText(/Use this mix for every account/));
    expect(store.getState().inputs.investing.mixFromAccount).toBeUndefined();
  });

  it('puts Add account under the accounts and the custom fee beside the choices', () => {
    renderApp(completePlan());
    nav('Savings');
    open('Accounts');
    const last = [...document.querySelectorAll('.entry')].at(-1)!;
    const add = screen.getByRole('button', { name: 'Add account' });
    expect(last.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    open('Returns and fees');
    fireEvent.click(screen.getByLabelText('Custom'));
    expect(
      within(screen.getByRole('group', { name: 'Yearly fees' })).getAllByText(/^Custom/),
    ).toHaveLength(1);
    const fee = screen.getByLabelText('Yearly fee');
    expect(fee.closest('.inline-fee')?.parentElement?.className).toBe('row');
  });

  it('puts changed returns back to their defaults, one or all, and leaves the fees alone', () => {
    const { store } = renderApp(completePlan());
    nav('Savings');
    open('Returns and fees');
    fireEvent.click(screen.getByLabelText('Custom'));
    const all = screen.getByRole('button', { name: 'Reset all returns to defaults' });
    expect(all).toHaveProperty('disabled', true);
    const boxes = screen.getAllByLabelText(/ expected return, percent$/) as HTMLInputElement[];
    const before = boxes.map((b) => b.value);
    const type = (b: HTMLInputElement, value: string) => {
      fireEvent.focus(b);
      fireEvent.change(b, { target: { value } });
      fireEvent.blur(b);
    };
    boxes.slice(0, 3).forEach((b) => type(b, '9'));
    expect(all).toHaveProperty('disabled', false);
    fireEvent.click(
      screen.getAllByRole('button', { name: /^Reset .* to its default return$/ })[0]!,
    );
    expect(boxes.map((b) => b.value)).toEqual([before[0], '9', '9', ...before.slice(3)]);
    fireEvent.click(all);
    expect(boxes.map((b) => b.value)).toEqual(before);
    expect(store.getState().inputs.investing.returnOverride).toBeUndefined();
    expect(store.getState().inputs.investing.feeLevel).toBe('custom');
    expect(all).toHaveProperty('disabled', true);
  });

  it('shows accounts, pensions and assets as the same card, each person’s accounts together', () => {
    const { store } = renderApp(completePlan());
    act(() => store.getState().addAccount('tfsa', 0));
    act(() => void store.getState().addDbPension(1));
    act(() => void store.getState().addOwnedAsset('cottage'));
    nav('Savings');
    open('Accounts');
    const names = () => [...document.querySelectorAll('.entry-name')].map((e) => e.textContent!);
    const owners = names().map((n) => n.split(':')[0]);
    expect(owners).toEqual([...owners].sort());
    open('Workplace pensions');
    expect(names()).toContain('Sam: defined benefit pension');
    nav('Assets');
    expect(names()).toHaveLength(store.getState().inputs.ownedAssets!.length);
    fireEvent.click(screen.getAllByRole('button', { name: /^Remove / })[0]!);
    expect(names()).toHaveLength(store.getState().inputs.ownedAssets!.length);
  });

  it('says the expected return needs a balance while every balance is $0', () => {
    renderApp();
    newPlan();
    nav('Savings');
    expect(screen.getByText('Expected return needs an account balance')).toBeTruthy();
    open('Returns and fees');
    expect(screen.getAllByText('Needs an account balance')).toHaveLength(2);
  });

  it('exports the plan as a file', () => {
    const { store } = renderApp(completePlan());
    const created: Blob[] = [];
    URL.createObjectURL = (b: Blob) => (created.push(b), 'blob:plan');
    URL.revokeObjectURL = () => {};
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    expect(click).toHaveBeenCalledOnce();
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toMatch(/^retirement-plan-Alex-and-Sam-\d{4}-\d{2}-\d{2}-\d{6}\.json$/);
    expect(created).toHaveLength(1);
    expect(store.getState().inputs.spouses[0].name).toBe('Alex');
    click.mockRestore();
  });
});

describe('Import (AR2-X2)', () => {
  const choose = async (text: string, name = 'plan.json') => {
    const input = screen.getAllByLabelText('Plan file to import')[0]!;
    const file = new File([text], name, { type: 'application/json' });
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } });
    });
  };
  const exported = () =>
    JSON.stringify({ schemaVersion: 1, inputs: setAt(completePlan(), 'spouses.0.name', 'Robin') });

  it('loads a plan from the landing page', async () => {
    vi.useRealTimers();
    const { store } = renderApp();
    await choose(exported());
    await vi.waitFor(() => expect(store.getState().inputs.spouses[0].name).toBe('Robin'));
    expect(screen.getByRole('navigation', { name: 'Plan' })).toBeTruthy();
  });

  it('asks before replacing an open plan, and explains a refused file', async () => {
    vi.useRealTimers();
    const { store } = renderApp(completePlan());
    await choose(exported());
    await vi.waitFor(() => screen.getByRole('dialog', { name: 'Replace this plan?' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.getState().inputs.spouses[0].name).toBe('Alex');
    await choose(exported());
    await vi.waitFor(() => screen.getByRole('button', { name: 'Replace the plan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Replace the plan' }));
    expect(store.getState().inputs.spouses[0].name).toBe('Robin');
    await choose('nope', 'bad.json');
    await vi.waitFor(() => screen.getByRole('dialog', { name: 'The plan could not be imported' }));
    expect(screen.getByText(/bad.json is not a plan file/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the Settings layout (AR2-T1)', () => {
  const open = () => fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

  it('shows one section at a time, with badges, and names every value', () => {
    markUnchecked('federal.payroll.ei.rate');
    renderApp(completePlan());
    open();
    const nav = screen.getByRole('navigation', { name: 'Rule sections' });
    expect(
      within(nav)
        .getByRole('button', { name: /^Income tax/ })
        .getAttribute('aria-current'),
    ).toBe('page');
    section('Payroll deductions');
    expect(screen.getByRole('heading', { name: 'Payroll deductions' })).toBeTruthy();
    expect(screen.getByLabelText('EI: employee rate, percent')).toBeTruthy();
    expect(screen.queryByText(/federal\.payroll/)).toBeNull();
    expect(screen.getAllByText('Not checked yet').length).toBeGreaterThan(0);
    section('Planner defaults');
    expect(screen.queryByText('Placement presets')).toBeNull();
    fireEvent.change(within(nav).getByLabelText('Section'), { target: { value: 'cpp' } });
    expect(screen.getByRole('heading', { name: 'Canada Pension Plan' })).toBeTruthy();
  });

  it('shows each section with its own values only', () => {
    renderApp(completePlan());
    open();
    for (const sec of SECTIONS) {
      section(sec.title);
      const shown = [...document.querySelectorAll('.settings-main [data-key]')].map((e) =>
        e.getAttribute('data-key')!,
      );
      expect(shown.length, sec.title).toBeGreaterThan(0);
      expect(
        shown.filter((k) => !sec.keys.includes(k)),
        sec.title,
      ).toEqual([]);
    }
    // The random runs' tables are no longer listed (WI1).
    expect(screen.queryByText(/Range of outcomes/)).toBeNull();
  });

  it('filters by changed and unchecked values and searches across sections', () => {
    markUnchecked('federal.payroll.ei.rate');
    const d = {
      ...completePlan(),
      ruleOverrides: { 'ontario.probate.rate': { value: 0.02, defaultTaxYear: 2026 } },
    };
    renderApp(d);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Changed · 1' }));
    expect(screen.getByRole('region', { name: 'Estate' })).toBeTruthy();
    expect(document.querySelectorAll('.settings-main .rule')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /^Not checked yet · \d+/ }));
    expect(screen.getByRole('region', { name: 'Payroll deductions' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    fireEvent.change(screen.getByLabelText('Search rules'), { target: { value: 'clawback' } });
    expect(screen.getByRole('region', { name: 'Old Age Security' })).toBeTruthy();
    expect(screen.getByLabelText('Clawback starts above')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search rules'), { target: { value: 'zzz' } });
    expect(screen.getByText('No rule matches.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search rules'), { target: { value: 'surtax' } });
    expect(screen.getAllByText(/of Ontario tax above/).length).toBeGreaterThan(0);
  });

  it('opens the section of a linked rule, and the unchecked values from the notice', () => {
    markUnchecked('federal.payroll.ei.rate');
    const { store } = renderApp(completePlan());
    act(() => store.getState().setView('settings', 'ontario.probate.rate'));
    expect(screen.getByRole('heading', { name: 'Estate' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to plan' }));
    fireEvent.click(screen.getByRole('button', { name: 'See Settings' }));
    expect(
      screen.getByRole('button', { name: /^Not checked yet · \d+/ }).getAttribute('aria-pressed'),
    ).toBe('true');
  });
});

describe('every bundled default validated', () => {
  it('shows no config notice and nothing left to check', () => {
    renderApp(completePlan());
    expect(screen.queryByRole('note')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('button', { name: 'Not checked yet · 0' })).toBeTruthy();
    expect(screen.queryByText('Not checked yet')).toBeNull();
  });
});

describe('closed sections (AR2-S6)', () => {
  it('opens Savings and Spending with every section closed', () => {
    renderApp(completePlan());
    nav('Savings');
    for (const b of screen.getAllByRole('button', { expanded: false })) expect(b).toBeTruthy();
    expect(screen.queryByRole('button', { expanded: true })).toBeNull();
    nav('Spending');
    expect(screen.queryByRole('button', { expanded: true })).toBeNull();
  });
});

describe('Assets (Stage A)', () => {
  const KIND_BUTTONS: Record<string, string> = {
    home: 'Home',
    cottage: 'Cottage or second home',
    rental: 'Rental property',
  };
  /** Adds an asset with its kind's button under the table (the tab is an open card, no section). */
  const addKind = (kind: string) =>
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Add asset' })).getByRole('button', {
        name: KIND_BUTTONS[kind]!,
      }),
    );

  it('adds, edits and removes assets, each kind with its own fields', () => {
    const { store } = renderApp(completePlan());
    nav('Assets');
    addKind('home');
    expect(store.getState().inputs.ownedAssets).toHaveLength(1);
    expect(store.getState().inputs.ownedAssets[0]).toMatchObject({ id: 'home-1', owner: 'joint' });
    fireEvent.change(screen.getByLabelText('Value today'), { target: { value: '900000' } });
    expect(store.getState().inputs.ownedAssets[0]!.valueToday).toBe(900_000);
    // The home has no original cost; a downsize is offered.
    expect(screen.queryByLabelText('What was paid for it')).toBeNull();
    // Selling and downsizing are on Future plans (Stage EV, EV2), not on Assets.
    expect(screen.queryByRole('button', { name: /^Sell, downsize or rent/ })).toBeNull();
    nav('Future plans');
    fireEvent.click(screen.getByRole('button', { name: '+ Add a future plan' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sell, downsize or rent out' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Home' }));
    fireEvent.click(screen.getByLabelText('Downsize'));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Year' }), {
      target: { value: '2040' },
    });
    fireEvent.change(screen.getByLabelText('Price'), {
      target: { value: '500000' },
    });
    expect(store.getState().inputs.ownedAssets[0]!.downsize).toEqual({
      year: 2040,
      toPriceToday: 500_000,
    });
    expect(store.getState().inputs.ownedAssets[0]!.sale).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText('To a $500,000 home')).toBeTruthy();
    nav('Assets');

    addKind('rental');
    expect(screen.getByLabelText('Monthly rent')).toBeTruthy();
    expect(screen.getByLabelText('What was paid for it')).toBeTruthy();
    expect(screen.queryByLabelText('Downsize')).toBeNull();

    // A vehicle is no longer offered (Stage D, D9) but one in a plan file still edits (BD-1).
    const add = within(screen.getByRole('group', { name: 'Add asset' }));
    expect(add.queryByRole('button', { name: 'Vehicle' })).toBeNull();
    expect(add.queryByRole('button', { name: 'Other asset' })).toBeNull();
    act(() => void store.getState().addOwnedAsset('vehicle'));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Vehicle' }));
    expect(screen.getByLabelText('Replacement price')).toBeTruthy();
    expect(screen.queryByLabelText('Borrow against it')).toBeNull();
    expect(screen.queryByLabelText('Property tax')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Rental' }));
    expect(store.getState().inputs.ownedAssets.map((a) => a.id)).toEqual(['home-1', 'vehicle-1']);
  });

  it('adds a HELOC or reverse mortgage and mortgage renewals (Stage D, D17)', () => {
    const { store } = renderApp(completePlan());
    nav('Assets');
    addKind('home');
    const asset = () => store.getState().inputs.ownedAssets[0]!;
    const borrow = (kind: string) =>
      fireEvent.change(screen.getByLabelText('Borrow against it'), { target: { value: kind } });
    borrow('heloc');
    const loan = within(screen.getByRole('group', { name: 'Borrowing against it' }));
    expect(asset().borrowing).toEqual({
      kind: 'heloc',
      limitPct: null,
      rate: null,
      balanceNom: null,
      investNom: null,
    });
    expect(loan.queryByLabelText('Opens from age')).toBeNull();
    fireEvent.change(loan.getByLabelText('Limit'), { target: { value: '40' } });
    fireEvent.change(loan.getByLabelText('Interest rate'), { target: { value: '7' } });
    fireEvent.change(loan.getByLabelText('Owed for spending'), { target: { value: '20000' } });
    // Money borrowed to invest (D20): who holds the investments is asked once there is some.
    expect(loan.queryByRole('group', { name: 'Investments held by' })).toBeNull();
    fireEvent.change(loan.getByLabelText('Owed for investments'), {
      target: { value: '150000' },
    });
    const held = within(loan.getByRole('group', { name: 'Investments held by' }));
    expect((held.getByLabelText('Joint') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(held.getByLabelText('Sam'));
    expect(asset().borrowing).toMatchObject({ investNom: 150_000, investOwner: 1 });
    // Switching kind keeps what was typed and asks for the opening age.
    borrow('reverse_mortgage');
    fireEvent.change(loan.getByLabelText('Opens from age'), { target: { value: '70' } });
    expect(asset().borrowing).toEqual({
      kind: 'reverse_mortgage',
      limitPct: 0.4,
      rate: 0.07,
      fromAge: 70,
      balanceNom: 20_000,
    });
    expect(screen.getByText(/Reverse mortgage from age 70/)).toBeTruthy();
    borrow('none');
    expect(asset().borrowing).toBeUndefined();

    fireEvent.click(screen.getByRole('switch', { name: 'Mortgage' }));
    const renewals = within(screen.getByRole('group', { name: 'Renewals' }));
    fireEvent.click(renewals.getByRole('button', { name: 'Add renewal' }));
    fireEvent.click(renewals.getByRole('button', { name: 'Add renewal' }));
    fireEvent.change(renewals.getByLabelText('Renewal 1 year'), { target: { value: '2029' } });
    fireEvent.change(renewals.getByLabelText('Renewal 1 rate'), { target: { value: '4.5' } });
    expect(asset().mortgage!.renewals).toEqual([
      { year: 2029, rate: 0.045 },
      { year: null, rate: null },
    ]);
    fireEvent.click(renewals.getByRole('button', { name: 'Remove renewal 2' }));
    fireEvent.click(renewals.getByRole('button', { name: 'Remove renewal 1' }));
    expect(asset().mortgage!.renewals).toBeUndefined();
  });

  it('opens the Home form for a link to a field inside it (IF2)', () => {
    const plan = setAt(completePlan(), 'ownedAssets', [
      {
        id: 'home-1',
        kind: 'home',
        name: 'Family home',
        owner: 'joint',
        owned: 'now',
        valueToday: 800_000,
        growth: { mode: 'inflation' },
      },
    ]);
    const { store } = renderApp(plan);
    nav('Assets');
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => store.getState().setView('assets', 'ownedAssets.home-1.valueToday'));
    expect(within(screen.getByRole('dialog')).getByLabelText('Value today')).toBeTruthy();
    // Its sale is a future plan (EV2), so a link to that opens there.
    act(() => store.getState().setInput('ownedAssets.home-1.sale', { year: 2040 }));
    act(() => store.getState().setView('future', 'ownedAssets.home-1.sale.year'));
    expect((screen.getByRole('spinbutton', { name: 'Year' }) as HTMLInputElement).value).toBe(
      '2040',
    );
  });

  it('stops at 6 assets', () => {
    renderApp(completePlan());
    nav('Assets');
    for (let i = 0; i < 6; i++) addKind('cottage');
    expect(screen.queryByRole('group', { name: 'Add asset' })).toBeNull();
    expect(screen.getByText('Up to 6 assets.')).toBeTruthy();
  });

  it('Spending names the asset costs until the user says the amounts leave them out', () => {
    const plan = setAt(completePlan(), 'ownedAssets', [
      {
        id: 'home-1',
        kind: 'home',
        name: 'Family home',
        owner: 'joint',
        owned: 'now',
        valueToday: 800_000,
        growth: { mode: 'inflation' },
        costs: { propertyTaxYearToday: 6_000 },
      },
    ]);
    const { store } = renderApp(plan);
    nav('Spending');
    // A line under the Total spending table (UX6); it opens the list.
    fireEvent.click(screen.getByRole('button', { name: /^Show the breakdown/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Counted in your categories too/ }));
    expect(screen.getByText(/Property tax/, { selector: 'li' })).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'My amounts above already leave these out. Hide this.' }),
    );
    expect(store.getState().inputs.spending.assetCostsExcluded).toBe(true);
    expect(screen.queryByText(/Property tax/, { selector: 'li' })).toBeNull();
    // The list can be brought back.
    fireEvent.click(screen.getByRole('button', { name: 'Show which categories' }));
    expect(store.getState().inputs.spending.assetCostsExcluded).toBe(false);
  });

  it('asks for living costs while both spouses still work', () => {
    let plan = setAt(completePlan(), 'spouses.0.retirementYear', 2030);
    plan = setAt(plan, 'spouses.1.retirementYear', 2031);
    const { store } = renderApp(plan);
    nav('Spending');
    fireEvent.change(screen.getByLabelText('Living costs while working (monthly)'), {
      target: { value: '5000' },
    });
    expect(store.getState().inputs.spending.workingMonthlyToday).toBe(5_000);
  });

  it('adds living and asset costs in Total spending, closed with each stage’s total', () => {
    const plan = setAt(completePlan(), 'ownedAssets', [
      {
        id: 'home-1',
        kind: 'home',
        name: 'Family home',
        owner: 'joint',
        owned: 'now',
        valueToday: 800_000,
        growth: { mode: 'inflation' },
        costs: { propertyTaxYearToday: 6_000 },
      },
    ]);
    const { store } = renderApp(plan);
    nav('Spending');
    // The tiles show each stage's total ($5,000 living + $500 property tax); the table is
    // behind a link (UX18).
    const tiles = screen.getByRole('group', { name: 'Spending in each stage' });
    expect(tiles.textContent).toContain('Active years$5,500 /mo');
    expect(screen.queryByRole('table', { name: 'Monthly spending in each stage' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Show the breakdown/, expanded: false }));
    const table = within(screen.getByRole('table', { name: 'Monthly spending in each stage' }));
    const row = (name: string) => table.getByRole('row', { name: new RegExp(`^${name}`) });
    expect(row('Property tax').textContent).toContain('$500');
    expect(row('Total a month').textContent).toContain('$5,500');
    expect(row('Total a year').textContent).toContain('$66,000');
    fireEvent.click(table.getByRole('button', { name: 'Edit Family home on the Assets tab' }));
    expect(store.getState()).toMatchObject({ view: 'assets', focus: 'ownedAssets.home-1' });
  });
});

describe('one person (Stage S, SS10–SS12)', () => {
  it('removes Spouse 2 after a confirm, refusing first with a link to what spouse 2 owns', () => {
    const { store } = renderApp(setAt(completePlan(), 'spouses.1.name', 'Sam'));
    act(() => store.getState().addAccount('tfsa', 1));
    act(() => store.getState().setInput('accounts.tfsa-1-1.balanceToday', 5_000));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Sam' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Plan for one person?' })).getByRole('button', {
        name: 'Remove Sam',
      }),
    );
    expect(screen.getByRole('alert').textContent).toContain('owned by spouse 2');
    fireEvent.click(screen.getByRole('button', { name: "Sam's TFSA" }));
    expect(store.getState()).toMatchObject({ view: 'savings', focus: 'accounts.tfsa-1-1' });
    act(() => store.getState().removeAccount('tfsa-1-1'));
    nav('Household');
    fireEvent.click(screen.getByRole('button', { name: 'Remove Sam' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.getState().inputs.spouses).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Sam' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove Sam' }));
    expect(store.getState().inputs.spouses).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Spouse 2' })).toBeNull();
    expect(screen.getByRole('region', { name: 'You' })).toBeTruthy();
    const survivor = screen.getByRole('region', { name: 'Paid to you as a survivor' });
    fireEvent.change(within(survivor).getByLabelText(/^CPP survivor benefit/), {
      target: { value: '450' },
    });
    expect(store.getState().inputs.spouses[0].survivorIncome?.cppMonthlyToday).toBe(450);
    fireEvent.change(within(survivor).getByLabelText('Pension indexing'), {
      target: { value: 'fixed' },
    });
    expect(within(survivor).getByLabelText(/^Yearly increase/)).toBeTruthy();
    expect(screen.getByText('Alex')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add a spouse' }));
    expect(screen.getByRole('region', { name: 'Spouse 2' })).toBeTruthy();
  });

  it('shows one person on Savings, Assets, Estate, Withdrawals and Results', () => {
    const { store } = renderApp(singlePlan());
    nav('Savings');
    open('Accounts');
    expect(screen.queryByRole('columnheader', { name: 'Owner' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add account' }));
    expect(screen.queryByLabelText('Owner')).toBeNull();
    open('Workplace pensions');
    expect(screen.queryByLabelText('Owner')).toBeNull();
    nav('Assets');
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(store.getState().inputs.ownedAssets[0]!.owner).toBe(0);
    expect(screen.queryByRole('group', { name: 'Owner' })).toBeNull();
    expect(screen.queryByLabelText('Sell at the first death')).toBeNull();
    act(() => store.getState().removeOwnedAsset('home-1'));
    nav('Estate');
    expect(screen.queryByText('When one of you dies')).toBeNull();
    expect(screen.getByText('What you leave behind')).toBeTruthy();
    nav('Retirement income');
    open('When to start CPP and OAS');
    expect(screen.getByLabelText('Alex: CPP at')).toBeTruthy();
    expect(screen.queryByLabelText(/Spouse 2: CPP at/)).toBeNull();
    nav('Results');
    settle();
    expect(screen.getByRole('status').textContent).toContain('Up to date');
    fireEvent.click(screen.getByRole('tab', { name: 'Tax' }));
    fireEvent.click(screen.getByLabelText('View as table'));
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['Year', 'Alex']);
    // One person: no "before the second death".
    expect(
      screen.getByText(/^On these numbers, money runs out at Alex’s age \d+, in \d+\.$/),
    ).toBeTruthy();
  });
});
