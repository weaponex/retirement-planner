// "Where each year's money comes from" (mockup Withdrawals): the sources
// stacked as coloured bands with their names on them, and over them where the
// money went (A18): the spending need, then asset costs and purchases,
// contributions from pay and tax as hatched bands up to the dashed line, which
// is everything the year has to pay, and money not needed (saved) as a green
// hatched band above it. In a year the money falls short, a red band between
// the stack and the line shows what was not covered, and the first such year
// is marked "short" on the x axis. The scale is set by the usual years: a sale,
// purchase or future plan is named above its year, and a year it lifts off the
// scale is cut at the top (UX19). The table beside the chart is its key. Drawn as
// plain SVG, in today's dollars.
import { SOURCE_COLOURS } from '../common';
import type { ChartMarker, IncomeRow, Source } from './data';
import {
  borrowing,
  eventMoney,
  oneOffs,
  oneOffText,
  SOURCES,
  toPay,
  usualHeight,
  yearHeight,
} from './data';

const W0 = 44;
/** Drawn at about the width it shows in, so its text stays 11 px. */
const WIDTH = 860;
/** The width on a phone (PH7): about a phone's card, so the chart is taller there. */
export const PHONE_CHART_WIDTH = 360;
const H0 = 270;
/** Space under the one-off notes, to the top of the scale. */
const NOTE_FOOT = 10;
const THOUSAND = 1000;
/** A band's name shows only where it is at least this tall. */
const MIN_LABEL_HEIGHT = 15;
const CHAR_WIDTH = 6.4;
/** Space between two labels on the year axis. */
const LABEL_GAP = 6;
/** The rows the one-off notes take, from the top: a phone's narrower chart has a third. */
const NOTE_ROWS = [12, 26];
const NOTE_ROWS_NARROW = [12, 26, 40];
/** A one-off under this share of the scale gets no note, unless its year is cut. */
const NOTE_FROM = 0.1;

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
  STACKED.reduce((t, s) => t + r[s], 0) + borrowing(r) + eventMoney(r);
/** Drawn on a HELOC or reverse mortgage (Stage D, D11). */
export const LOAN_COLOUR = 'var(--chart-loan)';
/** Future plans money in, on top of the stack (Stage EV). */
export const EVENT_COLOUR = 'var(--fp-in-ink)';
/** The borrowing band's name on the chart. */
const LOAN_SHORT = 'Borrowed';
/** Two band names closer than this, one above the other, would touch. */
const LINE_HEIGHT = 13;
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
  markers?: ChartMarker[] | undefined;
  /** A marker with future plans was chosen (G-EV10). The year's link beside the chart does the same by keyboard. */
  onMarker?: ((m: ChartMarker) => void) | undefined;
  label: string;
  /** The drawing's width: 860 on a desktop, PHONE_CHART_WIDTH on a phone. */
  width?: number | undefined;
}

/**
 * The one-off years to name (UX19), the largest first, each on the first row
 * with room; one with no room keeps its line, without the words.
 */
function oneOffNotes(
  rows: IncomeRow[],
  markers: ChartMarker[],
  isCut: (r: IncomeRow) => boolean,
  top: number,
  xOf: (year: number) => number,
  right: number,
  noteRows: number[],
) {
  const taken: [number, number][][] = noteRows.map(() => []);
  return rows
    .filter((r) => oneOffs(r) > NONE && (isCut(r) || oneOffs(r) >= top * NOTE_FROM))
    .sort((a, b) => oneOffs(b) - oneOffs(a))
    .map((r) => {
      const plan = markers.find((m) => m.year === r.year)?.plan;
      const text = `${r.year}: ${oneOffText(r, plan)}`;
      const half = (text.length * CHAR_WIDTH) / 2;
      const x = Math.max(W0 + half, Math.min(right - half, xOf(r.year)));
      const row = taken.findIndex((used) =>
        used.every(([from, to]) => x - half > to + LABEL_GAP || x + half < from - LABEL_GAP),
      );
      if (row >= 0) taken[row]!.push([x - half, x + half]);
      return {
        year: r.year,
        text,
        x,
        y: noteRows[Math.max(row, 0)]!,
        shown: row >= 0,
        cut: isCut(r),
      };
    });
}

export function IncomeChart({
  rows,
  year,
  max,
  markers = [],
  onMarker,
  label,
  width = WIDTH,
}: IncomeChartProps) {
  if (rows.length === 0) return null;
  const W1 = width - 4;
  const noteRows = width < WIDTH ? NOTE_ROWS_NARROW : NOTE_ROWS;
  const HT = noteRows.at(-1)! + NOTE_FOOT;
  const placed: { x: number; y: number; w: number }[] = [];
  const first = rows[0]!.year;
  const last = rows.at(-1)!.year;
  const top = Math.max(max ?? 0, usualHeight(rows, gross), 1);
  const xOf = (y: number) => W0 + ((y - first) / Math.max(last - first, 1)) * (W1 - W0);
  // A one-off year above the scale is cut at the top (UX19).
  const yOf = (v: number) => H0 - (Math.min(v, top) / top) * (H0 - HT);
  const isCut = (r: IncomeRow) => yearHeight(r, gross(r)) > top + NONE;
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
  const usual = rows.filter((r) => !isCut(r));
  const named = usual.length > 0 ? usual : rows;
  const choose = (y: number) => {
    const m = markers.find((x) => x.year === y && x.ids?.length);
    return m && onMarker
      ? { onClick: () => onMarker(m), className: 'chart-marker-link', 'data-marker': y }
      : {};
  };
  const notes = oneOffNotes(rows, markers, isCut, top, xOf, W1, noteRows);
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
      {rows.some((r) => borrowing(r) > NONE) && (
        <path
          d={band(
            (r) => cum(r, STACKED.length),
            (r) => cum(r, STACKED.length) + borrowing(r),
          )}
          fill={LOAN_COLOUR}
          data-property-loan
        />
      )}
      {rows.some((r) => eventMoney(r) > NONE) && (
        <path
          d={band((r) => cum(r, STACKED.length) + borrowing(r), gross)}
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
        const best = named.reduce((b, r) => (r[s] > b[s] ? r : b), named[0]!);
        const h = (best[s] / top) * (H0 - HT);
        if (h < MIN_LABEL_HEIGHT) return null;
        const w = SHORT[s].length * CHAR_WIDTH + 8;
        const x = Math.max(W0 + w / 2 + 4, Math.min(W1 - w / 2 - 4, xOf(best.year)));
        const y = yOf(cum(best, i) + best[s] / 2);
        // A name that would land on another is left to the table (a phone's narrower chart).
        if (
          placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 && Math.abs(p.y - y) < LINE_HEIGHT)
        )
          return null;
        placed.push({ x, y, w });
        return (
          <text
            key={s}
            x={x}
            y={y}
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
        const best = named.reduce((b, r) => (borrowing(r) > borrowing(b) ? r : b), named[0]!);
        if ((borrowing(best) / top) * (H0 - HT) < MIN_LABEL_HEIGHT) return null;
        const w = LOAN_SHORT.length * CHAR_WIDTH + 8;
        const x = Math.max(W0 + w / 2 + 4, Math.min(W1 - w / 2 - 4, xOf(best.year)));
        return (
          <text
            x={x}
            y={yOf(cum(best, STACKED.length) + borrowing(best) / 2)}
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
      {notes.map((n) => (
        <g key={n.year} data-one-off={n.year}>
          <line
            x1={xOf(n.year)}
            x2={xOf(n.year)}
            y1={n.cut ? HT : n.y + 4}
            y2={yOf(0)}
            stroke="var(--ink)"
            strokeWidth="1.2"
            strokeDasharray="2 3"
          />
          {n.cut && (
            <path
              d={`M${xOf(n.year) - 5} ${HT + 2} L${xOf(n.year)} ${HT - 6} L${xOf(n.year) + 5} ${HT + 2} Z`}
              fill="var(--ink)"
              data-cut
            />
          )}
          {n.shown && (
            <text
              x={n.x}
              y={n.y}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="var(--ink)"
              {...choose(n.year)}
            >
              {n.text}
            </text>
          )}
        </g>
      ))}
      {year !== undefined && (
        <line
          x1={xOf(year)}
          x2={xOf(year)}
          y1="8"
          y2={yOf(0)}
          stroke="var(--ink)"
          strokeWidth="1.5"
          pointerEvents="none"
        />
      )}
      <text x={xOf(first)} y="290" textAnchor="start" fontSize="11" fill="var(--note)">
        {first}
      </text>
      {[
        // The first year not covered comes first, so it wins over a marker it would overlap.
        ...(firstShort === undefined ? [] : [{ year: firstShort, label: 'short', short: true }]),
        // A noted one-off year is already named above the chart.
        ...markers
          .filter((m) => m.label === 'survivor' || !notes.some((n) => n.shown && n.year === m.year))
          .map((m) => ({ ...m, short: false })),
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
            {...(m.short ? { 'data-first-short': m.year } : choose(m.year))}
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
