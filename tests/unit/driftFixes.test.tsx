// @vitest-environment happy-dom
// From the drift report of 2026-12-23: changed rule values the app can't use are
// dropped and listed (Config contract, Import); the config notices share one box
// (UX7); a future plan's marker, or the link beside the chart, shows its row on
// its tab (G-EV10).
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanDraft } from '../../src/state/draft';
import { newOwnedAsset } from '../../src/state/defaults';
import { singleScenario } from '../../src/state/scenarios';
import { exportPlan, importPlan } from '../../src/state/persistence/exportImport';
import { setAt } from '../../src/state/draft';
import { completePlan, TODAY } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

const RATE = 'federal.oas.recovery.rate';
const bad = {
  [RATE]: { value: 2, defaultTaxYear: 2026 },
  'old.key': { value: 7, defaultTaxYear: 2026 },
  'federal.oas.residence.min_years': { value: 12, defaultTaxYear: 2026 },
};
const withRules = (ruleOverrides: PlanDraft['ruleOverrides']): PlanDraft => ({
  ...completePlan(),
  ruleOverrides,
});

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

describe('changed rule values the app can’t use', () => {
  it('are dropped from an imported plan and listed with their values', () => {
    const { store } = renderApp(completePlan());
    const file = exportPlan(singleScenario(withRules(bad)), {
      appVersion: 'test',
      disclaimer: '',
      now: TODAY,
    });
    const read = importPlan(file.text, file.name);
    if (!read.ok) throw new Error(read.message);
    act(() => store.getState().loadPlan(read.file));
    expect(Object.keys(store.getState().inputs.ruleOverrides ?? {})).toEqual([
      'federal.oas.residence.min_years',
    ]);
    expect(
      store
        .getState()
        .droppedRules?.map((d) => d.key)
        .sort(),
    ).toEqual([RATE, 'old.key']);
  });

  it('are listed when a saved plan opens, not counted as changed, and the list closes', () => {
    renderApp(withRules(bad));
    const notice = screen.getByText(/changed rule values the app can’t use/).closest('.notice')!;
    const items = within(notice as HTMLElement).getAllByRole('listitem');
    expect(items.map((i) => i.textContent)).toEqual([
      expect.stringMatching(/: 200%$/),
      expect.stringMatching(/doesn’t have \(old\.key\): 7$/),
    ]);
    expect(screen.getByText(/You changed 1 rule value ·/)).toBeTruthy();
    fireEvent.click(within(notice as HTMLElement).getByRole('button', { name: 'Close' }));
    expect(screen.queryByText(/changed rule values the app can’t use/)).toBeNull();
  });

  it('say nothing for a plan whose changes are all usable', () => {
    renderApp(withRules({ [RATE]: { value: 0.2, defaultTaxYear: 2026 } }));
    expect(screen.queryByText(/changed rule values the app can’t use/)).toBeNull();
  });
});

describe('the config notices (UX7)', () => {
  it('share one box, with a line each', () => {
    vi.setSystemTime(new Date('2028-02-01T12:00:00'));
    renderApp(withRules({ [RATE]: { value: 0.2, defaultTaxYear: 2026 } }));
    const box = screen.getByText(/You changed 1 rule value/).closest('.notice')!;
    expect(box.querySelectorAll('p')).toHaveLength(2);
    expect(box.textContent).toMatch(/from tax year 2026/);
  });
});

describe('a future plan on the income chart (G-EV10)', () => {
  const plan = () =>
    setAt(completePlan(), 'futureEvents', [
      {
        id: 'ev-1',
        kind: 'extra_cost',
        name: 'Big trip',
        when: { year: 2045 },
        amountToday: 30_000,
      },
    ]);

  it('shows its row on Future plans from its marker, without opening the editor', () => {
    const { store, container } = renderApp(plan());
    act(() => store.getState().setView('withdrawals'));
    const marker = container.querySelector('[data-marker="2045"]');
    expect(marker).not.toBeNull();
    fireEvent.click(marker!);
    expect(store.getState().view).toBe('future');
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => void vi.advanceTimersByTime(50));
    expect(document.activeElement?.closest('[data-path]')?.getAttribute('data-path')).toBe(
      'futureEvents.ev-1',
    );
  });

  it('counts a home sale as one too', () => {
    const d = setAt(setAt(completePlan(), 'futureEvents', []), 'ownedAssets', [
      { ...newOwnedAsset('home', 'home-1'), valueToday: 500_000, sale: { year: 2045 } },
    ]);
    const { store, container } = renderApp(d);
    act(() => store.getState().setView('withdrawals'));
    fireEvent.click(container.querySelector('[data-marker="2045"]')!);
    expect(store.getState().focus).toBe('show:ownedAssets.home-1');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers a link beside the chart in that year only', () => {
    const { store, container } = renderApp(plan());
    act(() => store.getState().setView('withdrawals'));
    const slider = container.querySelector<HTMLInputElement>('#year-slider')!;
    fireEvent.change(slider, { target: { value: '2044' } });
    expect(screen.queryByRole('button', { name: 'What’s planned' })).toBeNull();
    fireEvent.change(slider, { target: { value: '2045' } });
    fireEvent.click(screen.getByRole('button', { name: 'What’s planned' }));
    expect(store.getState().view).toBe('future');
  });
});
