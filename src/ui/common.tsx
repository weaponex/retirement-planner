// Shared screen pieces (design: Screens; docs/designs/mockups/): sections that
// open and close with a summary beside the title, the grey strips that state
// a rule value with an Edit link to Settings, and the spouse names.
import { useEffect, useState, type ReactNode } from 'react';
import { usePlan } from '../state/react';
import { formatRuleKey } from './rules';
import { useInfo } from './inputs/Field';

export function Section({
  title,
  summary,
  defaultOpen = false,
  focusPaths,
  info,
  children,
}: {
  title: string;
  /** How the section works, behind an ⓘ beside the heading (UX10). */
  info?: ReactNode | undefined;
  /** Input paths inside it: a link to one of them opens the section. */
  focusPaths?: string[] | undefined;
  /** The parts of the line beside the title. */
  summary?: ReactNode[] | undefined;
  defaultOpen?: boolean | undefined;
  children: ReactNode;
}) {
  const focus = usePlan((s) => s.focus);
  const wanted =
    focus !== undefined &&
    (focusPaths?.some((p) => focus === p || focus.startsWith(`${p}.`)) ?? false);
  const [open, setOpen] = useState(defaultOpen || wanted);
  const about = useInfo(info, title);
  useEffect(() => {
    if (wanted) setOpen(true);
  }, [wanted, focus]);
  return (
    <section className="section">
      <button
        type="button"
        className="section-head"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="chev" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
        <span className="title">{title}</span>
        <span className="summary">
          {summary?.map((part, i) => (
            <span key={i}>{part}</span>
          ))}
        </span>
        <span className="open-label">{open ? 'Close' : 'Open'}</span>
      </button>
      {open && (
        <div className="section-body">
          {about.button && (
            <div className="section-info">
              {about.button}
              {about.note}
            </div>
          )}
          {children}
        </div>
      )}
    </section>
  );
}

/** A grey strip with a sentence about rule values and, when `editKey` is set, an Edit link to it in Settings. */
export function Strip({
  children,
  editKey,
  editLabel = 'Edit',
}: {
  children: ReactNode;
  editKey?: string | undefined;
  editLabel?: string | undefined;
}) {
  const setView = usePlan((s) => s.setView);
  return (
    <div className="strip">
      <span>{children}</span>
      {editKey && (
        <button type="button" className="link edit" onClick={() => setView('settings', editKey)}>
          {editLabel}
        </button>
      )}
    </div>
  );
}

/** A rule value in use, formatted, with "(changed)" when the plan overrides it. */
export function useRule(key: string): { text: string; changed: boolean } {
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  return { text: formatRuleKey(key, overrides), changed: Boolean(overrides?.[key]) };
}

/** A rule value in bold, as the strips show it. */
export function RuleValue({ ruleKey }: { ruleKey: string }) {
  const r = useRule(ruleKey);
  return (
    <b>
      {r.text}
      {r.changed ? ' (changed)' : ''}
    </b>
  );
}

/** A spouse's display name; "You" for one person with no name (Stage S). */
export function useSpouseName(i: 0 | 1): string {
  return usePlan(
    (s) =>
      s.inputs.spouses[i]?.name?.trim() ||
      (s.inputs.spouses.length === 1 ? 'You' : `Spouse ${i + 1}`),
  );
}

export const CLASS_COLOURS: Record<string, string> = {
  cad_equity: 'var(--chart-cad)',
  us_equity: 'var(--chart-us)',
  intl_equity: 'var(--chart-intl)',
  em_equity: 'var(--chart-em)',
  bonds: 'var(--chart-bonds)',
  cash: 'var(--chart-cash)',
};

export const SOURCE_COLOURS: Record<string, string> = {
  work: 'var(--chart-work)',
  db: 'var(--chart-db)',
  cpp: 'var(--chart-cpp)',
  oas: 'var(--chart-oas)',
  gis: 'var(--chart-gis)',
  registered: 'var(--chart-registered)',
  nonreg: 'var(--chart-nonreg)',
  tfsa: 'var(--chart-tfsa)',
  rent: 'var(--chart-rent)',
  sales: 'var(--chart-sales)',
};

/** "Alex and Sam", or "Alex" for one person, once a name of their own is entered; else null. */
export function useHouseholdNames(): string | null {
  const names = usePlan((s) => s.inputs.spouses.map((x) => x.name?.trim() ?? '').join('|'));
  const [a, b] = names.split('|');
  const own = (n: string | undefined, i: number) => Boolean(n) && n !== `Spouse ${i + 1}`;
  // One person (Stage S): their name alone.
  if (b === undefined) return own(a, 0) ? a! : null;
  if (!own(a, 0) && !own(b, 1)) return null;
  return [a || 'Spouse 1', b || 'Spouse 2'].join(' and ');
}
