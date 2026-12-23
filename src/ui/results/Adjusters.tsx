// "Try a change" on the Results tab (design: Results tab, RA1–RA4, RA9):
// sliders for the retirement age, the retirement living costs and the legacy
// goal. Moving a slider changes nothing yet; "Update" applies every moved
// slider to the plan at once (one recalculation), the same inputs the other
// tabs show, and "Cancel" puts the sliders back.
import { useState } from 'react';
import type { Result } from '../../engine/types';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import { InfoNote } from '../inputs/Field';
import { retirementAges } from '../../state/ages';
import { activeMonthly } from '../tabs/spendingTotals';

/** Both dollar sliders move in steps of $100 (RA13). */
const DOLLAR_STEP = 100;
const SPENDING_MIN_TOP = 5_000;
const SPENDING_TOP_ROUND = 500;
const LEGACY_MIN_TOP = 500_000;
const LEGACY_TOP_ROUND = 50_000;
/** How far past the projected legacy the legacy slider reaches. */
const LEGACY_HEADROOM = 1.25;

const roundUp = (x: number, to: number) => Math.ceil(x / to) * to;

/**
 * A slider's top: twice the value the plan has (or more), so the range only
 * moves when an update changes the plan, never during a drag (RA4).
 */
const topFor = (applied: number, minTop: number, round: number, extra = 0) =>
  roundUp(Math.max(applied * 2, minTop, extra), round);

/** Slider moves not yet applied (RA9); an empty object when there are none. */
interface Pending {
  retire?: Partial<Record<0 | 1, number>>;
  spending?: number;
  legacy?: number;
}

function Was({ text }: { text: string }) {
  return <small className="adjuster-was"> · was {text}</small>;
}

/** One person's retirement age (RA2); none for someone retired at the plan start. */
function RetireSlider({
  i,
  single,
  pending,
  onMove,
}: {
  i: 0 | 1;
  single: boolean;
  pending: number | undefined;
  onMove: (age: number) => void;
}) {
  const draft = usePlan((st) => st.inputs);
  const s = draft.spouses[i]!;
  const start = usePlan((st) => st.inputs.planStartYear);
  const name = useSpouseName(i);
  if (s.birthYear === null || s.retirementYear === null || start === null) return null;
  if (s.retirementYear <= start) return null;
  const applied = s.retirementYear - s.birthYear;
  const age = pending ?? applied;
  // The same ages as Household's picker (UX9), from next year on: the slider is for a future retirement.
  const range = retirementAges(draft, i)!;
  const min = range.from + 1;
  const max = Math.max(min, range.to);
  const label = single ? 'Retire sooner or later' : `Retire sooner or later · ${name}`;
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">{label}</span>
        <span className="num">
          Age {age} <small>({s.birthYear + age})</small>
          {age !== applied && <Was text={String(applied)} />}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={Math.min(Math.max(age, min), max)}
        aria-label={label}
        onChange={(e) => onMove(Number(e.target.value))}
      />
      <span className="range-scale">
        <span>{min}</span>
        <span>{max}</span>
      </span>
    </label>
  );
}

/** The retirement living costs a month (RA3), scaled as one when applied. */
function SpendingSlider({
  pending,
  onMove,
}: {
  pending: number | undefined;
  onMove: (monthly: number) => void;
}) {
  const sp = usePlan((st) => st.inputs.spending);
  const total = activeMonthly(sp);
  const shown = pending ?? total;
  const top = topFor(total, SPENDING_MIN_TOP, SPENDING_TOP_ROUND);
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">Spend more or less</span>
        <span className="num">
          {money(shown)} <small>/mo</small>
          {pending !== undefined && pending !== total && <Was text={money(total)} />}
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={top}
        step={DOLLAR_STEP}
        value={Math.min(shown, top)}
        disabled={total <= 0}
        aria-label="Spend more or less, a month in retirement"
        onChange={(e) => onMove(Number(e.target.value))}
      />
      <span className="note">
        {total <= 0 ? (
          'Enter your spending on the Spending tab first.'
        ) : (
          <InfoNote about="the spending slider" text="What moves">
            Living costs in retirement, in today’s dollars. Every category moves by the same share;
            costs while working, care and asset costs stay.
          </InfoNote>
        )}
      </span>
    </label>
  );
}

/** The legacy goal (RA4), set against the projected after-tax legacy. */
function LegacySlider({
  result,
  pending,
  onMove,
}: {
  result: Result;
  pending: number | undefined;
  onMove: (goal: number) => void;
}) {
  const goal = usePlan((st) => st.inputs.estate.legacyGoalToday) ?? 0;
  const projected = Math.max(0, result.goals.legacy.afterTaxLegacyToday);
  const shown = pending ?? goal;
  const top = topFor(goal, LEGACY_MIN_TOP, LEGACY_TOP_ROUND, projected * LEGACY_HEADROOM);
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">Increase or shrink the legacy goal</span>
        <span className="num">
          {money(shown)}
          {pending !== undefined && pending !== goal && <Was text={money(goal)} />}
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={top}
        step={DOLLAR_STEP}
        value={Math.min(shown, top)}
        aria-label="Legacy goal"
        onChange={(e) => onMove(Number(e.target.value))}
      />
    </label>
  );
}

export function Adjusters({ result }: { result: Result }) {
  const inputs = usePlan((st) => st.inputs);
  const setInput = usePlan((st) => st.setInput);
  const scaleSpending = usePlan((st) => st.scaleSpending);
  const [pending, setPending] = useState<Pending>({});
  const single = inputs.spouses.length === 1;
  const total = activeMonthly(inputs.spending);
  const goal = inputs.estate.legacyGoalToday ?? 0;

  // Only moves away from the plan's own values count as changes.
  const retireChanges = ([0, 1] as const).filter((i) => {
    const s = inputs.spouses[i];
    const age = pending.retire?.[i];
    return s && age !== undefined && s.birthYear !== null && s.birthYear + age !== s.retirementYear;
  });
  const spendingChange = pending.spending !== undefined && pending.spending !== total;
  const legacyChange = pending.legacy !== undefined && pending.legacy !== goal;
  const changed = retireChanges.length > 0 || spendingChange || legacyChange;

  const update = () => {
    for (const i of retireChanges) {
      const s = inputs.spouses[i]!;
      setInput(`spouses.${i}.retirementYear`, s.birthYear! + pending.retire![i]!);
    }
    if (spendingChange && total > 0) scaleSpending(inputs.spending, pending.spending! / total);
    if (legacyChange) setInput('estate.legacyGoalToday', pending.legacy!);
    setPending({});
  };

  return (
    <section className="card adjusters" aria-label="Try a change">
      <h2 className="card-title">Try a change</h2>
      <p className="note">Move a slider, then update the plan.</p>
      <div className="adjuster-grid">
        {([0, 1] as const).slice(0, single ? 1 : 2).map((i) => (
          <RetireSlider
            key={i}
            i={i}
            single={single}
            pending={pending.retire?.[i]}
            onMove={(age) => setPending((p) => ({ ...p, retire: { ...p.retire, [i]: age } }))}
          />
        ))}
        <SpendingSlider
          pending={pending.spending}
          onMove={(spending) => setPending((p) => ({ ...p, spending }))}
        />
        <LegacySlider
          result={result}
          pending={pending.legacy}
          onMove={(legacy) => setPending((p) => ({ ...p, legacy }))}
        />
      </div>
      <div className="adjuster-actions">
        <button type="button" className="btn-primary" disabled={!changed} onClick={update}>
          Update
        </button>
        <button type="button" className="btn" disabled={!changed} onClick={() => setPending({})}>
          Cancel
        </button>
        {changed && <span className="note">Not applied yet.</span>}
      </div>
    </section>
  );
}
