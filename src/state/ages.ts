// The ages offered for retirement and life expectancy (UX9), used by the
// Household pickers and the Results retirement slider. The stored fields and
// the plan schema are unchanged: these only narrow what the screens offer.
import type { PlanDraft } from './draft';

export const MAX_RETIREMENT_AGE = 80;
export const MIN_LIFE_EXPECTANCY = 60;
export const MAX_LIFE_EXPECTANCY = 105;

export interface AgeRange {
  from: number;
  to: number;
}

/** A spouse's age in the plan's first year, or null without a birth year. */
export function currentAge(d: PlanDraft, i: 0 | 1): number | null {
  const s = d.spouses[i];
  if (!s || s.birthYear === null || d.planStartYear === null) return null;
  return d.planStartYear - s.birthYear;
}

/**
 * Retirement ages: from the current age up to the smaller of 80 and one year
 * below the life expectancy (never below the current age).
 */
export function retirementAges(d: PlanDraft, i: 0 | 1): AgeRange | null {
  const now = currentAge(d, i);
  if (now === null) return null;
  const target = d.spouses[i]!.lifeExpectancyTarget;
  const to = Math.min(MAX_RETIREMENT_AGE, target === null ? MAX_RETIREMENT_AGE : target - 1);
  return { from: now, to: Math.max(now, to) };
}

/** Life expectancy: from the larger of 60 and one year above the current age, up to 105. */
export function lifeExpectancyAges(d: PlanDraft, i: 0 | 1): AgeRange | null {
  const now = currentAge(d, i);
  if (now === null) return null;
  return { from: Math.max(MIN_LIFE_EXPECTANCY, now + 1), to: MAX_LIFE_EXPECTANCY };
}
