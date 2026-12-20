// "About this planner" (UX4): what the planner is and isn't, opened from the
// footer, in the app's own dialog style.
import { createPortal } from 'react-dom';
import { ABOUT } from '../content/landing';

export function About({ onClose }: { onClose(): void }) {
  return createPortal(
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        className="dialog"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <h2 id="about-title">{ABOUT.title}</h2>
        <p style={{ fontWeight: 600 }}>What it is</p>
        <ul>
          {ABOUT.is.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p style={{ fontWeight: 600 }}>What it’s not</p>
        <ul>
          {ABOUT.isNot.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="note">{ABOUT.privacy}</p>
        <button
          type="button"
          className="btn-primary"
          style={{ alignSelf: 'flex-start' }}
          autoFocus
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>,
    document.body,
  );
}
