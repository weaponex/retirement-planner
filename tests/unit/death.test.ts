import { describe, expect, it } from 'vitest';
import { lifLimits } from '../../src/engine/accounts/liraLif';
import { rrifMinimum } from '../../src/engine/accounts/rrspRrif';
import {
  deaths,
  estate,
  finalReturn,
  firstDeathTransfer,
  secondDeath,
} from '../../src/engine/project/death';
import { atSecondDeath } from '../../src/engine/assets/step';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { personalTax } from '../../src/engine/tax/personalTax';
import { runPath } from '../../src/engine/project/runPath';
import type { OwnedAssetState, PlanState } from '../../src/engine/types';
import { account, spouseState } from './helpers/accounts';
import {
  couplePlan,
  normalized,
  onePersonPlan,
  planConfig,
  valueOf,
  yearContext,
  zeroIncome,
} from './helpers/couplePlan';

const ctx = yearContext(0, planConfig());

function stateAfterDeath(): PlanState {
  return {
    year: 2040,
    yearIndex: 14,
    spouses: [
      spouseState({ alive: false, age: 80, carriedLossNom: 5_000, tfsaRoomNom: 7_000 }),
      spouseState({ alive: true, age: 72, carriedLossNom: 1_000, tfsaRoomNom: 3_000 }),
    ],
    accounts: [
      account('rrsp-0-1', 'rrif', 0, { bonds: 100_000 }, {}, { openedYear: 2030 }),
      account(
        'lira-0-1',
        'lif',
        0,
        { bonds: 50_000 },
        {},
        { openedYear: 2030, lifPrevEarningsNom: 2_000 },
      ),
      account('tfsa-0-1', 'tfsa', 0, { cash: 40_000 }),
      account('nonreg-0-1', 'nonreg', 0, { cad_equity: 30_000 }, { cad_equity: 10_000 }),
      account('rrsp-1-1', 'rrif', 1, { bonds: 60_000 }, {}, { openedYear: 2033 }),
    ],
    splitShare: { from: 0, share: 0 },
    ownedAssets: [],
    purchaseDebtNom: 0,
    firstDeathYear: 2039,
  };
}

describe('firstDeathTransfer', () => {
  it('accounts keep id and change owner, at original cost; a LIF becomes a RRIF', () => {
    const after = firstDeathTransfer(stateAfterDeath());
    expect(after.accounts.map((a) => [a.id, a.type, a.owner])).toEqual([
      ['rrsp-0-1', 'rrif', 1],
      ['lira-0-1', 'rrif', 1],
      ['tfsa-0-1', 'tfsa', 1],
      ['nonreg-0-1', 'nonreg', 1],
      ['rrsp-1-1', 'rrif', 1],
    ]);
    const nonreg = after.accounts.find((a) => a.id === 'nonreg-0-1')!;
    expect(nonreg.holdings.cad_equity.costNom).toBe(10_000);
    // Reg. 909, Schedule 1.1 s. 14: the spouse may move the LIF to a RRIF, so it
    // keeps its opening year (its minimum continues) and has no maximum.
    const rrif = after.accounts.find((a) => a.id === 'lira-0-1')!;
    expect(rrif.openedYear).toBe(2030);
    expect(rrif.lifPrevEarningsNom).toBeUndefined();
    expect(lifLimits(rrif, 71, 2040, ctx)).toEqual({ min: 0, max: 0 });
  });

  it('passes a LIRA as an RRSP with its conversion age (Reg. 909, Schedule 3 s. 11)', () => {
    const state = stateAfterDeath();
    state.accounts[1] = account(
      'lira-0-1',
      'lira',
      0,
      { bonds: 50_000 },
      {},
      { conversionAge: 65, lifUnlock50: true },
    );
    const rrsp = firstDeathTransfer(state).accounts[1]!;
    expect([rrsp.type, rrsp.owner, rrsp.conversionAge, rrsp.lifUnlock50]).toEqual([
      'rrsp',
      1,
      65,
      undefined,
    ]);
  });

  it('the survivor age then drives minimums', () => {
    const after = firstDeathTransfer(stateAfterDeath());
    const rrif = after.accounts.find((a) => a.id === 'lira-0-1')!;
    const survivorStartAge = after.spouses[rrif.owner].age - 1;
    expect(survivorStartAge).toBe(71);
    expect(rrifMinimum(rrif, survivorStartAge, 2040, ctx)).toBeGreaterThan(0);
  });

  it('drops the deceased carried loss and uses none of the survivor TFSA room', () => {
    const after = firstDeathTransfer(stateAfterDeath());
    expect(after.spouses[0].carriedLossNom).toBe(0);
    expect(after.spouses[1].carriedLossNom).toBe(1_000);
    expect(after.spouses[1].tfsaRoomNom).toBe(3_000);
  });

  it('does nothing while both are alive', () => {
    const s = stateAfterDeath();
    s.spouses[0] = { ...s.spouses[0], alive: true };
    expect(firstDeathTransfer(s)).toBe(s);
  });
});

describe('deaths', () => {
  it('lists each death at the end of the target year, first death first', () => {
    const inputs = normalized();
    const list = deaths(inputs);
    expect(list.map((d) => d.year)).toEqual(
      inputs.spouses.map((s) => s.birthYear + s.lifeExpectancyTarget).sort((a, b) => a - b),
    );
  });
});

describe('the final return (stage 3, T10)', () => {
  const cfg = planConfig();
  const ctx3 = yearContext(10, cfg);
  const yearIncome = { ...zeroIncome(), cpp: 15_000, oas: 9_000, pensionEligible: 20_000 };
  const yearTax = personalTax(yearIncome, 88, ontario, ctx3).total;
  const end: PlanState = {
    year: 2036,
    yearIndex: 10,
    spouses: [
      spouseState({ alive: true, age: 88, carriedLossNom: 2_000 }),
      spouseState({ alive: false, age: 86 }),
    ],
    accounts: [
      account('rrsp-0-1', 'rrsp', 0, { bonds: 50_000 }),
      account('lira-0-1', 'lira', 0, { bonds: 30_000 }),
      account('rrif-0-2', 'rrif', 0, { bonds: 100_000 }),
      account('tfsa-0-1', 'tfsa', 0, { cash: 40_000 }),
      account('nonreg-0-1', 'nonreg', 0, { cad_equity: 60_000 }, { cad_equity: 40_000 }),
    ],
    splitShare: { from: 0, share: 0 },
    ownedAssets: [],
    purchaseDebtNom: 0,
    firstDeathYear: 2030,
  };

  it('counts every registered balance, converted or not, and deemed gains after the carried loss', () => {
    const fr = finalReturn(0, end, yearIncome, yearTax, ctx3);
    expect(fr.deemedRegisteredNom).toBeCloseTo(180_000, 6);
    expect(fr.deemedGainsNom).toBeCloseTo(20_000 - 2_000, 6);
    const full = { ...yearIncome, otherOrdinary: 180_000, capitalGains: 18_000 };
    expect(fr.finalReturnTaxNom).toBeCloseTo(
      personalTax(full, 88, ontario, ctx3).total - yearTax,
      6,
    );
  });

  it('probate on non-registered assets and property less real-property mortgages; the final tax is not deducted (A12)', () => {
    const finalTax = 70_000;
    const property = {
      deemedGainsNom: 0,
      propertyNom: 530_000,
      realPropertyMortgagesNom: 100_000,
      mortgagesNom: 100_000,
      propertyLoansNom: 0,
    };
    const withDebt = { ...end, purchaseDebtNom: 20_000 };
    const e = estate(withDebt, finalTax, property, ctx3);
    expect(e.propertyNom).toBe(530_000);
    expect(e.probateNom).toBeCloseTo(
      ontario.probate(
        { nonRegisteredNom: 60_000, propertyNom: 530_000, realPropertyMortgagesNom: 100_000 },
        ctx3,
      ),
      6,
    );
    expect(e.afterTaxLegacyNom).toBeCloseTo(
      280_000 + 530_000 - 100_000 - 20_000 - finalTax - e.probateNom,
      6,
    );
  });

  it('a vehicle counts in the probate base with no deduction; a mortgage on a home is deducted', () => {
    const home: OwnedAssetState = {
      id: 'home-1',
      kind: 'home',
      ownerShares: [0, 1],
      growthRate: 0,
      held: true,
      valueNom: 400_000,
      costNom: 100_000,
      mortgageBalanceNom: 150_000,
      rateMonthly: 0,
      paymentMonthlyNom: 0,
      renewals: [],
      loanBalanceNom: 0,
      loanInvestNom: 0,
      loanEventNom: 0,
      loanEventDeductibleNom: {},
    };
    const car: OwnedAssetState = {
      ...home,
      id: 'vehicle-1',
      kind: 'vehicle',
      valueNom: 20_000,
      mortgageBalanceNom: 0,
    };
    const p = atSecondDeath([home, car]);
    expect(p).toEqual({
      deemedGainsNom: 0,
      propertyNom: 420_000,
      realPropertyMortgagesNom: 150_000,
      mortgagesNom: 150_000,
      propertyLoansNom: 0,
    });
  });

  it('a property loan is a debt on real property: off the probate base and the legacy (D16)', () => {
    const home: OwnedAssetState = {
      id: 'home-1',
      kind: 'home',
      ownerShares: [0, 1],
      growthRate: 0,
      held: true,
      valueNom: 400_000,
      costNom: 100_000,
      mortgageBalanceNom: 50_000,
      rateMonthly: 0,
      paymentMonthlyNom: 0,
      renewals: [],
      loanBalanceNom: 120_000,
      loanInvestNom: 0,
      loanEventNom: 0,
      loanEventDeductibleNom: {},
    };
    const p = atSecondDeath([home]);
    expect(p.propertyLoansNom).toBe(120_000);
    expect(p.mortgagesNom).toBe(50_000);
    expect(p.realPropertyMortgagesNom).toBe(170_000);
  });

  it('probate is 0 at or below the threshold, the rate on the excess above it', () => {
    const threshold = valueOf<number>(cfg, 'ontario.probate.threshold');
    const rate = valueOf<number>(cfg, 'ontario.probate.rate');
    const at = (v: number) => ({
      nonRegisteredNom: v,
      propertyNom: 0,
      realPropertyMortgagesNom: 0,
    });
    expect(ontario.probate(at(threshold), ctx3)).toBe(0);
    expect(ontario.probate(at(threshold + 10_000), ctx3)).toBeCloseTo(rate * 10_000, 6);
  });

  it('same-year deaths: the first rollover, then one final return covering every account', () => {
    const base = couplePlan();
    const plan = couplePlan({
      spouses: [
        { ...base.spouses[0], lifeExpectancyTarget: 85 },
        { ...base.spouses[1], lifeExpectancyTarget: 83 },
      ],
    });
    const inputs = normalized(plan);
    const both: PlanState = {
      ...end,
      spouses: [spouseState({ age: 85 }), spouseState({ age: 83, carriedLossNom: 9_000 })],
      accounts: [
        account('rrif-0-1', 'rrif', 0, { bonds: 100_000 }),
        account('rrif-1-1', 'rrif', 1, { bonds: 70_000 }),
        account('nonreg-1-1', 'nonreg', 1, { cash: 10_000 }),
      ],
    };
    expect(deaths(inputs)[0].year).toBe(deaths(inputs)[1].year);
    const taxed: [
      { income: typeof yearIncome; tax: number },
      { income: typeof yearIncome; tax: number },
    ] = [
      { income: yearIncome, tax: yearTax },
      { income: zeroIncome(), tax: 0 },
    ];
    const e = secondDeath(both, taxed, inputs, ctx3);
    // Spouse 1 (index 0) counts as dying first; the final return is spouse 2's and covers both RRIFs.
    expect(e.deemedRegisteredNom).toBeCloseTo(170_000, 6);
    expect(e.finalReturnTaxNom).toBeCloseTo(
      personalTax({ ...zeroIncome(), otherOrdinary: 170_000 }, 83, ontario, ctx3).total,
      6,
    );
  });
});

describe('one person (Stage S)', () => {
  const plan = onePersonPlan({ cppMonthlyToday: 400 });
  const variant = {
    id: 'u',
    strategyId: 'registered_last',
    presetId: 'bonds_sheltered_first',
  } as const;
  const r = runPath(normalized(plan), planConfig(), ontario, variant, 'full');
  const death = plan.spouses[0].birthYear + plan.spouses[0].lifeExpectancyTarget;

  it('has no first death: spouse 2 is never alive', () => {
    expect(deaths(normalized(plan))[1]).toEqual({ spouse: 0, year: death });
    expect(r.rows.every((row) => !row.spouse[1].alive)).toBe(true);
  });

  it('ends in the person’s death year, with the estate worked out there only', () => {
    const last = r.rows.at(-1)!;
    expect(last.year).toBe(death);
    expect(last.estate.afterTaxLegacyNom).toBeGreaterThan(0);
    expect(r.rows.slice(0, -1).every((row) => row.estate.afterTaxLegacyNom === 0)).toBe(true);
  });
});
