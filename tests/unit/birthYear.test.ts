// The birth-year range (design A25): 1930 to the plan's start year minus the
// youngest age the life-expectancy tables cover.
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { emptyPlan } from '../../src/state/defaults';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { latestBirthYear, MIN_PLAN_AGE } from '../../src/state/persistence/planSchema';
import { readyToRun } from '../../src/state/readiness';
import { createPlanStore } from '../../src/state/store';
import { couplePlan, valueOf } from './helpers/couplePlan';
import { completePlan } from './helpers/draftPlan';

const cfg = loadConfig();
const TODAY = new Date('2026-06-01T00:00:00Z');

function withSpouse1Born(birthYear: number) {
  const base = couplePlan();
  return couplePlan({
    spouses: [
      base.spouses[0],
      { ...base.spouses[1], birthYear, retirementYear: 2060, grossPayToday: 50_000 },
    ],
  });
}

describe('birth year range (A25)', () => {
  it('starts at the first age of both life-expectancy tables in config', () => {
    for (const sex of ['female', 'male']) {
      const table = valueOf<Record<string, number>>(cfg, `planning.life_expectancy.${sex}`);
      expect(Math.min(...Object.keys(table).map(Number)), sex).toBe(MIN_PLAN_AGE);
    }
  });

  it('takes someone who is 20 in the start year, and not someone younger', () => {
    const start = couplePlan().planStartYear;
    expect(latestBirthYear(start)).toBe(start - 20);
    const ok = readyToRun(withSpouse1Born(start - 20) as unknown as PlanDraft, cfg);
    expect(ok.ready).toBe(true);
    const young = readyToRun(withSpouse1Born(start - 19) as unknown as PlanDraft, cfg);
    expect(young.ready).toBe(false);
    expect(!young.ready && young.missing.map((m) => m.path)).toContain('spouses.1.birthYear');
    expect(!young.ready && young.missing.map((m) => m.message).join(' ')).toContain(
      `${start - 20} or earlier`,
    );
  });

  it('says so straight away, while the rest of the plan is still empty', () => {
    const draft = setAt(emptyPlan(cfg, TODAY), 'spouses.0.birthYear', 2007);
    const r = readyToRun(draft, cfg);
    expect(r.ready).toBe(false);
    const item = !r.ready && r.missing.find((m) => m.path === 'spouses.0.birthYear');
    expect(item && item.message).toContain('2006 or earlier');
    const fine = readyToRun(setAt(emptyPlan(cfg, TODAY), 'spouses.0.birthYear', 2006), cfg);
    expect(!fine.ready && fine.missing.map((m) => m.path)).not.toContain('spouses.0.birthYear');
  });

  it('moves with the plan: a later start year takes a later birth year', () => {
    expect(latestBirthYear(2030)).toBe(2010);
  });

  it('fills the default life expectancy for the youngest birth year, not past it', () => {
    const store = createPlanStore({
      cfg,
      now: () => TODAY,
      initial: completePlan(),
      connect: () => ({ run() {}, dispose() {} }),
    });
    const s = () => store.getState();
    const start = s().inputs.planStartYear!;
    s().setInput('spouses.1.lifeExpectancyTarget', null);
    s().setInput('spouses.1.birthYear', start - 19);
    expect(s().inputs.spouses[1]!.lifeExpectancyTarget).toBeNull();
    s().setInput('spouses.1.birthYear', start - 20);
    expect(s().inputs.spouses[1]!.lifeExpectancyTarget).toBeGreaterThan(20);
  });
});
