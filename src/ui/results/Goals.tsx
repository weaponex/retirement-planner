// The three goal cards (design file 47; mockup Results; Goal 3, WI7). The
// summary row that sat under them was removed on 2026-12-15 (RA8).
import type { Result } from '../../engine/types';
import { money, moneyShort } from '../../state/format';
import { fieldLabel } from '../../state/labels';
import { estateMoney } from '../charts/charts';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import { DollarsChoice, type Dollars } from './DollarsChoice';
import { LINKS } from '../content/howItWorks';
import { WhyLink } from '../howItWorks/WhyLink';
import { InfoNote } from '../inputs/Field';
import { stressTestsOnly, type TestId, WhatIfGoal, whatIfFailures } from './WhatIf';
import { leftOutProperty } from './leftOut';

const THOUSAND = 1000;
/** A goal mark this close to the left has its label start at the mark, with no $0. */
const NEAR_LEFT = 0.25;

function GoalPill({ met }: { met: boolean }) {
  return (
    <span className="goal-pill">
      <span aria-hidden="true">{met ? '✓' : '!'}</span>
      {met ? 'Met' : 'Missed'}
    </span>
  );
}

/** Who lives longest, and to what age and year, for the sentences. */
function useLastSurvivor(result: Result): { name: string; age: number; year: number } {
  const spouses = usePlan((s) => s.inputs.spouses);
  const names = [useSpouseName(0), useSpouseName(1)];
  const year = result.plan.rows.at(-1)?.year ?? 0;
  const deathYears = spouses.map((s) => (s.birthYear ?? 0) + (s.lifeExpectancyTarget ?? 0));
  // One person (Stage S) is the only one.
  const i = spouses.length === 2 && deathYears[1]! >= deathYears[0]! ? 1 : 0;
  return { name: names[i]!, age: year - (spouses[i]!.birthYear ?? 0), year };
}

export function SpendingGoal({ result }: { result: Result }) {
  const setView = usePlan((s) => s.setView);
  const g = result.goals.spending;
  const last = useLastSurvivor(result);
  const years = Array.from({ length: g.yearsTotal }, (_, i) => last.year - g.yearsTotal + 1 + i);
  const short = new Set(g.shortYears);
  const inputs = usePlan((s) => s.inputs);
  // The future plans behind the short years (Stage EV, PU1): left out, or interest the HELOC lent.
  const eventCauses = [
    ...new Set(
      result.plan.rows
        .filter((r) => short.has(r.year))
        .flatMap((r) => [
          ...r.events.leftOutAssetIds.map((id) => leftOutProperty(id, r.year, inputs)),
          ...r.events.leftOutIds.map((id) => fieldLabel(`futureEvents.${id}`, inputs)),
          ...(r.events.interestBorrowedNom > 0.5
            ? ['borrowing to pay interest on future plans']
            : []),
        ]),
    ),
  ];
  return (
    <article className={g.met ? 'goal-card' : 'goal-card missed'}>
      <div className="goal-top">
        <span className="goal-kicker">GOAL 1</span>
        <GoalPill met={g.met} />
      </div>
      <p className="goal-title">Spending covered every year</p>
      <p className="goal-stat num">
        {g.yearsCovered} of {g.yearsTotal} years
      </p>
      <p>
        {g.met ? (
          <>Every year to {last.year}</>
        ) : (
          <>
            Short from <b>{g.firstShortfallYear}</b>, <b>{money(g.totalShortfallToday)}</b> in total
          </>
        )}
      </p>
      {eventCauses.length > 0 && (
        <p className="note">
          Under these assumptions, short years come from: {eventCauses.join(', ')}.
        </p>
      )}
      <div
        className="year-strip"
        role="img"
        aria-label={`${g.yearsCovered} of ${g.yearsTotal} years covered`}
      >
        {years.map((y) => (
          <span key={y} className={short.has(y) ? 'short' : undefined} title={String(y)} />
        ))}
      </div>
      <div className="strip-ends">
        <span>{years[0]}</span>
        <span>{years.at(-1)}</span>
      </div>
      <p className="note">
        <InfoNote about="this goal" text="Assumptions">
          Assuming deaths at the target ages and the same return every year. Real markets go up and
          down, and many sequences of returns would leave you with less than this.
        </InfoNote>{' '}
        <button type="button" className="link" onClick={() => setView('spending')}>
          Change spending
        </button>{' '}
        <WhyLink to={LINKS.goals.spending} />
      </p>
    </article>
  );
}

export function LegacyGoal({
  result,
  dollars = 'today',
  setDollars,
}: {
  result: Result;
  dollars?: Dollars | undefined;
  setDollars?: ((d: Dollars) => void) | undefined;
}) {
  const setView = usePlan((s) => s.setView);
  // Today's dollars or the second death year's (RA11): the ratio is the same.
  const k = dollars === 'future' ? result.estate.toFuture : 1;
  const today = result.goals.legacy;
  const g = {
    ...today,
    afterTaxLegacyToday: today.afterTaxLegacyToday * k,
    goalToday: today.goalToday * k,
    differenceToday: today.differenceToday * k,
  };
  const noGoal = g.status === 'no_goal';
  const max = Math.max(g.afterTaxLegacyToday, g.goalToday, 1);
  const goalAt = g.goalToday / max;
  const at = (v: number) => `${(Math.max(0, v) / max) * 100}%`;
  return (
    <article
      className={
        noGoal ? 'goal-card neutral' : g.status === 'met' ? 'goal-card' : 'goal-card missed'
      }
    >
      <div className="goal-top">
        <span className="goal-kicker">GOAL 2</span>
        {!noGoal && <GoalPill met={g.status === 'met'} />}
      </div>
      <p className="goal-title">
        {noGoal ? 'What you leave behind' : `Leave ${money(g.goalToday)} after tax`}
      </p>
      <p className="goal-stat num">{estateMoney(g.afterTaxLegacyToday)}</p>
      <p>{noGoal ? 'No legacy goal set' : `Goal ${money(g.goalToday)}`}</p>
      {setDollars && (
        <DollarsChoice
          legend="Show the legacy in"
          year={result.estate.year}
          value={dollars}
          onChange={setDollars}
        />
      )}
      <div
        className="legacy-bar"
        role="img"
        aria-label={`Projected ${money(g.afterTaxLegacyToday)}${noGoal ? '' : ` against a goal of ${money(g.goalToday)}`}`}
      >
        <span className="fill" style={{ width: at(g.afterTaxLegacyToday) }} />
        {!noGoal && <span className="goal-mark" style={{ left: at(g.goalToday) }} />}
      </div>
      <div className="legacy-labels">
        {/* A goal near the left starts at its mark and takes the $0 label's place. */}
        {(noGoal || goalAt >= NEAR_LEFT) && <span style={{ left: 0 }}>$0</span>}
        {!noGoal && goalAt < 0.85 && (
          <span
            style={{
              left: at(g.goalToday),
              transform: goalAt < NEAR_LEFT ? undefined : 'translateX(-50%)',
              fontWeight: 600,
              color: 'var(--ink)',
            }}
          >
            Goal {moneyShort(g.goalToday)}
          </span>
        )}
        <span
          style={{ right: 0 }}
        >{`$${Math.round(g.afterTaxLegacyToday / THOUSAND).toLocaleString('en-CA')}k`}</span>
      </div>
      <p className="note">
        {dollars === 'today'
          ? 'After final-return tax and probate.'
          : `In ${result.estate.year} dollars, after final-return tax and probate.`}{' '}
        <button type="button" className="link" onClick={() => setView('estate')}>
          Change goal
        </button>{' '}
        <WhyLink to={LINKS.goals.legacy} />
      </p>
    </article>
  );
}

/**
 * The one-line verdict above the goal tiles (UX14), worded conditionally: the
 * plan holds up when every goal worked out so far is met.
 */
export function Verdict({ result }: { result: Result }) {
  const stressTests = usePlan((s) => s.stressTests);
  const goalToday = result.goals.legacy.goalToday;
  const runs = stressTests ? stressTestsOnly(stressTests) : undefined;
  const missed = [
    !result.goals.spending.met,
    result.goals.legacy.status === 'missed',
    runs !== undefined && runs.some((o) => whatIfFailures(o, goalToday).length > 0),
  ].filter(Boolean).length;
  return (
    <h1 className={missed === 0 ? 'verdict' : 'verdict missed'}>
      {missed === 0
        ? 'Under these assumptions, the plan holds up'
        : `Under these assumptions, the plan falls short on ${missed} of 3 goals`}
    </h1>
  );
}

export function Goals({
  result,
  onShowWhatIf,
  dollars,
  setDollars,
}: {
  result: Result;
  onShowWhatIf: (test: TestId) => void;
  dollars?: Dollars | undefined;
  setDollars?: ((d: Dollars) => void) | undefined;
}) {
  return (
    <section
      aria-labelledby="goals-h"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <h2 id="goals-h" className="card-title">
        Your goals
      </h2>
      <div className="goal-cards">
        <SpendingGoal result={result} />
        <LegacyGoal result={result} dollars={dollars} setDollars={setDollars} />
        <WhatIfGoal goalToday={result.goals.legacy.goalToday} onShow={onShowWhatIf} />
      </div>
    </section>
  );
}
