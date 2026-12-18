// The Results charts other than income (design file 48; mockup Results), in
// today's dollars, in the mockup's colours. Legends are drawn by the Results
// tab; animation is off, so a change only redraws.
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList,
} from 'recharts';
import { money, moneyShort } from '../../state/format';
import { usePhone } from '../phone';
import {
  BALANCE_GROUPS,
  type BalanceGroup,
  type BalanceRow,
  type TaxRow,
  type WaterfallStep,
} from './data';

const HEIGHT = 300;
export const BALANCE_COLOURS = {
  registered: 'var(--chart-registered)',
  locked: 'var(--chart-locked)',
  pension: 'var(--chart-pension)',
  nonreg: 'var(--chart-nonreg)',
  tfsa: 'var(--chart-tfsa)',
};
export const SPOUSE_COLOURS = ['var(--chart-spouse-1)', 'var(--chart-spouse-2)'] as const;
const GRID = 'var(--line-soft)';
const AXIS = { fontSize: 11, fill: 'var(--note)' };
const MARGIN = { top: 16, right: 8, left: 0, bottom: 0 };
const Y_AXIS_WIDTH = 64;
/** Where the first and last year sit in an area chart, from its edges (for `YearSlider`). */
export const AREA_INSET = { left: `${MARGIN.left + Y_AXIS_WIDTH}px`, right: `${MARGIN.right}px` };

const axisMoney = (v: number) => moneyShort(v);
const tip = (v: number) => money(v);

function DeathMarker({ year }: { year: number | undefined }) {
  return year ? (
    <ReferenceLine
      x={year}
      stroke="var(--ink)"
      strokeDasharray="4 3"
      label={{ value: 'First death', fontSize: 11, position: 'top', fill: 'var(--ink-2)' }}
    />
  ) : null;
}

export function BalancesChart({
  rows,
  deathYear,
  year,
  groups = BALANCE_GROUPS,
}: {
  rows: BalanceRow[];
  /** The bands to draw, bottom to top. */
  groups?: { id: BalanceGroup; name: string }[];
  deathYear?: number | undefined;
  /** The year the slider points at. */
  year?: number | undefined;
}) {
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <AreaChart data={rows} margin={MARGIN}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="year"
          tick={AXIS}
          tickLine={false}
          axisLine={{ stroke: 'var(--input-line)' }}
        />
        <YAxis
          tickFormatter={axisMoney}
          width={Y_AXIS_WIDTH}
          tick={AXIS}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip formatter={tip} />
        {groups.map(({ id: k, name }) => (
          <Area
            key={k}
            isAnimationActive={false}
            type="linear"
            dataKey={k}
            name={name}
            stackId="1"
            stroke={BALANCE_COLOURS[k]}
            fill={BALANCE_COLOURS[k]}
            fillOpacity={0.9}
          />
        ))}
        <DeathMarker year={deathYear} />
        {year !== undefined && <ReferenceLine x={year} stroke="var(--ink)" strokeWidth={1.5} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function TaxChart({
  rows,
  names,
  deathYear,
}: {
  rows: TaxRow[];
  /** One name for one person (Stage S): one bar. */
  names: [string] | [string, string];
  deathYear?: number | undefined;
}) {
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <BarChart data={rows} margin={MARGIN}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="year"
          tick={AXIS}
          tickLine={false}
          axisLine={{ stroke: 'var(--input-line)' }}
        />
        <YAxis
          tickFormatter={axisMoney}
          width={Y_AXIS_WIDTH}
          tick={AXIS}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip formatter={tip} />
        <Bar
          isAnimationActive={false}
          dataKey="spouse0"
          name={names[0]}
          stackId="tax"
          fill={SPOUSE_COLOURS[0]}
        />
        {names[1] !== undefined && (
          <Bar
            isAnimationActive={false}
            dataKey="spouse1"
            name={names[1]}
            stackId="tax"
            fill={SPOUSE_COLOURS[1]}
          />
        )}
        <DeathMarker year={deathYear} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const STEP_COLOURS = {
  total: 'var(--chart-total)',
  add: 'var(--chart-add)',
  less: 'var(--chart-less)',
};

/** The Estate chart's amounts: millions as "$3.42M" so labels fit a phone, else "$400k". */
export function estateMoney(v: number): string {
  if (Math.abs(v) < 1_000_000) return moneyShort(v);
  const m = (Math.abs(v) / 1_000_000).toFixed(2).replace(/\.?0+$/, '');
  return `${v < 0 ? '−' : ''}$${m}M`;
}

/** Each Estate step's name on a phone, short enough that every bar keeps its own label. */
const ESTATE_SHORT: Record<string, string> = {
  Balances: 'Savings',
  Property: 'Property',
  Mortgages: 'Mortgage',
  'HELOC and reverse mortgage': 'HELOC',
  'Purchase debt': 'Debt',
  'Final-return tax': 'Tax',
  Probate: 'Probate',
  'After-tax legacy': 'Legacy',
};

export function EstateWaterfall({ steps, goal }: { steps: WaterfallStep[]; goal: number }) {
  const phone = usePhone();
  // Each bar's value on the chart (AR-R2); deductions with a minus sign. A
  // deduction of $0 is left off the chart (the table keeps it), so the other
  // labels have room on a phone.
  const labelled = steps
    .filter((s) => s.kind !== 'less' || Math.abs(s.value) >= 0.5)
    .map((s) => ({
      ...s,
      label: `${s.kind === 'less' ? '−' : ''}${estateMoney(s.value)}`,
      short: ESTATE_SHORT[s.name] ?? s.name,
    }));
  // On a phone every bar gets its label, under it; with many bars they slant.
  const slant = phone && labelled.length > 5;
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <BarChart
        data={labelled}
        margin={{ ...MARGIN, top: 28, right: goal > 0 ? 36 : MARGIN.right }}
      >
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey={phone ? 'short' : 'name'}
          interval={phone ? 0 : 'preserveEnd'}
          angle={slant ? -35 : 0}
          tick={slant ? { ...AXIS, textAnchor: 'end' } : AXIS}
          height={slant ? 48 : 30}
          tickLine={false}
          axisLine={{ stroke: 'var(--input-line)' }}
        />
        <YAxis
          tickFormatter={estateMoney}
          width={phone ? 48 : Y_AXIS_WIDTH}
          tick={AXIS}
          tickLine={false}
          axisLine={false}
        />
        {/* No tooltip: each bar shows its value (AR2-R2). */}
        <Bar
          isAnimationActive={false}
          dataKey="base"
          stackId="w"
          fill="transparent"
          legendType="none"
        />
        <Bar isAnimationActive={false} dataKey="value" name="Amount" stackId="w">
          {labelled.map((s) => (
            <Cell key={s.name} fill={STEP_COLOURS[s.kind]} />
          ))}
          <LabelList
            dataKey="label"
            position="top"
            style={{ fontSize: phone ? 11 : 12, fontWeight: 600, fill: 'var(--ink)' }}
          />
        </Bar>
        {goal > 0 && (
          <ReferenceLine
            y={goal}
            stroke="var(--ink)"
            strokeDasharray="4 3"
            label={{ value: 'Goal', fontSize: 11, position: 'right', fill: 'var(--ink-2)' }}
          />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}
