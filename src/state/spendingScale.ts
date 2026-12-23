// The Results tab's spending slider (design: Results tab, RA3): scales the
// retirement living costs by one factor, so every category, group amount and
// later-years amount, or the one total, moves together and the Spending tab
// shows the new amounts. Living costs while working, care and asset costs stay.
import type { PlanDraft } from './draft';

type Spending = PlanDraft['spending'];

const scaled = (v: number | null, k: number): number | null =>
  v === null ? null : Math.round(v * k);

/** The active years' amounts that add up to the month's total: each category's, then each group's. */
const amounts = (sp: Spending): number[] => [
  ...Object.values(sp.categories).map((c) => c.monthlyToday ?? 0),
  ...Object.values(sp.groupsMonthlyToday ?? {}).map((v) => v ?? 0),
];
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/**
 * The spending with every retirement amount multiplied by `k`, rounded to the
 * dollar. The largest amount takes what the rounding left over, so the month's
 * total is the one asked for (RA13).
 */
export function scaleRetirementSpending(sp: Spending, k: number): Spending {
  const out = scaleEach(sp, k);
  const list = amounts(out);
  const left = Math.round(sum(amounts(sp)) * k) - sum(list);
  if (left === 0) return out;
  const at = list.indexOf(Math.max(...list));
  const categories = Object.entries(out.categories);
  if (at < categories.length) {
    const [id, c] = categories[at]!;
    const monthlyToday = (c.monthlyToday ?? 0) + left;
    return { ...out, categories: { ...out.categories, [id]: { ...c, monthlyToday } } };
  }
  const [id, v] = Object.entries(out.groupsMonthlyToday!)[at - categories.length]!;
  return {
    ...out,
    groupsMonthlyToday: { ...out.groupsMonthlyToday, [id]: (v ?? 0) + left },
  };
}

function scaleEach(sp: Spending, k: number): Spending {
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
