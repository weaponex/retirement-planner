// The warnings with their tips (design file 47; Warning contract M1; mockup
// Results). The engine writes every title, text and tip, so this only lays
// them out: each warning's text, then what moves it most, each tip with a link
// to its input, and the lines under the tips that are not fixes. Tips arrive in
// the Worker's second message; until then each plan warning says so.
import { useState } from 'react';
import type { Warning } from '../../engine/types';
import { fieldLabel } from '../../state/labels';
import { usePlan } from '../../state/react';
import { LINKS } from '../content/howItWorks';
import { WhyLink } from '../howItWorks/WhyLink';
import { tabFor } from '../../state/labels';

function InputLink({ path, children }: { path: string; children?: string }) {
  const setView = usePlan((s) => s.setView);
  const inputs = usePlan((s) => s.inputs);
  return (
    <button type="button" className="link" onClick={() => setView(tabFor(path, inputs), path)}>
      {children ?? fieldLabel(path, inputs)}
    </button>
  );
}

function WarningItem({ w }: { w: Warning }) {
  const tips = usePlan((s) => s.tips);
  const list = tips?.byWarning[w.id] ?? [];
  const notes = tips?.notes[w.id] ?? [];
  return (
    <li className="warning" data-warning={w.id}>
      <p className="warning-title">{w.title}</p>
      <p className="warning-text">
        {w.text}
        {w.basis === 'inputs' && w.inputPaths[0] && (
          <>
            {' '}
            <InputLink path={w.inputPaths[0]}>Review returns</InputLink>
          </>
        )}{' '}
        <WhyLink to={LINKS.warnings[w.code]} named />
      </p>
      {w.basis === 'plan' && !tips && <p className="note">Finding tips…</p>}
      {w.basis === 'plan' && tips && list.length > 0 && (
        <>
          <p className="warning-lead">What moves it most:</p>
          <ul className="warning-tips">
            {list.map((t) => (
              <li key={`${t.inputPath} ${t.change}`}>
                {t.text} <InputLink path={t.inputPath} />
              </li>
            ))}
          </ul>
        </>
      )}
      {w.basis === 'plan' && tips && list.length === 0 && w.inputPaths[0] && (
        <p className="note">
          None of the related inputs, moved one step, changes this. Related:{' '}
          <InputLink path={w.inputPaths[0]} />
        </p>
      )}
      {notes.map((n) => (
        <p key={n} className="note">
          {n}
        </p>
      ))}
    </li>
  );
}

const NONE: Warning[] = [];

/** Folded under the goals (UX21): how many and their titles, or that there are none. */
export function WarningsList() {
  const warnings = usePlan((s) => s.result?.warnings ?? NONE);
  const [open, setOpen] = useState(false);
  if (warnings.length === 0) {
    return (
      <section className="card warnings-card" aria-label="Warnings">
        <p className="warnings-none">
          <span aria-hidden="true">✓</span> No warnings
        </p>
      </section>
    );
  }
  return (
    <section className="card warnings-card" aria-labelledby="warnings-h">
      <h2 id="warnings-h" className="sr-only">
        Warnings
      </h2>
      <button
        type="button"
        className="fold-head"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="chev" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
        <span className="title">Warnings</span>
        <span className="badge badge-warnings">{warnings.length}</span>
        {!open && (
          <span className="fold-summary wide-only">{warnings.map((w) => w.title).join(' · ')}</span>
        )}
        <span className="open-label">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open && (
        <ul className="warnings">
          {warnings.map((w) => (
            <WarningItem key={w.id} w={w} />
          ))}
        </ul>
      )}
    </section>
  );
}
