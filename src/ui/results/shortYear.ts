// Why the plan's first short year is short (RA14): the message above the goals
// names the cause, since a year can be short while savings remain.
import { COVERED_TOLERANCE } from '../../engine/constants';
import type { YearRow } from '../../engine/types';

export type ShortCause = 'savings' | 'locked' | 'income' | 'event' | 'interest';

/** A year's cause; living costs that can't be paid come before a future plan's. */
export function shortYearCause(
  row: YearRow,
  retirementYears: readonly (number | null | undefined)[],
): ShortCause {
  if (row.shortfallNom > COVERED_TOLERANCE) {
    // While everyone alive works, savings don't pay living costs (A28).
    const working = row.spouse.every(
      (sp, i) => !sp.alive || row.year < (retirementYears[i] ?? -Infinity),
    );
    if (working) return 'income';
    const left = Object.values(row.balancesEndNom).reduce((a, b) => a + b, 0);
    return left > 1 ? 'locked' : 'savings';
  }
  return row.events.unaffordableNom > COVERED_TOLERANCE ? 'event' : 'interest';
}

/** The message; `when` reads "Sam’s age 92, in 2052". */
export function shortYearText(cause: ShortCause, when: string): string {
  switch (cause) {
    case 'savings':
      return `Under these assumptions, money runs out at ${when}.`;
    case 'locked':
      return `Under these assumptions, the savings the plan can use run out at ${when}. Some money is still in accounts it can’t draw on that year.`;
    case 'income':
      return `Under these assumptions, income doesn’t cover living costs at ${when}. Savings aren’t used for living costs while everyone is still working.`;
    case 'event':
      return `Under these assumptions, a future plan can’t be paid in full at ${when}, so it is left out and the year counts as short.`;
    case 'interest':
      return `Under these assumptions, the plan borrows to pay interest on future plans at ${when}, so the year counts as short.`;
  }
}
