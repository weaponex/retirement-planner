// The range of outcomes chart (Stage R, R7): total savings in today's dollars
// by year, as stacked bands from the 10th to the 90th percentile with the
// 25th to 75th darker, and the median as a line. Animation is off.
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RangeResult } from '../../engine/types';
import { money, moneyShort } from '../../state/format';

const HEIGHT = 280;
const GRID = '#EFEDE8';
const AXIS = { fontSize: 11, fill: '#6B6964' };
export const RANGE_COLOURS = { outer: '#BFD0F2', inner: '#7FA3EA', median: '#1E40AF' };

export interface RangeChartRow {
  year: number;
  base: number;
  low: number;
  mid: number;
  high: number;
  median: number;
}

/** Stacks each band on the one below: 10th, then 10th–25th, 25th–75th, 75th–90th. */
export function rangeRows(range: RangeResult): RangeChartRow[] {
  return range.savingsByYear.map((y) => ({
    year: y.year,
    base: y.p10,
    low: y.p25 - y.p10,
    mid: y.p75 - y.p25,
    high: y.p90 - y.p75,
    median: y.p50,
  }));
}

const NAMES: Record<string, string> = {
  low: '10th to 25th percentile',
  mid: '25th to 75th percentile',
  high: '75th to 90th percentile',
  median: 'Median',
};

export function RangeChart({ range }: { range: RangeResult }) {
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <ComposedChart data={rangeRows(range)} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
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
          formatter={(v: number, name: string) =>
            name === 'base' ? [null, null] : [money(v), NAMES[name] ?? name]
          }
        />
        <Area
          isAnimationActive={false}
          type="linear"
          dataKey="base"
          stackId="r"
          stroke="none"
          fill="transparent"
          legendType="none"
        />
        <Area
          isAnimationActive={false}
          type="linear"
          dataKey="low"
          stackId="r"
          stroke="none"
          fill={RANGE_COLOURS.outer}
        />
        <Area
          isAnimationActive={false}
          type="linear"
          dataKey="mid"
          stackId="r"
          stroke="none"
          fill={RANGE_COLOURS.inner}
        />
        <Area
          isAnimationActive={false}
          type="linear"
          dataKey="high"
          stackId="r"
          stroke="none"
          fill={RANGE_COLOURS.outer}
        />
        <Line
          isAnimationActive={false}
          type="linear"
          dataKey="median"
          stroke={RANGE_COLOURS.median}
          strokeWidth={2}
          dot={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
