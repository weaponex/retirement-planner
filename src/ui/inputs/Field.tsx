// A labelled field (design file 49): the label sits above the input, with an
// optional ⓘ note (UX10) and hint; the message line keeps its height, so a
// message never shifts the layout.
import { useId, useState, type ReactNode } from 'react';
import { GLOSSARY } from '../content/glossary';
import { getAt } from '../../state/draft';
import { usePlan } from '../../state/react';
import { isSharedPath } from '../../state/scenarios';
import { LinkIcon } from './LinkIcon';

export interface FieldProps {
  label: string;
  /** A glossary term: its meaning opens from the ⓘ, before any `info`. */
  term?: string | undefined;
  hint?: ReactNode | undefined;
  /** How it works: shown under the input when the ⓘ is opened (UX10). */
  info?: ReactNode | undefined;
  /** The input path, to show the readiness message for it. */
  path?: string | undefined;
  /** `describedBy`: the hidden "Same in every scenario" for a shared field (UX8). */
  children: (id: string, describedBy: string | undefined) => ReactNode;
}

/** The ⓘ button and its note, shared by fields, section headings and charts (UX10). */
export function useInfo(info: ReactNode | undefined, about: string, text?: string) {
  const [open, setOpen] = useState(false);
  const noteId = useId();
  if (info === undefined || info === null || info === '') return { button: null, note: null };
  const button = (
    <button
      type="button"
      className="info-toggle"
      aria-expanded={open}
      aria-controls={noteId}
      // With visible words, they are the name (WCAG 2.5.3); else "About …".
      aria-label={text ? undefined : `About ${about}`}
      onClick={(e) => {
        e.stopPropagation();
        setOpen(!open);
      }}
    >
      {text ? `${text} ⓘ` : 'ⓘ'}
    </button>
  );
  const note = (
    <span id={noteId} className="info-note" role="note" hidden={!open}>
      {info}
    </span>
  );
  return { button, note };
}

export function Field({ label, term, hint, info, path, children }: FieldProps) {
  const id = useId();
  const sharedId = useId();
  // An empty field shows its message only once it was edited or linked to;
  // a value that breaks a rule shows it at once.
  const message = usePlan((s) => {
    if (!path) return undefined;
    const m = s.missing.find((x) => x.path === path);
    if (!m) return undefined;
    const empty = getAt(s.inputs, path) === null;
    return !empty || s.focus === path || s.edits.includes(path) ? m.short : undefined;
  });
  const tip = term ? GLOSSARY[term] : undefined;
  const more =
    tip && info ? (
      <>
        <span>{tip}</span> <span>{info}</span>
      </>
    ) : (
      (tip ?? info)
    );
  const { button, note } = useInfo(more, label);
  // With 2 or more scenarios a shared field is marked before it is edited (SC3, UX8).
  const shared =
    usePlan((s) => s.scenarios.length >= 2) && path !== undefined && isSharedPath(path);
  return (
    <div className={shared ? 'field shared' : 'field'} data-path={path}>
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        {shared && <LinkIcon />}
        {button}
      </div>
      {shared && (
        <span id={sharedId} className="sr-only">
          Same in every scenario
        </span>
      )}
      {children(id, shared ? sharedId : undefined)}
      {note}
      {hint && <div className="hint">{hint}</div>}
      <div className="message" role={message ? 'alert' : undefined}>
        {message ?? ''}
      </div>
    </div>
  );
}

/** A bound text input. */
export function TextInput({ path, label }: { path: string; label: string }) {
  const value = usePlan((s) => {
    const node = getAt(s.inputs, path);
    return typeof node === 'string' ? node : '';
  });
  const setInput = usePlan((s) => s.setInput);
  return (
    <Field label={label} path={path}>
      {(id, describedBy) => (
        <input
          id={id}
          type="text"
          aria-describedby={describedBy}
          value={value}
          onChange={(e) => setInput(path, e.target.value)}
        />
      )}
    </Field>
  );
}

/** An ⓘ on its own, after a heading or label that isn't a field (UX10). */
export function InfoNote({
  about,
  text,
  children,
}: {
  about: string;
  /** Words on the button, for an ⓘ that stands alone (no label beside it). */
  text?: string;
  children: ReactNode;
}) {
  const { button, note } = useInfo(children, about, text);
  return (
    <span className="info-inline">
      {button}
      {note}
    </span>
  );
}
