// What if's chart (WI4): total savings in today's dollars by year, one line for
// the plan as entered and one for each scenario. Animation is off.
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ScenarioId, ScenarioOutcome } from '../../engine/types';
import { money, moneyShort } from '../../state/format';

const HEIGHT = 280;
const GRID = '#EFEDE8';
const AXIS = { fontSize: 11, fill: '#6B6964' };

export const SCENARIO_NAMES: Record<ScenarioId, string> = {
  plan: 'Your plan',
  lower_return: 'Returns 1% lower',
  market_decline: '20% fall at retirement',
  inflation: 'Inflation 3.5%',
  longevity: '5 years longer',
  spending: 'Spending 15% higher',
};

export const SCENARIO_COLOURS: Record<ScenarioId, string> = {
  plan: '#1F1E1C',
  lower_return: '#2563EB',
  market_decline: '#DC2626',
  inflation: '#D97706',
  longevity: '#7C3AED',
  spending: '#059669',
};

export type ScenarioRow = { year: number } & Partial<Record<ScenarioId, number>>;

/** One row per year, with each run's savings that year (a run past its last year has none). */
export function scenarioRows(outcomes: ScenarioOutcome[]): ScenarioRow[] {
  const byYear = new Map<number, ScenarioRow>();
  for (const o of outcomes) {
    for (const p of o.savings) {
      const row = byYear.get(p.year) ?? { year: p.year };
      row[o.id] = p.savingsToday;
      byYear.set(p.year, row);
    }
  }
  return [...byYear.values()].sort((a, b) => a.year - b.year);
}

export function ScenarioChart({ outcomes }: { outcomes: ScenarioOutcome[] }) {
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <LineChart data={scenarioRows(outcomes)} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="year" tick={AXIS} tickLine={false} axisLine={{ stroke: '#CFCCC5' }} />
        <YAxis
          tickFormatter={(v: number) => moneyShort(v)}
          width={64}
          tick={AXIS}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          formatter={(v: number, name: string) => [
            money(v),
            SCENARIO_NAMES[name as ScenarioId] ?? name,
          ]}
        />
        {/* The plan is drawn last, on top of any scenario that matches it. */}
        {[
          ...outcomes.filter((o) => o.id !== 'plan'),
          ...outcomes.filter((o) => o.id === 'plan'),
        ].map((o) => (
          <Line
            key={o.id}
            isAnimationActive={false}
            type="linear"
            dataKey={o.id}
            stroke={SCENARIO_COLOURS[o.id]}
            strokeWidth={o.id === 'plan' ? 3 : 1.75}
            dot={false}
            connectNulls={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
