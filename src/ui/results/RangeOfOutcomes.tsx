// The range of outcomes on the Results tab (Stage R; design: Results tab, R7):
// the chance spending is covered to the end over the random runs, savings by
// year at low, middle and high outcomes, the legacy at three levels and the
// typical first short year.
import { useState } from 'react';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { ChartTable } from '../charts/ChartTable';
import { RANGE_COLOURS, RangeChart } from '../charts/RangeChart';
import { PhoneFold } from '../phone';

const PER = 100;

export function RangeOfOutcomes() {
  const range = usePlan((s) => s.range);
  const [table, setTable] = useState(false);
  return (
    <section className="card range" aria-label="Range of outcomes">
      <h2 className="card-title">Range of outcomes</h2>
      {range === undefined ? (
        <p className="note">Working out the range…</p>
      ) : range === null ? (
        <p className="note">The range of outcomes could not be worked out for this plan.</p>
      ) : (
        <>
          <p className="range-headline">
            Spending covered to the end in <strong>{Math.round(range.successPct)}</strong> of {PER}{' '}
            runs
          </p>
          <div className="range-legacy">
            <span>After-tax legacy:</span>
            <span>low {money(range.legacy.p10)}</span>
            <span>middle {money(range.legacy.p50)}</span>
            <span>high {money(range.legacy.p90)}</span>
          </div>
          {range.typicalShortfallYear !== undefined && (
            <p className="note">
              In the runs that fall short, the typical first short year is{' '}
              {range.typicalShortfallYear}.
            </p>
          )}
          <h3 className="range-sub">Total savings, today’s dollars</h3>
          <div className="legend">
            <span>
              <span className="swatch" style={{ background: RANGE_COLOURS.outer }} />
              10th to 90th percentile
            </span>
            <span>
              <span className="swatch" style={{ background: RANGE_COLOURS.inner }} />
              25th to 75th percentile
            </span>
            <span>
              <span className="swatch" style={{ background: RANGE_COLOURS.median }} />
              Median
            </span>
          </div>
          {table ? (
            <ChartTable
              caption="Total savings by year, today’s dollars, across the runs"
              rows={range.savingsByYear}
              columns={[
                { label: 'Year', value: (r) => r.year },
                { label: 'Runs', value: (r) => r.runs },
                { label: '10th', value: (r) => money(r.p10) },
                { label: '25th', value: (r) => money(r.p25) },
                { label: 'Median', value: (r) => money(r.p50) },
                { label: '75th', value: (r) => money(r.p75) },
                { label: '90th', value: (r) => money(r.p90) },
              ]}
            />
          ) : (
            <RangeChart range={range} />
          )}
          <label className="check">
            <input type="checkbox" checked={table} onChange={(e) => setTable(e.target.checked)} />
            View as table
          </label>
          <PhoneFold summary="How the runs are drawn">
            <p className="note">
              {range.runs} runs. Each run draws a return for each asset class every year, centred on
              the plan’s returns, and a death age for each person from Canadian pensioner mortality
              (CPM2014). Inflation, tax rules and spending stay as entered. The plan above uses the
              death ages you entered and the same return every year. Fewer runs remain in the late
              years, as people die at different ages.
            </p>
          </PhoneFold>
        </>
      )}
    </section>
  );
}
