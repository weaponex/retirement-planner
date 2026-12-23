// When an event happens (Stage EV, EV4): a calendar year, or the year a spouse
// reaches an age. One control for every timing: a Future plans event's `when`,
// a purchase (stored as `purchaseYear` or `purchaseWhen`), an inheritance, a
// sale and a downsize (`year` or `when`). The hint shows both spouses' ages in
// the year it resolves to.
import { getAt } from '../../state/draft';
import { usePlan } from '../../state/react';
import { resolveWhen, type TimingDraft } from '../../engine/units';
import { useSpouseName } from '../common';
import { AgeInput } from './AgeInput';
import { SegmentedChoice } from './SegmentedChoice';

/**
 * Where the timing is stored:
 * - `when`: an object at `path` (`{ year }` or `{ age, spouse }`);
 * - `purchase`: the \`owned\` object at `path` (`purchaseYear` or `purchaseWhen`);
 * - `downsize`: the downsize at `path` (`year` or `when`).
 */
export type TimingForm = 'when' | 'purchase' | 'downsize';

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
}: {
  path: string;
  form: TimingForm;
  label?: string;
}) {
  const stored = usePlan((s) => getAt(s.inputs, path) as Record<string, unknown> | undefined);
  const draft = usePlan((s) => s.inputs);
  const setInput = usePlan((s) => s.setInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = draft.spouses.length === 1;
  const t = timingOf(stored, form);
  const byAge = 'age' in t;
  const write = (next: TimingDraft) => {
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
  return (
    <div className="timing">
      <SegmentedChoice<'year' | 'age'>
        legend={label}
        options={[
          { value: 'year', label: 'Year' },
          { value: 'age', label: 'Age' },
        ]}
        value={byAge ? 'age' : 'year'}
        onChange={(v) => write(v === 'year' ? { year: year ?? null } : { age: null, spouse: 0 })}
      />
      {byAge && !single && (
        <SegmentedChoice<'0' | '1'>
          legend="Whose age"
          options={[
            { value: '0', label: names[0]! },
            { value: '1', label: names[1]! },
          ]}
          value={String((t as { spouse: 0 | 1 }).spouse) as '0' | '1'}
          onChange={(v) =>
            write({ age: (t as { age: number | null }).age, spouse: Number(v) as 0 | 1 })
          }
        />
      )}
      <AgeInput
        path={numberPath}
        label={byAge ? 'Age' : 'Year'}
        hint={byAge && year !== undefined ? `In ${year}: ${ages}` : ages || undefined}
      />
    </div>
  );
}
