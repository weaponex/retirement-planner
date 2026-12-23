// Stage HC: selling after a downsize, and renting out the home and selling it later
// (design: Changes to the home, HC1 to HC7), on the sample couple: Alex and Sam, a
// home with a mortgage, plan start 2026.
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { planValue } from '../../src/engine/config/read';
import { runPlan } from '../../src/engine/index';
import type { OwnedAssetInput, PlanInputs, YearRow } from '../../src/engine/types';
import type { PlanDraft } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { samplePlan } from '../../src/state/samplePlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const cfg = loadConfig();
const inflation = planValue(cfg, 'market.inflation');
const draft = samplePlan(cfg, TODAY);
const sampleHome = draft.ownedAssets[0] as unknown as OwnedAssetInput;
const factor = (year: number) => (1 + inflation) ** (year - draft.planStartYear!);

const ready = (assets: OwnedAssetInput[], change: Partial<PlanDraft> = {}) =>
  readyToRun({ ...draft, ...change, futureEvents: [], ownedAssets: assets } as PlanDraft, cfg);
const rows = (assets: OwnedAssetInput[], change: Partial<PlanDraft> = {}): YearRow[] => {
  const r = ready(assets, change);
  if (!r.ready) throw new Error(r.missing.map((m) => m.message).join('; '));
  return runPlan(r.inputs, { revision: 1, appVersion: 'test', today: TODAY }).plan.rows;
};
const why = (assets: OwnedAssetInput[]) => {
  const r = ready(assets);
  return r.ready ? [] : r.missing.map((m) => m.message);
};
const rowIn = (all: YearRow[], year: number) => all.find((r) => r.year === year)!;
const last = (all: YearRow[]) => all.at(-1)!;

const home = (more: Partial<OwnedAssetInput> = {}): OwnedAssetInput => ({ ...sampleHome, ...more });
const rentOut = (year: number) => ({
  when: { year },
  rentMonthlyToday: 3_000,
  otherExpensesYearToday: 1_500,
});
const nextHome = (year: number, priceToday: number, more: Partial<OwnedAssetInput> = {}) =>
  ({
    id: 'home-2',
    kind: 'home',
    name: 'Condo',
    owner: 'joint',
    owned: { purchaseYear: year, priceToday },
    growth: { mode: 'inflation' },
    ...more,
  }) as OwnedAssetInput;

describe('renting out the home (HC2, HC7)', () => {
  const all = rows([
    home({ rentOut: rentOut(2030), sale: { year: 2040 }, sellingCostPct: 0.05 }),
    nextHome(2030, 300_000),
  ]);
  const at = (year: number) => rowIn(all, year).ownedAssets['home-1']!;

  it('earns no rent and has no taxed income before the move', () => {
    expect(at(2029).rentNom).toBe(0);
    expect(at(2029).otherExpensesNom).toBe(0);
    expect(at(2029).operatingIncomeNom).toBe(0);
    expect(at(2029).mortgageInterestNom).toBeGreaterThan(0);
  });

  it('keeps its value and mortgage at the move, with no sale', () => {
    expect(at(2030).startNom).toBeCloseTo(at(2029).endNom, 6);
    expect(at(2030).mortgageStartNom).toBeCloseTo(at(2029).mortgageEndNom, 6);
    expect(at(2030).saleNom).toBe(0);
    expect(at(2030).gainNom).toBe(0);
    expect(at(2030).mortgagePayoffNom).toBe(0);
  });

  it('is taxed as a rental from the move: rent less costs and mortgage interest', () => {
    const y = at(2030);
    expect(y.rentNom).toBeCloseTo(36_000 * factor(2030), 4);
    expect(y.otherExpensesNom).toBeCloseTo(1_500 * factor(2030), 4);
    expect(y.mortgageInterestNom).toBeGreaterThan(0);
    expect(y.operatingIncomeNom).toBeCloseTo(
      y.rentNom - y.costsNom - y.otherExpensesNom - y.mortgageInterestNom,
      6,
    );
  });

  it('is taxed at its sale only on the growth since the move', () => {
    const y = at(2040);
    expect(y.saleNom).toBeCloseTo(at(2039).endNom, 6);
    expect(y.gainNom).toBeCloseTo(y.saleNom * 0.95 - at(2030).startNom, 4);
    expect(y.gainNom).toBeGreaterThan(0);
  });

  it('is taxed at the last death on the growth since the move', () => {
    const kept = rows([home({ rentOut: rentOut(2030) }), nextHome(2030, 300_000)]);
    const never = rows([home()]);
    expect(last(kept).estate.deemedGainsNom).toBeGreaterThan(
      last(never).estate.deemedGainsNom + 100_000,
    );
    expect(last(kept).ownedAssets['home-1']!.endNom).toBeCloseTo(
      last(never).ownedAssets['home-1']!.endNom,
      4,
    );
  });

  it('keeps its HELOC, and interest for living costs is not deducted (D13)', () => {
    const heloc = { kind: 'heloc' as const, limitPct: 0.65, rate: 0.06, balanceNom: 50_000 };
    const y = rowIn(
      rows([home({ borrowing: heloc, rentOut: rentOut(2027), housingAfter: { none: true } })]),
      2027,
    ).ownedAssets['home-1']!;
    expect(y.loanStartNom).toBeGreaterThan(0);
    expect(y.loanPayoffNom).toBe(0);
    expect(y.loanInterestNom).toBeGreaterThan(0);
    expect(y.loanDeductibleInterestNom).toBe(0);
    expect(y.operatingIncomeNom).toBeCloseTo(
      y.rentNom - y.costsNom - y.otherExpensesNom - y.mortgageInterestNom,
      6,
    );
  });

  it('never happens when the home is sold first, at the first death', () => {
    const deaths = draft.spouses.map((s) => s.birthYear! + s.lifeExpectancyTarget!);
    const first = Math.min(...deaths);
    const all2 = rows([home({ rentOut: rentOut(first + 1), sale: { atFirstDeath: true } })]);
    expect(rowIn(all2, first + 1).ownedAssets['home-1']!.gainNom).toBe(0);
    expect(all2.every((r) => (r.ownedAssets['home-1']?.rentNom ?? 0) === 0)).toBe(true);
  });
});

describe('the new home can’t be paid for (HC4, HC6)', () => {
  const all = rows([
    home({ rentOut: rentOut(2040), sale: { year: 2050 } }),
    nextHome(2040, 9_000_000),
  ]);

  it('stays in the home, which isn’t rented out, and the year is short', () => {
    expect(rowIn(all, 2040).events.leftOutAssetIds).toEqual(['home-2']);
    expect(all.every((r) => (r.ownedAssets['home-1']?.rentNom ?? 0) === 0)).toBe(true);
    expect(rowIn(all, 2041).ownedAssets['home-1']!.operatingIncomeNom).toBe(0);
  });

  it('still sells the home later, tax-free', () => {
    const y = rowIn(all, 2050).ownedAssets['home-1']!;
    expect(y.saleNom).toBeGreaterThan(0);
    expect(y.gainNom).toBe(0);
  });
});

describe('selling after a downsize (HC1)', () => {
  const all = rows([
    home({
      downsize: { year: 2036, toPriceToday: 600_000 },
      sellingCostPct: 0.05,
      laterSellingCostPct: 0.03,
      sale: { year: 2050 },
      housingAfter: { rentMonthlyToday: 2_500 },
    }),
  ]);

  it('sells the new home in its own year, tax-free, with its own costs', () => {
    expect(rowIn(all, 2036).ownedAssets['home-1']!.purchaseNom).toBeCloseTo(
      600_000 * factor(2036),
      4,
    );
    const y = rowIn(all, 2050).ownedAssets['home-1']!;
    expect(y.saleNom).toBeCloseTo(600_000 * factor(2050), 2);
    expect(y.saleProceedsNom).toBeCloseTo(y.saleNom * 0.97, 4);
    expect(y.gainNom).toBe(0);
  });

  it('counts rent from the sale to the last death, never before (HC5)', () => {
    for (const r of all) {
      expect(r.housingRentNom).toBeCloseTo(r.year >= 2050 ? 30_000 * factor(r.year) : 0, 4);
    }
  });

  it('sells the home still owned when the downsize was left out (HC6)', () => {
    // The mortgage the sale repays and the buying costs leave too little for the next home.
    const poor = {
      accounts: draft.accounts.map((a) => ({ ...a, balanceToday: 0 })),
    } as Partial<PlanDraft>;
    const r = rows(
      [
        home({
          buyingCostPct: 0.2,
          downsize: { year: 2027, toPriceToday: 840_000 },
          sale: { year: 2050 },
        }),
      ],
      poor,
    );
    expect(rowIn(r, 2027).events.leftOutAssetIds).toEqual(['home-1']);
    expect(rowIn(r, 2050).ownedAssets['home-1']!.saleNom).toBeCloseTo(850_000 * factor(2050), 0);
  });
});

describe('housing rent (HC5)', () => {
  it('stops when another home is bought, and follows the home left last', () => {
    const all = rows([
      home({ sale: { year: 2030 }, housingAfter: { rentMonthlyToday: 2_000 } }),
      nextHome(2034, 400_000, {
        sale: { year: 2045 },
        housingAfter: { rentMonthlyToday: 1_000 },
      }),
    ]);
    const rent = (y: number) => rowIn(all, y).housingRentNom / factor(y);
    expect(rent(2029)).toBe(0);
    expect(rent(2030)).toBeCloseTo(24_000, 4);
    expect(rent(2033)).toBeCloseTo(24_000, 4);
    expect(rent(2034)).toBe(0);
    expect(rent(2045)).toBeCloseTo(12_000, 4);
  });

  it('stops once nobody lives at home because of care', () => {
    const spouses = draft.spouses.map((s) => ({
      ...s,
      care: { years: 3, monthlyToday: 6_000 },
    })) as PlanDraft['spouses'];
    const all = rows([home({ sale: { year: 2030 }, housingAfter: { rentMonthlyToday: 2_000 } })], {
      spouses,
    });
    expect(last(all).housingRentNom).toBe(0);
    expect(rowIn(all, last(all).year - 3).housingRentNom).toBeGreaterThan(0);
  });

  it('is nothing when no rent is paid, and is not needed without a sale', () => {
    const all = rows([home({ sale: { year: 2030 }, housingAfter: { none: true } })]);
    expect(all.every((r) => r.housingRentNom === 0)).toBe(true);
    // A leftover answer after the sale is removed is ignored.
    expect(why([home({ housingAfter: { rentMonthlyToday: 2_000 } })])).toEqual([]);
  });
});

describe('what can’t be entered', () => {
  it('a home with a reverse mortgage can’t be rented out (HC3)', () => {
    const borrowing = {
      kind: 'reverse_mortgage' as const,
      limitPct: 0.4,
      rate: 0.07,
      fromAge: 60,
    };
    expect(why([home({ borrowing, rentOut: rentOut(2030) })]).join()).toMatch(
      /reverse mortgage has to be repaid/,
    );
  });

  it('a downsize and renting it out, or a sale not after the step', () => {
    const downsize = { year: 2030, toPriceToday: 500_000 };
    expect(why([home({ downsize, rentOut: rentOut(2030) })]).join()).toMatch(/not both/);
    expect(why([home({ downsize, sale: { year: 2030 } })]).join()).toMatch(/later year/);
    expect(why([home({ rentOut: rentOut(2030), sale: { year: 2029 } })]).join()).toMatch(
      /later year/,
    );
  });

  it('only a home can be rented out', () => {
    const cottage = {
      ...nextHome(2030, 300_000),
      id: 'cottage-1',
      kind: 'cottage',
      rentOut: rentOut(2032),
    } as OwnedAssetInput;
    expect(why([home(), cottage]).join()).toMatch(/Only a home can be rented out/);
  });

  it('two homes lived in at once are refused, but a rented-out one doesn’t count', () => {
    expect(why([home({ rentOut: rentOut(2030) }), nextHome(2030, 300_000)])).toEqual([]);
    expect(why([home({ rentOut: rentOut(2031) }), nextHome(2030, 300_000)]).join()).toMatch(
      /Only one home/,
    );
  });
});

describe('a plan that uses none of it', () => {
  it('has no housing rent, even after a sale (existing plans keep their results)', () => {
    const r = ready([home({ sale: { year: 2030 } })]);
    expect(r.ready).toBe(true);
    const out = runPlan((r as { inputs: PlanInputs }).inputs, {
      revision: 1,
      appVersion: 'test',
      today: TODAY,
    });
    expect(out.plan.rows.every((x) => x.housingRentNom === 0)).toBe(true);
  });
});
