// Held chart scales (Withdrawals and Results): the income chart and the
// account bars under it keep their scale for the visit. A scale rises when the
// money outgrows it but never falls, so lowering an amount shrinks the bars
// instead of rescaling them back to full height. The income chart's scale
// covers all three strategies, so both tabs and every strategy share it. A
// plan load (sample, import, new plan) starts the scales again.
import { useEffect, useMemo } from 'react';
import type { Result } from '../../engine/types';
import { usePlan } from '../../state/react';
import type { HeldChart } from '../../state/store';
import { useToday } from '../hooks';
import { incomeRows, toPay, type ToToday } from './data';
import { gross } from './IncomeChart';

/** Grid steps; the income scale is three steps, so each grid line is a round amount. */
const STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** The smallest top at or above `v` whose thirds are round amounts ($150k: $50k lines). */
export function roundTop(v: number): number {
  if (!(v > 0)) return 0;
  const power = 10 ** Math.floor(Math.log10(v / 3));
  const step = STEPS.find((m) => 3 * m * power >= v - 1e-9) ?? 10;
  return 3 * step * power;
}

/** The highest stack or dashed line of any strategy, in today's dollars. */
export function incomeFit(result: Result | undefined, toToday: ToToday): number {
  if (!result) return 0;
  return Math.max(
    0,
    ...result.strategies.flatMap((s) =>
      incomeRows(s.rows, toToday).map((r) => Math.max(gross(r) + r.shortfall, toPay(r))),
    ),
  );
}

/** `fit` or the highest top this chart has had this visit, whichever is higher. */
export function useHeldTop(chart: HeldChart, fit: number): number {
  const held = usePlan((s) => s.chartTops[chart] ?? 0);
  const hold = usePlan((s) => s.holdChartTop);
  useEffect(() => hold(chart, fit), [chart, fit, hold]);
  return Math.max(held, fit);
}

/** The top of the income chart's scale for the current result, held for the visit. */
export function useIncomeTop(result: Result | undefined): number {
  const toToday = useToday();
  const fit = useMemo(() => roundTop(incomeFit(result, toToday)), [result, toToday]);
  return useHeldTop('income', fit);
}
