// What if on the Results tab (design: Results tab, WI1 to WI11): the plan as
// entered and three stress tests, each combining two stresses and run once at
// fixed returns. Goal 3 is met when every test passes: spending covered every
// year and the legacy goal met (WI7). Each test's detail, a table and total
// savings by year, is its own tab of the Charts card (WI8, WI11).
import { LINKS } from '../content/howItWorks';
import { WhyLink } from '../howItWorks/WhyLink';
import { earlyDeath } from '../../engine/stressTests/stressTests';
import type { StressTestId, StressTestOutcome } from '../../engine/types';
import { money, moneyShort } from '../../state/format';
import { usePlan } from '../../state/react';
import { ChartTable } from '../charts/ChartTable';
import {
  STRESS_TEST_COLOURS,
  stressTestRows,
  StressTestChart,
  useStressTestCombos,
  useStressTestNames,
  useStressSizes,
} from '../charts/StressTestChart';
import { PhoneFold } from '../phone';
import { useSpouseName } from '../common';

/** Why a stress test fails, or an empty list when it passes (WI7). */
export function whatIfFailures(o: StressTestOutcome, goalToday: number): string[] {
  const out: string[] = [];
  if (!o.covered) out.push(`short from ${o.firstShortfallYear ?? '—'}`);
  if (goalToday > 0 && o.legacyToday < goalToday) {
    out.push(`legacy ${moneyShort(goalToday - o.legacyToday)} below goal`);
  }
  return out;
}

export type TestId = Exclude<StressTestId, 'plan'>;

/** What each stress test checks (WI11). */
export const TEST_PURPOSE: Record<TestId, string> = {
  stagflation: 'Does your buying power survive a sluggish, expensive economy?',
  bad_timing:
    'Can your savings recover from a crash just as you retire and still last a longer life?',
  lifestyle_creep: 'Is your budget too tight for a long, active retirement?',
  early_death: 'Does the plan hold for the survivor after an early death?',
};

/** Who dies early in the Early death test, by name, or undefined when it doesn't run (EV12). */
export function useEarlyDeath(): { name: string; age: number } | undefined {
  const inputs = usePlan((s) => s.inputs);
  const size = useStressSizes();
  const names = [useSpouseName(0), useSpouseName(1)];
  const e = earlyDeath(inputs, size.earlyDeathAge);
  return e && 'run' in e ? { name: names[e.run]!, age: size.earlyDeathAge } : undefined;
}

/** The stress tests, without the plan as entered. */
/** The stress tests, without the plan itself. */
export const stressTestsOnly = (all: StressTestOutcome[]) => all.filter((o) => o.id !== 'plan');

/** A difference from the plan, signed, or "—" for the plan itself. */
function versus(o: StressTestOutcome, plan: StressTestOutcome): string {
  if (o.id === 'plan') return '—';
  const d = o.legacyToday - plan.legacyToday;
  return Math.abs(d) < 0.5 ? '$0' : `${d > 0 ? '+' : '−'}${money(Math.abs(d))}`;
}

function Swatch({ o }: { o: StressTestOutcome }) {
  return <span className="swatch" style={{ background: STRESS_TEST_COLOURS[o.id] }} />;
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
export function WhatIfGoal({
  goalToday,
  onShow,
}: {
  goalToday: number;
  onShow: (test: TestId) => void;
}) {
  const stressTests = usePlan((s) => s.stressTests);
  const names = useStressTestNames();
  const runs = stressTests ? stressTestsOnly(stressTests) : undefined;
  const early = useEarlyDeath();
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
      {runs !== undefined && (
        <p className="goal-stat num">
          {runs.length - failed.length} of {runs.length} passed
        </p>
      )}
      {stressTests === undefined ? (
        <p className="note">Working out the what-ifs…</p>
      ) : stressTests === null ? (
        <p className="note">The what-ifs could not be worked out for this plan.</p>
      ) : (
        <>
          <p>
            <b>
              {runs!.length - failed.length} of {runs!.length}.
            </b>{' '}
            {met
              ? 'Under these assumptions, spending and the legacy goal hold in every test.'
              : `Under these assumptions, ${failed.length} fall short.`}
          </p>
          <ul className="what-if-list" aria-label="Stress tests">
            {runs!.map((o) => {
              const why = whatIfFailures(o, goalToday);
              return (
                <li key={o.id}>
                  <Mark pass={why.length === 0} />
                  <span>
                    {o.id === 'early_death' && early
                      ? `Early death: ${early.name} dies at ${early.age}`
                      : names[o.id]}
                  </span>
                  {why.length > 0 && <span className="what-if-why">{why.join(', ')}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="note">
        <button
          type="button"
          className="link"
          onClick={() => onShow((failed[0]?.id ?? 'stagflation') as TestId)}
        >
          Details
        </button>{' '}
        <WhyLink to={LINKS.goals.stress} />
      </p>
    </article>
  );
}

function StressTestTable({
  outcomes,
  goalToday,
}: {
  outcomes: StressTestOutcome[];
  goalToday: number;
}) {
  const plan = outcomes.find((o) => o.id === 'plan')!;
  const names = useStressTestNames();
  return (
    <div className="scroll-x">
      <table className="what-if-table" aria-label="Each stress test’s outcome, today’s dollars">
        <thead>
          <tr>
            <th scope="col">Stress test</th>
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

/** One stress test's tab of the Charts card (WI8, WI11): the table, then savings by year. */
export function WhatIfPanel({
  test,
  table,
  goalToday,
}: {
  test: TestId;
  table: boolean;
  goalToday: number;
}) {
  const stressTests = usePlan((s) => s.stressTests);
  const names = useStressTestNames();
  const combos = useStressTestCombos();
  const size = useStressSizes();
  const early = useEarlyDeath();
  const pct = (x: number) => `${Number((x * 100).toFixed(2))}%`;
  if (stressTests === undefined) return <p className="note">Working out the stress tests…</p>;
  if (stressTests === null) {
    return <p className="note">The stress tests could not be worked out for this plan.</p>;
  }
  const runs = stressTests.filter((o) => o.id === 'plan' || o.id === test);
  const run = runs.find((o) => o.id === test);
  if (!run) return null;
  const why = whatIfFailures(run, goalToday);
  const question =
    test === 'early_death' && early
      ? `What if ${early.name} dies at ${early.age}?`
      : TEST_PURPOSE[test];
  const longer = (
    <li>
      <strong>{size.extraYears} years longer:</strong> the last of you to die lives{' '}
      {size.extraYears} more years past that life expectancy target; a first death stays where it
      is.
    </li>
  );
  return (
    <>
      <p className="what-if-intro">
        <Mark pass={why.length === 0} /> <strong>{combos[test]}.</strong> {question}{' '}
        {why.length === 0 ? 'Passes.' : `Fails: ${why.join(', ')}.`}{' '}
        <WhyLink to={LINKS.tests[test]} />
      </p>
      <StressTestTable outcomes={runs} goalToday={goalToday} />
      <h3 className="range-sub">Total savings, today’s dollars</h3>
      <div className="legend">
        {runs.map((o) => (
          <span key={o.id}>
            <Swatch o={o} />
            {names[o.id]}
          </span>
        ))}
      </div>
      {table ? (
        <ChartTable
          caption={`Total savings by year, today’s dollars, for your plan and ${names[test]}`}
          rows={stressTestRows(runs)}
          columns={[
            { label: 'Year', value: (r) => r.year },
            ...runs.map((o) => ({
              label: names[o.id],
              value: (r: ReturnType<typeof stressTestRows>[number]) =>
                r[o.id] === undefined ? '—' : money(r[o.id]!),
            })),
          ]}
        />
      ) : (
        <StressTestChart outcomes={runs} />
      )}
      <PhoneFold summary="What this test changes">
        <ul className="note what-if-notes">
          {test === 'stagflation' && (
            <>
              <li>
                <strong>Returns {pct(size.lowerReturn)} lower:</strong> every asset class earns{' '}
                {pct(size.lowerReturn)} less, every year.
              </li>
              <li>
                <strong>Inflation {pct(size.inflation)}:</strong> prices rise {pct(size.inflation)}{' '}
                a year instead of the plan’s rate, with spending, benefits, tax brackets and indexed
                pensions rising with them. Its amounts are in today’s dollars at that rate.
              </li>
            </>
          )}
          {test === 'bad_timing' && (
            <>
              <li>
                <strong>{pct(size.marketFall)} fall at retirement:</strong> everything invested
                falls {pct(size.marketFall)} in the year the first of you retires (the first year,
                if you have both retired); after that, the usual returns. The home and pensions
                don’t fall.
              </li>
              {longer}
            </>
          )}
          {test === 'early_death' && early && (
            <li>
              <strong>Death at {early.age}:</strong> {early.name} dies at {early.age}, the insured
              on the largest life insurance policy still in force then; the policy pays out and the
              survivor carries on alone.
            </li>
          )}
          {test === 'lifestyle_creep' && (
            <>
              <li>
                <strong>Spending {pct(size.spendingIncrease)} higher:</strong> living costs in
                retirement are {pct(size.spendingIncrease)} higher; costs while working, care and
                asset costs stay.
              </li>
              {longer}
            </>
          )}
          <li>
            A test passes when spending is covered every year and its after-tax legacy meets your
            legacy goal. Change these sizes in Settings, under Stress test.
          </li>
        </ul>
      </PhoneFold>
    </>
  );
}
