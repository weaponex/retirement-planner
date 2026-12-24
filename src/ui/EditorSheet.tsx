// The editor panel (design: Input forms, IF2): a side sheet on a desktop. On a
// phone it is a bottom sheet, or fills the screen where the tab's list does
// (`EditorPanel`, PH5). Edits save as they are typed, so every way out just closes it.
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FullScreenEditor, usePhone } from './phone';

export type Tone = 'p' | 'in' | 'out' | 'ins' | 'sun';

const ICONS: Record<Tone, ReactNode> = {
  p: <path d="M3 11l9-7 9 7M5 10v10h14V10" />,
  in: <path d="M12 5v14M5 12l7 7 7-7" />,
  out: <path d="M12 19V5M5 12l7-7 7 7" />,
  sun: (
    <path d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
  ),
  ins: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
};

export function ToneIcon({ tone }: { tone: Tone }) {
  return (
    <span className={`fp-icon fp-${tone}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        {ICONS[tone]}
      </svg>
    </span>
  );
}

export interface SheetProps {
  title: string;
  /** What is entered so far, in a few words. */
  subtitle?: string | undefined;
  tone: Tone;
  /** In place of the tone's own icon, in the same colours: the entry card's. */
  icon?: ReactNode;
  onClose(): void;
  onRemove?: (() => void) | undefined;
  removeLabel?: string | undefined;
  children: ReactNode;
}

export function Sheet({
  title,
  subtitle,
  tone,
  icon,
  onClose,
  onRemove,
  removeLabel,
  children,
}: SheetProps) {
  const close = useRef(onClose);
  close.current = onClose;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, []);
  return createPortal(
    <>
      <div className="fp-scrim" onClick={onClose} aria-hidden="true" />
      <aside className="fp-sheet" role="dialog" aria-modal="true" aria-labelledby="fp-sheet-title">
        <div className="fp-sheet-head">
          {icon ? (
            <span className={`fp-icon fp-${tone}`} aria-hidden="true">
              {icon}
            </span>
          ) : (
            <ToneIcon tone={tone} />
          )}
          <div>
            <h2 id="fp-sheet-title" ref={heading} tabIndex={-1}>
              {title}
            </h2>
            {subtitle && <p className="note">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="link fp-sheet-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="fp-sheet-body">{children}</div>
        <div className="fp-sheet-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
          <span style={{ flex: 1 }} />
          {onRemove && (
            <button type="button" className="btn" onClick={onRemove}>
              {removeLabel ?? 'Remove'}
            </button>
          )}
        </div>
      </aside>
    </>,
    document.body,
  );
}

/** The same editor for a tab whose list opens full screen on a phone (PH5). */
export function EditorPanel({ backLabel, ...sheet }: SheetProps & { backLabel: string }) {
  const phone = usePhone();
  if (!phone) return <Sheet {...sheet} />;
  return (
    <FullScreenEditor
      title={sheet.title}
      backLabel={backLabel}
      onClose={sheet.onClose}
      onRemove={sheet.onRemove}
      removeLabel={sheet.removeLabel}
    >
      {sheet.children}
    </FullScreenEditor>
  );
}
