// SC14: the plan summary's lifetime tax on pay, which the comparison adds to
// lifetime tax ("Lifetime tax, pay included").
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { runPlan } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { samplePlan } from '../../src/state/samplePlan';
import { TODAY } from './helpers/draftPlan';

const cfg = loadConfig();

function ready(draft: PlanDraft): PlanInputs {
  const r = readyToRun(draft, cfg);
  if (!r.ready) throw new Error(JSON.stringify(r.missing));
  return r.inputs;
}
const summaryOf = (inputs: PlanInputs) =>
  runPlan(inputs, { revision: 1, appVersion: 't', today: TODAY }).plan.summary;

describe('the lifetime tax on pay (SC14)', () => {
  const sample = samplePlan(cfg, TODAY);

  it('is counted for a plan with pay, in nominal and today’s dollars', () => {
    const s = summaryOf(ready(sample));
    expect(s.payTaxNom).toBeGreaterThan(0);
    expect(s.payTaxToday).toBeGreaterThan(0);
    expect(s.payTaxToday).toBeLessThanOrEqual(s.payTaxNom);
  });

  it('is 0 for a plan with no pay', () => {
    let d = setAt(sample, 'spouses.0.retirementYear', sample.planStartYear);
    d = setAt(d, 'spouses.1.retirementYear', sample.planStartYear);
    d = setAt(d, 'spouses.0.grossPayToday', 0);
    d = setAt(d, 'spouses.1.grossPayToday', 0);
    const s = summaryOf(ready(d));
    expect(s.payTaxNom).toBe(0);
    expect(s.payTaxToday).toBe(0);
  });

  it('is larger when a spouse retires 2 years later', () => {
    const later = setAt(sample, 'spouses.0.retirementYear', sample.spouses[0].retirementYear! + 2);
    expect(summaryOf(ready(later)).payTaxNom).toBeGreaterThan(summaryOf(ready(sample)).payTaxNom);
  });

  it('leaves lifetime tax unchanged (lifetime tax still leaves out tax on pay)', () => {
    const s = summaryOf(ready(sample));
    const rows = runPlan(ready(sample), { revision: 1, appVersion: 't', today: TODAY }).plan.rows;
    const fromRows = rows.reduce(
      (t, r) =>
        t +
        r.spouse[0].taxNom +
        r.spouse[1].taxNom +
        r.estate.finalReturnTaxNom +
        r.estate.probateNom,
      0,
    );
    expect(s.lifetimeTaxNom).toBeCloseTo(fromRows, 6);
  });
});
