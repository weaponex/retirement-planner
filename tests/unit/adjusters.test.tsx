// @vitest-environment happy-dom
// "Try a change" on Results (RA1–RA4), the spending scale (RA3) and the plain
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

describe('Try a change on Results', () => {
  it('moves the plan itself, so the other tabs show the same values', () => {
    const { store } = renderApp(workingPlan());
    nav('Results');
    expect(screen.getByRole('heading', { name: 'Try a change' })).toBeTruthy();
    // Only Sam still works, so only Sam has a retirement slider (RA2).
    expect(
      screen.queryByLabelText(/Retire sooner or later · Spouse 1|Retire sooner or later · Alex/),
    ).toBeNull();
    const retire = screen.getByLabelText(/^Retire sooner or later · /);
    expect((retire as HTMLInputElement).value).toBe('66');
    fireEvent.change(retire, { target: { value: '68' } });
    expect(store.getState().inputs.spouses[1]!.retirementYear).toBe(2031);

    fireEvent.change(screen.getByLabelText('Spend more or less, a month in retirement'), {
      target: { value: '6000' },
    });
    expect(activeMonthly(store.getState().inputs.spending)).toBe(6000);
    // Living costs while working stay (RA3).
    expect(store.getState().inputs.spending.workingMonthlyToday).toBe(3000);

    fireEvent.change(screen.getByLabelText('Legacy goal'), { target: { value: '200000' } });
    expect(store.getState().inputs.estate.legacyGoalToday).toBe(200_000);
    settle();
    expect(screen.getByText('Leave $200,000 after tax')).toBeTruthy();

    // The other tabs read the same plan.
    nav('Household');
    const age = document.querySelector('[data-path="spouses.1.retirementYear"] input');
    expect((age as HTMLInputElement).value).toBe('68');
  });

  it('scales from where the drag began, so rounding never builds up', () => {
    const { store } = renderApp(workingPlan());
    nav('Results');
    const slider = screen.getByLabelText('Spend more or less, a month in retirement');
    for (const v of ['5050', '5100', '4950', '5000']) {
      fireEvent.change(slider, { target: { value: v } });
    }
    fireEvent.pointerUp(slider);
    expect(store.getState().inputs.spending.monthlyTotalToday).toBe(5000);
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
