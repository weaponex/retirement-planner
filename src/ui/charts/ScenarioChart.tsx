// What if's chart (WI4, WI11): total savings in today's dollars by year, one
// line for the plan as entered and one for the stress test. Animation is off.
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMemo } from 'react';
import { stressSizes, type StressSizes } from '../../engine/scenarios/scenarios';
import type { ScenarioId, ScenarioOutcome } from '../../engine/types';
import { money, moneyShort } from '../../state/format';
import { usePlan } from '../../state/react';
import { planConfig } from '../config';

const HEIGHT = 280;
const GRID = '#EFEDE8';
const AXIS = { fontSize: 11, fill: '#6B6964' };

export type ScenarioNames = Record<ScenarioId, string>;

/** "1%", "3.5%": a share as a percent, without trailing zeros. */
const pct = (x: number) => `${Number((x * 100).toFixed(2))}%`;

/** Each run's name (WI11). */
export function scenarioNames(): ScenarioNames {
  return {
    plan: 'Your plan',
    stagflation: 'Stagflation',
    bad_timing: 'Bad timing',
    lifestyle_creep: 'Lifestyle creep',
  };
}

/** What each stress test combines, with the stress test's sizes in it (WI9, WI11). */
export function scenarioCombos(size: StressSizes): Record<Exclude<ScenarioId, 'plan'>, string> {
  const longer = `${size.extraYears} year${size.extraYears === 1 ? '' : 's'} longer`;
  return {
    stagflation: `Returns ${pct(size.lowerReturn)} lower and inflation ${pct(size.inflation)}`,
    bad_timing: `${pct(size.marketFall)} fall at retirement and ${longer}`,
    lifestyle_creep: `Spending ${pct(size.spendingIncrease)} higher and ${longer}`,
  };
}

/** The stress test's sizes the plan runs with, Settings changes included. */
export function useStressSizes(): StressSizes {
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  return useMemo(() => stressSizes(planConfig(overrides)), [overrides]);
}

export function useScenarioNames(): ScenarioNames {
  return useMemo(() => scenarioNames(), []);
}

export function useScenarioCombos(): Record<Exclude<ScenarioId, 'plan'>, string> {
  const size = useStressSizes();
  return useMemo(() => scenarioCombos(size), [size]);
}

export const SCENARIO_COLOURS: Record<ScenarioId, string> = {
  plan: '#1F1E1C',
  stagflation: '#D97706',
  bad_timing: '#DC2626',
  lifestyle_creep: '#7C3AED',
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
  const names = useScenarioNames();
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
          formatter={(v: number, name: string) => [money(v), names[name as ScenarioId] ?? name]}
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
