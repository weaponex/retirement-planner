// @vitest-environment happy-dom
// The home's later steps on screen (Stage HC; design: Changes to the home; the approved mockup
// docs/designs/mockups/ux/home-changes.html): the three choices, the later sale, where the
// household lives next, the no-home notice, the timeline, and the totals and workbook.
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { runPlan } from '../../src/engine/index';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { nextHome, unansweredHome } from '../../src/state/homeSteps';
import { readyToRun } from '../../src/state/readiness';
import { samplePlan } from '../../src/state/samplePlan';
import { yearMoney } from '../../src/ui/export/auditWorkbook';
import { withoutLeftOut } from '../../src/ui/results/leftOut';
import {
  homeCostMonthly,
  nonHomeMonthly,
  stageSpans,
  stageTotals,
} from '../../src/ui/tabs/spendingTotals';
import { renderApp } from './helpers/renderApp';

const TODAY = new Date('2026-06-01T00:00:00Z');
const cfg = loadConfig();
type Asset = PlanDraft['ownedAssets'][number];

const base = (): PlanDraft => ({ ...samplePlan(cfg, TODAY), futureEvents: [] });
const withHome = (more: Partial<Asset> = {}, others: Asset[] = []): PlanDraft => {
  const d = base();
  return { ...d, ownedAssets: [{ ...d.ownedAssets[0]!, ...more }, ...others] };
};
const condo = (year: number, priceToday: number | null = 300_000): Asset =>
  ({
    id: 'home-2',
    kind: 'home',
    name: 'Condo',
    owner: 'joint',
    owned: { purchaseYear: year, priceToday },
    growth: { mode: 'inflation' },
  }) as Asset;
const rentOut = (year: number) => ({ when: { year }, rentMonthlyToday: 3_000 });
const resultOf = (d: PlanDraft) => {
  const r = readyToRun(d, cfg);
  if (!r.ready) throw new Error(r.missing.map((m) => m.message).join('; '));
  return runPlan(r.inputs, { revision: 1, appVersion: 'test', today: TODAY });
};
const codes = (d: PlanDraft) => resultOf(d).warnings.map((w) => w.code);

describe('on Future plans', () => {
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
  const open = (d: PlanDraft) => {
    const app = renderApp(d);
    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Plan' })).getByRole('button', {
        name: /^Future plans/,
      }),
    );
    return app;
  };
  const card = (name: RegExp) => screen.getByRole('button', { name });
  const pick = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));

  it('keeps the year and the later sale when the first step changes', () => {
    open(withHome({ downsize: { year: 2036, toPriceToday: 500_000 }, sale: { year: 2050 } }));
    expect(card(/Sell the next home/)).toBeTruthy();
    fireEvent.click(card(/Downsize the/));
    pick('Rent it out');
    expect(screen.getByRole('dialog').textContent).toContain(
      '2036 · rent it out, then sell in 2050',
    );
    expect(card(/Rent out the/)).toBeTruthy();
    expect(screen.getByText('A rental since 2036')).toBeTruthy();
    pick('Sell it');
    expect(screen.getByRole('dialog').textContent).toContain('2036 · sell');
    expect(screen.queryByText('A rental since 2036')).toBeNull();
  });

  it('asks where they live next, and buying adds a home for that year', () => {
    open(withHome({ rentOut: rentOut(2036) }));
    expect(screen.getByText('No home from 2036, and no rent counted')).toBeTruthy();
    fireEvent.click(card(/Rent out the/));
    expect(screen.getByRole('heading', { name: 'Where you live from 2036' })).toBeTruthy();
    pick('We’ll pay rent');
    expect(screen.getByLabelText('Rent you pay')).toBeTruthy();
    expect(screen.queryByText('No home from 2036, and no rent counted')).toBeNull();
    pick('We’ll buy another home');
    expect(screen.queryByLabelText('Rent you pay')).toBeNull();
    expect(card(/Buy the Next home/)).toBeTruthy();
    // Not priced yet, so another answer takes it away again.
    pick('We won’t pay for housing');
    expect(screen.queryByRole('button', { name: /Buy the Next home/ })).toBeNull();
  });

  it('keeps a next home that has a price when another answer is chosen', () => {
    open(withHome({ rentOut: rentOut(2036) }, [condo(2036)]));
    fireEvent.click(card(/Rent out the/));
    pick('We won’t pay for housing');
    expect(card(/Buy the Condo/)).toBeTruthy();
    expect(screen.getByText(/Condo is in Future plans/)).toBeTruthy();
  });

  it('answers the notice with one tap', () => {
    open(withHome({ sale: { year: 2036 } }));
    fireEvent.click(screen.getByRole('button', { name: 'We won’t pay for housing' }));
    expect(screen.queryByText(/No home from/)).toBeNull();
    cleanup();
    open(withHome({ sale: { year: 2036 } }));
    fireEvent.click(screen.getByRole('button', { name: 'Buy a home' }));
    expect(screen.getByRole('dialog').textContent).toContain('Next home');
  });

  it('speaks to one person planning alone', () => {
    const d = withHome({ owner: 0, sale: { year: 2036 } });
    open({
      ...d,
      spouses: [d.spouses[0]!],
      accounts: d.accounts.filter((a) => a.owner === 0),
      dbPensions: [],
    } as PlanDraft);
    expect(screen.getByRole('button', { name: 'I won’t pay for housing' })).toBeTruthy();
    fireEvent.click(card(/Sell the/));
    expect(screen.getByRole('radio', { name: 'I’ll pay rent' })).toBeTruthy();
  });

  it('says why a home with a reverse mortgage can’t be rented out (HC3)', () => {
    open(
      withHome({
        rentOut: rentOut(2036),
        borrowing: { kind: 'reverse_mortgage', limitPct: 0.4, rate: 0.07, fromAge: 60 },
      } as Partial<Asset>),
    );
    fireEvent.click(card(/Rent out the/));
    expect(screen.getByRole('alert').textContent).toMatch(/has to be repaid when you move out/);
  });

  it('removes every step at once', () => {
    open(withHome({ rentOut: rentOut(2036), sale: { year: 2046 }, housingAfter: { none: true } }));
    fireEvent.click(card(/Rent out the/));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Remove/ }));
    act(() => void vi.advanceTimersByTime(10));
    expect(screen.queryByRole('button', { name: /Rent out the|Sell the/ })).toBeNull();
  });
});

describe('the notice (HC5)', () => {
  it('agrees between the inputs and the run', () => {
    const cases: [PlanDraft, number | undefined][] = [
      [withHome(), undefined],
      [withHome({ sale: { year: 2036 } }), 2036],
      [withHome({ rentOut: rentOut(2036) }), 2036],
      [withHome({ rentOut: rentOut(2036), housingAfter: { none: true } }), undefined],
      [withHome({ sale: { year: 2036 }, housingAfter: { rentMonthlyToday: 2_000 } }), undefined],
      [withHome({ rentOut: rentOut(2036) }, [condo(2036)]), undefined],
      [withHome({ downsize: { year: 2036, toPriceToday: 500_000 } }), undefined],
      [withHome({ downsize: { year: 2036, toPriceToday: 500_000 }, sale: { year: 2050 } }), 2050],
      // Rented out with a next home that is itself sold later.
      [withHome({ rentOut: rentOut(2036) }, [{ ...condo(2036), sale: { year: 2048 } }]), 2048],
    ];
    for (const [d, year] of cases) {
      expect(unansweredHome(d)?.year).toBe(year);
      const w = resultOf(d).warnings.find((x) => x.code === 'no_home');
      expect(w?.years[0]).toBe(year);
    }
  });

  it('words the general case without the sale', () => {
    const w = resultOf(withHome({ rentOut: rentOut(2036) })).warnings.find(
      (x) => x.code === 'no_home',
    )!;
    expect(w.text).toBe(
      "On these numbers, you've got no home from 2036 and no rent is counted. That makes your results look rosier than they'd be with housing costs.",
    );
    expect(w.inputPaths).toEqual(['ownedAssets.home-1.housingAfter']);
  });

  it('isn’t shown when the next home can’t be paid for, because they stay (HC4)', () => {
    const d = withHome({ rentOut: rentOut(2036) }, [condo(2036, 9_000_000)]);
    expect(codes(d)).not.toContain('no_home');
    expect(codes(d)).not.toContain('no_home_after_sale');
    expect(withoutLeftOut(d, resultOf(d).plan.rows).ownedAssets[0]!.rentOut).toBeUndefined();
  });

  it('finds the next home by an age too', () => {
    const born = base().spouses[0]!.birthYear!;
    const d = withHome(
      {
        rentOut: { when: { age: 2036 - born, spouse: 0 }, rentMonthlyToday: 3_000 },
      },
      [condo(2036)],
    );
    expect(nextHome(d.ownedAssets[0]!, d)?.id).toBe('home-2');
  });
});

describe('totals', () => {
  const early = (more: Partial<Asset>) => withHome(more);

  it('counts rent paid and a rented-out home’s costs as outside non-home spending', () => {
    const start = stageTotals(base()).find((s) => s.id === 'active')!.startYear!;
    const rented = early({
      rentOut: rentOut(start),
      housingAfter: { rentMonthlyToday: 2_000 },
    });
    const active = stageTotals(rented).find((s) => s.id === 'active')!;
    const before = stageTotals(base()).find((s) => s.id === 'active')!;
    expect(active.housingRent).toBe(2_000);
    expect(active.total).toBeCloseTo(before.total + 2_000, 6);
    expect(active.assetTotal).toBeGreaterThan(0);
    expect(nonHomeMonthly(rented)).toBeCloseTo(nonHomeMonthly(base())!, 6);
    const sold = early({ sale: { year: start }, housingAfter: { rentMonthlyToday: 2_000 } });
    expect(nonHomeMonthly(sold)).toBeCloseTo(nonHomeMonthly(base())!, 6);
    expect(before.housingRent).toBe(0);
  });

  it('averages home costs and rent over the whole retirement (SC20)', () => {
    const active = stageTotals(base()).find((s) => s.id === 'active')!.startYear!;
    const end = Math.max(...base().spouses.map((s) => s.birthYear! + s.lifeExpectancyTarget!));
    const years = end - active + 1;
    const move = active + 10;
    const rent = { housingAfter: { rentMonthlyToday: 2_000 } };
    const at = (m: Partial<Asset>) => homeCostMonthly(withHome(m))!;
    const free = at({ sale: { year: move } });
    // Rent counts for every year from the move, however late it is.
    expect(at({ sale: { year: move }, ...rent }) - free).toBeCloseTo(
      (2_000 * (end - move + 1)) / years,
      6,
    );
    // Selling and renting it out cost the same to live with: its own costs stop counting.
    expect(at({ rentOut: rentOut(move), ...rent })).toBeCloseTo(
      at({ sale: { year: move }, ...rent }),
      6,
    );
    expect(at({})).toBeGreaterThan(free);
    expect(homeCostMonthly(setAt(base(), 'spouses.0.birthYear', null))).toBeUndefined();
  });

  it('starts a new column when the rent starts or stops part way through a stage', () => {
    const later = stageTotals(base()).find((s) => s.id === 'later')!;
    const y = later.startYear! + 3;
    const sold = withHome({ sale: { year: y }, housingAfter: { rentMonthlyToday: 2_000 } });
    const stages = stageTotals(sold);
    const before = stages.find((s) => s.id === 'later')!;
    const paying = stages.find((s) => s.id === `rent-${y}`)!;
    expect(before.housingRent).toBe(0);
    expect(paying.name).toBe('Later years, paying rent');
    expect(paying.housingRent).toBe(2_000);
    expect(paying.living).toBe(before.living);
    expect(paying.assetTotal).toBeLessThan(before.assetTotal);
    const spans = stageSpans(sold, stages);
    expect(spans[stages.indexOf(before)]!.years).toBe(`${y - 3}–${y - 1}`);
    expect(spans[stages.indexOf(paying)]!.years).toMatch(new RegExp(`^${y}–`));
    // Bought again two years later, the rent stops.
    const again = stageTotals({ ...sold, ownedAssets: [...sold.ownedAssets, condo(y + 2)] });
    const after = again.find((s) => s.id === `rent-${y + 2}`)!;
    expect([after.name, after.housingRent]).toEqual(['Later years, after renting', 0]);
    // The columns agree with what the plan pays.
    for (const r of resultOf(sold).plan.rows.filter((q) => q.year < y)) {
      expect(r.housingRentNom).toBe(0);
    }
    expect(resultOf(sold).plan.rows.find((q) => q.year === y)!.housingRentNom).toBeGreaterThan(0);
  });

  it('splits a care column too, when the rent starts during care', () => {
    const d = withHome({});
    const s1 = d.spouses[1]!;
    const end = s1.birthYear! + s1.lifeExpectancyTarget!;
    const s0 = d.spouses[0]!;
    const end0 = s0.birthYear! + s0.lifeExpectancyTarget!;
    const [i, last] = end0 < end ? [0, end0] : [1, end];
    const spouses = d.spouses.map((s, k) =>
      k === i ? { ...s, care: { years: 4, monthlyToday: 3_000 } } : s,
    ) as PlanDraft['spouses'];
    const moved = withHome({ sale: { year: last - 1 }, housingAfter: { rentMonthlyToday: 2_000 } });
    const cares = stageTotals({ ...moved, spouses }).filter((s) => s.id.startsWith('care-'));
    expect(cares.map((c) => [c.startYear, c.housingRent])).toEqual([
      [last - 3, 0],
      [last - 1, 2_000],
    ]);
  });

  it('balances the workbook’s money in and out with rent paid', () => {
    const d = setAt(
      withHome({
        rentOut: rentOut(2036),
        sale: { year: 2046 },
        housingAfter: { rentMonthlyToday: 2_000 },
      }),
      'ownedAssets.home-1.sellingCostPct',
      0.05,
    );
    const rows = resultOf(d).plan.rows;
    expect(rows.some((r) => r.housingRentNom > 0)).toBe(true);
    for (const r of rows) {
      const m = yearMoney(r);
      const into =
        m.pay +
        m.db +
        m.cpp +
        m.oas +
        m.gis +
        m.registered +
        m.nonregDraws +
        m.tfsa +
        m.rent +
        m.sales +
        m.propertyLoan +
        m.eventLoan +
        m.eventIn +
        m.payout;
      const out =
        m.tax +
        m.need +
        m.assetCosts +
        m.housingRent +
        m.purchases +
        m.eventCosts +
        m.contributions +
        m.savedTfsa +
        m.savedNonreg;
      expect(Math.abs(into + m.shortfall - out)).toBeLessThan(1);
    }
  });
});
