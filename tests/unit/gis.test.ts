// GIS and Ontario GAINS (Stage G, design: GIS and GAINS). The formula is
// checked against rows of Ontario's official GAINS rate tables for October to
// December 2026 (data.ontario.ca), which list GIS and GAINS by yearly private
// income; the planner does not round income as the Act does, so each row is
// checked at the middle of its income band, within $2 a month.
import { describe, expect, it } from 'vitest';
import { gisAndGains, incomeForGis, type GisCase } from '../../src/engine/benefits/gis';
import { incomeTotals } from '../../src/engine/jurisdiction/federal';
import { runPlan, runTips } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import { couplePlan, onePersonPlan, yearContext, zeroIncome } from './helpers/couplePlan';

const MONTHS = 12;
/** Ontario's tables, by case: [income from, income to, GAINS a month, GIS a month]. */
const TABLES: Record<GisCase, [number, number, number, number][]> = {
  // "Single pensioner", ages 65 to 74 (the 75+ table has the same GIS and GAINS).
  single: [
    [0, 23.99, 92, 1138.9],
    [2496, 2519.99, 40, 1024.9],
    [6144, 6167.99, 0, 796.9],
    [12168, 12191.99, 0, 455.49],
    [20376, 20399.99, 0, 113.49],
    [23088, 23111.99, 0, 0.49],
  ],
  // "Both pensioners": the couple's combined income; each gets these amounts.
  both_oas: [
    [0, 47.99, 92, 685.56],
    [3264, 3311.99, 58, 617.56],
    [7920, 7935.99, 9.5, 480.56],
    [17328, 17375.99, 0, 274.57],
    [27216, 27263.99, 0, 68.57],
    [30480, 30527.99, 0, 0.57],
  ],
  // "One pensioner": the couple's combined income; the spouse gets no OAS.
  spouse_no_oas: [
    [0, 4095.99, 92, 1138.9],
    [11104, 11135.99, 72, 1024.9],
    [18400, 18431.99, 0, 796.9],
    [33504, 33551.99, 0, 455.49],
    [49920, 49967.99, 0, 113.49],
    [55344, 55391.99, 0, 0.49],
  ],
};
/** The published income at which GIS ends, October to December 2026. */
const CUTOFFS: Record<GisCase, number> = {
  single: 23_112,
  both_oas: 30_528,
  spouse_no_oas: 55_392,
};
const TOLERANCE_MONTHLY = 2;
const NEAR_CUTOFF = 100;

const ctx = yearContext(0);
/** Monthly GIS and GAINS at a combined income, for a full year of OAS. */
function monthly(gisCase: GisCase, combined: number) {
  const own = gisCase === 'single' ? combined : combined / 2;
  const g = gisAndGains(gisCase, own, combined, 1, ctx);
  return { gis: g.gis / MONTHS, gains: g.gains / MONTHS };
}

describe('GIS and GAINS against Ontario’s rate tables', () => {
  for (const gisCase of Object.keys(TABLES) as GisCase[]) {
    it(`matches the ${gisCase} table`, () => {
      for (const [from, to, gains, gis] of TABLES[gisCase]) {
        const got = monthly(gisCase, (from + to) / 2);
        expect(Math.abs(got.gis - gis), `GIS at ${from}`).toBeLessThan(TOLERANCE_MONTHLY);
        expect(Math.abs(got.gains - gains), `GAINS at ${from}`).toBeLessThan(TOLERANCE_MONTHLY);
      }
    });

    it(`ends within $100 of the published ${gisCase} cut-off`, () => {
      expect(monthly(gisCase, CUTOFFS[gisCase] - NEAR_CUTOFF).gis).toBeGreaterThan(0);
      expect(monthly(gisCase, CUTOFFS[gisCase] + NEAR_CUTOFF).gis).toBe(0);
    });
  }

  it('pays nothing for the months OAS is not paid, and pro-rates the rest', () => {
    expect(gisAndGains('single', 0, 0, 0, ctx)).toEqual({ gis: 0, gains: 0 });
    const full = gisAndGains('single', 5000, 5000, 1, ctx);
    const half = gisAndGains('single', 5000, 5000, 0.5, ctx);
    expect(half.gis).toBeCloseTo(full.gis / 2, 6);
    expect(half.gains).toBeCloseTo(full.gains / 2, 6);
  });
});

describe('income for GIS and the tax return', () => {
  it('leaves out OAS, GIS, CPP and EI contributions and the employment exemption', () => {
    const base = { ...zeroIncome(), cpp: 6000, oas: 9000, gis: 4000 };
    expect(incomeForGis(base, ctx)).toBeCloseTo(6000, 6);
    // $12,000 of pay with $600 of base CPP and EI: the exemption on the $11,400 left is
    // $5,000 + half of $6,400.
    const pay = {
      ...base,
      otherOrdinary: 12_000,
      employmentIncomeNom: 12_000,
      payrollCreditNom: 600,
    };
    expect(incomeForGis(pay, ctx)).toBeCloseTo(6000 + 12_000 - 600 - (5000 + 3200), 6);
  });

  it('counts GIS in net income but not in taxable income (lines 14600 and 25000)', () => {
    const without = incomeTotals({ ...zeroIncome(), cpp: 6000, oas: 9000 }, ctx);
    const withGis = incomeTotals({ ...zeroIncome(), cpp: 6000, oas: 9000, gis: 4000 }, ctx);
    expect(withGis.netIncome).toBeCloseTo(without.netIncome + 4000, 6);
    expect(withGis.taxableIncome).toBeCloseTo(without.taxableIncome, 6);
  });
});

/** A made-up low-income person alone, 65 in the start year, with only a TFSA. */
function lowIncome(oasStartAge: number): PlanInputs {
  const plan = onePersonPlan();
  return {
    ...plan,
    spouses: [{ ...plan.spouses[0]!, cppAt65Today: 500, oasStartAge }],
    accounts: [
      { id: 'tfsa-0-1', owner: 0, type: 'tfsa', balanceToday: 60_000, annualContributionToday: 0 },
    ],
    dbPensions: [],
    ownedAssets: [],
  };
}
const RUN = { revision: 1, appVersion: 'test', today: new Date(2026, 0, 1) };

describe('GIS in a plan', () => {
  it('uses the first year’s own income, then last year’s, and is not taxed', () => {
    const result = runPlan(lowIncome(65), RUN);
    const [first, second] = result.plan.rows;
    const sp = first!.spouse[0];
    // No account withdrawal counts in the first year: only the CPP.
    expect(sp.gisIncomeNom).toBeCloseTo(sp.cppNom, 2);
    expect(sp.gisNom).toBeGreaterThan(0);
    expect(sp.taxableIncomeNom).toBeCloseTo(sp.cppNom + sp.oasNom, 2);
    // The second year's GIS uses the first year's income (TFSA draws are not income).
    expect(second!.spouse[0].gisIncomeNom).toBeCloseTo(sp.cppNom, 2);
    expect(result.warnings.some((w) => w.code === 'gis_lost_to_oas_deferral')).toBe(false);
  });

  it('pays no GIS while OAS is deferred, and warns, with no tips', () => {
    const plan = lowIncome(70);
    const result = runPlan(plan, RUN);
    const deferred = result.plan.rows.filter((r) => r.spouse[0].oasNom === 0);
    expect(deferred.length).toBeGreaterThan(0);
    expect(deferred.every((r) => r.spouse[0].gisNom === 0 && r.spouse[0].gainsNom === 0)).toBe(
      true,
    );
    const w = result.warnings.find((x) => x.code === 'gis_lost_to_oas_deferral');
    expect(w).toBeDefined();
    expect(w!.measure).toBeGreaterThan(0);
    expect(w!.scope).toBe(0);
    expect(w!.inputPaths).toEqual(['spouses.0.oasStartAge']);
    expect(w!.text).toContain('starting OAS at 65 pays about');
    const tips = runTips(plan, result);
    expect(Object.keys(tips.byWarning)).not.toContain(w!.id);
  });

  it('uses the couple cases: both get OAS, or the spouse gets none', () => {
    const plan = couplePlan({
      accounts: [
        {
          id: 'tfsa-0-1',
          owner: 0,
          type: 'tfsa',
          balanceToday: 60_000,
          annualContributionToday: 0,
        },
      ],
      dbPensions: [],
      ownedAssets: [],
    });
    const rows = runPlan(plan, RUN).plan.rows;
    // Alex turns 65 in 2026 and Sam in 2028: in 2027 Alex gets a full year of OAS and Sam none.
    const alone = rows.find((r) => r.year === 2027)!;
    expect(alone.spouse[1].oasNom).toBe(0);
    const expected = gisAndGains(
      'spouse_no_oas',
      alone.spouse[0].gisIncomeNom,
      alone.spouse[0].gisIncomeNom + alone.spouse[1].gisIncomeNom,
      1,
      yearContext(alone.year - plan.planStartYear),
    );
    expect(alone.spouse[0].gisNom).toBeCloseTo(expected.gis, 2);
    expect(alone.spouse[0].gisNom).toBeGreaterThan(0);
    // From 2029 both get a full year of OAS.
    const both = rows.find((r) => r.year === 2029)!;
    const expectedBoth = gisAndGains(
      'both_oas',
      both.spouse[1].gisIncomeNom,
      both.spouse[0].gisIncomeNom + both.spouse[1].gisIncomeNom,
      1,
      yearContext(both.year - plan.planStartYear),
    );
    expect(both.spouse[1].gisNom).toBeCloseTo(expectedBoth.gis, 2);
  });
});
