import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import { workingTax } from '../../src/engine/tax/payroll';
import { initialState } from '../../src/engine/project/initialState';
import { noFixedIncome } from '../../src/engine/solver/incomeAssembly';
import { fixedIncome, solveYear } from '../../src/engine/solver/yearSolve';
import type { OwnedAssetInput, PlanInputs, Variant } from '../../src/engine/types';
import {
  couplePlan,
  normalized,
  onePersonPlan,
  planConfig,
  valueOf,
  yearContext,
  zeroIncome,
} from './helpers/couplePlan';

const cfg = planConfig();
const ctx = yearContext(0, cfg);
const variant: Variant = {
  id: 'test',
  strategyId: 'registered_last',
  presetId: 'bonds_sheltered_first',
};

function firstYear(plan: PlanInputs, v: Variant = variant) {
  const inputs = normalized(plan);
  return solveYear(initialState(inputs, ctx, v), inputs, ctx, v);
}

const spending = (monthly: number) =>
  couplePlan({ spending: { ...couplePlan().spending, monthlyTotalToday: monthly } });

describe('solveYear', () => {
  it('converges for spending of $0, $60,000 and $200,000 a year', () => {
    for (const yearly of [0, 60_000, 200_000]) {
      const { row } = firstYear(spending(yearly / 12));
      expect(row.spendNeedNom).toBeCloseTo(yearly, 6);
      expect(row.shortfallNom).toBe(0);
      expect(row.afterTaxCashNom).toBeGreaterThanOrEqual(yearly - 0.05);
      // Within the solver's precision: no more than a cent of extra withdrawal.
      if (yearly > 0) expect(row.surplusNom).toBeLessThan(0.05);
    }
  });

  it('records a shortfall when everything available is not enough', () => {
    const { row } = firstYear(spending(500_000));
    expect(row.shortfallNom).toBeGreaterThan(0);
    expect(row.afterTaxCashNom + row.shortfallNom).toBeCloseTo(row.spendNeedNom, 6);
  });

  it('a spouse still working counts pay after tax and is taxed on the rest above it (A8)', () => {
    const base = couplePlan();
    const plan: PlanInputs = {
      ...base,
      spouses: [
        base.spouses[0],
        { ...base.spouses[1], retirementYear: 2028, grossPayToday: 50_000 },
      ],
    };
    const { row } = firstYear(plan);
    const alone = workingTax(50_000, zeroIncome(), row.spouse[1].age, ctx);
    expect(row.spouse[1].payNom).toBeCloseTo(alone.afterTaxPay, 6);
    expect(row.spouse[1].splitShare).toBe(0);
    expect(row.spouse[0].splitShare).toBe(0);
    // Taxable income includes the pay.
    expect(row.spouse[1].taxableIncomeNom).toBeGreaterThan(40_000);
  });

  it('runs the two-pass split and carries the chosen split to next year', () => {
    const base = couplePlan();
    const plan: PlanInputs = {
      ...base,
      dbPensions: [
        { owner: 0, lifetimeAnnualToday: 80_000, startAge: 60, indexing: 'full', survivorPct: 60 },
      ],
    };
    const inputs = normalized(plan);
    const start = {
      ...initialState(inputs, ctx, variant),
      splitShare: { from: 1 as const, share: 0 },
    };
    const { nextState, row } = solveYear(start, inputs, ctx, variant);
    // A large DB pension for spouse 1: the search moves income to spouse 2.
    expect(nextState.splitShare.from).toBe(0);
    expect(nextState.splitShare.share).toBeGreaterThan(0);
    expect(row.spouse[0].splitShare).toBe(nextState.splitShare.share);
  });
});

describe('solveYear with owned assets (Stage A)', () => {
  const rental = (extra: Partial<OwnedAssetInput> = {}): OwnedAssetInput => ({
    id: 'rental-1',
    kind: 'rental',
    name: 'Rental',
    owner: 0,
    owned: 'now',
    valueToday: 500_000,
    originalCostPaidNom: 300_000,
    growth: { mode: 'inflation' },
    costs: { propertyTaxYearToday: 5_000 },
    rent: { monthlyToday: 2_500 },
    ...extra,
  });

  it('rent is ordinary income in step 3 and cash in; costs are cash out', () => {
    const without = firstYear(couplePlan()).row;
    const { row } = firstYear(couplePlan({ ownedAssets: [rental()] }));
    expect(row.assetCashInNom).toBeCloseTo(30_000, 6);
    expect(row.assetCashOutNom).toBeCloseTo(5_000, 6);
    expect(row.ownedAssets['rental-1']!.operatingIncomeNom).toBeCloseTo(25_000, 6);
    expect(row.spouse[0].taxNom).toBeGreaterThan(without.spouse[0].taxNom);
    expect(row.spouse[0].taxableIncomeNom).toBeGreaterThan(without.spouse[0].taxableIncomeNom);
  });

  it('a sale year: the gain is taxed that year, the money pays the year first, the rest is saved by its owner', () => {
    const sold = firstYear(couplePlan({ ownedAssets: [rental({ sale: { year: 2026 } })] })).row;
    const rec = sold.ownedAssets['rental-1']!;
    expect(rec.gainNom).toBe(200_000);
    expect(rec.saleProceedsNom).toBe(500_000);
    // The year's realized gains: the sale's gain and the first rebalance's small bond loss.
    expect(sold.spouse[0].realizedGainsNom).toBeGreaterThan(195_000);
    // The sale covers the year: no account is drawn beyond the required minimums.
    const drawn = Object.values(sold.accounts).reduce((s, a) => s + a.drawsNom, 0);
    expect(drawn).toBeLessThan(1);
    // What is left goes to the seller (spouse 1): TFSA within room, then non-registered.
    expect(sold.accounts['tfsa-0-1']!.depositsNom).toBeGreaterThan(0);
    expect(sold.accounts['nonreg-0-1']!.depositsNom).toBeGreaterThan(0);
    expect(sold.accounts['tfsa-1-1']?.depositsNom ?? 0).toBe(0);
  });

  it('a purchase savings cannot cover is left out, with no debt, apart from the need (PU1)', () => {
    const plan = couplePlan({
      ownedAssets: [
        {
          id: 'cottage-1',
          kind: 'cottage',
          name: 'Cottage',
          owner: 0,
          owned: { purchaseYear: 2026, priceToday: 5_000_000 },
          growth: { mode: 'inflation' },
        },
      ],
    });
    const inputs = normalized(plan);
    const { row, nextState } = solveYear(initialState(inputs, ctx, variant), inputs, ctx, variant);
    expect(row.events.leftOutAssetIds).toEqual(['cottage-1']);
    expect(row.events.unaffordableNom).toBeGreaterThan(0);
    expect(row.purchaseShortfallNom).toBe(0);
    expect(row.shortfallNom).toBe(0);
    expect(nextState.purchaseDebtNom).toBe(0);
    expect(nextState.ownedAssets[0]!.held).toBe(false);
  });

  it('a rental operating loss beyond net income is carried and deducted the next year', () => {
    const lossy = rental({
      rent: { monthlyToday: 100 },
      costs: { propertyTaxYearToday: 900_000 },
    });
    const plan = couplePlan({ ownedAssets: [lossy] });
    const inputs = normalized(plan);
    const first = solveYear(initialState(inputs, ctx, variant), inputs, ctx, variant);
    const kept = first.nextState.spouses[0].nonCapitalLosses;
    expect(kept.length).toBe(1);
    expect(kept[0]!.year).toBe(2026);
    expect(first.row.spouse[0].taxableIncomeNom).toBe(0);
  });

  it('contributions of a spouse still working land at year end, the TFSA within room', () => {
    const base = couplePlan();
    const plan: PlanInputs = {
      ...base,
      spouses: [
        { ...base.spouses[0], retirementYear: 2030, grossPayToday: 90_000 },
        { ...base.spouses[1], retirementYear: 2030, grossPayToday: 40_000 },
      ],
      spending: { ...base.spending, workingMonthlyToday: 4_000 },
      accounts: base.accounts.map((a) =>
        a.id === 'tfsa-0-1' ? { ...a, annualContributionToday: 50_000 } : a,
      ),
    };
    const { row } = firstYear(plan);
    const tfsa = row.accounts['tfsa-0-1']!;
    const room = 10_000 + valueOf<number>(cfg, 'federal.tfsa.annual_limit');
    expect(tfsa.contributionsNom + tfsa.depositsNom).toBeLessThanOrEqual(room + 0.05);
    expect(row.accounts['nonreg-0-1']!.contributionsNom).toBeGreaterThan(0);
    expect(row.spendNeedNom).toBeCloseTo(48_000, 6);
  });
});

describe('solveYear, one person (Stage S)', () => {
  const plan = onePersonPlan({ cppMonthlyToday: 400, dbAnnualToday: 6_000, dbIndexing: 'full' });

  it('adds survivor income already being paid to the person’s fixed income', () => {
    const inputs = normalized(plan);
    const state = initialState(inputs, ctx, variant);
    const withIt = fixedIncome(state, inputs, ctx)[0];
    const without = fixedIncome(state, normalized(onePersonPlan()), ctx)[0];
    expect(withIt.cpp).toBe(without.cpp);
    expect(withIt.survivorCpp).toBeGreaterThan(0);
    expect(withIt.survivorCpp).toBeLessThanOrEqual(4_800);
    expect(withIt.survivorDb).toBeCloseTo(6_000, 6);
    expect(fixedIncome(state, inputs, ctx)[1]).toEqual(noFixedIncome());
  });

  it('has no living spouse 2 and no pension split', () => {
    const { row, nextState } = firstYear(plan);
    expect(row.spouse[1].alive).toBe(false);
    expect(row.spouse[1].taxNom).toBe(0);
    expect(row.spouse[0].splitShare).toBe(0);
    expect(nextState.splitShare.share).toBe(0);
    expect(nextState.firstDeathYear).toBeUndefined();
    expect(Object.keys(row.accounts).every((id) => /-0-/.test(id))).toBe(true);
  });
});

describe('borrowing against property in the year (Stage D, D1, D11)', () => {
  const TODAY = new Date('2026-06-01T00:00:00Z');
  const short = (borrowing?: OwnedAssetInput['borrowing']): PlanInputs => {
    const base = couplePlan();
    return {
      ...base,
      spending: { ...base.spending, monthlyTotalToday: 9_000 },
      ownedAssets: [
        {
          id: 'home-1',
          kind: 'home',
          name: 'Home',
          owner: 'joint',
          owned: 'now',
          valueToday: 2_000_000,
          growth: { mode: 'inflation' },
          ...(borrowing && { borrowing }),
        },
      ],
    };
  };
  const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });

  it('a reverse mortgage covers the years savings cannot, and the legacy pays it back', () => {
    const without = run(short());
    expect(without.plan.summary.spendingCovered).toBe(false);
    const withLoan = run(
      short({ kind: 'reverse_mortgage', limitPct: 0.55, rate: 0.06, fromAge: 60 }),
    );
    expect(withLoan.plan.summary.spendingCovered).toBe(true);
    const borrowed = withLoan.plan.rows.filter((r) => r.borrowedNom > 0);
    expect(borrowed.length).toBeGreaterThan(0);
    const last = withLoan.plan.rows.at(-1)!;
    expect(last.estate.propertyLoansNom).toBeGreaterThan(0);
    const w = withLoan.warnings.find((x) => x.code === 'borrows_against_property');
    expect(w?.years).toEqual(borrowed.map((r) => r.year));
    expect(w?.inputPaths).toContain('ownedAssets.home-1.borrowing');
    expect(w?.text).toContain('still owed at the end');
  });

  it('a plan that never falls short is unchanged by a HELOC with nothing owed', () => {
    const base = couplePlan();
    const home = short().ownedAssets[0]!;
    const plain = run({ ...base, ownedAssets: [home] });
    const loan = run({
      ...base,
      ownedAssets: [{ ...home, borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06 } }],
    });
    expect(loan.plan.summary).toEqual(plain.plan.summary);
  });
});

describe('a HELOC segment borrowed to invest (D20 to D23)', () => {
  const TODAY = new Date('2026-06-01T00:00:00Z');
  const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });
  /**
   * The couple's savings are all in Alex's TFSA, so their taxable income is
   * CPP, OAS and Alex's workplace pension whatever is drawn (pension splitting
   * may share the pension, so tax is compared for the household). A $100,000
   * investment segment at 6% charges $6,000 of interest a year, all deductible.
   */
  const plan = (borrowing: OwnedAssetInput['borrowing'], sale?: number): PlanInputs => {
    const base = couplePlan();
    return {
      ...base,
      dbPensions: [
        {
          owner: 0,
          lifetimeAnnualToday: 60_000,
          startAge: 65,
          indexing: 'full',
          survivorPct: 0.6,
        },
      ],
      accounts: [
        {
          id: 'tfsa-0-1',
          owner: 0,
          type: 'tfsa',
          balanceToday: 2_000_000,
          annualContributionToday: 0,
          tfsaRoomToday: 0,
        },
      ],
      ownedAssets: [
        {
          id: 'home-1',
          kind: 'home',
          name: 'Home',
          owner: 'joint',
          owned: 'now',
          valueToday: 1_000_000,
          growth: { mode: 'inflation' },
          ...(borrowing && { borrowing }),
          ...(sale && { sale: { year: sale } }),
        },
      ],
    };
  };
  const invest = { kind: 'heloc' as const, limitPct: 0.65, rate: 0.06, investNom: 100_000 };
  const taxable = (row: { spouse: { taxableIncomeNom: number }[] }) =>
    row.spouse[0]!.taxableIncomeNom + row.spouse[1]!.taxableIncomeNom;
  const tax = (row: { spouse: { taxNom: number }[] }) =>
    row.spouse[0]!.taxNom + row.spouse[1]!.taxNom;

  it('deducts the interest from the owner’s income, lowering the tax', () => {
    const spend = run(plan({ ...invest, investNom: 0, balanceNom: 100_000 }));
    const inv = run(plan({ ...invest, investOwner: 0 }));
    const [a, b] = [spend.plan.rows[0]!, inv.plan.rows[0]!];
    // The same $6,000 of interest is paid either way; only the investment part's is deducted.
    expect(b.ownedAssets['home-1']!.loanInterestPaidNom).toBeCloseTo(6_000, 6);
    expect(b.ownedAssets['home-1']!.loanDeductibleInterestNom).toBeCloseTo(6_000, 6);
    expect(a.ownedAssets['home-1']!.loanDeductibleInterestNom).toBe(0);
    expect(taxable(b)).toBeCloseTo(taxable(a) - 6_000, 4);
    expect(tax(b)).toBeLessThan(tax(a));
  });

  it('is interest only: what is owed stays the same and money left over never repays it', () => {
    const r = run(plan({ ...invest, investOwner: 0 }));
    for (const row of r.plan.rows) {
      const loan = row.ownedAssets['home-1']!;
      expect(loan.loanInvestEndNom).toBe(100_000);
      expect(loan.loanRepaidNom).toBe(0);
    }
    // Owed at the end, it comes off the estate.
    expect(r.plan.rows.at(-1)!.estate.propertyLoansNom).toBe(100_000);
  });

  it('counts against the one limit, leaving less to borrow for spending', () => {
    const r = run(plan({ ...invest, investOwner: 0 }));
    const row = r.plan.rows[0]!.ownedAssets['home-1']!;
    expect(row.loanLimitNom).toBeCloseTo(650_000, 6);
    expect(row.loanEndNom).toBe(100_000);
  });

  it('is repaid from a sale, after which nothing is deducted', () => {
    const r = run(plan({ ...invest, investOwner: 0 }, 2030));
    const sold = r.plan.rows.find((x) => x.year === 2030)!.ownedAssets['home-1']!;
    expect(sold.loanPayoffNom).toBeCloseTo(100_000, 6);
    expect(sold.loanDeductibleInterestNom).toBe(0);
    expect(sold.loanInvestEndNom).toBe(0);
  });

  it('splits the deduction for jointly held investments', () => {
    const r = run(plan({ ...invest, investOwner: 'joint' }));
    const spend = run(plan({ ...invest, investNom: 0, balanceNom: 100_000 }));
    expect(taxable(r.plan.rows[0]!)).toBeCloseTo(taxable(spend.plan.rows[0]!) - 6_000, 4);
  });
});
