// Estate (design: Screens, Estate tab; UX20): the survivor's spending and the
// legacy goal, with what the plan leaves. How tax, benefits and probate work at
// a death is on the "How this works" page; property is on the Assets tab and in
// the Estate chart on Results.
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import { estateMoney } from '../charts/charts';
import { useStatus } from '../hooks';
import { useOpenHow } from '../howItWorks/context';
import { CurrencyInput } from '../inputs/CurrencyInput';
import { PercentInput } from '../inputs/PercentInput';

/** "The plan has Alex dying first, at 94 in 2059.", or undefined while ages are missing. */
function useFirstDeath(): string | undefined {
  const spouses = usePlan((s) => s.inputs.spouses);
  const names = [useSpouseName(0), useSpouseName(1)];
  const years = spouses.map((s) =>
    s.birthYear !== null && s.lifeExpectancyTarget !== null
      ? s.birthYear + s.lifeExpectancyTarget
      : undefined,
  );
  if (years[0] === undefined || years[1] === undefined) return undefined;
  const i = years[1] < years[0] ? 1 : 0;
  return `The plan has ${names[i]} dying first, at ${spouses[i]!.lifeExpectancyTarget} in ${years[i]}.`;
}

/** What the plan leaves now, with the way to the Estate chart. */
function PlanLeaves() {
  const legacy = usePlan((s) => s.result?.goals.legacy.afterTaxLegacyToday);
  const setView = usePlan((s) => s.setView);
  const status = useStatus();
  if (legacy === undefined || status === 'incomplete' || status === 'error') return null;
  return (
    <p>
      The plan leaves <b>{estateMoney(legacy)}</b>.{' '}
      <button
        type="button"
        className="link"
        onClick={() => setView('results', 'results.estateChart')}
      >
        See how it adds up
      </button>
    </p>
  );
}

export function EstateTab() {
  const first = useFirstDeath();
  const openHow = useOpenHow();
  // One person has no first death and no survivor (Stage S).
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  return (
    <div className="content">
      {!single && (
        <section className="card">
          <div>
            <h2 className="card-title">When one of you dies</h2>
            {first && <p className="card-sub">{first}</p>}
          </div>
          <div style={{ maxWidth: 360 }}>
            <PercentInput
              path="estate.survivorPct"
              label="Survivor’s spending, as a share of the couple’s"
              stored="percent"
              info="Default 70%: a single person needs about 71% of a couple’s spending for the same standard of living."
            />
          </div>
        </section>
      )}

      <section className="card">
        <div>
          <h2 className="card-title">What you leave behind</h2>
          <p className="card-sub">After all taxes and probate, in today’s dollars.</p>
        </div>
        <div style={{ maxWidth: 360 }}>
          <CurrencyInput
            path="estate.legacyGoalToday"
            label="Legacy goal"
            term="after-tax legacy"
            hint="Leave at 0 if you have no target."
          />
        </div>
        <PlanLeaves />
      </section>
      <p>
        <button type="button" className="link" onClick={() => openHow('at_death')}>
          How tax, benefits and probate work at a death ›
        </button>
      </p>
    </div>
  );
}
