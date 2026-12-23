// @vitest-environment happy-dom
// The sliders under the goals on Results (RA1–RA4, UX21), the spending scale (RA3) and the plain
// field and rule messages (RA5).
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { plainIssue, readyToRun } from '../../src/state/readiness';
import { scaleRetirementSpending } from '../../src/state/spendingScale';
import { RUN_DELAY_MS } from '../../src/state/store';
import { bundledConfig } from '../../src/ui/config';
import { plainRuleProblem } from '../../src/ui/settings/SettingsScreen';
import { activeMonthly, phaseMonthly } from '../../src/ui/tabs/spendingTotals';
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

const settle = () => act(() => vi.advanceTimersByTime(RUN_DELAY_MS));
const nav = (name: string) =>
  fireEvent.click(
    screen.getAllByRole('button', { name: new RegExp(`^${name}`) }).find((b) => b.closest('nav'))!,
  );

/** Sam (born 1963) still works and retires in 2029, at 66. */
function workingPlan(): PlanDraft {
  let d = setAt(completePlan(), 'spouses.1.retirementYear', 2029);
  d = setAt(d, 'spouses.1.grossPayToday', 60_000);
  return setAt(d, 'spending.workingMonthlyToday', 3_000);
}

describe('the sliders under the goals', () => {
  it('changes nothing until Update, then moves the plan itself (RA9)', () => {
    const { store } = renderApp(workingPlan());
    nav('Results');
    expect(screen.getByRole('heading', { name: 'Adjust to meet your goals' })).toBeTruthy();
    // Only Sam still works, so only Sam has a retirement slider (RA2).
    expect(screen.queryByLabelText(/^(Spouse 1|Alex) retires at/)).toBeNull();
    const update = screen.getByRole('button', { name: 'Update' }) as HTMLButtonElement;
    expect(update.disabled).toBe(true);
    const revision = store.getState().inputsRevision;

    const retire = screen.getByLabelText(/ retires at$/);
    expect((retire as HTMLInputElement).value).toBe('66');
    fireEvent.change(retire, { target: { value: '68' } });
    fireEvent.change(screen.getByLabelText('Spending a month in retirement'), {
      target: { value: '6000' },
    });
    fireEvent.change(screen.getByLabelText('Legacy goal'), { target: { value: '200000' } });
    // Moving the sliders changes nothing in the plan, so nothing recalculates.
    expect(store.getState().inputsRevision).toBe(revision);
    expect(store.getState().inputs.spouses[1]!.retirementYear).toBe(2029);
    expect((retire as HTMLInputElement).value).toBe('68');
    expect(screen.getByText(/was 66/)).toBeTruthy();
    expect(update.disabled).toBe(false);

    fireEvent.click(update);
    expect(store.getState().inputs.spouses[1]!.retirementYear).toBe(2031);
    expect(activeMonthly(store.getState().inputs.spending)).toBe(6000);
    // Living costs while working stay (RA3).
    expect(store.getState().inputs.spending.workingMonthlyToday).toBe(3000);
    expect(store.getState().inputs.estate.legacyGoalToday).toBe(200_000);
    expect(update.disabled).toBe(true);
    settle();
    expect(screen.getByText('Leave $200,000 after tax')).toBeTruthy();

    // The other tabs read the same plan.
    nav('Household');
    const age = document.querySelector('[data-path="spouses.1.retirementYear"] select');
    expect((age as HTMLInputElement).value).toBe('68');
  });

  it('moves both dollar sliders in $100 steps (RA13)', () => {
    renderApp(workingPlan());
    nav('Results');
    for (const label of ['Spending a month in retirement', 'Legacy goal'])
      expect((screen.getByLabelText(label) as HTMLInputElement).step).toBe('100');
  });

  it('keeps each slider near the plan’s own value (UX21)', () => {
    renderApp(setAt(workingPlan(), 'estate.legacyGoalToday', 400_000));
    nav('Results');
    const range = (label: string | RegExp) => {
      const el = screen.getByLabelText(label) as HTMLInputElement;
      return [el.min, el.max].map(Number);
    };
    expect(range('Spending a month in retirement')).toEqual([3500, 6500]);
    expect(range('Legacy goal')).toEqual([0, 800_000]);
    const [from, to] = range(/ retires at$/);
    expect(from).toBeGreaterThanOrEqual(61);
    expect(to).toBe(71);
  });

  it('marks each goal beside the sliders (UX21)', () => {
    renderApp(setAt(workingPlan(), 'estate.legacyGoalToday', 50_000_000), { stressTests: true });
    nav('Results');
    settle();
    const marks = screen.getByRole('list', { name: 'Goals now' });
    expect(marks.querySelector('[aria-label="Legacy: missed"]')).toBeTruthy();
    expect(marks.children).toHaveLength(3);
  });

  it('puts the sliders back on Cancel, changing nothing', () => {
    const { store } = renderApp(workingPlan());
    nav('Results');
    const before = store.getState().inputs;
    const slider = screen.getByLabelText('Spending a month in retirement');
    fireEvent.change(slider, { target: { value: '6400' } });
    expect((slider as HTMLInputElement).value).toBe('6400');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect((slider as HTMLInputElement).value).toBe('5000');
    expect(store.getState().inputs).toBe(before);
  });
});

describe('scaleRetirementSpending', () => {
  it('moves every category, group amount and later-years amount by one factor', () => {
    let sp = completePlan().spending;
    sp = { ...sp, mode: 'by_category' };
    sp = setAt(sp, 'categories.groceries', { monthlyToday: 800, laterOverrideToday: [600, null] });
    sp = setAt(sp, 'categories.travel', { monthlyToday: 333 });
    sp = setAt(sp, 'groupsMonthlyToday', { home: 1000 });
    sp = setAt(sp, 'workingMonthlyToday', 4000);
    const out = scaleRetirementSpending(sp, 1.5);
    expect(out.categories.groceries).toEqual({
      monthlyToday: 1200,
      laterOverrideToday: [900, null],
    });
    expect(out.categories.travel!.monthlyToday).toBe(500);
    expect(out.groupsMonthlyToday).toEqual({ home: 1500 });
    expect(out.workingMonthlyToday).toBe(4000);
    expect(out.phases).toEqual(sp.phases);
    expect(phaseMonthly(out, 0)).toBeCloseTo(phaseMonthly(sp, 0) * 1.5, -1);
  });
});

describe('scaling to a total (RA13)', () => {
  it('lands on the total asked for, however the amounts round', () => {
    let sp = completePlan().spending;
    sp = { ...sp, mode: 'by_category' };
    for (const [id, v] of [
      ['groceries', 333],
      ['travel', 334],
      ['dining', 335],
    ] as const)
      sp = setAt(sp, `categories.${id}`, { monthlyToday: v });
    const from = activeMonthly(sp);
    for (let to = 100; to <= 12_000; to += 100)
      expect(activeMonthly(scaleRetirementSpending(sp, to / from))).toBe(to);
    // The same when a group's own amount is the largest.
    const grouped = setAt(sp, 'groupsMonthlyToday', { home: 1777 });
    const total = activeMonthly(grouped);
    for (let to = 100; to <= 12_000; to += 100)
      expect(activeMonthly(scaleRetirementSpending(grouped, to / total))).toBe(to);
  });
});

describe('plain messages (RA5)', () => {
  const cfg = bundledConfig();
  const shortFor = (d: PlanDraft, path: string) => {
    const r = readyToRun(d, cfg);
    if (r.ready) throw new Error('ready');
    return r.missing.find((m) => m.path === path)!;
  };

  it('says each schema problem in the field’s own units, without its name', () => {
    const p = completePlan();
    expect(shortFor(setAt(p, 'spouses.0.cppStartAge', 72), 'spouses.0.cppStartAge').short).toBe(
      'Use an age of 70 or less',
    );
    expect(shortFor(setAt(p, 'spouses.0.cppStartAge', 65.5), 'spouses.0.cppStartAge').short).toBe(
      'Use a whole number',
    );
    expect(shortFor(setAt(p, 'estate.survivorPct', 30), 'estate.survivorPct').short).toBe(
      'Use 40% or more',
    );
    let fee = setAt(p, 'investing.feeLevel', 'custom');
    fee = setAt(fee, 'investing.customFee', 0.5);
    expect(shortFor(fee, 'investing.customFee').short).toBe('Use 5% or less');
    const neg = shortFor(setAt(p, 'estate.legacyGoalToday', -1), 'estate.legacyGoalToday');
    expect(neg.short).toBe('Use 0 or more');
    // Away from the field, the list keeps the field's name.
    expect(neg.message).toBe('Legacy goal: Use 0 or more');
    expect(
      shortFor(setAt(p, 'spouses.0.retirementYear', 1970), 'spouses.0.retirementYear').short,
    ).toBe('Use a later retirement age');
  });

  it('keeps any other message, capitalised', () => {
    expect(plainIssue({ code: 'custom', message: 'only one home' }, 'x')).toBe('Only one home');
  });

  it('drops the rule key and shows a rate range in percent', () => {
    expect(
      plainRuleProblem('federal.oas.recovery.rate: the value must be between 0 and 1', 'rate'),
    ).toBe('Use 0% to 100%');
    expect(plainRuleProblem('federal.x: the first bracket must start at 0', 'CAD')).toBe(
      'The first bracket must start at 0',
    );
  });
});
