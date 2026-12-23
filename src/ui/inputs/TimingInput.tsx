// When an event happens (Stage EV, EV4; one row since IF3): a calendar year, or
// the year a spouse reaches an age. One control for every timing: a Future plans
// event's `when`, a purchase (stored as `purchaseYear` or `purchaseWhen`), an
// inheritance, a sale and a downsize (`year` or `when`). Under it, both spouses'
// ages in the year it resolves to.
import type { ReactNode } from 'react';
import { getAt } from '../../state/draft';
import { usePlan } from '../../state/react';
import { resolveWhen, type TimingDraft } from '../../engine/units';
import { useSpouseName } from '../common';
import { parseWhole } from './AgeInput';
import { Field } from './Field';

/**
 * Where the timing is stored:
 * - `when`: an object at `path` (`{ year }` or `{ age, spouse }`);
 * - `purchase`: the `owned` object at `path` (`purchaseYear` or `purchaseWhen`);
 * - `downsize`: the downsize at `path` (`year` or `when`).
 */
export type TimingForm = 'when' | 'purchase' | 'downsize';

/** A timing with no number: a sale's "At the first death" and "When care starts". */
export interface TimingExtra {
  /** The stored key, `{ [key]: true }`. */
  key: string;
  label: string;
}

function timingOf(stored: Record<string, unknown> | undefined, form: TimingForm): TimingDraft {
  if (!stored) return { year: null };
  if (form === 'when') return stored as unknown as TimingDraft;
  if (form === 'purchase') {
    return 'purchaseWhen' in stored
      ? (stored.purchaseWhen as TimingDraft)
      : { year: (stored.purchaseYear as number | null) ?? null };
  }
  return stored.when
    ? (stored.when as TimingDraft)
    : { year: (stored.year as number | null) ?? null };
}

export function TimingInput({
  path,
  form,
  label = 'When',
  extras = [],
  under,
}: {
  path: string;
  form: TimingForm;
  label?: string;
  extras?: readonly TimingExtra[];
  /** Shown in place of the ages. */
  under?: ReactNode | undefined;
}) {
  const stored = usePlan((s) => getAt(s.inputs, path) as Record<string, unknown> | undefined);
  const draft = usePlan((s) => s.inputs);
  const setInput = usePlan((s) => s.setInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = draft.spouses.length === 1;
  const t = timingOf(stored, form);
  const extra = extras.find((x) => x.key in t);
  const byAge = 'age' in t;
  const write = (next: TimingDraft | Record<string, true>) => {
    if (form === 'when') return setInput(path, next);
    const rest = { ...(stored ?? {}) };
    if (form === 'purchase') {
      delete rest.purchaseYear;
      delete rest.purchaseWhen;
      return setInput(
        path,
        'year' in next ? { ...rest, purchaseYear: next.year } : { ...rest, purchaseWhen: next },
      );
    }
    delete rest.year;
    delete rest.when;
    setInput(path, 'year' in next ? { ...rest, year: next.year } : { ...rest, when: next });
  };
  // The field the number is typed into, for each stored form.
  const numberPath =
    form === 'when'
      ? `${path}.${byAge ? 'age' : 'year'}`
      : form === 'purchase'
        ? byAge
          ? `${path}.purchaseWhen.age`
          : `${path}.purchaseYear`
        : byAge
          ? `${path}.when.age`
          : `${path}.year`;
  const year = resolveWhen(t, draft);
  const ages = draft.spouses
    .map((sp, i) =>
      sp.birthYear === null || year === undefined
        ? undefined
        : `${names[i]} ${year - sp.birthYear}`,
    )
    .filter(Boolean)
    .join(', ');
  // Changing how it is timed keeps the year it falls in.
  const choose = (v: string) => {
    if (v === 'year') return write({ year: year ?? null });
    if (v === '0' || v === '1') {
      const spouse = Number(v) as 0 | 1;
      const born = draft.spouses[spouse]?.birthYear ?? null;
      return write({ age: year === undefined || born === null ? null : year - born, spouse });
    }
    write({ [v]: true });
  };
  const turns = (i: 0 | 1) => (names[i] === 'You' ? 'When you turn' : `When ${names[i]} turns`);
  const unit = byAge ? 'Age' : 'Year';
  const value = byAge ? t.age : 'year' in t ? t.year : null;
  return (
    <Field
      label={label}
      path={extra ? path : numberPath}
      wide
      under={under ?? (byAge && year !== undefined ? `In ${year}: ${ages}` : ages || undefined)}
    >
      {(id, describedBy) => (
        <span className={extra ? 'timing timing-alone' : 'timing'}>
          <select
            id={id}
            aria-describedby={describedBy}
            value={extra?.key ?? (byAge ? String((t as { spouse: 0 | 1 }).spouse) : 'year')}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="year">In the year</option>
            <option value="0">{turns(0)}</option>
            {!single && <option value="1">{turns(1)}</option>}
            {extras.map((x) => (
              <option key={x.key} value={x.key}>
                {x.label}
              </option>
            ))}
          </select>
          {!extra && (
            <input
              className="num"
              type="number"
              inputMode="numeric"
              // A link to this field lands on the number, not the dropdown.
              data-focus
              aria-label={label === 'When' ? unit : `${label}, ${unit.toLowerCase()}`}
              value={value ?? ''}
              onChange={(e) => {
                const n = parseWhole(e.target.value);
                write(byAge ? { age: n, spouse: (t as { spouse: 0 | 1 }).spouse } : { year: n });
              }}
            />
          )}
        </span>
      )}
    </Field>
  );
}
