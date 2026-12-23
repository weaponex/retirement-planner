// @vitest-environment happy-dom
// Screen pressure tests: random made-up households rendered in the whole app
// with the real engine. Every tab opens, every Results chart shows as a chart
// and as a table, the year sliders reach the first year, the last year and the
// first short year, the year breakdown balances on screen on both tabs, Play
// runs to the end, and the audit workbook downloads.
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanDraft } from '../../src/state/draft';
import { PLAY_STEP_MS, prefersReducedMotion } from '../../src/ui/charts/AccountBars';
import { randomPlan } from '../property/helpers/randomPlan';
import { renderApp } from './helpers/renderApp';

const PLANS = Number(process.env.SCREEN_PLANS ?? 6);
/** The same plans each run, so a failure can be found again. */
const plans = fc.sample(randomPlan, { numRuns: PLANS, seed: 20261202 });

const errors: unknown[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  vi.spyOn(console, 'error').mockImplementation((...args) => errors.push(args));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
  expect(errors.splice(0)).toEqual([]);
});

const TABS = [
  'Household',
  'Savings',
  'Assets',
  'Spending',
  'Retirement income',
  'Estate',
  'Results',
];
const TAB_IDS: Record<string, string> = Object.fromEntries(
  TABS.map((t) => [t, t === 'Retirement income' ? 'withdrawals' : t.toLowerCase()]),
);
const nav = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Plan' })).getByRole('button', {
      name: new RegExp(`^${name}`),
    }),
  );
const dollars = (s: string) => Number(s.replace(/[$,]/g, ''));

/** The breakdown's last line: "$a in + $b not covered = $c out." adds up, to a dollar per line. */
function checkBreakdown(year: number) {
  const table = screen.getByRole('table', { name: `${year} breakdown` });
  const box = table.parentElement!;
  const line = within(box).getByText(/ in \+ .* not covered = .* out\./).textContent!;
  const m = /^(\S+) in \+ (\S+) not covered = (\S+) out\.$/.exec(line);
  expect(m, line).not.toBeNull();
  const [, a, b, c] = m!;
  expect(Math.abs(dollars(a!) + dollars(b!) - dollars(c!)), line).toBeLessThanOrEqual(1);
  // The table's money-in lines add up to its total, within rounding.
  const rows = [...table.querySelectorAll('tr')];
  const at = (label: string) => rows.findIndex((r) => r.textContent!.startsWith(label));
  const amount = (r: Element) => {
    const t = r.querySelector('td.num')!.textContent!;
    return t === '—' ? 0 : dollars(t);
  };
  const totalIn = at('Total in');
  const ins = rows.slice(1, totalIn).map(amount);
  expect(Math.abs(ins.reduce((x, y) => x + y, 0) - amount(rows[totalIn]!))).toBeLessThanOrEqual(
    ins.length,
  );
}

function slide(selector: string, year: number) {
  const slider = screen.getByLabelText('Year', { selector }) as HTMLInputElement;
  fireEvent.change(slider, { target: { value: String(year) } });
  return slider;
}

describe('random households on screen (screen pressure tests)', { timeout: 60_000 }, () => {
  it.each(plans.map((p, i) => [i, p] as const))('plan %i: every screen works', (_, plan) => {
    const { store } = renderApp(plan as unknown as PlanDraft);
    const result = store.getState().result!;
    expect(result, 'the plan ran').toBeDefined();
    const years = result.plan.rows.map((r) => r.year);
    const first = years[0]!;
    const last = years.at(-1)!;
    const short = result.goals.spending.firstShortfallYear;
    const pick = [...new Set([first, last, ...(short ? [short] : [])])];

    for (const tab of TABS) {
      nav(tab);
      expect(store.getState().view).toBe(TAB_IDS[tab]);
    }
    act(() => store.getState().setView('settings'));
    expect(screen.getByRole('navigation', { name: 'Rule sections' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to plan' }));

    // Results: every chart, as a chart and as a table.
    nav('Results');
    expect(screen.getByRole('status').textContent).toContain('Up to date');
    for (const chart of ['Balances', 'Income by source', 'Tax by spouse', 'Estate']) {
      fireEvent.click(screen.getByRole('tab', { name: chart }));
      fireEvent.click(screen.getByLabelText('View as table'));
      expect(screen.getByRole('table')).toBeTruthy();
      fireEvent.click(screen.getByLabelText('View as table'));
    }
    // The message names the cause (RA14), so only its year is fixed here.
    const banner = document.querySelector('.banner-bad')?.textContent;
    if (short) expect(banner).toMatch(new RegExp(`^Under these assumptions, .*in ${short}`));
    else expect(banner).toBeUndefined();

    // Income by source: the breakdown balances in the first, last and first short year.
    fireEvent.click(screen.getByRole('tab', { name: 'Income by source' }));
    for (const y of pick) {
      slide('#income-year', y);
      checkBreakdown(y);
    }

    // The audit workbook downloads.
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => {
      blobs.push(b);
      return 'blob:test';
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Download the audit workbook (.xlsx)' }));
    expect(click).toHaveBeenCalledTimes(1);
    expect(blobs[0]!.size).toBeGreaterThan(1000);
    expect(screen.queryByText(/The workbook could not be made/)).toBeNull();

    // Withdrawals: the same breakdown for each strategy, and Play runs to the last year.
    nav('Retirement income');
    for (const name of ['Fill lower brackets first', 'Early RRSP drawdown', 'Registered last']) {
      fireEvent.click(screen.getByRole('radio', { name }));
      expect(screen.getByRole('radio', { name }).getAttribute('aria-checked')).toBe('true');
      for (const y of pick) {
        slide('#year-slider', y);
        checkBreakdown(y);
      }
    }
    // With no money in any account there are no account bars and no Play.
    const play = screen.queryByRole('button', { name: 'Play' });
    if (!play) expect(document.querySelector('.account-bars')).toBeNull();
    if (play && !prefersReducedMotion()) {
      slide('#year-slider', first);
      fireEvent.click(screen.getByRole('button', { name: 'Play' }));
      for (let y = first; y < last; y++) act(() => vi.advanceTimersByTime(PLAY_STEP_MS));
      const slider = screen.getByLabelText('Year', {
        selector: '#year-slider',
      }) as HTMLInputElement;
      expect(Number(slider.value)).toBe(last);
      expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    }
  });
});
