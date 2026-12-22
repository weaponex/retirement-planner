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

/** The year the first spouse retires, or null while a retirement year is missing. */
export function firstRetirementYear(d: PlanDraft): number | null {
  const years = d.spouses.map((s) => s.retirementYear);
  if (years.length === 0 || years.some((y) => y === null)) return null;
  return Math.min(...(years as number[]));
}

/** The older spouse (the smaller birth year); the first while a birth year is missing. */
export function olderSpouse(d: PlanDraft): 0 | 1 {
  const [a, b] = d.spouses;
  if (!b || a!.birthYear === null || b.birthYear === null) return 0;
  return b.birthYear < a!.birthYear ? 1 : 0;
}

export interface PhaseAge {
  /** The older spouse's age when the phase starts. */
  age: number;
  /** `spending.phases[i].fromYear`: years after the first retirement. */
  fromYear: number;
  /** Every spouse's age then, older first ("77 · Sam 74"). */
  label: string;
}

/**
 * The ages a spending phase can start at (UX12), counted from the older
 * spouse's age at the first retirement: Slower from one year after it, Later
 * from one year after Slower's start, both up to 105. Null while a birth year
 * or a retirement year is missing.
 */
export function phaseAges(d: PlanDraft, phase: 0 | 1, names: string[]): PhaseAge[] | null {
  const first = firstRetirementYear(d);
  const o = olderSpouse(d);
  const born = d.spouses[o]!.birthYear;
  if (first === null || born === null || d.spouses.some((s) => s.birthYear === null)) return null;
  const atFirst = first - born;
  const slower = d.spouses.length > 0 ? d.spending.phases[0].fromYear : null;
  const fromAge = phase === 0 ? atFirst + 1 : atFirst + 1 + (slower ?? 0);
  const list: PhaseAge[] = [];
  for (let age = fromAge; age <= MAX_LIFE_EXPECTANCY; age++) {
    const year = born + age;
    const others = d.spouses
      .map((s, k) => ({ s, k }))
      .filter(({ k }) => k !== o)
      .map(({ s, k }) => `${names[k]} ${year - s.birthYear!}`);
    list.push({ age, fromYear: age - atFirst, label: [String(age), ...others].join(' · ') });
  }
  return list;
}
