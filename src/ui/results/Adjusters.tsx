// "Try a change" on the Results tab (design: Results tab, RA1–RA4): sliders for
// the retirement age, the retirement living costs and the legacy goal. Each one
// changes the plan itself, the same inputs the other tabs show, so Household,
// Spending and Estate always agree with what the sliders say.
import { useRef, useState } from 'react';
import type { Result } from '../../engine/types';
import type { PlanDraft } from '../../state/draft';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import { activeMonthly } from '../tabs/spendingTotals';

const MIN_RETIREMENT_AGE = 40;
const MAX_RETIREMENT_AGE = 80;
const SPENDING_STEP = 50;
const SPENDING_MIN_TOP = 5_000;
const SPENDING_TOP_ROUND = 500;
const LEGACY_STEP = 10_000;
const LEGACY_MIN_TOP = 500_000;
const LEGACY_TOP_ROUND = 50_000;
/** How far past the projected legacy the legacy slider reaches. */
const LEGACY_HEADROOM = 1.25;

const roundUp = (x: number, to: number) => Math.ceil(x / to) * to;

/** The range a slider spans: up to twice the value it had when last let go. */
function useTop(value: number, minTop: number, round: number, extra = 0) {
  const [anchor, setAnchor] = useState(value);
  const top = roundUp(Math.max(anchor * 2, minTop, extra, value), round);
  return { top, release: () => setAnchor(value) };
}

/** Events that end a drag or a key press on a slider. */
function releaseProps(release: () => void) {
  return { onPointerUp: release, onKeyUp: release, onBlur: release, onTouchEnd: release };
}

/** One person's retirement age (RA2); none for someone retired at the plan start. */
function RetireSlider({ i, single }: { i: 0 | 1; single: boolean }) {
  const s = usePlan((st) => st.inputs.spouses[i]!);
  const start = usePlan((st) => st.inputs.planStartYear);
  const setInput = usePlan((st) => st.setInput);
  const name = useSpouseName(i);
  if (s.birthYear === null || s.retirementYear === null || start === null) return null;
  if (s.retirementYear <= start) return null;
  const age = s.retirementYear - s.birthYear;
  const min = Math.max(MIN_RETIREMENT_AGE, start - s.birthYear + 1);
  const target = s.lifeExpectancyTarget ?? MAX_RETIREMENT_AGE + 1;
  const max = Math.max(min, Math.min(MAX_RETIREMENT_AGE, target - 1));
  const label = single ? 'Retire sooner or later' : `Retire sooner or later · ${name}`;
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">{label}</span>
        <span className="num">
          Age {age} <small>({s.retirementYear})</small>
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={Math.min(Math.max(age, min), max)}
        aria-label={label}
        onChange={(e) =>
          setInput(`spouses.${i}.retirementYear`, s.birthYear! + Number(e.target.value))
        }
      />
      <span className="range-scale">
        <span>{min}</span>
        <span>{max}</span>
      </span>
    </label>
  );
}

/** The retirement living costs a month (RA3), scaled as one. */
function SpendingSlider() {
  const sp = usePlan((st) => st.inputs.spending);
  const scaleSpending = usePlan((st) => st.scaleSpending);
  const total = activeMonthly(sp);
  // The spending when the drag began, so each step scales from it, not from
  // the last step's rounded amounts.
  const base = useRef<{ sp: PlanDraft['spending']; total: number } | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const { top, release } = useTop(total, SPENDING_MIN_TOP, SPENDING_TOP_ROUND);
  const end = () => {
    base.current = null;
    setDragged(null);
    release();
  };
  const shown = dragged ?? total;
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">Spend more or less</span>
        <span className="num">
          {money(shown)} <small>/mo</small>
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={top}
        step={SPENDING_STEP}
        value={Math.min(shown, top)}
        disabled={total <= 0}
        aria-label="Spend more or less, a month in retirement"
        onChange={(e) => {
          const want = Number(e.target.value);
          base.current ??= { sp, total };
          setDragged(want);
          scaleSpending(base.current.sp, want / base.current.total);
        }}
        {...releaseProps(end)}
      />
      <span className="note">
        {total <= 0
          ? 'Enter your spending on the Spending tab first.'
          : 'Living costs in retirement, in today’s dollars. Every category moves by the same share; costs while working, care and asset costs stay.'}
      </span>
    </label>
  );
}

/** The legacy goal (RA4), set against the projected after-tax legacy. */
function LegacySlider({ result }: { result: Result }) {
  const goal = usePlan((st) => st.inputs.estate.legacyGoalToday) ?? 0;
  const setInput = usePlan((st) => st.setInput);
  const projected = Math.max(0, result.goals.legacy.afterTaxLegacyToday);
  const { top, release } = useTop(
    goal,
    LEGACY_MIN_TOP,
    LEGACY_TOP_ROUND,
    projected * LEGACY_HEADROOM,
  );
  return (
    <label className="adjuster">
      <span className="adjuster-head">
        <span className="label">Increase or shrink the legacy goal</span>
        <span className="num">{money(goal)}</span>
      </span>
      <input
        type="range"
        min={0}
        max={top}
        step={LEGACY_STEP}
        value={Math.min(goal, top)}
        aria-label="Legacy goal"
        onChange={(e) => setInput('estate.legacyGoalToday', Number(e.target.value))}
        {...releaseProps(release)}
      />
      <span className="note">
        The plan leaves {money(projected)} after tax, in today’s dollars.
      </span>
    </label>
  );
}

export function Adjusters({ result }: { result: Result }) {
  const count = usePlan((st) => st.inputs.spouses.length);
  const single = count === 1;
  return (
    <section className="card adjusters">
      <h2 className="card-title">Try a change</h2>
      <p className="note">Each slider changes your plan, and the other tabs show the new values.</p>
      <div className="adjuster-grid">
        <RetireSlider i={0} single={single} />
        {!single && <RetireSlider i={1} single={false} />}
        <SpendingSlider />
        <LegacySlider result={result} />
      </div>
    </section>
  );
}
