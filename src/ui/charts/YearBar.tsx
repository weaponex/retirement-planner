// The chosen year as one bar beside the income chart (A16): that year's
// sources stacked, a sale included, against its spending need, on the chart's
// own scale so years compare. Play steps through the years; under the system's
// reduced-motion setting there is no Play and the bar does not animate.
import { useEffect, useState } from 'react';
import { money } from '../../state/format';
import { SOURCE_COLOURS } from '../common';
import type { IncomeRow } from './data';
import { SOURCE_NAMES, SOURCES } from './data';
import { gross } from './IncomeChart';

/** How long Play shows each year. */
export const PLAY_STEP_MS = 500;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Steps `value` one year every PLAY_STEP_MS while playing; stops at the last year. */
export function usePlay(first: number, last: number, value: number, onChange: (y: number) => void) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (value >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => onChange(value + 1), PLAY_STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, value, last, onChange]);
  const toggle = () => {
    if (!playing && value >= last) onChange(first);
    setPlaying(!playing);
  };
  return { playing, toggle };
}

export interface YearBarProps {
  rows: IncomeRow[];
  year: number;
  onChange(year: number): void;
  /** The chart's top, so the bar shares its scale. */
  max?: number | undefined;
}

export function YearBar({ rows, year, onChange, max }: YearBarProps) {
  const [reduced] = useState(prefersReducedMotion);
  const first = rows[0]?.year ?? year;
  const last = rows.at(-1)?.year ?? year;
  const { playing, toggle } = usePlay(first, last, year, onChange);
  const row = rows.find((r) => r.year === year);
  if (!row) return null;
  const total = gross(row) + row.sales;
  const chartTop = Math.max(max ?? 0, ...rows.map(gross), ...rows.map((r) => r.spendNeed), 1);
  // A sale can reach past the chart's scale; the bar then stretches for that year.
  const top = Math.max(chartTop, total);
  const pct = (v: number) => `${((v / top) * 100).toFixed(2)}%`;
  const shown = SOURCES.filter((s) => row[s] > 0);
  return (
    <div className="year-bar" data-reduced={reduced || undefined}>
      <p className="year-bar-year">
        <b>{year}</b>
      </p>
      <div
        className="year-bar-track"
        role="img"
        aria-label={`${year}: ${money(total)} before tax against a spending need of ${money(row.spendNeed)}`}
      >
        <div className="year-bar-stack">
          {shown.map((s) => (
            <div
              key={s}
              className="year-bar-seg"
              title={`${SOURCE_NAMES[s]} ${money(row[s])}`}
              style={{ height: pct(row[s]), background: SOURCE_COLOURS[s] }}
            />
          ))}
        </div>
        <div className="year-bar-need" style={{ bottom: pct(row.spendNeed) }} />
      </div>
      <p className="note year-bar-total">{money(total)}</p>
      {top > chartTop && <p className="note">Taller scale this year, for the sale</p>}
      {!reduced && (
        <button type="button" className="btn" aria-pressed={playing} onClick={toggle}>
          {playing ? 'Pause' : 'Play'}
        </button>
      )}
    </div>
  );
}
