// "From age" for the slower and later years (UX12): the plan keeps years after
// the first retirement; the picker shows the older spouse's age then, with the
// other spouse's age beside it. A saved value outside the list is kept, marked.
import { phaseAges } from '../../state/ages';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';

export function PhaseAgePicker({ i, label }: { i: 0 | 1; label: string }) {
  const draft = usePlan((s) => s.inputs);
  const setInput = usePlan((s) => s.setInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  const list = phaseAges(draft, i, names);
  const saved = draft.spending.phases[i].fromYear;
  const path = `spending.phases.${i}.fromYear`;
  const id = `phase-age-${i}`;
  const known = list?.some((x) => x.fromYear === saved) ?? false;
  return (
    <span className="from-age">
      <label htmlFor={id}>From age</label>
      <select
        id={id}
        aria-label={`${label} start age`}
        disabled={list === null}
        value={saved === null || list === null ? '' : String(saved)}
        onChange={(e) => setInput(path, e.target.value === '' ? null : Number(e.target.value))}
      >
        <option value="">Choose</option>
        {list && saved !== null && !known && (
          <option value={String(saved)}>{saved} years after retiring · outside the list</option>
        )}
        {list?.map((x) => (
          <option key={x.fromYear} value={String(x.fromYear)}>
            {x.label}
          </option>
        ))}
      </select>
    </span>
  );
}
