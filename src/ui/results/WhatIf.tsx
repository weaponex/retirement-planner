// What if on the Results tab (design: Results tab, WI1 to WI6): the plan as
// entered and five stress scenarios, each run once at fixed returns. A table
// says whether spending is covered, the first short year, the total shortfall
// and the after-tax legacy; a chart shows total savings by year.
import { useState } from 'react';
import type { ScenarioOutcome } from '../../engine/types';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { ChartTable } from '../charts/ChartTable';
import {
  SCENARIO_COLOURS,
  SCENARIO_NAMES,
  scenarioRows,
  ScenarioChart,
} from '../charts/ScenarioChart';
import { PhoneFold } from '../phone';

/** A difference from the plan, signed, or "—" for the plan itself. */
function versus(o: ScenarioOutcome, plan: ScenarioOutcome): string {
  if (o.id === 'plan') return '—';
  const d = o.legacyToday - plan.legacyToday;
  return Math.abs(d) < 0.5 ? '$0' : `${d > 0 ? '+' : '−'}${money(Math.abs(d))}`;
}

function Swatch({ o }: { o: ScenarioOutcome }) {
  return <span className="swatch" style={{ background: SCENARIO_COLOURS[o.id] }} />;
}

function ScenarioTable({ outcomes }: { outcomes: ScenarioOutcome[] }) {
  const plan = outcomes.find((o) => o.id === 'plan')!;
  return (
    <div className="scroll-x">
      <table
        className="what-if-table"
        aria-label="What if: each scenario’s outcome, today’s dollars"
      >
        <thead>
          <tr>
            <th scope="col">Scenario</th>
            <th scope="col">Spending covered</th>
            <th scope="col" className="num what-if-extra">
              Total shortfall
            </th>
            <th scope="col" className="num">
              After-tax legacy
            </th>
            <th scope="col" className="num what-if-extra">
              Against your plan
            </th>
          </tr>
        </thead>
        <tbody>
          {outcomes.map((o) => (
            <tr key={o.id} className={o.id === 'plan' ? 'what-if-plan' : undefined}>
              <th scope="row">
                <Swatch o={o} /> {SCENARIO_NAMES[o.id]}
              </th>
              <td className={o.covered ? 'what-if-covered' : 'what-if-short'}>
                {o.covered ? 'Every year' : `Short from ${o.firstShortfallYear ?? '—'}`}
              </td>
              <td className="num what-if-extra">
                {o.covered ? '—' : money(o.totalShortfallToday)}
              </td>
              <td className="num">{money(o.legacyToday)}</td>
              <td className="num what-if-extra">{versus(o, plan)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WhatIf() {
  const scenarios = usePlan((s) => s.scenarios);
  const [table, setTable] = useState(false);
  return (
    <section className="card what-if" aria-label="What if">
      <h2 className="card-title">What if</h2>
      {scenarios === undefined ? (
        <p className="note">Working out the scenarios…</p>
      ) : scenarios === null ? (
        <p className="note">The scenarios could not be worked out for this plan.</p>
      ) : (
        <>
          <p className="note">
            Your plan run again with one thing changed at a time. Amounts in today’s dollars.
          </p>
          <ScenarioTable outcomes={scenarios} />
          <h3 className="range-sub">Total savings, today’s dollars</h3>
          <div className="legend">
            {scenarios.map((o) => (
              <span key={o.id}>
                <Swatch o={o} />
                {SCENARIO_NAMES[o.id]}
              </span>
            ))}
          </div>
          {table ? (
            <ChartTable
              caption="Total savings by year, today’s dollars, for each scenario"
              rows={scenarioRows(scenarios)}
              columns={[
                { label: 'Year', value: (r) => r.year },
                ...scenarios.map((o) => ({
                  label: SCENARIO_NAMES[o.id],
                  value: (r: ReturnType<typeof scenarioRows>[number]) =>
                    r[o.id] === undefined ? '—' : money(r[o.id]!),
                })),
              ]}
            />
          ) : (
            <ScenarioChart outcomes={scenarios} />
          )}
          <label className="check">
            <input type="checkbox" checked={table} onChange={(e) => setTable(e.target.checked)} />
            View as table
          </label>
          <PhoneFold summary="What each scenario changes">
            <ul className="note what-if-notes">
              <li>
                <strong>Returns 1% lower:</strong> every asset class earns 1 point less, every year.
              </li>
              <li>
                <strong>20% fall at retirement:</strong> everything invested falls 20% in the year
                the first of you retires (the first year, if you have both retired); after that, the
                usual returns. The home and pensions don’t fall.
              </li>
              <li>
                <strong>Inflation 3.5%:</strong> prices rise 3.5% a year instead of the plan’s rate,
                with spending, benefits, tax brackets and indexed pensions rising with them; returns
                stay as they are. Its amounts are in today’s dollars at 3.5%.
              </li>
              <li>
                <strong>5 years longer:</strong> each of you lives 5 years past your life expectancy
                target.
              </li>
              <li>
                <strong>Spending 15% higher:</strong> living costs in retirement are 15% higher;
                costs while working, care and asset costs stay.
              </li>
            </ul>
          </PhoneFold>
        </>
      )}
    </section>
  );
}
