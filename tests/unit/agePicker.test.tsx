// @vitest-environment happy-dom
// The age pickers (UX9): the ranges, "Already retired", a saved value outside
// the range, and the empty and disabled states.
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lifeExpectancyAges, retirementAges } from '../../src/state/ages';
import { setAt } from '../../src/state/draft';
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

const spouse = (i: number) => within(screen.getByRole('region', { name: `Spouse ${i + 1}` }));
const values = (el: HTMLElement) =>
  [...(el as HTMLSelectElement).options].map((o) => o.value).filter(Boolean);

describe('the age ranges', () => {
  it('runs retirement from the current age to 80 or one below the life expectancy', () => {
    const plan = completePlan(); // Born 1961, plan starts 2026: 65 now; target 92.
    expect(retirementAges(plan, 0)).toEqual({ from: 65, to: 80 });
    expect(retirementAges(setAt(plan, 'spouses.0.lifeExpectancyTarget', 72), 0)).toEqual({
      from: 65,
      to: 71,
    });
    expect(retirementAges(setAt(plan, 'spouses.0.birthYear', null), 0)).toBeNull();
  });

  it('runs life expectancy from 60 or a year past the current age, to 105', () => {
    const plan = completePlan();
    expect(lifeExpectancyAges(plan, 0)).toEqual({ from: 66, to: 105 });
    expect(lifeExpectancyAges(setAt(plan, 'spouses.0.birthYear', 1990), 0)).toEqual({
      from: 60,
      to: 105,
    });
  });
});

describe('the pickers', () => {
  it('keeps a past retirement year as "Already retired (since …)"', () => {
    const { store } = renderApp(setAt(completePlan(), 'spouses.0.retirementYear', 2016));
    const picker = spouse(0).getByLabelText('Retires at age') as HTMLSelectElement;
    expect(picker.value).toBe('retired');
    expect(picker.selectedOptions[0]!.textContent).toBe('Already retired (since 2016)');
    // Choosing it again keeps 2016; a future age, then "Already retired", stores the plan start.
    fireEvent.change(picker, { target: { value: 'retired' } });
    expect(store.getState().inputs.spouses[0].retirementYear).toBe(2016);
    fireEvent.change(picker, { target: { value: '70' } });
    expect(store.getState().inputs.spouses[0].retirementYear).toBe(2031);
    fireEvent.change(picker, { target: { value: 'retired' } });
    expect(store.getState().inputs.spouses[0].retirementYear).toBe(2026);
  });

  it('offers next year’s age to the cap, then "Choose" empties it', () => {
    const { store } = renderApp(setAt(completePlan(), 'spouses.0.retirementYear', 2030));
    const picker = spouse(0).getByLabelText('Retires at age') as HTMLSelectElement;
    expect(picker.value).toBe('69');
    const ages = values(picker)
      .filter((v) => v !== 'retired')
      .map(Number);
    expect([ages[0], ages.at(-1)]).toEqual([66, 80]);
    fireEvent.change(picker, { target: { value: '' } });
    expect(store.getState().inputs.spouses[0].retirementYear).toBeNull();
  });

  it('marks a saved value outside the range instead of changing it', () => {
    renderApp(setAt(completePlan(), 'spouses.0.lifeExpectancyTarget', 110));
    const picker = spouse(0).getByLabelText('Life expectancy target') as HTMLSelectElement;
    expect(picker.value).toBe('110');
    expect(picker.selectedOptions[0]!.textContent).toBe('110 · outside the usual range');
    expect(values(picker)[0]).toBe('66');
  });

  it('is disabled until the birth year is entered', () => {
    const { store } = renderApp(completePlan());
    act(() => store.getState().setInput('spouses.1.birthYear', null));
    const picker = spouse(1).getByLabelText('Life expectancy target') as HTMLSelectElement;
    expect(picker.disabled).toBe(true);
    expect(spouse(1).getAllByText('Enter the birth year first.').length).toBe(2);
  });
});
