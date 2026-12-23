// The sliders attached under the goals (design: Results tab, RA1–RA4, RA9, UX21):
// small changes to the retirement ages, the retirement living costs and the
// legacy goal, with each goal's mark beside them. Each slider covers a range
// around the plan's own value, which moves only when an update is made. Moving a slider changes nothing yet; "Update" applies every moved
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
import { goalStatuses } from './goalStatus';

/** Both dollar sliders move in steps of $100 (RA13). */
const DOLLAR_STEP = 100;
/** The spending slider reaches this share either side of the plan's amount. */
const SPENDING_REACH = 0.3;
/** The retirement sliders reach this many years either side. */
const YEARS_REACH = 5;
const LEGACY_MIN_TOP = 500_000;
const LEGACY_TOP_ROUND = 50_000;

const roundUp = (x: number, to: number) => Math.ceil(x / to) * to;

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
  const min = Math.max(range.from + 1, applied - YEARS_REACH);
  const max = Math.max(min, Math.min(range.to, applied + YEARS_REACH));
  const label = single ? 'Retire at' : `${name} retires at`;
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">{label}</span>
        <span className="num">
          {age} <small>({s.birthYear + age})</small>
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
  const low = Math.floor((total * (1 - SPENDING_REACH)) / DOLLAR_STEP) * DOLLAR_STEP;
  const top = Math.max(DOLLAR_STEP, roundUp(total * (1 + SPENDING_REACH), DOLLAR_STEP));
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">
          Spending a month
          {total > 0 && (
            <InfoNote about="the spending slider">
              Living costs in retirement, in today’s dollars. Every category moves by the same
              share; costs while working, care and asset costs stay.
            </InfoNote>
          )}
        </span>
        <span className="num">
          {money(shown)} <small>/mo</small>
          {pending !== undefined && pending !== total && <Was text={money(total)} />}
        </span>
      </span>
      <input
        type="range"
        min={low}
        max={top}
        step={DOLLAR_STEP}
        value={Math.min(shown, top)}
        disabled={total <= 0}
        aria-label="Spending a month in retirement"
        onChange={(e) => onMove(Number(e.target.value))}
      />
      {total <= 0 ? (
        <span className="note">Enter your spending on the Spending tab first.</span>
      ) : (
        <span className="range-scale">
          <span>{money(low)}</span>
          <span>{money(top)}</span>
        </span>
      )}
    </label>
  );
}

/** The legacy goal (RA4), set against the projected after-tax legacy. */
function LegacySlider({
  pending,
  onMove,
}: {
  pending: number | undefined;
  onMove: (goal: number) => void;
}) {
  const goal = usePlan((st) => st.inputs.estate.legacyGoalToday) ?? 0;
  const shown = pending ?? goal;
  // Up to twice the goal, so it can be raised or dropped to nothing.
  const top = roundUp(Math.max(goal * 2, LEGACY_MIN_TOP), LEGACY_TOP_ROUND);
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">Legacy goal</span>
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
      <span className="range-scale">
        <span>$0</span>
        <span>{money(top)}</span>
      </span>
    </label>
  );
}

/** Each goal's mark beside the sliders, so an update's effect shows without scrolling (UX21). */
function GoalMarks({ result }: { result: Result }) {
  const stressTests = usePlan((s) => s.stressTests);
  return (
    <ul className="goal-marks" aria-label="Goals now">
      {goalStatuses(result, stressTests).map((g) => (
        <li
          key={g.name}
          className={g.met === undefined ? 'pending' : g.met ? 'met' : 'missed'}
          aria-label={`${g.name}: ${g.met === undefined ? 'being worked out' : g.met ? 'met' : 'missed'}`}
        >
          <span aria-hidden="true">{g.met === undefined ? '…' : g.met ? '✓' : '✗'}</span> {g.name}
        </li>
      ))}
    </ul>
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
    <section className="adjusters" aria-labelledby="adjusters-h">
      <div className="adjusters-head">
        <h3 id="adjusters-h">Adjust to meet your goals</h3>
        <GoalMarks result={result} />
      </div>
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
        <span className="note">
          {changed ? 'Not applied yet.' : 'Nothing changes until you press Update.'}
        </span>
      </div>
    </section>
  );
}
