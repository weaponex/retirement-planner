// Held chart scales: the round top of the income chart's scale, and the store
// holding a scale for the visit (raised, never lowered, cleared on a load).
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { createPlanStore } from '../../src/state/store';
import { roundTop } from '../../src/ui/charts/heldScale';
import { completePlan, TODAY } from './helpers/draftPlan';

describe('roundTop', () => {
  it('rounds up to a top whose thirds are round amounts', () => {
    expect(roundTop(0)).toBe(0);
    expect(roundTop(-5)).toBe(0);
    expect(roundTop(90_000)).toBe(90_000);
    expect(roundTop(90_001)).toBe(120_000);
    expect(roundTop(140_000)).toBe(150_000);
    expect(roundTop(160_000)).toBe(180_000);
    expect(roundTop(2_500_000)).toBe(3_000_000);
    for (const v of [1234, 56_789, 101_000, 333_333, 987_654]) {
      const top = roundTop(v);
      expect(top).toBeGreaterThanOrEqual(v);
      expect(top / v).toBeLessThan(1.5);
    }
  });
});

describe('holdChartTop', () => {
  it('raises a held scale, never lowers it, and a plan load clears it', () => {
    const store = createPlanStore({
      cfg: loadConfig(),
      now: () => TODAY,
      connect: () => ({ run() {}, cancel() {} }) as never,
    });
    const s = () => store.getState();
    s().holdChartTop('income', 120_000);
    s().holdChartTop('income', 90_000);
    s().holdChartTop('accounts', 500_000);
    expect(s().chartTops).toEqual({ income: 120_000, accounts: 500_000 });
    s().holdChartTop('income', 150_000);
    expect(s().chartTops.income).toBe(150_000);
    s().loadPlan(completePlan());
    expect(s().chartTops).toEqual({});
  });
});
