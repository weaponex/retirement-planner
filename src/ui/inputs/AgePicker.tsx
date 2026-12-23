// The age pickers on Household (UX9): only the ages that fit the plan, with
// "Choose" for an empty value. A saved value outside the range is kept and
// marked, so nothing changes without the user seeing it. Disabled until the
// birth year is entered.
import { usePlan } from '../../state/react';
import { lifeExpectancyAges, retirementAges, type AgeRange } from '../../state/ages';
import { Field } from './Field';
import type { ReactNode } from 'react';

const RETIRED = 'retired';

function options(range: AgeRange, saved: number | null) {
  const ages: { value: string; label: string }[] = [];
  for (let a = range.from; a <= range.to; a++) ages.push({ value: String(a), label: String(a) });
  if (saved !== null && (saved < range.from || saved > range.to)) {
    const extra = { value: String(saved), label: `${saved} · outside the usual range` };
    if (saved < range.from) ages.unshift(extra);
    else ages.push(extra);
  }
  return ages;
}

/** "Retires at age": the plan keeps the year; the picker shows ages (AR-H1, UX9). */
export function RetirementAgePicker({ i }: { i: 0 | 1 }) {
  const p = `spouses.${i}.retirementYear`;
  const draft = usePlan((st) => st.inputs);
  const setInput = usePlan((st) => st.setInput);
  const s = draft.spouses[i]!;
  const start = draft.planStartYear;
  const range = retirementAges(draft, i);
  const birth = s.birthYear;
  const year = s.retirementYear;
  const retired = year !== null && start !== null && year <= start;
  const value = year === null || birth === null ? '' : retired ? RETIRED : String(year - birth);
  // The current age means retiring this year, which is "Already retired".
  const list =
    range && birth !== null
      ? options(
          { from: range.from + 1, to: Math.max(range.from + 1, range.to) },
          year === null || retired ? null : year - birth,
        )
      : [];
  return (
    <Picker
      label="Retires at age"
      path={p}
      disabled={range === null}
      value={value}
      onChange={(v) => {
        if (v === '') setInput(p, null);
        else if (v === RETIRED) setInput(p, retired ? year : start);
        else setInput(p, birth! + Number(v));
      }}
    >
      <option value={RETIRED}>
        {retired && year !== null && start !== null && year < start
          ? `Already retired (since ${year})`
          : 'Already retired'}
      </option>
      {list.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Picker>
  );
}

/** The life expectancy target, an age (UX9; A5: a death while working stays possible). */
export function LifeExpectancyPicker({ i, info }: { i: 0 | 1; info?: ReactNode }) {
  const p = `spouses.${i}.lifeExpectancyTarget`;
  const draft = usePlan((st) => st.inputs);
  const setInput = usePlan((st) => st.setInput);
  const saved = draft.spouses[i]!.lifeExpectancyTarget;
  const range = lifeExpectancyAges(draft, i);
  return (
    <Picker
      label="Life expectancy target"
      term="life expectancy target"
      info={info}
      path={p}
      disabled={range === null}
      value={saved === null ? '' : String(saved)}
      onChange={(v) => setInput(p, v === '' ? null : Number(v))}
    >
      {range &&
        options(range, saved).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
    </Picker>
  );
}

function Picker({
  label,
  term,
  info,
  path,
  disabled,
  value,
  onChange,
  children,
}: {
  label: string;
  term?: string;
  info?: ReactNode;
  path: string;
  disabled: boolean;
  value: string;
  onChange(v: string): void;
  children: ReactNode;
}) {
  return (
    <Field
      label={label}
      term={term}
      info={info}
      path={path}
      under={disabled ? 'Enter the birth year first.' : undefined}
    >
      {(id, describedBy) => (
        <select
          id={id}
          aria-describedby={describedBy}
          disabled={disabled}
          value={disabled ? '' : value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Choose</option>
          {!disabled && children}
        </select>
      )}
    </Field>
  );
}
