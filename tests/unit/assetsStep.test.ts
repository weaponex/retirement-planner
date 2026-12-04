// The asset module's yearly calls (design: SA10): sales before purchases, a
// downsize keeping its id, sell at the first death, the joint handover, a new
// mortgage on a purchase, and same-year deaths at the second death.
import { describe, expect, it } from 'vitest';
import {
  atSecondDeath,
  endOfYear,
  loanMonths,
  startOfYear,
  yearRecord,
} from '../../src/engine/assets/step';
import { initialState } from '../../src/engine/project/initialState';
import type { OwnedAssetInput, PlanInputs, PlanState, Variant } from '../../src/engine/types';
import { couplePlan, homeAsset, normalized, planConfig, yearContext } from './helpers/couplePlan';

const variant: Variant = {
  id: 'v',
  strategyId: 'registered_last',
  presetId: 'bonds_sheltered_first',
};
const cfg = planConfig();

function setup(assets: OwnedAssetInput[], extra: Partial<PlanInputs> = {}) {
  const inputs = normalized(couplePlan({ ownedAssets: assets, ...extra }));
  const state = initialState(inputs, yearContext(0, cfg), variant);
  return { inputs, state };
}

const at = (state: PlanState, year: number): PlanState => ({
  ...state,
  year,
  yearIndex: year - 2026,
});

describe('assets.startOfYear', () => {
  it('a downsize sells, then buys, in the same year and keeps the id', () => {
    const home: OwnedAssetInput = {
      ...homeAsset(800_000),
      downsize: {
        year: 2030,
        toPriceToday: 500_000,
        mortgage: { balanceToday: 100_000, rate: 0.05, paymentMonthlyToday: 900 },
      },
    };
    const { inputs, state } = setup([home]);
    const events = inputs.assetEvents.filter((e) => e.year === 2030);
    expect(events.map((e) => e.kind)).toEqual(['sale', 'purchase']);
    const ctx = yearContext(4, cfg);
    const s = {
      ...at(state, 2030),
      ownedAssets: [{ ...state.ownedAssets[0]!, valueNom: 900_000 }],
    };
    const { state: after, amounts } = startOfYear(s, inputs, ctx);
    const a = amounts.perAsset['home-1']!;
    const f = ctx.deflator(4);
    expect(a.saleNom).toBe(900_000);
    expect(a.purchaseNom).toBeCloseTo(500_000 * f, 6);
    expect(a.mortgageNewNom).toBeCloseTo(100_000 * f, 6);
    expect(a.purchaseCashNom).toBeCloseTo(400_000 * f, 6);
    expect(a.gainNom).toBe(0);
    expect(after.ownedAssets[0]!.id).toBe('home-1');
    expect(after.ownedAssets[0]!.costNom).toBeCloseTo(500_000 * f, 6);
    expect(after.ownedAssets[0]!.ownerShares).toEqual([0.5, 0.5]);
  });

  it('sell at the first death: January 1 after it, the survivor holding the whole asset', () => {
    const cottage: OwnedAssetInput = {
      id: 'cottage-1',
      kind: 'cottage',
      name: 'Cottage',
      owner: 0,
      owned: 'now',
      valueToday: 300_000,
      originalCostPaidNom: 100_000,
      growth: { mode: 'inflation' },
      sale: { atFirstDeath: true },
    };
    const { inputs, state } = setup([cottage]);
    // Alex (spouse 1) dies at the end of 1961 + 92 = 2053.
    expect(inputs.assetEvents).toEqual([{ year: 2054, assetId: 'cottage-1', kind: 'sale' }]);
    const s = at(state, 2054);
    const dead: PlanState = {
      ...s,
      spouses: [{ ...s.spouses[0], alive: false }, s.spouses[1]],
    };
    const { amounts } = startOfYear(dead, inputs, yearContext(28, cfg));
    expect(amounts.bySpouse[0].gainsNom).toBe(0);
    expect(amounts.bySpouse[1].gainsNom).toBe(200_000);
    expect(amounts.saleProceedsByOwner).toEqual([0, 300_000]);
  });

  it('a purchase with a new mortgage: held from January 1 with a full year of costs and rent', () => {
    const rental: OwnedAssetInput = {
      id: 'rental-1',
      kind: 'rental',
      name: 'Rental',
      owner: 1,
      owned: {
        purchaseYear: 2027,
        priceToday: 400_000,
        mortgage: { balanceToday: 300_000, rate: 0.05, paymentMonthlyToday: 1_800 },
      },
      growth: { mode: 'inflation' },
      costs: { propertyTaxYearToday: 4_000 },
      rent: { monthlyToday: 2_000 },
    };
    const { inputs, state } = setup([rental]);
    expect(state.ownedAssets[0]!.held).toBe(false);
    const ctx = yearContext(1, cfg);
    const f = ctx.deflator(1);
    const { state: after, amounts } = startOfYear(at(state, 2027), inputs, ctx);
    const a = amounts.perAsset['rental-1']!;
    expect(after.ownedAssets[0]!.held).toBe(true);
    expect(a.rentNom).toBeCloseTo(24_000 * f, 6);
    expect(a.costsNom).toBeCloseTo(4_000 * f, 6);
    expect(a.mortgagePaymentsNom).toBeCloseTo(12 * 1_800 * f, 6);
    expect(a.operatingIncomeNom).toBeCloseTo(a.rentNom - a.costsNom - a.mortgageInterestNom, 6);
    expect(amounts.bySpouse[1].operatingIncomeNom).toBeCloseTo(a.operatingIncomeNom, 6);
    expect(amounts.cashOutNom).toBeCloseTo(
      a.costsNom + a.mortgagePaymentsNom + a.purchaseCashNom,
      6,
    );
  });

  it('the joint home passes whole to the survivor (no deemed sale at the first death)', () => {
    const { inputs, state } = setup([homeAsset(600_000)]);
    const s = at(state, 2054);
    const dead: PlanState = { ...s, spouses: [{ ...s.spouses[0], alive: false }, s.spouses[1]] };
    const { state: after, amounts } = startOfYear(dead, inputs, yearContext(28, cfg));
    expect(after.ownedAssets[0]!.ownerShares).toEqual([0, 1]);
    expect(amounts.bySpouse[1].gainsNom).toBe(0);
    expect(after.ownedAssets[0]!.held).toBe(true);
  });
});

describe('assets.endOfYear and yearRecord', () => {
  it('grows each held asset and keeps start + purchase + growth − sale = end', () => {
    const { inputs, state } = setup([homeAsset(600_000)]);
    const ctx = yearContext(0, cfg);
    const { state: s, amounts } = startOfYear(state, inputs, ctx);
    const end = endOfYear(s, amounts);
    const rec = yearRecord(end, amounts)['home-1']!;
    expect(rec.endNom).toBeCloseTo(600_000 * (1 + inputs.ownedAssets[0]!.growthRate), 6);
    expect(rec.startNom + rec.purchaseNom + rec.growthNom - rec.saleNom).toBeCloseTo(rec.endNom, 6);
  });

  it('a value never falls below $0', () => {
    const car: OwnedAssetInput = {
      id: 'vehicle-1',
      kind: 'vehicle',
      name: 'Car',
      owner: 0,
      owned: 'now',
      valueToday: 20_000,
      growth: { mode: 'fixed', rate: -0.5 },
      replacement: { priceToday: 40_000, everyYears: 10 },
    };
    const { inputs, state } = setup([car]);
    const { state: s, amounts } = startOfYear(state, inputs, yearContext(0, cfg));
    expect(amounts.perAsset['vehicle-1']!.replacementNom).toBeCloseTo(4_000, 6);
    expect(endOfYear(s, amounts).ownedAssets[0]!.valueNom).toBe(10_000);
  });
});

describe('assets.atSecondDeath', () => {
  it('covers every held asset whoever owned it (same-year deaths included)', () => {
    const { state } = setup([
      homeAsset(500_000),
      {
        id: 'cottage-1',
        kind: 'cottage',
        name: 'Cottage',
        owner: 0,
        owned: 'now',
        valueToday: 300_000,
        originalCostPaidNom: 100_000,
        growth: { mode: 'inflation' },
        mortgage: { balanceNom: 50_000, rate: 0.05, paymentMonthlyNom: 1_000 },
      },
    ]);
    const p = atSecondDeath(state.ownedAssets);
    expect(p.deemedGainsNom).toBe(200_000);
    expect(p.propertyNom).toBe(800_000);
    expect(p.realPropertyMortgagesNom).toBe(50_000);
    expect(p.mortgagesNom).toBe(50_000);
  });

  it('a vehicle loan is paid down monthly-compounded and counts as a debt, not against probate (A14)', () => {
    const car: OwnedAssetInput = {
      id: 'vehicle-1',
      kind: 'vehicle',
      name: 'Car',
      owner: 0,
      owned: 'now',
      valueToday: 30_000,
      growth: { mode: 'fixed', rate: -0.15 },
      replacement: { priceToday: 40_000, everyYears: 10 },
      mortgage: { balanceNom: 20_000, rate: 0.06, paymentMonthlyNom: 500 },
    };
    const { inputs, state } = setup([car]);
    expect(inputs.ownedAssets[0]!.mortgage!.rateMonthly).toBeCloseTo(0.005, 12);
    const { amounts } = startOfYear(state, inputs, yearContext(0, cfg));
    const m = amounts.perAsset['vehicle-1']!;
    // Month by month at 0.5%: the first month's interest is 20,000 × 0.005 = $100.
    let balance = 20_000;
    let interest = 0;
    for (let month = 0; month < 12; month++) {
      interest += balance * 0.005;
      balance = balance * 1.005 - 500;
    }
    expect(m.mortgageInterestNom).toBeCloseTo(interest, 6);
    expect(m.mortgagePaymentsNom).toBe(6_000);
    expect(m.mortgageEndNom).toBeCloseTo(20_000 + m.mortgageInterestNom - m.mortgagePaymentsNom, 6);
    const p = atSecondDeath(state.ownedAssets);
    expect(p.mortgagesNom).toBe(20_000);
    expect(p.realPropertyMortgagesNom).toBe(0);
  });
});

describe('property loans (Stage D)', () => {
  const ctx = yearContext(0, cfg);
  const heloc = (balanceNom = 0, limitPct = 0.5): OwnedAssetInput => ({
    ...homeAsset(500_000),
    borrowing: { kind: 'heloc', limitPct, rate: 0.06, balanceNom },
  });
  const reverse = (fromAge: number, balanceNom = 0): OwnedAssetInput => ({
    ...homeAsset(500_000),
    borrowing: { kind: 'reverse_mortgage', limitPct: 0.55, rate: 0.06, fromAge, balanceNom },
  });
  const year = (asset: OwnedAssetInput, gap: number, surplus: number, y = 2026) => {
    const { inputs, state } = setup([asset]);
    const s = startOfYear(at(state, y), inputs, yearContext(y - 2026, cfg));
    return { s, m: loanMonths(s.state, s.amounts, inputs, gap, surplus) };
  };
  const i = 0.06 / 12;

  it('an investment segment pays interest, deducts it for its owner, and takes room under the limit (D20 to D23)', () => {
    const asset: OwnedAssetInput = {
      ...homeAsset(500_000),
      borrowing: {
        kind: 'heloc',
        limitPct: 0.5,
        rate: 0.06,
        balanceNom: 20_000,
        investNom: 200_000,
        investOwner: 1,
      },
    };
    const { inputs, state } = setup([asset]);
    const s = startOfYear(state, inputs, ctx);
    const amt = s.amounts.perAsset['home-1']!;
    // Interest on both parts is paid; only the investment part's is deducted, by Sam.
    expect(amt.loanBaseInterestNom).toBeCloseTo(220_000 * i * 12, 6);
    expect(amt.loanDeductibleInterestNom).toBeCloseTo(12_000, 6);
    expect(s.amounts.bySpouse.map((b) => b.interestDeductionNom)).toEqual([0, 12_000]);
    // $250,000 limit − $220,000 owed: a $60,000 gap can borrow only about $30,000.
    const m = loanMonths(s.state, s.amounts, inputs, 60_000, 0);
    expect(m.borrowedNom).toBeCloseTo(30_000, 6);
    expect(m.shortfallNom).toBeGreaterThan(29_000);
    // Money left over repays the spending part only.
    const r = loanMonths(s.state, s.amounts, inputs, 0, 50_000);
    expect(r.repaidNom).toBeCloseTo(20_000, 0);
    expect(r.state.ownedAssets[0]!.loanInvestNom).toBe(200_000);
    // After Sam's death, Alex deducts it all (D22).
    const dead: PlanState = {
      ...state,
      spouses: [state.spouses[0], { ...state.spouses[1], alive: false }],
    };
    const d = startOfYear(dead, inputs, ctx);
    expect(d.amounts.bySpouse.map((b) => b.interestDeductionNom)).toEqual([12_000, 0]);
  });

  it('a steady HELOC balance costs 12 months of interest, paid as a cost of the year (D19)', () => {
    const { s, m } = year(heloc(100_000), 0, 0);
    expect(s.amounts.perAsset['home-1']!.loanBaseInterestNom).toBeCloseTo(100_000 * i * 12, 6);
    expect(m.amounts.perAsset['home-1']!.loanInterestNom).toBeCloseTo(6_000, 6);
    expect(m.borrowedNom).toBe(0);
    expect(m.extraInterestNom).toBeCloseTo(0, 9);
    expect(m.state.ownedAssets[0]!.loanBalanceNom).toBeCloseTo(100_000, 6);
  });

  it('a year short by $12,000 draws $1,000 a month, plus interest on what it drew earlier', () => {
    const { m } = year(heloc(), 12_000, 0);
    // By hand: each month pays interest on what it opened with, and borrows it with $1,000.
    let bal = 0;
    let extra = 0;
    for (let k = 0; k < 12; k++) {
      extra += bal * i;
      bal += 1_000 + bal * i;
    }
    expect(m.extraInterestNom).toBeCloseTo(extra, 6);
    expect(m.borrowedNom).toBeCloseTo(12_000 + m.extraInterestNom, 6);
    expect(m.shortfallNom).toBeCloseTo(0, 6);
    expect(m.state.ownedAssets[0]!.loanBalanceNom).toBeCloseTo(m.borrowedNom, 6);
  });

  it('money left over repays the HELOC month by month, and the interest saved repays more (D3)', () => {
    const { m } = year(heloc(100_000), 0, 24_000);
    expect(m.extraInterestNom).toBeLessThan(0);
    expect(m.repaidNom).toBeCloseTo(24_000 - m.extraInterestNom, 6);
    expect(m.surplusNom).toBeCloseTo(0, 6);
    expect(m.state.ownedAssets[0]!.loanBalanceNom).toBeCloseTo(100_000 - m.repaidNom, 6);
  });

  it('draws only up to the limit; the rest stays a shortfall (D2)', () => {
    const { m } = year(heloc(0, 0.01), 12_000, 0);
    expect(m.state.ownedAssets[0]!.loanBalanceNom).toBeCloseTo(5_000, 6);
    expect(m.shortfallNom).toBeGreaterThan(6_000);
    expect(m.borrowedNom + m.shortfallNom).toBeCloseTo(12_000 + m.extraInterestNom, 6);
  });

  it('a reverse mortgage is closed until the youngest owner reaches its age (D5)', () => {
    // Sam, the younger owner, is born in 1963: 63 in 2026, 80 in 2043.
    const closed = year(reverse(80), 12_000, 0, 2042).m;
    expect(closed.borrowedNom).toBe(0);
    expect(closed.shortfallNom).toBe(12_000);
    const open = year(reverse(80), 12_000, 0, 2043).m;
    // Its interest is added to what it owes, not drawn as cash.
    expect(open.borrowedNom).toBeCloseTo(12_000, 6);
    expect(open.shortfallNom).toBeCloseTo(0, 6);
  });

  it("a reverse mortgage's interest is added to what it owes, compounded twice a year (D3)", () => {
    const { m } = year(reverse(60, 100_000), 0, 0);
    expect(m.state.ownedAssets[0]!.loanBalanceNom).toBeCloseTo(100_000 * 1.03 ** 2, 6);
    const rec = m.amounts.perAsset['home-1']!;
    expect(rec.loanInterestPaidNom).toBe(0);
  });

  it('a sale repays the loan from the proceeds (D14)', () => {
    const { inputs, state } = setup([{ ...heloc(100_000), sale: { year: 2027 } }]);
    const s = startOfYear(at(state, 2027), inputs, yearContext(1, cfg));
    const amt = s.amounts.perAsset['home-1']!;
    expect(amt.loanPayoffNom).toBeCloseTo(100_000, 6);
    expect(amt.saleProceedsNom).toBeCloseTo(500_000 - 100_000, 6);
    expect(s.state.ownedAssets[0]!.loanBalanceNom).toBe(0);
  });

  it('HELOCs are drawn before reverse mortgages (D4)', () => {
    const cottage: OwnedAssetInput = {
      id: 'cottage-1',
      kind: 'cottage',
      name: 'Cottage',
      owner: 'joint',
      owned: 'now',
      valueToday: 300_000,
      originalCostPaidNom: 100_000,
      growth: { mode: 'inflation' },
      borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06 },
    };
    const { inputs, state } = setup([reverse(60), cottage]);
    const s = startOfYear(state, inputs, ctx);
    const m = loanMonths(s.state, s.amounts, inputs, 12_000, 0);
    expect(m.amounts.perAsset['cottage-1']!.loanDrawnNom).toBeGreaterThan(12_000);
    expect(m.amounts.perAsset['home-1']!.loanDrawnNom).toBe(0);
  });

  it('a renewal sets a new payment that ends the mortgage on time (D6)', () => {
    const home: OwnedAssetInput = {
      ...homeAsset(500_000),
      mortgage: {
        balanceNom: 200_000,
        rate: 0.04,
        paymentMonthlyNom: 1_500,
        renewals: [{ year: 2027, rate: 0.06 }],
      },
    };
    const { inputs, state } = setup([home]);
    const y1 = startOfYear(state, inputs, ctx);
    expect(y1.amounts.perAsset['home-1']!.mortgagePaymentsNom).toBeCloseTo(18_000, 6);
    const end = endOfYear(y1.state, y1.amounts);
    const y2 = startOfYear(at(end, 2027), inputs, yearContext(1, cfg));
    expect(y2.amounts.perAsset['home-1']!.mortgagePaymentsNom).toBeGreaterThan(18_000);
    expect(y2.state.ownedAssets[0]!.renewals).toEqual([]);
  });

  it('no loan: the gap and the money left over come back exactly', () => {
    const { inputs, state } = setup([homeAsset(500_000)]);
    const s = startOfYear(state, inputs, ctx);
    const m = loanMonths(s.state, s.amounts, inputs, 1234.5, 0);
    expect(m.shortfallNom).toBe(1234.5);
    expect(m.state).toBe(s.state);
  });
});
