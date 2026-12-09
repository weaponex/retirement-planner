// Long-term care before death (design: Long-term care, Stage C; C1, C2). A
// person is in care in the `care.years` years ending with their death year.
import { MONTHS_PER_YEAR } from '../constants';
import { deathYear } from '../solver/startOfYear';
import type { NormalizedInputs, Owner, PlanState, YearContext } from '../types';

const OWNERS: Owner[] = [0, 1];

/** True when spouse `o` is in care in `year` (C1). */
export function inCare(inputs: NormalizedInputs, o: Owner, year: number): boolean {
  const sp = inputs.spouses[o];
  if (!sp.present || !sp.care) return false;
  const death = deathYear(inputs, o);
  return year <= death && year > death - sp.care.years;
}

/** The year's care costs: 12 × each living spouse's monthly cost in care, at the year's dollars. */
export function careCostNom(inputs: NormalizedInputs, state: PlanState, ctx: YearContext): number {
  const f = ctx.deflator(ctx.yearIndex);
  return OWNERS.reduce<number>((sum, o) => {
    const care = inputs.spouses[o].care;
    if (!care || !state.spouses[o].alive || !inCare(inputs, o, state.year)) return sum;
    return sum + MONTHS_PER_YEAR * care.monthlyNom * f;
  }, 0);
}

/**
 * The share of the usual spending need kept this year (C2): 0 when no living
 * spouse lives at home; the survivor share when both are alive and one is in
 * care; otherwise 1 (the survivor share after a first death is applied by
 * `spendingNeed` itself).
 */
export function usualShareInCare(
  inputs: NormalizedInputs,
  // Only the year and who is alive: a year's row will do (the audit workbook).
  state: Pick<PlanState, 'year'> & { spouses: readonly [{ alive: boolean }, { alive: boolean }] },
): number {
  const living = OWNERS.filter((o) => state.spouses[o].alive);
  const atHome = living.filter((o) => !inCare(inputs, o, state.year));
  if (living.length > 0 && atHome.length === 0) return 0;
  if (living.length === 2 && atHome.length === 1) return inputs.estate.survivorPct / 100;
  return 1;
}
