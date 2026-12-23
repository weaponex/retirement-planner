// A link to the "How this works" entry that answers the question asked here
// (HW6): "Why?", or with `named` the entry's topic (UX21). Which places have
// one is decided in `content/howItWorks.ts`.
import { usePlan } from '../../state/react';
import { ENTRIES, entryText, LINK_NAMES, type EntryLink } from '../content/howItWorks';
import { useOpenHow } from './context';

export function WhyLink({ to, named = false }: { to: EntryLink; named?: boolean }) {
  const open = useOpenHow();
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  if (to === 'none') return null;
  const { title } = entryText(
    ENTRIES.find((e) => e.id === to)!,
    single,
  );
  const names = named ? LINK_NAMES[to] : undefined;
  const text = names ? (single && names.single) || names.name : 'Why?';
  return (
    <button
      type="button"
      className="link why-link"
      aria-label={names ? `${text}. How this works: ${title}` : `Why? ${title}`}
      onClick={() => open(to)}
    >
      {text}
    </button>
  );
}
