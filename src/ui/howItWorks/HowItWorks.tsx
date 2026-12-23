// The "How this works" page (HW1; mockup docs/designs/mockups/ux/how-it-works.html):
// what makes the plan a sketch, how a year is worked out, the author's choices
// with their reasons, and what is not in the planner. It covers the screen
// while the app stays loaded under it, inert, so closing it returns to the
// same place (HW7). The text is in `content/howItWorks.ts`.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { usePlan } from '../../state/react';
import {
  DIRECTIONS,
  entryText,
  EVERY_PLAN,
  HOW,
  SOME_PLANS,
  type Entry,
  type EntryId,
} from '../content/howItWorks';
import { Logo } from '../Logo';
import { useFullScreenLayer } from '../phone';
import { formatRuleKey } from '../rules';

const headingId = (id: EntryId) => `how-${id}`;

/** A text with each "{key}" replaced by the rule value the plan uses. */
function useFill(): (text: string) => string {
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  return (text) => text.replace(/\{([\w.]+)\}/g, (_, key: string) => formatRuleKey(key, overrides));
}

function EntryCard({ entry, single, here }: { entry: Entry; single: boolean; here: boolean }) {
  const fill = useFill();
  const t = entryText(entry, single);
  return (
    <article
      className={here ? 'card how-entry here' : 'card how-entry'}
      aria-labelledby={headingId(entry.id)}
    >
      <div className="how-entry-head">
        <h3 id={headingId(entry.id)} tabIndex={-1}>
          {t.title}
        </h3>
        <span className={`how-pill how-${entry.direction}`}>{DIRECTIONS[entry.direction]}</span>
      </div>
      <dl>
        <dt>{HOW.labels.what}</dt>
        <dd>{fill(t.what)}</dd>
        <dt>{HOW.labels.why}</dt>
        <dd>{fill(t.why)}</dd>
        <dt>{HOW.labels.life}</dt>
        <dd>{fill(t.life)}</dd>
      </dl>
    </article>
  );
}

export function HowItWorks({ entry, onClose }: { entry?: EntryId | undefined; onClose(): void }) {
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const title = useRef<HTMLHeadingElement>(null);
  useFullScreenLayer(onClose);

  // The app under the page can't be reached; closing returns to the link used.
  useEffect(() => {
    const opener = document.activeElement;
    const app = document.querySelector('.app');
    app?.setAttribute('inert', '');
    return () => {
      app?.removeAttribute('inert');
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const target = entry ? document.getElementById(headingId(entry)) : title.current;
    target?.focus({ preventScroll: true });
    if (entry) target?.closest('.how-entry')?.scrollIntoView?.({ block: 'start' });
  }, [entry]);

  const cards = (list: Entry[]) =>
    list.map((e) => <EntryCard key={e.id} entry={e} single={single} here={e.id === entry} />);

  return createPortal(
    <div className="how" role="dialog" aria-modal="true" aria-labelledby="how-name">
      <div className="how-bar">
        <div>
          <Logo />
          <span id="how-name">{HOW.name}</span>
          <button type="button" className="btn how-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      <div className="how-body">
        <h1 ref={title} tabIndex={-1}>
          {HOW.title}
        </h1>
        <p className="how-lead">{HOW.lead}</p>
        <div className="how-two">
          <section className="card" aria-labelledby="how-closely">
            <h3 id="how-closely">{HOW.closelyTitle}</h3>
            <ul>
              {HOW.closely.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>
          <section className="card" aria-labelledby="how-sketch">
            <h3 id="how-sketch">{HOW.sketchTitle}</h3>
            <ul>
              {HOW.sketch.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>
        </div>
        <p className="how-sub how-privacy">{HOW.privacy}</p>

        <h2>{HOW.yearTitle}</h2>
        <p className="how-sub">{single ? HOW.yearSubSingle : HOW.yearSub}</p>
        <div className="card">
          <ol className="how-steps">
            {HOW.steps.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </div>

        <h2>{HOW.everyTitle}</h2>
        <p className="how-sub">{HOW.everySub}</p>
        {cards(EVERY_PLAN)}

        <h2>{HOW.someTitle}</h2>
        <p className="how-sub">{HOW.someSub}</p>
        {cards(SOME_PLANS)}

        <h2>{HOW.notTitle}</h2>
        <p className="how-sub">{HOW.notSub}</p>
        <div className="card">
          <ul className="how-not">
            {HOW.not.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>,
    document.body,
  );
}
