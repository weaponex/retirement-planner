// The Results tab's spending slider (design: Results tab, RA3): scales the
// retirement living costs by one factor, so every category, group amount and
// later-years amount, or the one total, moves together and the Spending tab
// shows the new amounts. Living costs while working, care and asset costs stay.
import type { PlanDraft } from './draft';

type Spending = PlanDraft['spending'];

const scaled = (v: number | null, k: number): number | null =>
  v === null ? null : Math.round(v * k);

/** The spending with every retirement amount multiplied by `k`, rounded to the dollar. */
export function scaleRetirementSpending(sp: Spending, k: number): Spending {
  return {
    ...sp,
    monthlyTotalToday: scaled(sp.monthlyTotalToday, k),
    categories: Object.fromEntries(
      Object.entries(sp.categories).map(([id, c]) => [
        id,
        {
          ...c,
          monthlyToday: scaled(c.monthlyToday, k),
          ...(c.laterOverrideToday && {
            laterOverrideToday: [
              scaled(c.laterOverrideToday[0], k),
              scaled(c.laterOverrideToday[1], k),
            ] as [number | null, number | null],
          }),
        },
      ]),
    ) as Spending['categories'],
    ...(sp.groupsMonthlyToday && {
      groupsMonthlyToday: Object.fromEntries(
        Object.entries(sp.groupsMonthlyToday).map(([id, v]) => [id, scaled(v ?? null, k)]),
      ) as NonNullable<Spending['groupsMonthlyToday']>,
    }),
  };
}
