// The phone layout's shared parts (stage PH; decisions PH1 to PH9). The
// screens switch to their phone layout below PHONE_WIDTH, the same width the
// styles use.
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export const PHONE_QUERY = '(max-width: 760px)';

/** Beside the menu, two people's columns and their labels need more than this (IF5). */
export const ONE_PERSON_QUERY = '(max-width: 1020px)';

/** Follows a media query. False where the width is unknown (tests, Node). */
function mediaHook(query: string): () => boolean {
  const list = (): MediaQueryList | undefined =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query)
      : undefined;
  const subscribe = (onChange: () => void) => {
    const q = list();
    q?.addEventListener('change', onChange);
    return () => q?.removeEventListener('change', onChange);
  };
  return () =>
    useSyncExternalStore(
      subscribe,
      () => list()?.matches ?? false,
      () => false,
    );
}

/** True on a screen narrower than a tablet. */
export const usePhone = mediaHook(PHONE_QUERY);

/** True where Household has room for one person's column only: a phone or a small tablet. */
export const useOnePersonWide = mediaHook(ONE_PERSON_QUERY);

/**
 * What a layer that fills the screen needs: the page under it doesn't scroll,
 * and Escape or the browser's or phone's Back closes it (PH5, HW7).
 */
export function useFullScreenLayer(onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const body = document.body.style;
    const overflow = body.overflow;
    body.overflow = 'hidden';
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    document.addEventListener('keydown', escape);
    // The phone's back gesture closes the layer rather than leaving the app.
    // The history entry is added a moment later, so a mount that is undone at
    // once (React's development checks) leaves none behind.
    let pushed = false;
    const pop = () => {
      pushed = false;
      close.current();
    };
    const timer = setTimeout(() => {
      history.pushState({ rpEditor: true }, '');
      pushed = true;
      window.addEventListener('popstate', pop);
    }, 0);
    return () => {
      clearTimeout(timer);
      body.overflow = overflow;
      document.removeEventListener('keydown', escape);
      window.removeEventListener('popstate', pop);
      if (pushed) history.back();
    };
  }, []);
}

/**
 * An editor that fills the screen (PH5): "‹ back" and Done at the top, the
 * fields below, and Remove at the bottom if given. Edits save as they are
 * made, so every way out (Done, back, Escape, the phone's back gesture) just
 * closes it.
 */
export function FullScreenEditor({
  title,
  backLabel,
  onClose,
  onRemove,
  removeLabel,
  children,
}: {
  title: string;
  backLabel: string;
  onClose(): void;
  onRemove?: (() => void) | undefined;
  removeLabel?: string | undefined;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useFullScreenLayer(onClose);
  useEffect(() => heading.current?.focus(), []);

  return createPortal(
    <div
      className="full-editor"
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-editor-title"
    >
      <div className="full-editor-head">
        <button type="button" className="link full-editor-back" onClick={onClose}>
          ‹ {backLabel}
        </button>
        <h2 id="full-editor-title" ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <button type="button" className="link full-editor-done" onClick={onClose}>
          Done
        </button>
      </div>
      <div className="full-editor-body">
        {children}
        {onRemove && (
          <button type="button" className="btn full-editor-remove" onClick={onRemove}>
            {removeLabel ?? 'Remove'}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** On a phone, a long note folds under a one-line summary (PH7); on a desktop it shows as is. */
export function PhoneFold({ summary, children }: { summary: string; children: ReactNode }) {
  const phone = usePhone();
  if (!phone) return <>{children}</>;
  return (
    <details className="phone-fold">
      <summary>{summary}</summary>
      {children}
    </details>
  );
}
