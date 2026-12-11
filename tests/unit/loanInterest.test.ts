// HELOC interest and paydown, shown on their own (Stage D): the strategy rows
// carry them as parts of the asset costs, and the year breakdown shows them as
// sub-lines only in a plan that borrows against property.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import { incomeRows } from '../../src/ui/charts/data';
import { OUT_LINES, planLines } from '../../src/ui/charts/IncomeView';
import { completePlan } from './helpers/draftPlan';
import { readyToRun } from '../../src/state/readiness';
import { loadConfig } from '../../src/engine/config/load';

const TODAY = new Date('2026-06-01T00:00:00Z');
// The borrowing reference plan's inputs, read only: a HELOC on the cottage owing at the start.
const plan = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '..', 'fixtures', 'reference-plan-borrowing', 'inputs.json'),
    'utf8',
  ),
) as PlanInputs;

describe('HELOC interest and paydown', () => {
  const result = runPlan(plan, { revision: 1, appVersion: 'test', today: TODAY });
  const strategy = result.strategies.find((s) => s.strategyId === plan.withdrawal.strategyId)!;

  it('carries each year’s interest paid and paydown, as parts of the asset costs', () => {
    let interest = 0;
    result.plan.rows.forEach((r, k) => {
      const assets = Object.values(r.ownedAssets ?? {});
      const paid = assets.reduce((t, a) => t + a.loanInterestPaidNom, 0);
      const repaid = assets.reduce((t, a) => t + a.loanRepaidNom, 0);
      const s = strategy.rows[k]!;
      expect(s.propertyLoanInterestNom).toBeCloseTo(paid, 6);
      expect(s.propertyLoanRepaidNom).toBeCloseTo(repaid, 6);
      expect(s.assetCostsNom).toBeGreaterThanOrEqual(paid + repaid - 1e-6);
      interest += paid;
    });
    expect(interest).toBeGreaterThan(0);
  });

  it('shows the sub-lines only in a plan that borrows against property', () => {
    const rows = incomeRows(strategy.rows, (n) => n);
    const keys = planLines(OUT_LINES, rows).map((l) => l.key);
    expect(keys).toContain('loanInterest');
    const r = readyToRun(completePlan(), loadConfig());
    if (!r.ready) throw new Error('the test plan should be complete');
    const plain = runPlan(r.inputs, { revision: 1, appVersion: 'test', today: TODAY });
    const plainRows = incomeRows(plain.strategies[0]!.rows, (n) => n);
    const plainKeys = planLines(OUT_LINES, plainRows).map((l) => l.key);
    expect(plainKeys).not.toContain('loanInterest');
    expect(plainKeys).not.toContain('loanRepaid');
  });
});
