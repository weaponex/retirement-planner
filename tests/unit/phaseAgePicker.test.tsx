// @vitest-environment happy-dom
// "From age" for the spending phases (UX12): the ages offered, and the
// fromYear stored for a couple 8 years apart.
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { phaseAges } from '../../src/state/ages';
import { setAt, type PlanDraft } from '../../src/state/draft';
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

/** Alex born 1960, Sam 1968 (8 years apart); Alex retires first, in 2025 at 65. */
function apart(): PlanDraft {
  let d = completePlan();
  d = setAt(d, 'spouses.0.birthYear', 1968);
  d = setAt(d, 'spouses.1.birthYear', 1960);
  d = setAt(d, 'spouses.0.retirementYear', 2030);
  d = setAt(d, 'spouses.1.retirementYear', 2025);
  d = setAt(d, 'spending.phases.0.fromYear', 10);
  d = setAt(d, 'spending.phases.1.fromYear', 20);
  return d;
}

describe('the phase ages', () => {
  it('counts from the older spouse at the first retirement, showing both ages', () => {
    const slower = phaseAges(apart(), 0, ['Alex', 'Sam'])!;
    // Sam is older: 65 at the first retirement (2025), so Slower starts from 66.
    expect(slower[0]).toEqual({ age: 66, fromYear: 1, label: '66 · Alex 58' });
    expect(slower.at(-1)!.age).toBe(105);
    // Later starts a year after Slower's start (fromYear 10, Sam 75).
    const later = phaseAges(apart(), 1, ['Alex', 'Sam'])!;
    expect(later[0]).toEqual({ age: 76, fromYear: 11, label: '76 · Alex 68' });
  });

  it('offers nothing while a retirement year is missing', () => {
    expect(phaseAges(setAt(apart(), 'spouses.0.retirementYear', null), 0, ['A', 'B'])).toBeNull();
  });

  it('stores the years after the first retirement when an age is picked', () => {
    const { store } = renderApp(apart());
    fireEvent.click(screen.getByRole('button', { name: /^Spending/ }));
    const slower = screen.getByLabelText('Slower years start age') as HTMLSelectElement;
    expect(slower.selectedOptions[0]!.textContent).toBe('75 · Alex 67');
    fireEvent.change(slower, { target: { value: '15' } });
    expect(store.getState().inputs.spending.phases[0].fromYear).toBe(15);
    expect(slower.value).toBe('15');
    expect(slower.querySelector('option[value="15"]')!.textContent).toBe('80 · Alex 72');
  });
});
