// Computed tips (design: Warnings, Warning contract M1, Tips): nudges inside
// their ranges, tips ranked by effect, and the LIRA's conversion age.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { planObject } from '../../src/engine/config/read';
import { runPlan, runTips } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import { nudges } from '../../src/engine/warnings/tips';
import { couplePlan, onePersonPlan, planConfig } from './helpers/couplePlan';

const cfg = planConfig();
const steps = planObject<Parameters<typeof nudges>[1]>(cfg, 'warnings.nudge_steps');
const options = { revision: 1, appVersion: 'test', today: new Date('2026-06-01T00:00:00Z') };
const raw = JSON.parse(
  readFileSync('tests/fixtures/reference-plan-assets/inputs.json', 'utf8'),
) as {
  inputs?: PlanInputs;
};
const assetsPlan = (raw.inputs ?? raw) as PlanInputs;

describe('nudges', () => {
  it('stay inside each input’s range', () => {
    const base = couplePlan();
    const plan = couplePlan({
      spouses: [{ ...base.spouses[0], cppStartAge: 70, oasStartAge: 65 }, base.spouses[1]],
    });
    const changes = nudges(plan, steps).map((n) => `${n.path} ${n.change}`);
    expect(changes).not.toContain('spouses.0.cppStartAge +1 year');
    expect(changes).toContain('spouses.0.cppStartAge −1 year');
    expect(changes).not.toContain('spouses.0.oasStartAge −1 year');
    expect(changes).toContain('spouses.0.oasStartAge +1 year');
  });

  it('leave out a spouse retired at the start, and the bracket level unless it is used', () => {
    const paths = nudges(couplePlan(), steps).map((n) => n.path);
    expect(paths).not.toContain('spouses.0.retirementYear');
    expect(paths).not.toContain('withdrawal.bracketLevel');
    const filling = couplePlan({
      withdrawal: { strategyId: 'fill_brackets', bracketLevel: 'first_bracket' },
    });
    const bracket = nudges(filling, steps).find((n) => n.path === 'withdrawal.bracketLevel');
    expect(bracket?.apply(filling).withdrawal.bracketLevel).toBe('oas_threshold');
  });

  it('move active-years spending by the step', () => {
    const down = nudges(couplePlan(), steps).find(
      (n) => n.path === 'spending.active' && n.change.startsWith('−'),
    )!;
    expect(down.apply(couplePlan()).spending.monthlyTotalToday).toBeCloseTo(
      5_000 * (1 - steps.spending_active_pct),
      6,
    );
  });
});

describe('nudges, one person (SS6)', () => {
  it('makes no nudge for spouse 2 or the survivor percentage', () => {
    const paths = nudges(onePersonPlan(), steps).map((n) => n.path);
    expect(paths.some((p) => p.startsWith('spouses.1.'))).toBe(false);
    expect(paths).not.toContain('estate.survivorPct');
    expect(paths.some((p) => p.startsWith('spouses.0.'))).toBe(true);
  });
});

describe('runTips', () => {
  it('ranks at most three tips per warning by effect, each on a related input', () => {
    const result = runPlan(assetsPlan, options);
    expect(result.warnings.length).toBeGreaterThan(0);
    const tips = runTips(assetsPlan, result);
    for (const [id, list] of Object.entries(tips.byWarning)) {
      const w = result.warnings.find((x) => x.id === id)!;
      expect(list.length).toBeLessThanOrEqual(3);
      const effects = list.map((t) => t.effect);
      expect([...effects].sort((a, b) => b - a)).toEqual(effects);
      for (const t of list) {
        expect(w.inputPaths).toContain(t.inputPath);
        expect(t.effect).toBeGreaterThan(0);
        expect(t.effect).toBeLessThanOrEqual(w.measure + 1e-9);
        expect(t.text.startsWith('Under these assumptions')).toBe(true);
      }
    }
  });

  it('finds the latest conversion age that covers the most locked years', () => {
    // A made-up couple, retired, with most of their savings in Alex's LIRA until 71.
    const base = couplePlan();
    const plan = couplePlan({
      accounts: [
        {
          id: 'lira-0-1',
          owner: 0,
          type: 'lira',
          balanceToday: 900_000,
          annualContributionToday: 0,
          conversionAge: 71,
          lifUnlock50: false,
        },
        { ...base.accounts.find((a) => a.id === 'tfsa-1-1')!, balanceToday: 0 },
      ],
      spending: { ...base.spending, monthlyTotalToday: 6_000 },
    });
    const result = runPlan(plan, options);
    const w = result.warnings.find((x) => x.code === 'money_locked_in_lira');
    expect(w?.id).toBe('money_locked_in_lira:lira-0-1');
    const tip = runTips(plan, result).byWarning[w!.id]?.[0];
    expect(tip?.inputPath).toBe('accounts.lira-0-1.conversionAge');
    const age = Number(tip!.change.replace('LIF at ', ''));
    expect(age).toBeLessThan(71);
    // That age leaves only the years it doesn't cover short; a year later leaves more.
    const shortAt = (a: number) =>
      runPlan(
        {
          ...plan,
          accounts: plan.accounts.map((x) =>
            x.id === 'lira-0-1' ? { ...x, conversionAge: a } : x,
          ),
        },
        options,
      ).plan.rows.filter((r) => w!.years.includes(r.year) && r.shortfallNom > 0.01).length;
    expect(shortAt(age)).toBe(w!.years.length - tip!.effect);
    expect(shortAt(age + 1)).toBeGreaterThan(shortAt(age));
  });

  it('returns nothing for a plan with no plan warnings', () => {
    const result = { ...runPlan(couplePlan(), options), warnings: [] };
    expect(runTips(couplePlan(), result)).toEqual({ revision: 1, byWarning: {}, notes: {} });
  });
});
