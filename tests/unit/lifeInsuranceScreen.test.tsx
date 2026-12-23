// @vitest-environment happy-dom
// Life insurance on Spending (EV21): the premium and benefit together, what the policy does in
// this plan, its premium in Total spending, and links that open it there.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { tabFor } from '../../src/state/labels';
import { policyMeaning, policiesOf, premiumsIn } from '../../src/state/policies';
import { stageTotals } from '../../src/ui/tabs/spendingTotals';
import { completePlan, singlePlan } from './helpers/draftPlan';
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

type Insured = 0 | 1 | 'joint_first' | 'joint_second';

/** Alex, born 1965, dies at 90 in 2055; Sam, born 1967, dies at 95 in 2062. */
function withPolicy(insured: Insured, endAge?: number | null, base = completePlan()): PlanDraft {
  let d = base;
  d = setAt(d, 'spouses.0.name', 'Alex');
  d = setAt(d, 'spouses.0.birthYear', 1965);
  d = setAt(d, 'spouses.0.lifeExpectancyTarget', 90);
  if (d.spouses.length > 1) {
    d = setAt(d, 'spouses.1.name', 'Sam');
    d = setAt(d, 'spouses.1.birthYear', 1967);
    d = setAt(d, 'spouses.1.lifeExpectancyTarget', 95);
  }
  return setAt(d, 'futureEvents', [
    {
      id: 'ev-1',
      kind: 'life_insurance',
      insured,
      amount: 250_000,
      premiumYear: 720,
      ...(endAge === undefined ? {} : { endAge }),
    },
  ]);
}
const meaning = (d: PlanDraft) => policyMeaning(policiesOf(d)[0]!, d);

describe('what a policy does in this plan', () => {
  it('ends without paying when the insured outlives the term', () => {
    expect(meaning(withPolicy(0, 75))).toEqual({
      pays: false,
      text: 'If Alex dies before 75, Sam receives $250,000, tax-free. In this plan Alex lives to 90, so the policy ends without paying.',
    });
    // In the year of the end age the policy is already over.
    expect(meaning(withPolicy(0, 90))?.pays).toBe(false);
    expect(meaning(withPolicy(0, 91))?.pays).toBe(true);
  });

  it('pays the survivor, or a beneficiary when there is none', () => {
    expect(meaning(withPolicy(0))?.text).toBe(
      'In this plan Alex dies at 90, in 2055, and Sam receives $250,000, tax-free.',
    );
    expect(meaning(withPolicy(1))?.text).toBe(
      'In this plan Sam dies at 95, in 2062, and a named beneficiary receives $250,000, tax-free.',
    );
    expect(meaning(withPolicy('joint_first'))?.text).toMatch(/first death is in 2055, and Sam rec/);
    expect(meaning(withPolicy('joint_second'))?.text).toMatch(
      /second death is in 2062, and a named beneficiary/,
    );
    expect(meaning(withPolicy(0, undefined, singlePlan()))?.text).toBe(
      'In this plan you die at 90, in 2055, and your named beneficiary receives $250,000, tax-free.',
    );
  });

  it('says nothing while a figure is missing', () => {
    expect(meaning(withPolicy(0, null))).toBeUndefined();
    expect(meaning(setAt(withPolicy(0), 'futureEvents.ev-1.amount', null))).toBeUndefined();
  });
});

describe('premiums', () => {
  it('are due until the year before the end age, or the death year', () => {
    expect([2039, 2040].map((y) => premiumsIn(withPolicy(0, 75), y))).toEqual([720, 0]);
    expect([2055, 2056].map((y) => premiumsIn(withPolicy(0), y))).toEqual([720, 0]);
  });

  it('are a month of each stage in Total spending', () => {
    const none = stageTotals(setAt(withPolicy(0), 'futureEvents', []));
    const life = stageTotals(withPolicy(0));
    expect(life.map((t) => t.premiums)).toEqual(
      life.map((t) => (t.startYear !== null && t.startYear > 2055 ? 0 : 60)),
    );
    life.forEach((t, i) => expect(t.total).toBeCloseTo(none[i]!.total + t.premiums));
  });
});

describe('the section on Spending', () => {
  const open = (d: PlanDraft) => {
    renderApp(d);
    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Plan' })).getByRole('button', {
        name: /^Spending/,
      }),
    );
    return within(screen.getByRole('region', { name: 'Life insurance' }));
  };

  it('shows the premium and the benefit of a policy already entered', () => {
    const s = open(withPolicy(0, 75));
    expect(s.getByText('Alex’s policy')).toBeTruthy();
    expect(s.getByText('To age 75 (2040)')).toBeTruthy();
    expect(s.getByText('$720')).toBeTruthy();
    expect(s.getByText('$250,000')).toBeTruthy();
  });

  it('adds, fills in and removes a policy', () => {
    const s = open(completePlan());
    fireEvent.click(s.getByRole('button', { name: '+ Add a policy' }));
    const form = within(screen.getByRole('dialog'));
    const type = (label: RegExp, v: string) => {
      const box = form.getByRole('textbox', { name: label });
      fireEvent.focus(box);
      fireEvent.change(box, { target: { value: v } });
      fireEvent.blur(box);
    };
    type(/^Premium/, '1200');
    type(/^Benefit/, '300000');
    expect(form.getByText('$100 a month')).toBeTruthy();
    fireEvent.click(form.getByRole('button', { name: 'Done' }));
    expect(s.getByText('$300,000')).toBeTruthy();
    fireEvent.click(s.getByRole('button', { name: /^Edit/ }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    expect(s.queryByText('$300,000')).toBeNull();
  });
});

describe('links to a policy', () => {
  it('go to Spending, and other events still go to Future plans', () => {
    const d = setAt(withPolicy(0), 'futureEvents', [
      ...withPolicy(0).futureEvents!,
      { id: 'ev-2', kind: 'extra_cost', name: 'Trip', when: { year: 2030 }, amountToday: 1 },
    ]);
    expect(tabFor('futureEvents.ev-1.endAge', d)).toBe('spending');
    expect(tabFor('futureEvents.ev-2.amountToday', d)).toBe('future');
  });
});
