// "Why?" (HW6): opens "How this works" at the entry that answers the question
// asked here. Which places have one is decided in `content/howItWorks.ts`.
import { usePlan } from '../../state/react';
import { ENTRIES, entryText, type EntryLink } from '../content/howItWorks';
import { useOpenHow } from './context';

export function WhyLink({ to }: { to: EntryLink }) {
  const open = useOpenHow();
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  if (to === 'none') return null;
  const { title } = entryText(
    ENTRIES.find((e) => e.id === to)!,
    single,
  );
  return (
    <button
      type="button"
      className="link why-link"
      aria-label={`Why? ${title}`}
      onClick={() => open(to)}
    >
      Why?
    </button>
  );
}
