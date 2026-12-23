// Total spending on the Spending tab: each stage's living costs and the asset
// costs as entered, held at the stage's start.
import { describe, expect, it } from 'vitest';
import { setAt, type PlanDraft } from '../../src/state/draft';
import {
  assetCostsIn,
  homeCostMonthly,
  nonHomeMonthly,
  stageTotals,
} from '../../src/ui/tabs/spendingTotals';
import { completePlan } from './helpers/draftPlan';

type Asset = PlanDraft['ownedAssets'][number];

const home: Asset = {
  id: 'home-1',
  kind: 'home',
  name: 'Home',
  owner: 'joint',
  owned: 'now',
  valueToday: 900_000,
  growth: { mode: 'inflation' },
  costs: { propertyTaxYearToday: 6_000, insuranceYearToday: 1_200 },
  // About 3 years left: $40,000 at 5% with $1,132.27 a month, paid off in 2029.
  mortgage: { balanceNom: 40_000, rate: 0.05, paymentMonthlyNom: 1_132.27 },
};

/** Alex and Sam, retired 2030 and 2031 (plan start 2026); slower from 10 at 80%, later from 20 at 60%. */
function plan(assets: Asset[] = [home]): PlanDraft {
  let d = completePlan();
  d = setAt(d, 'spouses.0.retirementYear', 2030);
  d = setAt(d, 'spouses.1.retirementYear', 2031);
  d = setAt(d, 'spending.workingMonthlyToday', 4_000);
  d = setAt(d, 'spending.phases', [
    { fromYear: 10, keepPct: 80 },
    { fromYear: 20, keepPct: 60 },
  ]);
  return setAt(d, 'ownedAssets', assets);
}

describe('stageTotals', () => {
  it('runs from before retirement to the later years, adding living and asset costs', () => {
    const stages = stageTotals(plan());
    expect(stages.map((s) => [s.id, s.startYear])).toEqual([
      ['working', 2026],
      ['active', 2030],
      ['slower', 2040],
      ['later', 2050],
    ]);
    expect(stages.map((s) => s.living)).toEqual([4_000, 5_000, 4_000, 3_000]);
    // The mortgage is paid off in 2029, so it is in the first stage only.
    const [working, active] = stages;
    expect(working!.assets['home-1']!.map((x) => x.label)).toEqual([
      'Property tax',
      'Insurance',
      'Mortgage payment',
    ]);
    expect(working!.assetTotal).toBeCloseTo(500 + 100 + 1_132.27, 6);
    expect(active!.assetTotal).toBeCloseTo(600, 6);
    expect(active!.total).toBeCloseTo(5_600, 6);
  });

  it('counts a yearly cost from Future plans, splitting a stage where it starts or ends (EV23)', () => {
    const cost = (id: string, more: object) => ({
      id,
      kind: 'extra_cost',
      name: id,
      when: { year: 2033 },
      amountToday: 12_000,
      repeat: { everyYears: 1, until: { year: 2045 } },
      ...more,
    });
    const winters = cost('ev-1', { name: 'Winters away', winters: true });
    const d = setAt(plan([]), 'futureEvents', [
      winters,
      cost('ev-2', { when: { year: 2030 }, repeat: undefined }),
      cost('ev-3', { repeat: { everyYears: 3, until: { year: 2045 } } }),
    ]);
    const months = (x: PlanDraft) => stageTotals(x).map((s) => [s.name, s.startYear, s.total]);
    expect(months(d)).toEqual([
      ['Before retirement', 2026, 4_000],
      ['Active years', 2030, 5_000],
      ['Active years, with winters away', 2033, 6_000],
      ['Slower years', 2040, 5_000],
      ['Slower years, after winters away', 2046, 4_000],
      ['Later years', 2050, 3_000],
    ]);
    // Started with the stage, it needs no column of its own, and Compare scenarios leaves it out.
    const early = setAt(d, 'futureEvents', [{ ...winters, when: { year: 2030 } }]);
    expect(months(early)[1]).toEqual(['Active years', 2030, 6_000]);
    expect(nonHomeMonthly(early)).toBe(5_000);
  });

  it('has no before-retirement stage once someone has retired', () => {
    const d = setAt(plan(), 'spouses.0.retirementYear', 2026);
    expect(stageTotals(d).map((s) => s.id)).toEqual(['active', 'slower', 'later']);
  });

  it('splits living costs by group in "By category", with each stage’s share', () => {
    let d = setAt(plan([]), 'spending.mode', 'by_category');
    d = setAt(d, 'spending.categories.groceries.monthlyToday', 1_000);
    d = setAt(d, 'spending.categories.pharmacy.monthlyToday', 200);
    // Pharmacy rises later, by its own amounts (a different amount later).
    d = setAt(d, 'spending.categories.pharmacy.laterOverrideToday', [300, 500]);
    const [, active, slower, later] = stageTotals(d);
    expect(active!.groups).toMatchObject({ food: 1_000, everyday: 200 });
    expect(slower!.groups).toMatchObject({ food: 800, everyday: 300 });
    expect(later!.groups).toMatchObject({ food: 600, everyday: 500 });
    expect(later!.living).toBe(1_100);
  });
});

describe('assetCostsIn', () => {
  it('counts an asset only while it is held, and a downsize’s new mortgage after it', () => {
    const later: Asset = {
      ...home,
      id: 'cottage-1',
      kind: 'cottage',
      owned: {
        purchaseYear: 2035,
        priceToday: 400_000,
        mortgage: { balanceToday: 200_000, rate: 0.05, paymentMonthlyToday: 1_500 },
      },
      sale: { year: 2045 },
    };
    expect(assetCostsIn(later, 2034, 2026)).toEqual([]);
    expect(assetCostsIn(later, 2035, 2026).map((x) => x.label)).toContain('Mortgage payment');
    expect(assetCostsIn(later, 2045, 2026)).toEqual([]);

    const downsized: Asset = {
      ...home,
      downsize: {
        year: 2040,
        toPriceToday: 500_000,
        mortgage: { balanceToday: 100_000, rate: 0.05, paymentMonthlyToday: 900 },
      },
    };
    const payment = (y: number) =>
      assetCostsIn(downsized, y, 2026).find((x) => x.label === 'Mortgage payment')?.monthly;
    expect(payment(2026)).toBe(1_132.27);
    expect(payment(2035)).toBeUndefined();
    expect(payment(2040)).toBe(900);
  });

  it('adds a HELOC’s interest on what is owed today, and a vehicle’s replacement share', () => {
    const heloc: Asset = {
      ...home,
      borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06, balanceNom: 20_000 },
    };
    expect(assetCostsIn(heloc, 2026, 2026).at(-1)).toEqual({
      label: 'HELOC interest',
      monthly: 100,
    });
    expect(assetCostsIn(heloc, 2030, 2026).map((x) => x.label)).not.toContain('HELOC interest');
    // Money borrowed to invest is owed until a sale, so its interest is in every stage (D21).
    const invested: Asset = {
      ...home,
      borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06, investNom: 120_000 },
    };
    expect(assetCostsIn(invested, 2040, 2026).at(-1)).toEqual({
      label: 'HELOC interest, invested (deducted)',
      monthly: 600,
    });
    // A downsize is a sale: it pays the HELOC off, so the smaller home has no HELOC interest.
    const downsized: Asset = { ...invested, downsize: { year: 2032, toPriceToday: 500_000 } };
    const labels = (year: number) => assetCostsIn(downsized, year, 2026).map((x) => x.label);
    expect(labels(2031)).toContain('HELOC interest, invested (deducted)');
    expect(labels(2032)).not.toContain('HELOC interest, invested (deducted)');
    expect(labels(2040)).not.toContain('HELOC interest, invested (deducted)');

    const car: Asset = {
      id: 'vehicle-1',
      kind: 'vehicle',
      name: 'Car',
      owner: 0,
      owned: 'now',
      valueToday: 30_000,
      growth: { mode: 'fixed', rate: -0.15 },
      replacement: { priceToday: 48_000, everyYears: 10 },
    };
    expect(assetCostsIn(car, 2026, 2026)).toEqual([
      { label: 'Replacement, set aside', monthly: 400 },
    ]);
  });
});

describe('the Care stage (Stage C, C6)', () => {
  // Alex dies in 2053 and Sam in 2058; the later years start in 2050 at 60%.
  const withCare = (d: PlanDraft, i: 0 | 1, years: number, monthly: number) =>
    setAt(d, `spouses.${i}.care`, { years, monthlyToday: monthly });

  it('starts with the first care period: living at the survivor share, assets held, the care cost', () => {
    const d = withCare(plan(), 0, 3, 3_000);
    const care = stageTotals(d).at(-1)!;
    const survivor = (d.estate.survivorPct ?? 0) / 100;
    expect([care.id, care.name, care.startYear, care.detail]).toEqual([
      'care-2051',
      'Care, Alex',
      2051,
      'Sam at home',
    ]);
    expect(care.living).toBeCloseTo(5_000 * 0.6 * survivor, 6);
    expect(care.care).toBe(3_000);
    expect(care.assetTotal).toBeCloseTo((6_000 + 1_200) / 12, 6);
    expect(care.total).toBeCloseTo(care.living + care.assetTotal + 3_000, 6);
  });

  it('has no living costs, and no home sold when care starts, when nobody is left at home', () => {
    const selling = { ...home, sale: { whenCareStarts: true } } as Asset;
    const d = withCare(plan([selling]), 1, 2, 3_000);
    const care = stageTotals(d).at(-1)!;
    expect(care.startYear).toBe(2057);
    expect(care.living).toBe(0);
    expect(care.assetTotal).toBe(0);
    expect(care.total).toBe(3_000);
  });

  it('is left out without a care period', () => {
    expect(stageTotals(plan()).some((s) => s.id.startsWith('care-'))).toBe(false);
  });

  it('starts a column each time who is in care changes, and adds up the cost while both are', () => {
    // Alex in care 2051-2053 with Sam at home; Sam in care 2052-2058: both 2052-2053, then Sam alone.
    const d = withCare(withCare(plan(), 0, 3, 3_000), 1, 7, 2_000);
    const cares = stageTotals(d).filter((s) => s.id.startsWith('care-'));
    expect(cares.map((c) => [c.name, c.startYear, c.detail, c.care])).toEqual([
      ['Care, Alex', 2051, 'Sam at home', 3_000],
      ['Care, Alex and Sam', 2052, 'nobody at home', 5_000],
      ['Care, Sam', 2054, 'nobody at home', 2_000],
    ]);
    expect(cares[1]!.living).toBe(0);
    expect(cares[2]!.living).toBe(0);
    for (const c of cares) expect(c.total).toBeCloseTo(c.living + c.assetTotal + c.care, 6);
  });

  it("shows the survivor's care after a gap with nobody in care", () => {
    const d = withCare(withCare(plan(), 0, 2, 3_000), 1, 2, 3_000);
    const cares = stageTotals(d).filter((s) => s.id.startsWith('care-'));
    expect(cares.map((c) => [c.name, c.startYear, c.care])).toEqual([
      ['Care, Alex', 2052, 3_000],
      ['Care, Sam', 2057, 3_000],
    ]);
  });
});

describe('nonHomeMonthly (SC19)', () => {
  const car: Asset = {
    id: 'vehicle-1',
    kind: 'vehicle',
    name: 'Car',
    owner: 0,
    owned: 'now',
    valueToday: 30_000,
    growth: { mode: 'fixed', rate: -0.15 },
    costs: { insuranceYearToday: 1_200 },
  };

  it('takes the home’s own costs off the active-years total, and keeps other assets’', () => {
    // Active years: $5,000 living + the home's $600 + the car's $100.
    expect(nonHomeMonthly(plan([home, car]))).toBeCloseTo(5_100, 6);
  });

  it('takes the Home category group off too in "By category"', () => {
    let d = setAt(plan([home]), 'spending.mode', 'by_category');
    d = setAt(d, 'spending.categories.mortgage_rent.monthlyToday', 1_800);
    d = setAt(d, 'spending.categories.hydro.monthlyToday', 200);
    d = setAt(d, 'spending.categories.groceries.monthlyToday', 1_000);
    expect(nonHomeMonthly(d)).toBeCloseTo(1_000, 6);
  });

  it('drops the Home group to the survivor share, and none with nobody at home (SC20)', () => {
    let d = setAt(plan([]), 'spending.mode', 'by_category');
    d = setAt(d, 'spending.categories.hydro.monthlyToday', 200);
    d = setAt(d, 'spending.phases.0.keepPct', 100);
    d = setAt(d, 'spending.phases.1.keepPct', 100);
    d = setAt(d, 'spouses.1.care', { years: 2, monthlyToday: 3_000 });
    const [a, b] = d.spouses.map((s) => s.birthYear! + s.lifeExpectancyTarget!) as [number, number];
    expect(b - 2).toBeGreaterThan(a);
    const from = stageTotals(d).find((s) => s.id === 'active')!.startYear!;
    const share = d.estate.survivorPct! / 100;
    const total = 200 * (a - from + 1) + 200 * share * (b - 2 - a);
    expect(homeCostMonthly(d)).toBeCloseTo(total / (b - from + 1), 6);
  });

  it('is undefined while the active years have no start year', () => {
    expect(nonHomeMonthly(setAt(plan(), 'spouses.0.retirementYear', null))).toBeUndefined();
  });
});
