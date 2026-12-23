// @vitest-environment happy-dom
// The Future plans tab (Stage EV, EV2, EV16, EV18; the approved mockup): one timeline by
// year, the grouped Add menu, the editor sheet, the "can't be paid" pill from the run,
// "Also in" copying, and which tab a field opens on.
import { readyToRun } from '../../src/state/readiness';
import { loadConfig } from '../../src/engine/config/load';
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { tabFor } from '../../src/state/labels';
import { RUN_DELAY_MS } from '../../src/state/store';
import { completePlan } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

beforeEach(() => {
  vi.useFakeTimers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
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
const add = (item: string) => {
  fireEvent.click(screen.getByRole('button', { name: '+ Add a future plan' }));
  fireEvent.click(screen.getByRole('menuitem', { name: item }));
};
const run = () => act(() => void vi.advanceTimersByTime(RUN_DELAY_MS + 10));

function withHome(): PlanDraft {
  return setAt(completePlan(), 'ownedAssets', [
    {
      id: 'home-1',
      kind: 'home',
      name: 'Home',
      owner: 'joint',
      owned: 'now',
      valueToday: 800_000,
      growth: { mode: 'inflation' },
    },
  ]);
}

describe('Future plans tab', () => {
  it('sits right after Assets and starts empty', () => {
    renderApp(completePlan());
    const tabs = within(screen.getByRole('navigation', { name: 'Plan' }))
      .getAllByRole('button')
      .map((b) => b.textContent);
    const i = tabs.findIndex((t) => t?.startsWith('Assets'));
    expect(tabs[i + 1]).toMatch(/^Future plans/);
    nav('Future plans');
    expect(screen.getByText(/Nothing planned yet/)).toBeTruthy();
  });

  it('adds an inheritance, edits it in the sheet and shows it under its year', () => {
    const { store } = renderApp(completePlan());
    nav('Future plans');
    add('Inheritance');
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByRole('spinbutton', { name: 'Year' }), {
      target: { value: '2032' },
    });
    fireEvent.change(within(dialog).getByLabelText('Amount'), {
      target: { value: '75000' },
    });
    expect(store.getState().inputs.futureEvents).toEqual([
      expect.objectContaining({
        kind: 'inheritance_cash',
        when: { year: 2032 },
        amountToday: 75_000,
      }),
    ]);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    const year = screen.getByText('2032').closest('li')!;
    expect(within(year).getByText('+$75,000')).toBeTruthy();
  });

  it('times an event by a spouse’s age', () => {
    const { store } = renderApp(completePlan());
    nav('Future plans');
    add('Extra cost');
    fireEvent.change(screen.getByLabelText('When'), { target: { value: '0' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Age' }), {
      target: { value: '70' },
    });
    expect(store.getState().inputs.futureEvents![0]).toMatchObject({
      when: { age: 70, spouse: 0 },
    });
  });

  it('keeps the year when the timing changes from a year to an age and back', () => {
    const { store } = renderApp(completePlan());
    nav('Future plans');
    add('Extra cost');
    const when = () => store.getState().inputs.futureEvents![0]!;
    const born = store.getState().inputs.spouses[1]!.birthYear!;
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Year' }), {
      target: { value: '2035' },
    });
    fireEvent.change(screen.getByLabelText('When'), { target: { value: '1' } });
    expect(when()).toMatchObject({ when: { age: 2035 - born, spouse: 1 } });
    fireEvent.change(screen.getByLabelText('When'), { target: { value: 'year' } });
    expect(when()).toMatchObject({ when: { year: 2035 } });
  });

  it('adds Winters away as a yearly cost, with the days needed for OHIP (EV22)', () => {
    const { store } = renderApp(completePlan());
    nav('Future plans');
    add('Winters away');
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.getByRole('heading', { name: 'Winters away' })).toBeTruthy();
    expect(sheet.queryByLabelText('What')).toBeNull();
    const year = (name: string, value: string) =>
      fireEvent.change(sheet.getByRole('spinbutton', { name }), { target: { value } });
    year('First winter, year', '2030');
    year('Last winter, age', '80');
    fireEvent.change(sheet.getByLabelText('Extra cost a year'), { target: { value: '15000' } });
    const event = store.getState().inputs.futureEvents![0]!;
    expect(event).toMatchObject({
      kind: 'extra_cost',
      winters: true,
      when: { year: 2030 },
      amountToday: 15_000,
      repeat: { everyYears: 1, until: { age: 80, spouse: 0 } },
    });
    const last = store.getState().inputs.spouses[0]!.birthYear! + 80;
    expect(sheet.getByText(`${last - 2030 + 1} winters`)).toBeTruthy();
    expect(sheet.getByText(/at least 153 days in any 12 months/)).toBeTruthy();
    fireEvent.click(sheet.getByRole('button', { name: 'Done' }));
    const card = screen.getByRole('button', { name: /Winters away/ });
    expect(card.textContent).toContain(`Every winter, 2030 to ${last}`);
    expect(card.textContent).toContain('−$15,000a year');
    // It is saved and read back, and the engine charges it every year.
    expect(readyToRun(store.getState().inputs, loadConfig()).ready).toBe(true);
  });

  it('says how often a cost repeats in plain words', () => {
    const cost = (id: string, everyYears: number) => ({
      id,
      kind: 'extra_cost',
      name: id,
      when: { year: 2030 },
      amountToday: 100,
      repeat: { everyYears, until: { year: 2036 } },
    });
    renderApp(setAt(completePlan(), 'futureEvents', [cost('ev-1', 1), cost('ev-2', 3)]));
    nav('Future plans');
    expect(screen.getByText('Extra cost · every year, 2030 to 2036')).toBeTruthy();
    expect(screen.getByText('Extra cost · every 3 years, 2030 to 2036')).toBeTruthy();
  });

  it('totals what a purchase needs from savings, after its mortgage', () => {
    renderApp(completePlan());
    nav('Future plans');
    fireEvent.click(screen.getByRole('button', { name: '+ Add a future plan' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Buy a property' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cottage or second home' }));
    fireEvent.change(screen.getByLabelText('Price'), { target: { value: '500000' } });
    fireEvent.change(screen.getByLabelText('Buying costs'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('switch', { name: 'Mortgage' }));
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '200000' } });
    expect(screen.getByText('Needed from savings').nextElementSibling!.textContent).toBe(
      '$310,000',
    );
  });

  it('marks a cost that savings and HELOC room cannot pay, and removes an event', () => {
    let plan = withHome();
    plan = setAt(plan, 'futureEvents', [
      {
        id: 'ev-1',
        kind: 'extra_cost',
        name: 'Yacht',
        when: { year: 2030 },
        amountToday: 50_000_000,
      },
    ]);
    const { store } = renderApp(plan);
    run();
    nav('Future plans');
    expect(screen.getByText('Can’t be paid · left out')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Yacht/ }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    expect(store.getState().inputs.futureEvents).toEqual([]);
  });

  it('lists a sale of a property owned now and opens its editor', () => {
    const plan = setAt(withHome(), 'ownedAssets.home-1.sale', { year: 2040 });
    renderApp(plan);
    nav('Future plans');
    fireEvent.click(screen.getByRole('button', { name: /Sell the Home/ }));
    expect(
      within(screen.getByRole('dialog')).getByRole('spinbutton', { name: 'Year' }),
    ).toBeTruthy();
  });

  it('leaves life insurance to Spending (EV21)', () => {
    renderApp(
      setAt(completePlan(), 'futureEvents', [
        { id: 'ev-1', kind: 'life_insurance', insured: 0, amount: 1_000, premiumYear: 10 },
      ]),
    );
    nav('Future plans');
    expect(screen.getByText(/Nothing planned yet/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '+ Add a future plan' }));
    expect(screen.queryByRole('menuitem', { name: 'Life insurance' })).toBeNull();
  });
});

describe('tabFor (EV2)', () => {
  it('sends events, sales and properties bought later to Future plans', () => {
    const d = setAt(withHome(), 'ownedAssets', [
      ...withHome().ownedAssets,
      {
        id: 'cottage-1',
        kind: 'cottage',
        name: 'Cottage',
        owner: 'joint',
        owned: { purchaseYear: 2030, priceToday: 400_000 },
        growth: { mode: 'inflation' },
      },
    ]);
    expect(tabFor('futureEvents.ev-1.amountToday', d)).toBe('future');
    expect(tabFor('ownedAssets.home-1.sale.year', d)).toBe('future');
    expect(tabFor('ownedAssets.home-1.downsize', d)).toBe('future');
    expect(tabFor('ownedAssets.home-1.valueToday', d)).toBe('assets');
    expect(tabFor('ownedAssets.cottage-1.costs.propertyTaxYearToday', d)).toBe('future');
  });
});
