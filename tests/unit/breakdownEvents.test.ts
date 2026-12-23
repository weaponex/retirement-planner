// The Retirement income breakdown still adds up in years with future plans (Stage EV):
// money in + not covered = money out, every year of the fifth reference plan. The two
// lines outside the totals (left out, interest the HELOC lent) are not counted.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { loadConfig, rebaseConfig } from '../../src/engine/config/load';
import { applyRuleOverrides } from '../../src/engine/config/overrides';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { simulate } from '../../src/engine/simulate/simulate';
import type { PlanInputs } from '../../src/engine/types';
import { normalizeInputs } from '../../src/engine/units';
import { incomeRows, moneyIn, moneyOut } from '../../src/ui/charts/data';

it('balances every year of a plan with every kind of future event', () => {
  const dir = join(import.meta.dirname, '..', 'fixtures', 'reference-plan-events');
  const plan = JSON.parse(readFileSync(join(dir, 'inputs.json'), 'utf8')) as PlanInputs;
  const cfg = rebaseConfig(applyRuleOverrides(loadConfig(), {}), plan.planStartYear);
  const sim = simulate(normalizeInputs(plan, cfg), cfg, ontario);
  const user = sim.strategies.find((s) => s.strategyId === plan.withdrawal.strategyId)!;
  const rows = incomeRows(user.rows, (n) => n);
  expect(rows.some((r) => r.eventIn > 0)).toBe(true);
  expect(rows.some((r) => r.eventCosts > 0)).toBe(true);
  expect(rows.some((r) => r.leftOut > 0)).toBe(true);
  for (const r of rows) expect(Math.abs(moneyIn(r) + r.shortfall - moneyOut(r))).toBeLessThan(1);
});
