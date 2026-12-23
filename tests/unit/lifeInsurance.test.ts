// Life insurance in the engine (Stage EV, commit EV-4; EV6, EV9, EV10): premiums
// and payouts in fixed dollars, worked out on the borrowing reference plan's
// household (read only): Pat (born 1955, dies 2034) and Robin (born 1960, dies
// 2052).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import type { FutureEventInput, PlanInputs, YearRow } from '../../src/engine/types';

const TODAY = new Date('2026-06-01T00:00:00Z');
const base = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '..', 'fixtures', 'reference-plan-borrowing', 'inputs.json'),
    'utf8',
  ),
) as PlanInputs;
const run = (policy: FutureEventInput) =>
  runPlan({ ...base, futureEvents: [policy] }, { revision: 1, appVersion: 'test', today: TODAY });
const plain = runPlan(base, { revision: 1, appVersion: 'test', today: TODAY });
const rowIn = (rows: YearRow[], year: number) => rows.find((r) => r.year === year)!;
const premiumYears = (rows: YearRow[]) =>
  rows.filter((r) => r.events.premiumsNom > 0).map((r) => r.year);
const policy = (extra: Partial<Extract<FutureEventInput, { kind: 'life_insurance' }>>) =>
  ({
    id: 'ev-1',
    kind: 'life_insurance',
    insured: 0,
    amount: 100_000,
    premiumYear: 1_200,
    ...extra,
  }) as FutureEventInput;

describe('premiums (EV6, EV9)', () => {
  it('are paid in fixed dollars while the insured is alive, death year included', () => {
    const r = run(policy({}));
    expect(premiumYears(r.plan.rows)).toEqual(
      Array.from({ length: 2034 - 2026 + 1 }, (_, i) => 2026 + i),
    );
    for (const row of r.plan.rows.filter((x) => x.events.premiumsNom > 0)) {
      expect(row.events.premiumsNom).toBe(1_200);
    }
  });

  it('are part of the spending need, never scaled by the phases or the survivor rule', () => {
    const r = run(policy({ insured: 1 }));
    for (const year of [2027, 2040]) {
      const diff =
        rowIn(r.plan.rows, year).spendNeedNom - rowIn(plain.plan.rows, year).spendNeedNom;
      expect(diff).toBeCloseTo(1_200, 6);
    }
  });

  it('stop in the year the insured reaches the end age, and a term ending first pays nothing', () => {
    const r = run(policy({ endAge: 75 }));
    expect(premiumYears(r.plan.rows).at(-1)).toBe(2029);
    expect(r.plan.rows.some((x) => x.events.payoutToSpouseNom > 0)).toBe(false);
    expect(r.warnings.some((w) => w.code === 'term_ends_before_death')).toBe(true);
  });

  it('run while both are alive on a first-death policy, and while either is on a second-death one', () => {
    expect(premiumYears(run(policy({ insured: 'joint_first' })).plan.rows).at(-1)).toBe(2034);
    expect(premiumYears(run(policy({ insured: 'joint_second' })).plan.rows).at(-1)).toBe(2052);
  });
});

describe('payouts (EV10)', () => {
  it('pay the survivor in the insured’s death year, tax-free, as cash', () => {
    const r = run(policy({}));
    const row = rowIn(r.plan.rows, 2034);
    expect(row.events.payoutToSpouseNom).toBe(100_000);
    expect(row.events.happenedIds).toContain('ev-1');
    const taxDiff = row.spouse[1].taxNom - rowIn(plain.plan.rows, 2034).spouse[1].taxNom;
    expect(Math.abs(taxDiff)).toBeLessThan(1);
  });

  it('go to a named beneficiary with no survivor: added to the legacy, outside probate', () => {
    const r = run(policy({ insured: 'joint_second', premiumYear: 0 }));
    const last = r.plan.rows.at(-1)!;
    const before = plain.plan.rows.at(-1)!;
    expect(last.events.payoutToBeneficiaryNom).toBe(100_000);
    expect(last.estate.probateNom).toBeCloseTo(before.estate.probateNom, 6);
    expect(last.estate.afterTaxLegacyNom - before.estate.afterTaxLegacyNom).toBeCloseTo(100_000, 0);
  });

  it('pay on a first-death policy at the first death, to the survivor', () => {
    const r = run(policy({ insured: 'joint_first' }));
    expect(rowIn(r.plan.rows, 2034).events.payoutToSpouseNom).toBe(100_000);
  });
});
