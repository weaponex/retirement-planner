// The income view shared by Results (Income by source) and Withdrawals (A18):
// the income chart with its year slider and account bars, and beside it the
// chosen year's breakdown, whose colours are the chart's key (UX19). The breakdown balances: the money in, where it
// went, and what was not covered, with two bars drawn in the chart's colours so
// the year can be checked by eye.
import { useMemo, type ReactNode } from 'react';
import type { Result } from '../../engine/types';
import { money } from '../../state/format';
import { SHOW_ONLY, tabFor } from '../../state/labels';
import { usePlan } from '../../state/react';
import { SOURCE_COLOURS } from '../common';
import { AccountBars, accountsFit } from './AccountBars';
import { useHeldTop } from './heldScale';
import type { ChartMarker, DrawdownRow, IncomeRow } from './data';
import { incomeRows, moneyIn, moneyOut } from './data';
import {
  incomeInset,
  PHONE_CHART_WIDTH,
  IncomeChart,
  EVENT_COLOUR,
  LOAN_COLOUR,
  SHORTFALL_EDGE,
  USE_SWATCH,
} from './IncomeChart';
import { usePhone } from '../phone';
import { YearSlider } from './YearSlider';

/** A difference under half a dollar shows as a dash. */
const ZERO = 0.5;

type Line = {
  key: keyof IncomeRow;
  label: string;
  swatch?: string | undefined;
  sub?: boolean;
  /** Shown only in a plan that has it in some year (borrowing against property). */
  optional?: boolean;
};

/** Money in, in the chart's stacking order. */
export const IN_LINES: Line[] = [
  { key: 'work', label: 'Pay, after tax on the pay', swatch: SOURCE_COLOURS.work },
  { key: 'db', label: 'Workplace pension (DB)', swatch: SOURCE_COLOURS.db },
  { key: 'cpp', label: 'CPP', swatch: SOURCE_COLOURS.cpp },
  { key: 'oas', label: 'OAS', swatch: SOURCE_COLOURS.oas },
  { key: 'gis', label: 'GIS and GAINS', swatch: SOURCE_COLOURS.gis, optional: true },
  { key: 'registered', label: 'RRSP / RRIF / LIF', swatch: SOURCE_COLOURS.registered },
  { key: 'nonreg', label: 'Non-registered', swatch: SOURCE_COLOURS.nonreg },
  { key: 'tfsa', label: 'TFSA', swatch: SOURCE_COLOURS.tfsa },
  { key: 'rent', label: 'Rent', swatch: SOURCE_COLOURS.rent },
  { key: 'sales', label: 'Sales', swatch: SOURCE_COLOURS.sales },
  { key: 'eventIn', label: 'Future plans: money in', swatch: EVENT_COLOUR, optional: true },
  { key: 'payout', label: 'Life insurance payout', swatch: EVENT_COLOUR, optional: true },
  {
    key: 'propertyLoan',
    label: 'Borrowed against property',
    swatch: LOAN_COLOUR,
  },
  { key: 'eventLoan', label: 'Borrowed for future plans', swatch: LOAN_COLOUR, optional: true },
];

/** Where it went, in the chart's order from the bottom. */
export const OUT_LINES: Line[] = [
  { key: 'spendNeed', label: 'Spending need' },
  { key: 'care', label: 'of which long-term care', sub: true },
  { key: 'premiums', label: 'of which life insurance premiums', sub: true, optional: true },
  { key: 'assetCosts', label: 'Asset costs and mortgage payments', swatch: USE_SWATCH.costs },
  { key: 'loanInterest', label: 'of which interest on borrowing', sub: true, optional: true },
  { key: 'loanRepaid', label: 'of which paying borrowing down', sub: true, optional: true },
  { key: 'purchases', label: 'Purchases', swatch: USE_SWATCH.costs },
  { key: 'eventCosts', label: 'Future plans: costs', swatch: USE_SWATCH.costs, optional: true },
  { key: 'contributions', label: 'Contributions from pay', swatch: USE_SWATCH.contributions },
  { key: 'tax', label: 'Tax', swatch: USE_SWATCH.tax },
  { key: 'clawback', label: 'of which OAS clawback', sub: true },
  { key: 'savedToTfsa', label: 'Saved to the TFSA', swatch: USE_SWATCH.saved },
  { key: 'savedToNonreg', label: 'Saved to non-registered', swatch: USE_SWATCH.saved },
];

const NEED_SWATCH = 'var(--swatch-need)';

function Amount({ v, strong }: { v: number; strong?: boolean }) {
  const zero = Math.abs(v) < ZERO;
  return (
    <td className="num" style={{ color: zero ? 'var(--note-faint)' : undefined }}>
      {zero ? '—' : strong ? <b>{money(v)}</b> : money(v)}
    </td>
  );
}

/**
 * Money in for a result: an optional line (GIS, future plans) only when some
 * strategy has it in some year, so the breakdown keeps its rows when the
 * strategy changes (Stage G).
 */
export function inLinesFor(result: Result | undefined): Line[] {
  const rows = incomeRows(result?.strategies.flatMap((s) => s.rows) ?? [], (nom) => nom);
  return planLines(IN_LINES, rows);
}

/** The lines for a plan: an optional line only when some year has it, so the rows stay fixed across years. */
export const planLines = (lines: Line[], rows: IncomeRow[]) =>
  lines.filter((l) => !l.optional || rows.some((r) => (r[l.key] as number) > ZERO));

/** A line's name for the year: in a year with pay, tax is only the tax on other income (A8). */
export const lineLabel = (line: Line, row: IncomeRow | undefined) =>
  line.key === 'tax' && row && row.work > ZERO ? 'Tax on other income' : line.label;

function LineRow({ line, row }: { line: Line; row: IncomeRow | undefined }) {
  const v = row ? (row[line.key] as number) : 0;
  return (
    <tr className={line.sub ? 'breakdown-sub' : undefined}>
      <td style={{ width: 14 }}>
        {!line.sub && (
          <span
            className="swatch"
            style={{
              background: line.swatch ?? (line.key === 'spendNeed' ? NEED_SWATCH : 'transparent'),
              outline: line.key === 'spendNeed' ? '1px dashed var(--ink)' : undefined,
            }}
          />
        )}
      </td>
      <th scope="row">{lineLabel(line, row)}</th>
      <Amount v={v} />
    </tr>
  );
}

/** The year's money in and out as two bars on one scale, in the chart's colours. */
function InOutBars({ row }: { row: IncomeRow }) {
  const total = Math.max(moneyIn(row) + row.shortfall, moneyOut(row), 1);
  const w = (v: number) => `${((Math.max(0, v) / total) * 100).toFixed(2)}%`;
  const ins = IN_LINES.filter((l) => (row[l.key] as number) > ZERO);
  const outs = OUT_LINES.filter((l) => !l.sub && (row[l.key] as number) > ZERO);
  return (
    <div className="inout" aria-hidden="true">
      <span className="inout-label">In</span>
      <div className="inout-bar">
        {ins.map((l) => (
          <span
            key={l.key}
            style={{
              width: w(row[l.key] as number),
              background: l.swatch ?? 'var(--swatch-default)',
            }}
          />
        ))}
        {row.shortfall > ZERO && (
          <span
            data-shortfall
            style={{
              width: w(row.shortfall),
              background: USE_SWATCH.shortfall,
              outline: `1px dashed ${SHORTFALL_EDGE}`,
              outlineOffset: -1,
            }}
          />
        )}
      </div>
      <span className="inout-label">Out</span>
      <div className="inout-bar">
        {outs.map((l) => (
          <span
            key={l.key}
            style={{
              width: w(row[l.key] as number),
              background: l.swatch ?? (l.key === 'spendNeed' ? NEED_SWATCH : 'transparent'),
              outline: l.key === 'spendNeed' ? '1px dashed var(--ink)' : undefined,
              outlineOffset: -1,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The chosen year in a fixed order (so nothing moves between years): money in,
 * where it went, and what was not covered; total in + not covered = total out.
 */
export function Breakdown({
  row,
  ages,
  inLines = IN_LINES,
  outLines = OUT_LINES,
  onEvents,
}: {
  row: IncomeRow | undefined;
  ages: string;
  /** The plan's lines (`planLines`): optional ones only when the plan has them. */
  inLines?: Line[];
  outLines?: Line[];
  /** Opens the year's future plans; none for a year without any. */
  onEvents?: (() => void) | undefined;
}) {
  const totalIn = row ? moneyIn(row) : 0;
  const totalOut = row ? moneyOut(row) : 0;
  const short = row?.shortfall ?? 0;
  return (
    <div className="breakdown">
      <p className="breakdown-title">
        {row ? row.year : '—'} · ages {ages}
        {onEvents && (
          <button type="button" className="link breakdown-events" onClick={onEvents}>
            What’s planned
          </button>
        )}
      </p>
      {row && <InOutBars row={row} />}
      <table className="breakdown-table" aria-label={row ? `${row.year} breakdown` : 'Breakdown'}>
        <tbody>
          <tr className="breakdown-head">
            <th colSpan={3} scope="rowgroup">
              Money in
            </th>
          </tr>
          {inLines.map((l) => (
            <LineRow key={l.key} line={l} row={row} />
          ))}
          <tr className="breakdown-total">
            <td />
            <th scope="row">Total in</th>
            <Amount v={totalIn} strong />
          </tr>
          <tr className="breakdown-head">
            <th colSpan={3} scope="rowgroup">
              Where it went
            </th>
          </tr>
          {outLines.map((l) => (
            <LineRow key={l.key} line={l} row={row} />
          ))}
          <tr className="breakdown-total">
            <td>
              {/* The chart's dashed line. */}
              <svg width="14" height="6" aria-hidden="true" style={{ display: 'block' }}>
                <line
                  x1="0"
                  x2="14"
                  y1="3"
                  y2="3"
                  stroke="var(--ink)"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              </svg>
            </td>
            <th scope="row">Total out</th>
            <Amount v={totalOut} strong />
          </tr>
          <tr className={short > ZERO ? 'breakdown-short' : undefined}>
            <td style={{ width: 14 }}>
              <span
                className="swatch"
                style={{
                  background: USE_SWATCH.shortfall,
                  outline: `1px dashed ${SHORTFALL_EDGE}`,
                }}
              />
            </td>
            <th scope="row">Not covered (shortfall)</th>
            <Amount v={short} />
          </tr>
          {row && row.leftOut > ZERO && (
            <tr className="breakdown-sub breakdown-short">
              <td />
              <th scope="row">Left out, can’t be paid (not in the totals)</th>
              <Amount v={row.leftOut} />
            </tr>
          )}
          {row && row.interestBorrowed > ZERO && (
            <tr className="breakdown-sub breakdown-short">
              <td />
              <th scope="row">
                Interest the HELOC lent on future-plans borrowing (not in the totals)
              </th>
              <Amount v={row.interestBorrowed} />
            </tr>
          )}
        </tbody>
      </table>
      {row && (
        <p className="note breakdown-check">
          {money(totalIn)} in + {money(short)} not covered = {money(totalOut)} out.
        </p>
      )}
    </div>
  );
}

export interface IncomeViewProps {
  rows: IncomeRow[];
  drawdown: DrawdownRow[];
  year: number | undefined;
  onYear(year: number): void;
  /** The income chart's scale, shared by the strategies and both tabs (useIncomeTop). */
  max?: number | undefined;
  markers?: ChartMarker[] | undefined;
  label: string;
  ages: string;
  sliderId: string;
  /** Above the chart: a title and help. */
  head?: ReactNode;
  /** Money-in lines for the breakdown (`inLinesFor`); by default the ones these rows have. */
  inLines?: Line[] | undefined;
}

export function IncomeView({
  rows,
  drawdown,
  year,
  onYear,
  max,
  markers,
  label,
  ages,
  sliderId,
  head,
  inLines,
}: IncomeViewProps) {
  const row = rows.find((r) => r.year === year);
  const phone = usePhone();
  const inputs = usePlan((s) => s.inputs);
  const setView = usePlan((s) => s.setView);
  // To the year's future plan on its tab, shown but not opened (G-EV10).
  const openMarker = (m: ChartMarker) => {
    const paths = (m.ids ?? []).map((id) =>
      (inputs.ownedAssets ?? []).some((a) => a.id === id)
        ? `ownedAssets.${id}`
        : `futureEvents.${id}`,
    );
    const later = paths.find((p) => p.startsWith('ownedAssets') || tabFor(p, inputs) === 'future');
    const path = later ?? paths[0];
    if (path) setView(later ? 'future' : tabFor(path, inputs), `${SHOW_ONLY}${path}`);
  };
  const planned = markers?.find((m) => m.year === year && m.ids?.length);
  const accountsTop = useHeldTop(
    'accounts',
    useMemo(() => accountsFit(drawdown), [drawdown]),
  );
  const width = phone ? PHONE_CHART_WIDTH : undefined;
  return (
    <div className="chart-and-breakdown" hidden={rows.length === 0}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        {head}
        <IncomeChart
          rows={rows}
          year={year}
          max={max}
          markers={markers}
          onMarker={openMarker}
          label={label}
          width={width}
        />
        {rows.length > 0 && year !== undefined && (
          <YearSlider
            id={sliderId}
            first={rows[0]!.year}
            last={rows.at(-1)!.year}
            value={year}
            onChange={onYear}
            {...incomeInset(width)}
          />
        )}
        {year !== undefined && (
          <AccountBars rows={drawdown} year={year} onChange={onYear} max={accountsTop} />
        )}
      </div>
      <Breakdown
        row={row}
        ages={ages}
        inLines={inLines ?? planLines(IN_LINES, rows)}
        outLines={planLines(OUT_LINES, rows)}
        onEvents={planned && (() => openMarker(planned))}
      />
    </div>
  );
}
