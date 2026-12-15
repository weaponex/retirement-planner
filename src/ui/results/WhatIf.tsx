// What if on the Results tab (design: Results tab, WI1 to WI8): the plan as
// entered and five stress scenarios, each run once at fixed returns. Goal 3
// is met when every scenario passes: spending covered every year and the
// legacy goal met (WI7). The detail, a table and total savings by year, is
// the "What if" tab of the Charts card (WI8).
import type { ScenarioOutcome } from '../../engine/types';
import { money, moneyShort } from '../../state/format';
import { usePlan } from '../../state/react';
import { ChartTable } from '../charts/ChartTable';
import {
  SCENARIO_COLOURS,
  scenarioRows,
  ScenarioChart,
  useScenarioNames,
  useStressSizes,
} from '../charts/ScenarioChart';
import { PhoneFold } from '../phone';

/** Why a scenario fails, or an empty list when it passes (WI7). */
export function whatIfFailures(o: ScenarioOutcome, goalToday: number): string[] {
  const out: string[] = [];
  if (!o.covered) out.push(`short from ${o.firstShortfallYear ?? '—'}`);
  if (goalToday > 0 && o.legacyToday < goalToday) {
    out.push(`legacy ${moneyShort(goalToday - o.legacyToday)} below goal`);
  }
  return out;
}

/** The five scenarios, without the plan as entered. */
const scenariosOnly = (all: ScenarioOutcome[]) => all.filter((o) => o.id !== 'plan');

/** A difference from the plan, signed, or "—" for the plan itself. */
function versus(o: ScenarioOutcome, plan: ScenarioOutcome): string {
  if (o.id === 'plan') return '—';
  const d = o.legacyToday - plan.legacyToday;
  return Math.abs(d) < 0.5 ? '$0' : `${d > 0 ? '+' : '−'}${money(Math.abs(d))}`;
}

function Swatch({ o }: { o: ScenarioOutcome }) {
  return <span className="swatch" style={{ background: SCENARIO_COLOURS[o.id] }} />;
}

function Mark({ pass }: { pass: boolean }) {
  return (
    <span
      className={pass ? 'what-if-mark pass' : 'what-if-mark fail'}
      role="img"
      aria-label={pass ? 'passes' : 'fails'}
    >
      {pass ? '✓' : '✗'}
    </span>
  );
}

/** Goal 3 (WI7, WI10): pass the stress test, every what-if. */
export function WhatIfGoal({ goalToday, onShow }: { goalToday: number; onShow: () => void }) {
  const scenarios = usePlan((s) => s.scenarios);
  const names = useScenarioNames();
  const runs = scenarios ? scenariosOnly(scenarios) : undefined;
  const failed = runs?.filter((o) => whatIfFailures(o, goalToday).length > 0) ?? [];
  const met = runs !== undefined && failed.length === 0;
  const cls = runs === undefined ? 'goal-card neutral' : met ? 'goal-card' : 'goal-card missed';
  return (
    <article className={cls}>
      <div className="goal-top">
        <span className="goal-kicker">GOAL 3</span>
        {runs !== undefined && (
          <span className="goal-pill">
            <span aria-hidden="true">{met ? '✓' : '!'}</span>
            {met ? 'Met' : 'Missed'}
          </span>
        )}
      </div>
      <p className="goal-title">Pass the stress test</p>
      {scenarios === undefined ? (
        <p className="note">Working out the what-ifs…</p>
      ) : scenarios === null ? (
        <p className="note">The what-ifs could not be worked out for this plan.</p>
      ) : (
        <>
          <p>
            <b>
              {runs!.length - failed.length} of {runs!.length}.
            </b>{' '}
            {met
              ? 'This plan was able to cover your retirement spending and legacy goal under stress.'
              : 'This plan failed the stress test.'}
          </p>
          <ul className="what-if-list" aria-label="What-ifs">
            {runs!.map((o) => {
              const why = whatIfFailures(o, goalToday);
              return (
                <li key={o.id}>
                  <Mark pass={why.length === 0} />
                  <span>{names[o.id]}</span>
                  {why.length > 0 && <span className="what-if-why">{why.join(', ')}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="note">
        <button type="button" className="link" onClick={onShow}>
          Details
        </button>
      </p>
    </article>
  );
}

function ScenarioTable({
  outcomes,
  goalToday,
}: {
  outcomes: ScenarioOutcome[];
  goalToday: number;
}) {
  const plan = outcomes.find((o) => o.id === 'plan')!;
  const names = useScenarioNames();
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
                <Swatch o={o} /> {names[o.id]}
                {o.id !== 'plan' && (
                  <>
                    {' '}
                    <Mark pass={whatIfFailures(o, goalToday).length === 0} />
                  </>
                )}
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

/** The "What if" tab of the Charts card (WI8): the table, then savings by year. */
export function WhatIfPanel({ table, goalToday }: { table: boolean; goalToday: number }) {
  const scenarios = usePlan((s) => s.scenarios);
  const names = useScenarioNames();
  const size = useStressSizes();
  const pct = (x: number) => `${Number((x * 100).toFixed(2))}%`;
  if (scenarios === undefined) return <p className="note">Working out the what-ifs…</p>;
  if (scenarios === null) {
    return <p className="note">The what-ifs could not be worked out for this plan.</p>;
  }
  return (
    <>
      <ScenarioTable outcomes={scenarios} goalToday={goalToday} />
      <h3 className="range-sub">Total savings, today’s dollars</h3>
      <div className="legend">
        {scenarios.map((o) => (
          <span key={o.id}>
            <Swatch o={o} />
            {names[o.id]}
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
              label: names[o.id],
              value: (r: ReturnType<typeof scenarioRows>[number]) =>
                r[o.id] === undefined ? '—' : money(r[o.id]!),
            })),
          ]}
        />
      ) : (
        <ScenarioChart outcomes={scenarios} />
      )}
      <PhoneFold summary="What each scenario changes">
        <ul className="note what-if-notes">
          <li>
            <strong>{names.lower_return}:</strong> every asset class earns {pct(size.lowerReturn)}{' '}
            less, every year.
          </li>
          <li>
            <strong>{names.market_decline}:</strong> everything invested falls{' '}
            {pct(size.marketFall)} in the year the first of you retires (the first year, if you have
            both retired); after that, the usual returns. The home and pensions don’t fall.
          </li>
          <li>
            <strong>{names.inflation}:</strong> prices rise {pct(size.inflation)} a year instead of
            the plan’s rate, with spending, benefits, tax brackets and indexed pensions rising with
            them; returns stay as they are. Its amounts are in today’s dollars at that rate.
          </li>
          <li>
            <strong>{names.longevity}:</strong> each of you lives {size.extraYears} more years past
            your life expectancy target.
          </li>
          <li>
            <strong>{names.spending}:</strong> living costs in retirement are{' '}
            {pct(size.spendingIncrease)} higher; costs while working, care and asset costs stay.
          </li>
          <li>
            A what-if passes when spending is covered every year and its after-tax legacy meets your
            legacy goal. Change these sizes in Settings, under Stress test.
          </li>
        </ul>
      </PhoneFold>
    </>
  );
}
