// The warnings (design: Warnings, Warning contract M1): each trigger at and
// around its threshold, collapsed years, and the text. Rows are made up here,
// so each check is read on its own; every rule value comes from the config.
import { describe, expect, it } from 'vitest';
import { planObject } from '../../src/engine/config/read';
import { noEvents } from '../../src/engine/solver/yearSolve';
import type { NormalizedInputs, YearRow } from '../../src/engine/types';
import { makeDeflator } from '../../src/engine/units';
import { collapse, evaluate, WarningScan } from '../../src/engine/warnings/evaluate';
import { couplePlan, normalized, planConfig, START_YEAR, valueOf } from './helpers/couplePlan';

const cfg = planConfig();
const deflator = makeDeflator(cfg);
const triggers = planObject<{
  money_runs_out: { years_of_spending: number };
  oas_clawback: { near_today: number };
  rrif_forced_income: { above_need_today: number };
  large_registered_at_second_death: { above_today: number };
  survivor_tax_jump: { rate_points: number };
}>(cfg, 'warnings.triggers');
const NEED = 60_000;

// Alex (1961) dies in 2053, Sam (1963) in 2058; both retired at the start.
const inputs: NormalizedInputs = normalized();
const END = 1963 + 95;

function spouse(alive: boolean): YearRow['spouse'][number] {
  return {
    age: 0,
    alive,
    cppNom: 0,
    oasNom: 0,
    dbNom: 0,
    payNom: 0,
    withdrawals: {},
    forcedDrawsNom: 0,
    realizedGainsNom: 0,
    taxableIncomeNom: 0,
    taxNom: 0,
    clawbackNom: 0,
    splitShare: 0,
    medicalExpensesNom: 0,
  } as YearRow['spouse'][number];
}

/** A quiet year: everything covered, large balances, no tax. */
function row(year: number): YearRow {
  const account = {
    startNom: 1_000_000,
    contributionsNom: 0,
    depositsNom: 0,
    reinvestedYieldNom: 0,
    withholdingNom: 0,
    priceReturnNom: 0,
    drawsNom: 0,
    endNom: 1_000_000,
    type: 'rrsp' as const,
    owner: 0 as const,
    movedInNom: 0,
  };
  return {
    year,
    spouse: [spouse(year <= 1961 + 92), spouse(year <= END)],
    accounts: {
      'lira-0-1': { ...account, type: 'lira' as const, startNom: 100_000, endNom: 100_000 },
    },
    balancesEndNom: { 'rrsp-0-1': 1_000_000 },
    careNom: 0,
    cashYieldNom: 0,
    employerContributionsNom: 0,
    spendNeedNom: NEED,
    afterTaxCashNom: NEED,
    surplusNom: 0,
    shortfallNom: 0,
    estate: {
      deemedRegisteredNom: 0,
      deemedGainsNom: 0,
      finalReturnTaxNom: 0,
      propertyNom: 0,
      mortgagesNom: 0,
      purchaseDebtNom: 0,
      propertyLoansNom: 0,
      probateNom: 0,
      afterTaxLegacyNom: year === END ? 10_000_000 : 0,
    },
    ownedAssets: {},
    assetCashInNom: 0,
    assetCashOutNom: 0,
    housingRentNom: 0,
    purchaseShortfallNom: 0,
    borrowedNom: 0,
    loanRepaidNom: 0,
    loanExtraInterestNom: 0,
    events: noEvents(),
  };
}

/** Every year of the plan, with `change` applied to some of them. */
function rows(change: (r: YearRow) => void = () => {}): YearRow[] {
  const out: YearRow[] = [];
  for (let y = START_YEAR; y <= END; y++) {
    const r = row(y);
    change(r);
    out.push(r);
  }
  return out;
}

function findings(rs: YearRow[], covered = true, plan: NormalizedInputs = inputs) {
  const scan = new WarningScan(plan, cfg);
  for (const r of rs) scan.add(r);
  return scan.finish(covered);
}
const codes = (rs: YearRow[], covered = true) => findings(rs, covered).map((f) => f.code);
const f = (year: number) => deflator(year - START_YEAR);

describe('money runs out (near miss)', () => {
  const limit = triggers.money_runs_out.years_of_spending;
  const at = (balance: (year: number) => number) =>
    rows((r) => {
      if (r.year === 2040) r.balancesEndNom = { 'rrsp-0-1': balance(r.year) };
    });

  it('fires just below the trigger and not at it', () => {
    expect(codes(at(() => limit * NEED - 1))).toContain('money_runs_out');
    expect(codes(at(() => limit * NEED))).not.toContain('money_runs_out');
  });

  it('does not fire when spending is short, or in the second death year', () => {
    expect(
      codes(
        at(() => 0),
        false,
      ),
    ).not.toContain('money_runs_out');
    const last = rows((r) => {
      if (r.year === END) r.balancesEndNom = {};
    });
    expect(codes(last)).not.toContain('money_runs_out');
  });

  it('does not count years while every living spouse works (A28)', () => {
    const base = couplePlan();
    const working = normalized(
      couplePlan({
        spouses: [
          { ...base.spouses[0], retirementYear: 2041 },
          { ...base.spouses[1], retirementYear: 2045 },
        ],
      }),
    );
    const low = (year: number) =>
      rows((r) => {
        if (r.year === year) r.balancesEndNom = { 'rrsp-0-1': 0 };
      });
    expect(findings(low(2040), true, working).map((x) => x.code)).not.toContain('money_runs_out');
    // Once one has retired, household spending is drawn, so it counts.
    expect(findings(low(2042), true, working).map((x) => x.code)).toContain('money_runs_out');
  });

  it('links only to the inputs of people in a one-person plan (Stage S)', () => {
    const base = couplePlan();
    const one = normalized({ ...base, spouses: [base.spouses[0]] });
    const rs = rows((r) => {
      r.spouse[1].alive = false;
      if (r.year === 2040) r.balancesEndNom = {};
    });
    const [w] = evaluate(rs, true, one, base.investing, ['Alex', ''], cfg).filter(
      (x) => x.code === 'money_runs_out',
    );
    expect(w?.inputPaths).toContain('spouses.0.retirementYear');
    expect(w?.inputPaths.some((p) => p.startsWith('spouses.1.'))).toBe(false);
  });
});

describe('OAS clawback', () => {
  const threshold = valueOf<number>(cfg, 'federal.oas.recovery.threshold');
  const near = triggers.oas_clawback.near_today;
  const income = (n: number, oas = 8_000) =>
    rows((r) => {
      if (r.year === START_YEAR) {
        r.spouse[1].oasNom = oas;
        r.spouse[1].taxableIncomeNom = n;
      }
    });

  it('fires within the margin of the threshold, per spouse', () => {
    const found = findings(income(threshold - near));
    expect(found.map((x) => [x.code, x.about])).toContainEqual(['oas_clawback', 1]);
    expect(codes(income(threshold - near - 1))).not.toContain('oas_clawback');
  });

  it('needs OAS that year', () => {
    expect(codes(income(threshold + 50_000, 0))).not.toContain('oas_clawback');
  });
});

describe('withdrawals force extra income', () => {
  const above = triggers.rrif_forced_income.above_need_today;
  const year = 2030;
  const surplus = (s: number, forced = 20_000) =>
    rows((r) => {
      if (r.year === year) {
        r.surplusNom = s;
        r.spouse[0].forcedDrawsNom = forced;
      }
    });

  it('fires above the trigger, in today’s dollars', () => {
    expect(codes(surplus(above * f(year) + 1))).toContain('rrif_forced_income');
    expect(codes(surplus(above * f(year)))).not.toContain('rrif_forced_income');
  });

  it('needs forced draws', () => {
    expect(codes(surplus(above * f(year) * 2, 0))).not.toContain('rrif_forced_income');
  });
});

describe('at the second death', () => {
  // The estate is valued on December 31 of the second death year: the next year's factor (AR2-R1).
  const above = triggers.large_registered_at_second_death.above_today;

  it('flags a registered balance above the trigger', () => {
    const big = rows((r) => {
      if (r.year === END) r.estate.deemedRegisteredNom = (above + 1) * f(END + 1);
    });
    const found = findings(big).find((x) => x.code === 'large_registered_at_second_death');
    expect(found?.measure).toBeCloseTo(above + 1, 6);
    const at = rows((r) => {
      if (r.year === END) r.estate.deemedRegisteredNom = above * f(END + 1);
    });
    expect(codes(at)).not.toContain('large_registered_at_second_death');
  });

  it('flags a legacy below the goal, by how much', () => {
    const goal = 500_000;
    const plan = { ...inputs, estate: { ...inputs.estate, legacyGoalNom: goal } };
    const short = rows((r) => {
      if (r.year === END) r.estate.afterTaxLegacyNom = (goal - 1_000) * f(END + 1);
    });
    const found = findings(short, true, plan).find((x) => x.code === 'legacy_missed');
    expect(found?.measure).toBeCloseTo(1_000, 6);
    const met = rows((r) => {
      if (r.year === END) r.estate.afterTaxLegacyNom = goal * f(END + 1);
    });
    expect(findings(met, true, plan).map((x) => x.code)).not.toContain('legacy_missed');
  });
});

describe('bridge years and money locked in a LIRA', () => {
  // Both spouses' CPP and OAS start at 65: Sam's in 2028. Alex's LIRA becomes a LIF at 66, in 2027.
  const shortIn = (...years: number[]) =>
    rows((r) => {
      if (years.includes(r.year)) r.shortfallNom = 1_000;
    });

  it('counts shortfalls before both spouses’ benefits have started', () => {
    const found = findings(shortIn(2026, 2027, 2028), false);
    expect(found.find((x) => x.code === 'bridge_years')?.years).toEqual([2026, 2027]);
  });

  it('names the LIRA while it is locked', () => {
    const found = findings(shortIn(2026, 2027), false);
    const lira = found.find((x) => x.code === 'money_locked_in_lira');
    expect(lira?.about).toBe('lira-0-1');
    expect(lira?.years).toEqual([2026]);
  });

  it('does not count a shortfall while every spouse still works (A28)', () => {
    const working = {
      ...inputs,
      spouses: inputs.spouses.map((s) => ({
        ...s,
        retirementYear: 2030,
      })) as NormalizedInputs['spouses'],
    };
    const found = findings(shortIn(2026, 2027), false, working).map((x) => x.code);
    expect(found).not.toContain('bridge_years');
    expect(found).not.toContain('money_locked_in_lira');
  });
});

describe('survivor tax jump', () => {
  const points = triggers.survivor_tax_jump.rate_points;
  const jump = (rise: number) =>
    rows((r) => {
      const sam = r.spouse[1];
      sam.taxableIncomeNom = 100_000;
      sam.taxNom = r.year > 1961 + 92 ? 100_000 * (0.2 + rise) : 20_000;
    });

  it('fires when the survivor’s average rate rises more than the trigger', () => {
    const found = findings(jump(points + 0.01)).find((x) => x.code === 'survivor_tax_jump');
    expect(found?.about).toBe(1);
    expect(found?.years).toEqual([1961 + 92 + 1]);
    expect(codes(jump(points))).not.toContain('survivor_tax_jump');
  });
});

describe('the text', () => {
  it('collapses repeated years', () => {
    expect(collapse([2041])).toBe('in 2041');
    expect(collapse([2041, 2042, 2050])).toBe('first in 2041, for 3 years');
    expect(collapse([2041, 2042], (y) => y - 1969)).toBe('first in 2041 (age 72), for 2 years');
  });

  it('names the spouse and keeps every text conditional', () => {
    const threshold = valueOf<number>(cfg, 'federal.oas.recovery.threshold');
    const rs = rows((r) => {
      if (r.year === START_YEAR) {
        r.spouse[1].oasNom = 8_000;
        r.spouse[1].taxableIncomeNom = threshold;
      }
    });
    const [w] = evaluate(rs, true, inputs, couplePlan().investing, ['Alex', 'Sam'], cfg);
    expect(w?.id).toBe('oas_clawback:1');
    expect(w?.title).toContain('Sam');
    expect(w?.when).toBe(`in ${START_YEAR} (age ${START_YEAR - 1963})`);
    expect(w?.text.startsWith('Under these assumptions')).toBe(true);
    expect(w?.inputPaths[0]).toBe('spouses.1.oasStartAge');
  });

  it('flags return overrides above FP Canada + the margin, from the inputs', () => {
    const fp = valueOf<number>(cfg, 'market.us_equity.geometric_return');
    const margin = valueOf<number>(cfg, 'planning.override_margin');
    const investing = (o: number) => ({
      ...couplePlan().investing,
      returnOverride: { us_equity: o },
    });
    const opt = (o: number) =>
      evaluate(rows(), true, inputs, investing(o), ['Alex', 'Sam'], cfg).filter(
        (w) => w.code === 'optimistic_returns',
      );
    expect(opt(fp + margin)).toHaveLength(0);
    const [w] = opt(fp + margin + 0.001);
    expect(w?.basis).toBe('inputs');
    expect(w?.text).toContain('U.S. stocks');
  });
});
