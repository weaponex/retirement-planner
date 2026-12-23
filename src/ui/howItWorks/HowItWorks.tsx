// The "How this works" page (HW1; mockup docs/designs/mockups/ux/how-it-works.html):
// what makes the plan a sketch, how a year is worked out, the author's choices
// with their reasons, and what is not in the planner. It covers the screen
// while the app stays loaded under it, inert, so closing it returns to the
// same place (HW7). The text is in `content/howItWorks.ts`.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePlan } from '../../state/react';
import {
  DIRECTIONS,
  entryText,
  ENTRIES,
  EVERY_PLAN,
  HOW,
  SOME_PLANS,
  type Entry,
  type EntryId,
  type HowTarget,
} from '../content/howItWorks';
import { Logo } from '../Logo';
import { useFullScreenLayer } from '../phone';
import { useEmptyPlan } from '../planButtons';
import { formatRuleKey } from '../rules';
import { ALWAYS, markFor } from './marks';

const headingId = (id: HowTarget) => `how-${id}`;

/** A text with each "{key}" replaced by the rule value the plan uses. */
function useFill(): (text: string) => string {
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  return (text) => text.replace(/\{([\w.]+)\}/g, (_, key: string) => formatRuleKey(key, overrides));
}

function EntryCard({
  entry,
  single,
  mark,
  here,
}: {
  entry: Entry;
  single: boolean;
  mark: string | null;
  here: boolean;
}) {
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
      {mark && (
        <p className="how-mark">
          <b>{HOW.planTitle}:</b> {mark}
        </p>
      )}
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

export function HowItWorks({ entry, onClose }: { entry?: HowTarget | undefined; onClose(): void }) {
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const inputs = usePlan((s) => s.inputs);
  // The open scenario's name, with 2 or more (HW8).
  const scenario = usePlan((s) =>
    s.scenarios.length >= 2 ? s.scenarios.find((e) => e.id === s.openScenarioId)?.name : undefined,
  );
  const fill = useFill();
  const empty = useEmptyPlan();
  const mark = (id: EntryId) => (empty ? null : markFor(id, inputs));
  const marked = ENTRIES.filter((e) => !ALWAYS.has(e.id) && mark(e.id) !== null);
  // The entry shown: the one a link opened the page at, then any picked in the box.
  const [at, setAt] = useState<{ id?: HowTarget | undefined }>({ id: entry });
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
    const target = at.id ? document.getElementById(headingId(at.id)) : title.current;
    target?.focus({ preventScroll: true });
    if (at.id) target?.closest('.how-entry')?.scrollIntoView?.({ block: 'start' });
  }, [at]);

  const cards = (list: Entry[]) =>
    list.map((e) => (
      <EntryCard key={e.id} entry={e} single={single} mark={mark(e.id)} here={e.id === at.id} />
    ));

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

        {marked.length > 0 && (
          <section className="card how-plan" aria-labelledby="how-plan">
            <h3 id="how-plan">
              {HOW.planTitle}
              {scenario && `: ${scenario}`}
            </h3>
            <ul>
              {marked.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => setAt({ id: e.id })}>
                    {entryText(e, single).title}
                  </button>
                </li>
              ))}
            </ul>
            <p className="note">{HOW.planNote}</p>
          </section>
        )}

        <h2>{HOW.yearTitle}</h2>
        <p className="how-sub">{single ? HOW.yearSubSingle : HOW.yearSub}</p>
        <div className="card">
          <ol className="how-steps">
            {HOW.steps.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </div>

        <h2>{HOW.deathTitle}</h2>
        <section
          className={at.id === 'at_death' ? 'card how-entry here' : 'card how-entry'}
          aria-labelledby={headingId('at_death')}
        >
          <h3 id={headingId('at_death')} tabIndex={-1}>
            {single ? HOW.deathLastTitleSingle : HOW.deathFirstTitle}
          </h3>
          {!single && (
            <>
              <ul>
                {HOW.deathFirst.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <h3>{HOW.deathLastTitle}</h3>
            </>
          )}
          <ul>
            {HOW.deathLast.map((x) => (
              <li key={x}>{fill(x)}</li>
            ))}
          </ul>
        </section>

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
