// Long-term care (Stage C; design: Long-term care): the care years, the sale
// year when nobody is left at home, the usual spending share, the yearly cost
// and the medical expense claim.
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import { inCare } from '../../src/engine/project/care';
import { medicalAmount } from '../../src/engine/jurisdiction/federal';
import type { CareInput, PlanInputs } from '../../src/engine/types';
import { nobodyHomeYear } from '../../src/engine/units';
import {
  couplePlan,
  homeAsset,
  normalized,
  onePersonPlan,
  planConfig,
  valueOf,
} from './helpers/couplePlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });

// Alex dies in 2053 (1961 + 92), Sam in 2058 (1963 + 95).
function withCare(alex?: CareInput, sam?: CareInput, base: PlanInputs = couplePlan()): PlanInputs {
  const spouses = base.spouses.map((s, i) => {
    const c = i === 0 ? alex : sam;
    return c ? { ...s, care: c } : s;
  }) as PlanInputs['spouses'];
  return { ...base, spouses };
}
const rowFor = (p: PlanInputs, year: number) => run(p).plan.rows.find((r) => r.year === year)!;

describe('care years (C1)', () => {
  it('are the years ending with the death year', () => {
    const inputs = normalized(withCare({ years: 3, monthlyToday: 2000 }));
    expect([2050, 2051, 2052, 2053, 2054].map((y) => inCare(inputs, 0, y))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
    expect(inCare(inputs, 1, 2058)).toBe(false);
  });
});

describe('nobody left at home (C3)', () => {
  it('is the first year every living person is in care', () => {
    expect(nobodyHomeYear(withCare({ years: 3, monthlyToday: 1 }))).toBeUndefined();
    expect(nobodyHomeYear(withCare(undefined, { years: 2, monthlyToday: 1 }))).toBe(2057);
    expect(
      nobodyHomeYear(withCare({ years: 3, monthlyToday: 1 }, { years: 10, monthlyToday: 1 })),
    ).toBe(2051);
    const single = onePersonPlan();
    const s = single.spouses[0]!;
    const one = { ...single, spouses: [{ ...s, care: { years: 4, monthlyToday: 1 } }] };
    expect(nobodyHomeYear(one as PlanInputs)).toBe(s.birthYear + s.lifeExpectancyTarget - 3);
  });

  it('sells a home on January 1 of that year', () => {
    const base = withCare(undefined, { years: 2, monthlyToday: 2000 });
    const home = { ...homeAsset(800_000), sale: { whenCareStarts: true as const } };
    const rows = run({ ...base, ownedAssets: [home] }).plan.rows;
    const id = home.id;
    expect(rows.find((r) => r.year === 2056)!.ownedAssets[id]!.saleNom).toBe(0);
    expect(rows.find((r) => r.year === 2057)!.ownedAssets[id]!.saleNom).toBeGreaterThan(0);
  });
});

describe('the year’s need (C2)', () => {
  const alex = { years: 3, monthlyToday: 3000 };
  const pct = couplePlan().estate.survivorPct / 100;

  it('keeps the survivor share while one spouse is in care, plus the care cost', () => {
    const none = rowFor(couplePlan(), 2052);
    const cared = rowFor(withCare(alex), 2052);
    expect(cared.careNom).toBeGreaterThan(0);
    expect(cared.spendNeedNom).toBeCloseTo(none.spendNeedNom * pct + cared.careNom, 6);
  });

  it('is only the care cost when nobody lives at home', () => {
    const sam = { years: 2, monthlyToday: 3000 };
    const cared = rowFor(withCare(undefined, sam), 2057);
    expect(cared.spendNeedNom).toBeCloseTo(cared.careNom, 6);
  });

  it('charges 12 months at the year’s dollars', () => {
    const cfg = planConfig();
    const inflation = valueOf<number>(cfg, 'market.inflation');
    const a = rowFor(withCare(alex), 2052).careNom;
    const b = rowFor(withCare(alex), 2053).careNom;
    expect(b / a).toBeCloseTo(1 + inflation, 9);
    expect(a).toBeCloseTo(12 * 3000 * (1 + inflation) ** (2052 - 2026), 4);
  });

  it('changes nothing outside the care years', () => {
    const none = rowFor(couplePlan(), 2050);
    const cared = rowFor(withCare(alex), 2050);
    expect(cared.careNom).toBe(0);
    expect(cared.spendNeedNom).toBeCloseTo(none.spendNeedNom, 6);
  });
});

describe('the medical expense claim (C4)', () => {
  it('is the expenses above the lesser of the share of net income and the threshold', () => {
    expect(medicalAmount(10_000, 50_000, 0.03, 2_890)).toBeCloseTo(8_500, 9);
    expect(medicalAmount(10_000, 200_000, 0.03, 2_890)).toBeCloseTo(7_110, 9);
    expect(medicalAmount(1_000, 50_000, 0.03, 2_890)).toBe(0);
    expect(medicalAmount(0, 50_000, 0.03, 2_890)).toBe(0);
  });

  it('puts the year’s care cost on one living return', () => {
    const row = rowFor(withCare({ years: 3, monthlyToday: 3000 }), 2052);
    const claims = row.spouse.map((s) => s.medicalExpensesNom);
    expect(claims.filter((c) => c > 0)).toEqual([row.careNom]);
  });

  it('after a death, puts it on the survivor', () => {
    const row = rowFor(withCare(undefined, { years: 2, monthlyToday: 3000 }), 2058);
    expect(row.spouse[0].medicalExpensesNom).toBe(0);
    expect(row.spouse[1].medicalExpensesNom).toBeCloseTo(row.careNom, 6);
  });
});
