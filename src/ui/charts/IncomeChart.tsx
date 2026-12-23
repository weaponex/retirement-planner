// "Where each year's money comes from" (mockup Withdrawals): the sources
// stacked as coloured bands with their names on them, and over them where the
// money went (A18): the spending need, then asset costs and purchases,
// contributions from pay and tax as hatched bands up to the dashed line, which
// is everything the year has to pay, and money not needed (saved) as a green
// hatched band above it. In a year the money falls short, a red band between
// the stack and the line shows what was not covered, and the first such year
// is marked "short" on the x axis. Drawn as plain SVG, in today's dollars.
import { SOURCE_COLOURS } from '../common';
import type { IncomeRow, Source } from './data';
import { SOURCES, TAX_NOT_ON_PAY, toPay } from './data';

const W0 = 44;
/** Drawn at about the width it shows in, so its text stays 11 px. */
const WIDTH = 860;
/** The width on a phone (PH7): about a phone's card, so the chart is taller there. */
export const PHONE_CHART_WIDTH = 360;
const H0 = 270;
const HT = 10;
const THOUSAND = 1000;
/** A band's name shows only where it is at least this tall. */
const MIN_LABEL_HEIGHT = 15;
const CHAR_WIDTH = 6.4;
/** Space between two labels on the year axis. */
const LABEL_GAP = 6;
/** Sale markers closer than this share the top row only by taking turns. */
const SALE_LABEL_GAP = 90;

const SHORT: Record<Source, string> = {
  work: 'Work',
  db: 'DB pension',
  cpp: 'CPP',
  oas: 'OAS',
  gis: 'GIS',
  registered: 'RRSP / RRIF',
  nonreg: 'Non-reg.',
  tfsa: 'TFSA',
  rent: 'Rent',
  sales: 'Sales',
};
const DARK_TEXT: Partial<Record<Source, string>> = {
  work: 'var(--chart-on-work)',
  oas: 'var(--chart-on-oas)',
};

/** The stacked sources: a sale is a one-off, so it shows as a marker, not a band (A15). */
export const STACKED = SOURCES.filter((s) => s !== 'sales');
/** The money in the stack: every source but sales, then borrowing against property on top (D11). */
export const gross = (r: IncomeRow) =>
  STACKED.reduce((t, s) => t + r[s], 0) + r.propertyLoan + r.eventIn;
/** Drawn on a HELOC or reverse mortgage (Stage D, D11). */
export const LOAN_COLOUR = 'var(--chart-loan)';
/** Future plans money in, on top of the stack (Stage EV). */
export const EVENT_COLOUR = 'var(--fp-in-ink)';
/** The borrowing band's name on the chart. */
const LOAN_SHORT = 'Borrowed';
const kfmt = (v: number) => `$${Math.round(v / THOUSAND).toLocaleString('en-CA')}k`;

/** The hatched "where it went" bands, as CSS backgrounds for swatches (A18). */
export const USE_SWATCH = {
  costs:
    'repeating-linear-gradient(45deg, var(--hatch-costs-bg) 0 3px, var(--hatch-costs) 3px 5px)',
  contributions:
    'repeating-linear-gradient(-45deg, var(--hatch-contributions-bg) 0 3px, var(--hatch-contributions) 3px 5px)',
  tax: 'repeating-linear-gradient(45deg, var(--hatch-tax-bg) 0 3px, var(--hatch-tax) 3px 5px)',
  saved:
    'repeating-linear-gradient(-45deg, var(--hatch-saved-bg) 0 3px, var(--hatch-saved) 3px 5px)',
  shortfall: 'var(--shortfall-bg)',
} as const;
export const SHORTFALL_EDGE = 'var(--bad-text)';

/** Where the first and last year sit, from the chart's edges (for `YearSlider`). */
export function incomeInset(width = WIDTH) {
  return {
    left: `${((W0 / width) * 100).toFixed(3)}%`,
    right: `${((4 / width) * 100).toFixed(3)}%`,
  };
}

export interface IncomeChartProps {
  rows: IncomeRow[];
  /** The year marker. */
  year?: number | undefined;
  /** The top of the scale, so several strategies share one scale. */
  max?: number | undefined;
  /** Years named under the axis, for example the first death. */
  markers?: { year: number; label: string }[] | undefined;
  label: string;
  /** The drawing's width: 860 on a desktop, PHONE_CHART_WIDTH on a phone. */
  width?: number | undefined;
}

export function IncomeChart({
  rows,
  year,
  max,
  markers = [],
  label,
  width = WIDTH,
}: IncomeChartProps) {
  if (rows.length === 0) return null;
  const W1 = width - 4;
  const first = rows[0]!.year;
  const last = rows.at(-1)!.year;
  const top = Math.max(max ?? 0, ...rows.map((r) => gross(r) + r.shortfall), ...rows.map(toPay), 1);
  const xOf = (y: number) => W0 + ((y - first) / Math.max(last - first, 1)) * (W1 - W0);
  const yOf = (v: number) => H0 - (v / top) * (H0 - HT);
  const band = (lo: (r: IncomeRow) => number, hi: (r: IncomeRow) => number) => {
    const upper = rows.map((r) => `${xOf(r.year).toFixed(1)},${yOf(hi(r)).toFixed(1)}`);
    const lower = [...rows]
      .reverse()
      .map((r) => `${xOf(r.year).toFixed(1)},${yOf(lo(r)).toFixed(1)}`);
    return `M${upper.join(' L')} L${lower.join(' L')} Z`;
  };
  const cum = (r: IncomeRow, n: number) => STACKED.slice(0, n).reduce((t, s) => t + r[s], 0);
  // Where the money went, stacked from $0 and capped at the stack: the need,
  // then asset costs and purchases, contributions, tax; the rest was saved.
  const upTo = (r: IncomeRow, n: number) =>
    Math.min(
      gross(r),
      [r.spendNeed, r.assetCosts + r.purchases, r.contributions, r.tax]
        .slice(0, n)
        .reduce((t, v) => t + v, 0),
    );
  const uses: { fill: string; lo: (r: IncomeRow) => number; hi: (r: IncomeRow) => number }[] = [
    { fill: 'url(#hCost)', lo: (r) => upTo(r, 1), hi: (r) => upTo(r, 2) },
    { fill: 'url(#hContrib)', lo: (r) => upTo(r, 2), hi: (r) => upTo(r, 3) },
    { fill: 'url(#hTax)', lo: (r) => upTo(r, 3), hi: (r) => upTo(r, 4) },
    { fill: 'url(#hSave)', lo: (r) => upTo(r, 4), hi: gross },
  ];
  const short = rows.some((r) => r.shortfall > 0.5);
  // The line is everything the year has to pay; any gap between the stack and
  // it is the shortfall, so a short year reads as short at a glance.
  const line = `M${rows.map((r) => `${xOf(r.year).toFixed(1)},${yOf(toPay(r)).toFixed(1)}`).join(' L')}`;
  const firstShort = rows.find((r) => r.shortfall > 0.5)?.year;
  const sales = rows.filter((r) => r.sales > 0);
  const grid = [1, 2, 3].map((k) => (top * k) / 3);
  return (
    <svg
      viewBox={`0 0 ${width} 300`}
      width="100%"
      role="img"
      aria-label={label}
      style={{ display: 'block' }}
    >
      <defs>
        <pattern
          id="hTax"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="6" height="6" fill="var(--hatch-tax)" fillOpacity="0.35" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--bad-text)" strokeWidth="2.5" />
        </pattern>
        <pattern
          id="hCost"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="6" height="6" fill="var(--hatch-costs)" fillOpacity="0.3" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--hatch-costs)" strokeWidth="2.5" />
        </pattern>
        <pattern
          id="hContrib"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="6" height="6" fill="var(--hatch-contributions)" fillOpacity="0.25" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--hatch-contributions)" strokeWidth="2" />
        </pattern>
        <pattern
          id="hSave"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="6" height="6" fill="var(--card)" fillOpacity="0.55" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--hatch-saved)" strokeWidth="2" />
        </pattern>
      </defs>
      {grid.map((v) => (
        <g key={v}>
          <line x1={W0} x2={W1} y1={yOf(v)} y2={yOf(v)} stroke="var(--line-soft)" />
          <text
            x="38"
            y={yOf(v)}
            textAnchor="end"
            dominantBaseline="middle"
            fontSize="11"
            fill="var(--note)"
          >
            {kfmt(v)}
          </text>
        </g>
      ))}
      <text
        x="38"
        y={yOf(0)}
        textAnchor="end"
        dominantBaseline="middle"
        fontSize="11"
        fill="var(--note)"
      >
        $0
      </text>
      {STACKED.map((s, i) => (
        <path
          key={s}
          d={band(
            (r) => cum(r, i),
            (r) => cum(r, i + 1),
          )}
          fill={SOURCE_COLOURS[s]}
        />
      ))}
      {rows.some((r) => r.propertyLoan > NONE) && (
        <path
          d={band(
            (r) => cum(r, STACKED.length),
            (r) => cum(r, STACKED.length) + r.propertyLoan,
          )}
          fill={LOAN_COLOUR}
          data-property-loan
        />
      )}
      {rows.some((r) => r.eventIn > NONE) && (
        <path
          d={band((r) => cum(r, STACKED.length) + r.propertyLoan, gross)}
          fill={EVENT_COLOUR}
          data-event-money
        />
      )}
      {uses.map((u) => (
        <path key={u.fill} d={band(u.lo, u.hi)} fill={u.fill} />
      ))}
      {short && (
        <path
          d={band(gross, (r) => gross(r) + r.shortfall)}
          fill={USE_SWATCH.shortfall}
          stroke={SHORTFALL_EDGE}
          strokeWidth="1"
          strokeDasharray="3 2"
          data-shortfall
        />
      )}
      <path d={line} fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="6 4" />
      {STACKED.map((s, i) => {
        const best = rows.reduce((b, r) => (r[s] > b[s] ? r : b), rows[0]!);
        const h = (best[s] / top) * (H0 - HT);
        if (h < MIN_LABEL_HEIGHT) return null;
        const w = SHORT[s].length * CHAR_WIDTH + 8;
        const x = Math.max(W0 + w / 2 + 4, Math.min(W1 - w / 2 - 4, xOf(best.year)));
        return (
          <text
            key={s}
            x={x}
            y={yOf(cum(best, i) + best[s] / 2)}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="11"
            fontWeight="600"
            fill={DARK_TEXT[s] ?? 'var(--chart-on-band)'}
            pointerEvents="none"
          >
            {SHORT[s]}
          </text>
        );
      })}
      {(() => {
        const best = rows.reduce((b, r) => (r.propertyLoan > b.propertyLoan ? r : b), rows[0]!);
        if ((best.propertyLoan / top) * (H0 - HT) < MIN_LABEL_HEIGHT) return null;
        const w = LOAN_SHORT.length * CHAR_WIDTH + 8;
        const x = Math.max(W0 + w / 2 + 4, Math.min(W1 - w / 2 - 4, xOf(best.year)));
        return (
          <text
            x={x}
            y={yOf(cum(best, STACKED.length) + best.propertyLoan / 2)}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="11"
            fontWeight="600"
            fill="var(--chart-on-band)"
            pointerEvents="none"
          >
            {LOAN_SHORT}
          </text>
        );
      })()}
      <line x1={W0} x2={W1} y1={yOf(0)} y2={yOf(0)} stroke="var(--input-line)" />
      {sales.map((r, i) => {
        const x = xOf(r.year);
        // Close sales take turns on two label rows so they don't overlap.
        const near = i > 0 && x - xOf(sales[i - 1]!.year) < SALE_LABEL_GAP;
        const y = near && i % 2 === 1 ? 24 : 12;
        const text = `Sale ${kfmt(r.sales)}`;
        const w = text.length * CHAR_WIDTH;
        const tx = Math.max(W0 + w / 2, Math.min(W1 - w / 2, x));
        return (
          <g key={r.year} data-sale={r.year}>
            <line
              x1={x}
              x2={x}
              y1={y + 4}
              y2={yOf(0)}
              stroke={SOURCE_COLOURS.sales}
              strokeWidth="1.5"
              strokeDasharray="2 3"
            />
            <circle cx={x} cy={y + 4} r="3" fill={SOURCE_COLOURS.sales} />
            <text
              x={tx}
              y={y}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill={SOURCE_COLOURS.sales}
            >
              {text}
            </text>
          </g>
        );
      })}
      {year !== undefined && (
        <line
          x1={xOf(year)}
          x2={xOf(year)}
          y1="8"
          y2={yOf(0)}
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
      )}
      <text x={xOf(first)} y="290" textAnchor="start" fontSize="11" fill="var(--note)">
        {first}
      </text>
      {[
        // The first year not covered comes first, so it wins over a marker it would overlap.
        ...(firstShort === undefined ? [] : [{ year: firstShort, label: 'short', short: true }]),
        ...markers.map((m) => ({ ...m, short: false })),
      ]
        .filter((m) => {
          // Clear of the first and last years' labels, which matters on a phone's narrower chart.
          const half = (`${m.year} ${m.label}`.length * CHAR_WIDTH) / 2;
          const yearLabel = String(last).length * CHAR_WIDTH + LABEL_GAP;
          return (
            m.year > first + 2 &&
            m.year < last - 3 &&
            xOf(m.year) - half > xOf(first) + yearLabel &&
            xOf(m.year) + half < xOf(last) - yearLabel
          );
        })
        .filter((m, i, all) => {
          const half = (s: { year: number; label: string }) =>
            (`${s.year} ${s.label}`.length * CHAR_WIDTH) / 2;
          return all
            .slice(0, i)
            .every((o) => Math.abs(xOf(o.year) - xOf(m.year)) > half(o) + half(m) + LABEL_GAP);
        })
        .map((m) => (
          <text
            key={m.label}
            x={xOf(m.year)}
            y="290"
            textAnchor="middle"
            fontSize="11"
            fontWeight={m.short ? 600 : undefined}
            fill={m.short ? SHORTFALL_EDGE : 'var(--note)'}
            {...(m.short ? { 'data-first-short': m.year } : {})}
          >
            {m.year} {m.label}
          </text>
        ))}
      <text x={xOf(last)} y="290" textAnchor="end" fontSize="11" fill="var(--note)">
        {last}
      </text>
    </svg>
  );
}

/** Under half a dollar in every year counts as none. */
const NONE = 0.5;

/** The chart's legend: only the sources with money in some year. */
export function IncomeLegend({ rows }: { rows: IncomeRow[] }) {
  const has = (s: Source) => rows.some((r) => r[s] > NONE);
  const names: Record<Source, string> = {
    work: 'Work',
    db: 'Workplace pension (DB)',
    cpp: 'CPP',
    oas: 'OAS',
    gis: 'GIS and GAINS',
    registered: 'RRSP / RRIF / LIF',
    nonreg: 'Non-registered',
    tfsa: 'TFSA',
    rent: 'Rent',
    sales: 'Sales',
  };
  return (
    <div className="legend">
      {STACKED.filter(has).map((s) => (
        <span key={s}>
          <span className="swatch" style={{ background: SOURCE_COLOURS[s] }} />
          {names[s]}
        </span>
      ))}
      {rows.some((r) => r.propertyLoan > NONE) && (
        <span>
          <span className="swatch" style={{ background: LOAN_COLOUR }} />
          Borrowed against property
        </span>
      )}
      {rows.some((r) => r.eventIn > NONE) && (
        <span>
          <span className="swatch" style={{ background: EVENT_COLOUR }} />
          Future plans: money in
        </span>
      )}
      {has('sales') && (
        <span>
          <svg width="10" height="10" aria-hidden="true">
            <circle cx="5" cy="5" r="3.5" fill={SOURCE_COLOURS.sales} />
          </svg>
          Sale of an asset (marked, not stacked)
        </span>
      )}
      <span>
        <svg width="18" height="6" aria-hidden="true">
          <line
            x1="0"
            y1="3"
            x2="18"
            y2="3"
            stroke="var(--ink)"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        </svg>
        Everything to pay, after tax
      </span>
      {(
        [
          ['costs', 'Asset costs, mortgage and purchases'],
          ['contributions', 'Contributions from pay'],
          ['tax', has('work') ? `Tax, ${TAX_NOT_ON_PAY}` : 'Tax'],
          ['saved', 'Saved (not needed that year)'],
          ['shortfall', 'Not covered (shortfall)'],
        ] as const
      ).map(([k, name]) => (
        <span key={k}>
          <span
            className="swatch"
            style={{
              background: USE_SWATCH[k],
              outline: k === 'shortfall' ? `1px dashed ${SHORTFALL_EDGE}` : undefined,
            }}
          />
          {name}
        </span>
      ))}
    </div>
  );
}
