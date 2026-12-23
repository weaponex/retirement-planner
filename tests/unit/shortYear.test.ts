// Why the first short year is short (RA14), on real runs where one is at hand.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { isShortYear } from '../../src/engine/constants';
import { runPlan } from '../../src/engine/index';
import type { PlanInputs, YearRow } from '../../src/engine/types';
import { setAt } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { shortYearCause, shortYearText } from '../../src/ui/results/shortYear';
import { completePlan } from './helpers/draftPlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const run = (inputs: PlanInputs) =>
  runPlan(inputs, { revision: 1, appVersion: 'test', today: TODAY }).plan.rows;
const events = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '..', 'fixtures', 'reference-plan-events', 'inputs.json'),
    'utf8',
  ),
) as PlanInputs;
const years = (p: PlanInputs) => p.spouses.map((s) => s.retirementYear);

describe('the cause of a short year', () => {
  it('tells a cost left out from borrowed interest', () => {
    const rows = run(events);
    const in_ = (y: number) => rows.find((r) => r.year === y)!;
    expect(shortYearCause(in_(2031), years(events))).toBe('interest');
    expect(shortYearCause(in_(2032), years(events))).toBe('event');
  });

  it('says income, not savings, while everyone still works', () => {
    // Both work three more years. The screens refuse costs above pay at the start,
    // so the engine's input is raised instead, as a cost that begins later would.
    let d = setAt(completePlan(), 'spending.workingMonthlyToday', 3_000);
    for (const i of [0, 1]) {
      d = setAt(d, `spouses.${i}.retirementYear`, d.planStartYear! + 3);
      d = setAt(d, `spouses.${i}.grossPayToday`, 60_000);
    }
    const r = readyToRun(d, loadConfig());
    if (!r.ready) throw new Error(JSON.stringify(r));
    const spending = { ...r.inputs.spending, workingMonthlyToday: 40_000 };
    const first = run({ ...r.inputs, spending }).find(isShortYear)!;
    expect(first.year).toBeLessThan(Math.min(...years(r.inputs)));
    expect(Object.values(first.balancesEndNom).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(shortYearCause(first, years(r.inputs))).toBe('income');
  });

  it('tells savings that are gone from savings that can’t be used', () => {
    const d = setAt(completePlan(), 'spending.monthlyTotalToday', 20_000);
    const r = readyToRun(d, loadConfig());
    if (!r.ready) throw new Error(JSON.stringify(r));
    const row = run(r.inputs).filter(isShortYear).at(-1)!;
    const empty: YearRow = { ...row, balancesEndNom: { a: 0 } };
    expect(shortYearCause(empty, years(r.inputs))).toBe('savings');
    expect(shortYearCause({ ...row, balancesEndNom: { a: 5000 } }, years(r.inputs))).toBe('locked');
  });

  it('is conditional for every cause', () => {
    for (const c of ['savings', 'locked', 'income', 'event', 'interest'] as const) {
      expect(shortYearText(c, 'Sam’s age 92, in 2052')).toMatch(/^Under these assumptions, /);
    }
  });
});
