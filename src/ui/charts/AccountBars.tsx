// The chosen year's drawdown, one bar per account type (A16): each bar is the
// balance on January 1, its top hatched for what was drawn that year, with a
// line where the balance ended after growth and deposits. One scale for every
// year, so Play shows the accounts shrinking, held for the visit so a lower
// amount shows as a shorter bar. Under the system's reduced-motion
// setting there is no Play and the bars do not animate.
import { useEffect, useState } from 'react';
import { money } from '../../state/format';
import { BALANCE_COLOURS } from './charts';
import type { BalanceGroup, DrawdownRow } from './data';
import { BALANCE_GROUPS } from './data';

/** How long Play shows each year. */
export const PLAY_STEP_MS = 500;
const THOUSAND = 1000;
/** A draw that rounds to $0k gets no label. */
const HALF_K = 500;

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

const kfmt = (v: number) => `$${Math.round(v / THOUSAND).toLocaleString('en-CA')}k`;
const MILLION = 1_000_000;
/** An axis label: $250k, $1.5M. */
const axisFmt = (v: number) =>
  v >= MILLION
    ? `$${(v / MILLION).toLocaleString('en-CA', { maximumFractionDigits: 2 })}M`
    : kfmt(v);
/** About this many gridlines above $0. */
const TICKS = 4;
const NICE = [1, 2, 2.5, 5, 10];

/** Round steps from $0 to the top of the scale (the gridlines). */
export function axisTicks(top: number): number[] {
  if (top <= 0) return [];
  const raw = top / TICKS;
  const p = 10 ** Math.floor(Math.log10(raw));
  // The round step closest to a quarter of the scale.
  const step = NICE.map((n) => n * p).reduce((b, v) =>
    Math.abs(v - raw) < Math.abs(b - raw) ? v : b,
  );
  const out: number[] = [];
  for (let v = step; v <= top + 1e-9; v += step) out.push(v);
  return out;
}

/** The groups with money in some year; an empty one gets no bar. */
export const drawdownGroups = (rows: DrawdownRow[]) =>
  BALANCE_GROUPS.filter((g) =>
    rows.some((r) => r.groups[g.id].start > 0 || r.groups[g.id].end > 0),
  );

/** The highest balance of any account type in any year: what one scale for every year needs. */
export function accountsFit(rows: DrawdownRow[]): number {
  const groups = drawdownGroups(rows);
  return Math.max(
    0,
    ...rows.flatMap((r) => groups.map((g) => Math.max(r.groups[g.id].start, r.groups[g.id].end))),
  );
}

export interface AccountBarsProps {
  rows: DrawdownRow[];
  year: number;
  onChange(year: number): void;
  /** The top of the scale when it is held higher than these rows need (heldScale). */
  max?: number | undefined;
}

export function AccountBars({ rows, year, onChange, max }: AccountBarsProps) {
  const [reduced] = useState(prefersReducedMotion);
  const first = rows[0]?.year ?? year;
  const last = rows.at(-1)?.year ?? year;
  const { playing, toggle } = usePlay(first, last, year, onChange);
  const row = rows.find((r) => r.year === year);
  const groups = drawdownGroups(rows);
  if (!row || groups.length === 0) return null;
  const top = Math.max(1, max ?? 0, accountsFit(rows));
  const pct = (v: number) => `${((Math.max(0, v) / top) * 100).toFixed(2)}%`;
  const drawnTotal = groups.reduce((t, g) => t + row.groups[g.id].drawn, 0);
  return (
    <div className="account-bars" data-reduced={reduced || undefined}>
      <div className="account-bars-head">
        <p>
          <b>{year}</b> · drawn from savings this year <b>{money(drawnTotal)}</b>
        </p>
        {!reduced && (
          <button type="button" className="btn" aria-pressed={playing} onClick={toggle}>
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
      </div>
      <div className="account-bars-row">
        <div className="account-bars-grid" aria-hidden="true">
          {[0, ...axisTicks(top)].map((v) => (
            <div key={v} className="account-bars-gridline" style={{ bottom: pct(v) }}>
              <span>{v === 0 ? '$0' : axisFmt(v)}</span>
            </div>
          ))}
        </div>
        {groups.map((g) => (
          <Bar key={g.id} id={g.id} name={g.name} d={row.groups[g.id]} pct={pct} year={year} />
        ))}
      </div>
      <div className="legend">
        <span>
          <span className="swatch account-bars-drawn" />
          Drawn this year
        </span>
        <span>
          <span className="swatch account-bars-endkey" />
          End of year, after growth and deposits
        </span>
      </div>
    </div>
  );
}

function Bar({
  id,
  name,
  d,
  pct,
  year,
}: {
  id: BalanceGroup;
  name: string;
  d: { start: number; drawn: number; end: number };
  pct: (v: number) => string;
  year: number;
}) {
  const drawn = Math.min(d.drawn, d.start);
  const left = d.start - drawn;
  return (
    <div className="account-bar" data-group={id}>
      <div
        className="account-bar-track"
        role="img"
        aria-label={`${name} in ${year}: ${money(d.start)} on January 1, ${money(drawn)} drawn, ${money(d.end)} at the end of the year`}
      >
        <div
          className="account-bar-left"
          style={{ height: pct(left), background: BALANCE_COLOURS[id] }}
        />
        {drawn >= HALF_K && (
          <div className="account-bar-drawn" style={{ bottom: pct(left), height: pct(drawn) }}>
            <span className="account-bar-draw-label">−{kfmt(drawn)}</span>
          </div>
        )}
        {d.end > 0 && <div className="account-bar-end" style={{ bottom: pct(d.end) }} />}
        <span className="note account-bar-start" style={{ bottom: pct(Math.max(d.start, d.end)) }}>
          Start {kfmt(d.start)}
        </span>
      </div>
      <p className="account-bar-name">{name}</p>
      <p className="note">End {kfmt(d.end)}</p>
      {drawn >= HALF_K && <p className="note account-bar-drawn-note">−{kfmt(drawn)} drawn</p>}
    </div>
  );
}
