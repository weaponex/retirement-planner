// @vitest-environment happy-dom
// Purchases that can't be paid, on the screens (Stage PU, step PU-2): the limit
// on a downsize's price (PU4), the notices, Future plans, Goal 1, Estate, the
// workbook and Compare scenarios' non-home spending.
import { act, cleanup, screen, within, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { planValue } from '../../src/engine/config/read';
import { downsizeLimits, runPlan } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { money } from '../../src/state/format';
import { RUN_DELAY_MS } from '../../src/state/store';
import { estateSteps } from '../../src/ui/charts/data';
import { leftOutProperty, withoutLeftOut } from '../../src/ui/results/leftOut';
import { completePlan, TODAY } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

const cfg = loadConfig();
const inflation = planValue(cfg, 'market.inflation');
const start = completePlan().planStartYear!;

const home = (more: object = {}) => ({
  id: 'home-1',
  kind: 'home',
  name: 'Home',
  owner: 'joint',
  owned: 'now',
  valueToday: 600_000,
  growth: { mode: 'inflation' },
  ...more,
});
const bought = (id: string, kind: string, name: string, year: number, more: object = {}) => ({
  id,
  kind,
  name,
  owner: 'joint',
  owned: { purchaseYear: year, priceToday: 50_000_000 },
  growth: { mode: 'inflation' },
  ...more,
});
const withAssets = (assets: object[], events: object[] = []): PlanDraft =>
  setAt(setAt(completePlan(), 'ownedAssets', assets), 'futureEvents', events);

const inputsOf = (d: PlanDraft): PlanInputs => {
  const r = readyToRun(d, cfg);
  if (!r.ready) throw new Error(JSON.stringify(r.missing));
  return r.inputs;
};
const resultOf = (d: PlanDraft) =>
  runPlan(inputsOf(d), { revision: 1, appVersion: 'test', today: TODAY });

describe('the most a downsize can cost (PU4)', () => {
  const downsize = (toPriceToday: number, more: object = {}, events: object[] = []) =>
    withAssets([home({ downsize: { year: start + 10, toPriceToday }, ...more })], events);
  const refusal = (d: PlanDraft) => {
    const r = readyToRun(d, cfg);
    return r.ready ? undefined : r.missing;
  };

  it('accepts the home’s own value, and refuses more, naming the field and the most', () => {
    expect(refusal(downsize(600_000))).toBeUndefined();
    const missing = refusal(downsize(600_500))!;
    expect(missing).toHaveLength(1);
    expect(missing[0]!.path).toBe('ownedAssets.home-1.downsize.toPriceToday');
    expect(missing[0]!.short).toBe(
      `Use $600,000 or less: what the home would be worth in ${start + 10}, in today’s dollars`,
    );
  });

  it('compares in the year of the move, so a home that outgrows inflation allows more', () => {
    const grows = { growth: { mode: 'inflation_plus', rate: 0.02 } };
    expect(refusal(downsize(700_000, grows))).toBeUndefined();
    expect(refusal(downsize(700_000))).toBeDefined();
    const falls = { growth: { mode: 'fixed', rate: 0 } };
    expect(refusal(downsize(590_000, falls))).toBeDefined();
  });

  it('is the value the engine gives the home that January 1, earlier renovations included', () => {
    const d = downsize(100_000, { growth: { mode: 'inflation_plus', rate: 0.01 } }, [
      {
        id: 'ev-1',
        kind: 'renovation',
        assetId: 'home-1',
        when: { year: start + 3 },
        costToday: 20_000,
        addsToValueToday: 15_000,
      },
    ]);
    const limit = downsizeLimits(inputsOf(d))['home-1']!;
    const row = resultOf(d).plan.rows.find((r) => r.year === start + 10)!;
    expect(limit.year).toBe(start + 10);
    expect(limit.mostToday * (1 + inflation) ** 10).toBeCloseTo(
      row.ownedAssets['home-1']!.saleNom,
      4,
    );
  });
});

describe('what a run says about a property left out', () => {
  it('names a purchase and a future cost in the notices, not their ids', () => {
    const r = resultOf(
      withAssets(
        [bought('cottage-1', 'cottage', 'Lake place', start + 4)],
        [
          {
            id: 'ev-1',
            kind: 'extra_cost',
            name: 'Yacht',
            when: { year: start + 6 },
            amountToday: 50_000_000,
          },
        ],
      ),
    );
    const left = r.warnings.filter((w) => w.code === 'event_left_out');
    expect(left.map((w) => w.text).join(' ')).toMatch(
      /won't stretch to the purchase of Lake place\. It's \$/,
    );
    expect(left.map((w) => w.text).join(' ')).toMatch(/won't stretch to Yacht\. It's \$/);
    expect(left.map((w) => w.text).join(' ')).not.toMatch(/ev-1|cottage-1/);
    expect(left[0]!.inputPaths).toEqual(['ownedAssets.cottage-1.owned']);
    expect(r.warnings.some((w) => w.code === 'no_home_after_sale')).toBe(false);
  });

  it('says when a home is sold and the next one can’t be paid (PU5)', () => {
    const year = start + 5;
    const next = bought('home-2', 'home', 'Next home', year);
    const r = resultOf(withAssets([home({ sale: { year } }), next]));
    const w = r.warnings.find((x) => x.code === 'no_home_after_sale')!;
    expect(w.text).toContain(`you've got no home from ${year}`);
    expect(w.text).toContain('On these numbers');
    // One that can be paid gives no notice.
    const paid = { ...next, owned: { purchaseYear: year, priceToday: 100_000 } };
    const ok = resultOf(withAssets([home({ sale: { year } }), paid]));
    expect(ok.warnings.some((x) => x.code === 'no_home_after_sale')).toBe(false);
  });

  it('has no debt step in the Estate chart', () => {
    const r = resultOf(withAssets([bought('cottage-1', 'cottage', 'Lake place', start + 4)]));
    expect(estateSteps(r.estate).map((s) => s.name)).not.toContain('Purchase debt');
  });

  it('leaves the property out of figures worked out from the inputs', () => {
    const d = withAssets([home(), bought('cottage-1', 'cottage', 'Lake place', start + 4)]);
    const kept = withoutLeftOut(d, resultOf(d).plan.rows);
    expect(kept.ownedAssets.map((a) => a.id)).toEqual(['home-1']);
    expect(leftOutProperty('cottage-1', start + 4, d)).toBe('buying Lake place');
    // A downsize left out keeps the home, without its downsize.
    const small = withAssets([home({ downsize: { year: start + 4, toPriceToday: 1 } })]);
    const rows = resultOf(small).plan.rows.map((r) =>
      r.year === start + 4
        ? { ...r, events: { ...r.events, leftOutAssetIds: ['home-1'], leftOutNom: {} } }
        : r,
    );
    expect(withoutLeftOut(small, rows).ownedAssets[0]!.downsize).toBeUndefined();
    expect(leftOutProperty('home-1', start + 4, small)).toBe('downsizing Home');
  });
});

describe('on screen', () => {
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
  const run = () => act(() => void vi.advanceTimersByTime(RUN_DELAY_MS + 10));

  it('marks the purchase, and its later sale as not happening; Goal 1 names it', () => {
    const { store } = renderApp(
      withAssets([
        bought('cottage-1', 'cottage', 'Lake place', start + 4, { sale: { year: start + 9 } }),
      ]),
    );
    run();
    nav('Future plans');
    const buy = screen.getByRole('button', { name: /Buy the Lake place/ });
    expect(buy.textContent).toContain('Can’t be paid · left out');
    // The same amount as the notice gives, in today's dollars, not the year's.
    const notice = store.getState().result!.warnings.find((w) => w.code === 'event_left_out')!;
    expect(buy.textContent).toContain(`${money(notice.measure)} short`);
    const sell = screen.getByRole('button', { name: /Sell the Lake place/ });
    expect(sell.textContent).toContain('Doesn’t happen in the plan');
    nav('Results');
    expect(screen.getByText(/short years come from: buying Lake place/)).toBeTruthy();
    expect(screen.queryByText(/Purchases short by/)).toBeNull();
  });

  it('shows the limit under the price as soon as it is passed', () => {
    renderApp(withAssets([home({ downsize: { year: start + 10, toPriceToday: 900_000 } })]));
    run();
    nav('Future plans');
    fireEvent.click(screen.getByRole('button', { name: /Downsize the Home/ }));
    expect(
      within(screen.getByRole('dialog')).getByText(/^Use \$600,000 or less: what the home/),
    ).toBeTruthy();
  });
});
