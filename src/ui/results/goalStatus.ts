// How many of the plan's goals are met (UX14, UX17): the verdict on Results,
// the results bar on the other tabs and the marks beside the sliders all count
// them here, so they always agree.
import type { Result, StressTestOutcome } from '../../engine/types';
import { stressTestsOnly, whatIfFailures } from './WhatIf';

export interface GoalStatus {
  name: 'Spending' | 'Legacy' | 'Stress test';
  /** Undefined while it is being worked out. */
  met: boolean | undefined;
}

/**
 * The goals that apply: the legacy goal only when one is set, and the stress
 * test unless it couldn't be worked out.
 */
export function goalStatuses(
  result: Result,
  stressTests: StressTestOutcome[] | null | undefined,
): GoalStatus[] {
  const { spending, legacy } = result.goals;
  const out: GoalStatus[] = [{ name: 'Spending', met: spending.met }];
  if (legacy.status !== 'no_goal') out.push({ name: 'Legacy', met: legacy.status === 'met' });
  if (stressTests !== null) {
    out.push({
      name: 'Stress test',
      met:
        stressTests &&
        stressTestsOnly(stressTests).every((o) => whatIfFailures(o, legacy.goalToday).length === 0),
    });
  }
  return out;
}

/** "All 3 goals met", or "2 of 3 goals met", with the names of those missed. */
export function goalsSummary(goals: GoalStatus[]): {
  met: boolean;
  text: string;
  missed: string[];
  pending: boolean;
} {
  const missed = goals.filter((g) => g.met === false).map((g) => g.name.toLowerCase());
  const pending = goals.some((g) => g.met === undefined);
  const met = goals.filter((g) => g.met).length;
  const n = goals.length;
  const all = n === 1 ? 'Goal met' : n === 2 ? 'Both goals met' : `All ${n} goals met`;
  return {
    met: missed.length === 0,
    text: met === n ? all : `${met} of ${n} goals met`,
    missed,
    pending,
  };
}
