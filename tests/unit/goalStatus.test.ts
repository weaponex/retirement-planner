// How many goals are met, as the results bar and the verdict say it (UX17).
import { describe, expect, it } from 'vitest';
import { goalsSummary, type GoalStatus } from '../../src/ui/results/goalStatus';

const goals = (...met: (boolean | undefined)[]): GoalStatus[] =>
  (['Spending', 'Legacy', 'Stress test'] as const).slice(0, met.length).map((name, i) => ({
    name,
    met: met[i],
  }));

describe('goalsSummary', () => {
  it.each([
    [goals(true, true, true), 'All 3 goals met', []],
    [goals(true, true), 'Both goals met', []],
    [goals(true), 'Goal met', []],
    [goals(true, false, true), '2 of 3 goals met', ['legacy']],
    [goals(false, false, false), '0 of 3 goals met', ['spending', 'legacy', 'stress test']],
  ])('counts the goals met and names the missed', (list, text, missed) => {
    expect(goalsSummary(list)).toEqual({
      met: missed.length === 0,
      text,
      missed,
      pending: false,
    });
  });

  it('never says all are met while one is being worked out', () => {
    const s = goalsSummary(goals(true, true, undefined));
    expect(s.text).toBe('2 of 3 goals met');
    expect(s.pending).toBe(true);
    expect(s.missed).toEqual([]);
  });
});
