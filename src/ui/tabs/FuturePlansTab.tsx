// Future plans (design: Future plans (EV), Screens; Stage EV; the approved
// mockup docs/designs/mockups/ux/future-plans.html, EV18): one timeline of
// what the plan expects to happen later, grouped by year, with life insurance
// in an "Ongoing" strip above it. Each card opens its editor in a side sheet (a
// bottom sheet on a phone); "+ Add a future plan" opens one grouped menu. A
// purchase, an inheritance of property, and a sale or downsize live on the
// property itself (EV2); the other kinds are `futureEvents`.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MAX_FUTURE_EVENTS, MAX_OWNED_ASSETS } from '../../engine/constants';
import type { AssetKind, FutureEventKind } from '../../engine/types';
import { purchaseTiming, resolveWhen, type TimingDraft } from '../../engine/units';
import type { PlanDraft } from '../../state/draft';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import { AgeInput } from '../inputs/AgeInput';
import { CurrencyInput } from '../inputs/CurrencyInput';
import { TextInput } from '../inputs/Field';
import { SegmentedChoice } from '../inputs/SegmentedChoice';
import { TimingInput } from '../inputs/TimingInput';
import { AssetEditor, KIND_LABELS, Selling } from './AssetsTab';

type Asset = PlanDraft['ownedAssets'][number];
type FutureEvent = NonNullable<PlanDraft['futureEvents']>[number];
const NO_EVENTS: FutureEvent[] = [];
type Tone = 'p' | 'in' | 'out' | 'ins';

/** What a card opens: a Future plans event, or a property's purchase, inheritance, sale or downsize. */
type Target = { eventId: string } | { assetId: string; part: 'acquire' | 'sell' };

interface Card {
  key: string;
  target: Target;
  year: number | undefined;
  tone: Tone;
  title: string;
  detail: string;
  amount?: string | undefined;
  amountNote?: string | undefined;
}

const KIND_TITLES: Record<FutureEventKind, string> = {
  renovation: 'Renovate',
  inheritance_cash: 'Inheritance',
  life_insurance: 'Life insurance',
  extra_cost: 'Extra cost',
  extra_money_in: 'Money in',
};

const ICONS: Record<Tone, ReactNode> = {
  p: <path d="M3 11l9-7 9 7M5 10v10h14V10" />,
  in: <path d="M12 5v14M5 12l7 7 7-7" />,
  out: <path d="M12 19V5M5 12l7-7 7 7" />,
  ins: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
};

function Icon({ tone }: { tone: Tone }) {
  return (
    <span className={`fp-icon fp-${tone}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        {ICONS[tone]}
      </svg>
    </span>
  );
}

const dollars = (v: number | null | undefined) => (v === null || v === undefined ? '—' : money(v));

/** Every timeline card, from the properties and the events (EV2, EV3). */
function cardsOf(draft: PlanDraft, names: string[]): Card[] {
  const cards: Card[] = [];
  const nameOf = (a: Asset) => a.name || KIND_LABELS[a.kind];
  for (const a of draft.ownedAssets ?? []) {
    if (a.owned !== 'now') {
      const inherited = 'inherited' in a.owned;
      const timing: TimingDraft = purchaseTiming(a.owned);
      cards.push({
        key: `${a.id}-acquire`,
        target: { assetId: a.id, part: 'acquire' },
        year: resolveWhen(timing, draft),
        tone: 'p',
        title: `${inherited ? 'Inherit' : 'Buy'} the ${nameOf(a)}`,
        detail: KIND_LABELS[a.kind],
        amount: dollars(
          inherited
            ? (a.owned as { valueToday: number | null }).valueToday
            : (a.owned as { priceToday: number | null }).priceToday,
        ),
        amountNote: inherited ? 'value then' : 'price',
      });
    }
    if (a.downsize) {
      const t: TimingDraft = a.downsize.when ?? { year: a.downsize.year ?? null };
      cards.push({
        key: `${a.id}-sell`,
        target: { assetId: a.id, part: 'sell' },
        year: resolveWhen(t, draft),
        tone: 'p',
        title: `Downsize the ${nameOf(a)}`,
        detail: `To a ${dollars(a.downsize.toPriceToday)} home`,
      });
    } else if (a.sale) {
      const at =
        'atFirstDeath' in a.sale
          ? 'At the first death'
          : 'whenCareStarts' in a.sale
            ? 'When care starts'
            : a.owned === 'now'
              ? 'Owned now'
              : 'Bought later';
      cards.push({
        key: `${a.id}-sell`,
        target: { assetId: a.id, part: 'sell' },
        year: resolveWhen(a.sale, draft),
        tone: 'p',
        title: `Sell the ${nameOf(a)}`,
        detail: at,
      });
    }
  }
  for (const e of draft.futureEvents ?? []) {
    if (e.kind === 'life_insurance') continue;
    const year = resolveWhen(e.when, draft);
    const repeat = 'repeat' in e && e.repeat ? ` · every ${e.repeat.everyYears ?? '…'} years` : '';
    if (e.kind === 'renovation') {
      const a = (draft.ownedAssets ?? []).find((x) => x.id === e.assetId);
      cards.push({
        key: e.id,
        target: { eventId: e.id },
        year,
        tone: 'p',
        title: `Renovate the ${a ? nameOf(a) : 'property'}`,
        detail: `Adds ${dollars(e.addsToValueToday)} to its value`,
        amount: e.costToday === null ? '—' : `−${money(e.costToday)}`,
      });
    } else if (e.kind === 'inheritance_cash') {
      cards.push({
        key: e.id,
        target: { eventId: e.id },
        year,
        tone: 'in',
        title: 'Inheritance',
        detail: `For ${names[e.recipient]}`,
        amount: e.amountToday === null ? '—' : `+${money(e.amountToday)}`,
      });
    } else if (e.kind === 'extra_cost') {
      cards.push({
        key: e.id,
        target: { eventId: e.id },
        year,
        tone: 'out',
        title: e.name || 'Extra cost',
        detail: `Extra cost${repeat}`,
        amount: e.amountToday === null ? '—' : `−${money(e.amountToday)}`,
      });
    } else {
      cards.push({
        key: e.id,
        target: { eventId: e.id },
        year,
        tone: 'in',
        title: e.name || 'Money in',
        detail: `For ${names[e.recipient]}${e.taxable ? ' · taxable' : ''}${repeat}`,
        amount: e.amountToday === null ? '—' : `+${money(e.amountToday)}`,
      });
    }
  }
  return cards;
}

/** The year's problems from the last run: costs left out, and events that don't happen (EV6). */
function useProblems(): { leftOut: Map<string, number>; noYear: Set<string> } {
  const rows = usePlan((s) => s.result?.plan.rows);
  const leftOut = new Map<string, number>();
  const noYear = new Set<string>();
  for (const r of rows ?? []) {
    const share = r.events.leftOutIds.length
      ? r.events.unaffordableNom / r.events.leftOutIds.length
      : 0;
    for (const id of r.events.leftOutIds) leftOut.set(id, (leftOut.get(id) ?? 0) + share);
    for (const id of r.events.noYearIds) noYear.add(id);
  }
  return { leftOut, noYear };
}

/** The editor overlay: a side sheet on a desktop, a bottom sheet on a phone. Edits save as typed. */
function Sheet({
  title,
  tone,
  onClose,
  onRemove,
  children,
  footer,
}: {
  title: string;
  tone: Tone;
  onClose(): void;
  onRemove?: (() => void) | undefined;
  children: ReactNode;
  footer?: ReactNode;
}) {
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
          <Icon tone={tone} />
          <h2 id="fp-sheet-title" ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <button
            type="button"
            className="link fp-sheet-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="fp-sheet-body">
          {children}
          {footer}
        </div>
        <div className="fp-sheet-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
          <span style={{ flex: 1 }} />
          {onRemove && (
            <button type="button" className="btn" onClick={onRemove}>
              Remove
            </button>
          )}
        </div>
      </aside>
    </>,
    document.body,
  );
}

/** "Also in": copy what is open to other scenarios (EV16). */
function AlsoIn({ what }: { what: { eventId: string } | { assetId: string } }) {
  const scenarios = usePlan((s) => s.scenarios);
  const open = usePlan((s) => s.openScenarioId);
  const draft = usePlan((s) => s.inputs);
  const copy = usePlan((s) => s.copyToScenarios);
  const [picked, setPicked] = useState<string[]>([]);
  const [refused, setRefused] = useState<{ scenarioId: string; why: string }[]>([]);
  const others = scenarios.filter((e) => e.id !== open);
  if (others.length === 0) return null;
  const mine =
    'eventId' in what
      ? (draft.futureEvents ?? []).find((x) => x.id === what.eventId)
      : (draft.ownedAssets ?? []).find((x) => x.id === what.assetId);
  const stateIn = (inputs: PlanDraft) => {
    const theirs =
      'eventId' in what
        ? (inputs.futureEvents ?? []).find((x) => x.id === what.eventId)
        : (inputs.ownedAssets ?? []).find((x) => x.id === what.assetId);
    if (!theirs) return "doesn't have it";
    return JSON.stringify(theirs) === JSON.stringify(mine) ? 'has it' : 'has a different version';
  };
  return (
    <div className="fp-also" role="group" aria-label="Also in">
      <b>Also in</b>
      {others.map((e) => (
        <label key={e.id} className="fp-also-row">
          <input
            type="checkbox"
            checked={picked.includes(e.id)}
            onChange={(ev) =>
              setPicked(ev.target.checked ? [...picked, e.id] : picked.filter((x) => x !== e.id))
            }
          />
          {e.name || 'Scenario'}
          <span className="note">
            · {refused.find((r) => r.scenarioId === e.id)?.why ?? stateIn(e.inputs)}
          </span>
        </label>
      ))}
      <div>
        <button
          type="button"
          className="btn"
          disabled={picked.length === 0}
          onClick={() => {
            setRefused(copy(what, picked));
            setPicked([]);
          }}
        >
          Copy
        </button>
      </div>
    </div>
  );
}

/** A spouse choice for a recipient or an insured, hidden for one person. */
function SpouseChoice({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: 0 | 1;
  onChange(v: 0 | 1): void;
}) {
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  if (single) return null;
  return (
    <SegmentedChoice<'0' | '1'>
      legend={legend}
      options={[
        { value: '0', label: names[0]! },
        { value: '1', label: names[1]! },
      ]}
      value={String(value) as '0' | '1'}
      onChange={(v) => onChange(Number(v) as 0 | 1)}
    />
  );
}

/** The editor for one Future plans event, by kind. */
function EventFields({ e }: { e: FutureEvent }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const assets = usePlan((s) => s.inputs.ownedAssets ?? []);
  const p = `futureEvents.${e.id}`;
  const repeatFields = (ev: Extract<FutureEvent, { repeat?: unknown }>) => (
    <>
      <SegmentedChoice<'once' | 'repeat'>
        legend="How often"
        options={[
          { value: 'once', label: 'Once' },
          { value: 'repeat', label: 'Repeats' },
        ]}
        value={'repeat' in ev && ev.repeat ? 'repeat' : 'once'}
        onChange={(v) =>
          v === 'once'
            ? clearInput(`${p}.repeat`)
            : setInput(`${p}.repeat`, { everyYears: 1, until: { year: null } })
        }
      />
      {'repeat' in ev && ev.repeat && (
        <div className="fields-2">
          <AgeInput path={`${p}.repeat.everyYears`} label="Every (years)" min={1} max={50} />
          <TimingInput path={`${p}.repeat.until`} form="when" label="Until" />
        </div>
      )}
    </>
  );
  switch (e.kind) {
    case 'renovation':
      return (
        <>
          <label className="field">
            <span className="field-label">Property</span>
            <select value={e.assetId} onChange={(ev) => setInput(`${p}.assetId`, ev.target.value)}>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name || KIND_LABELS[a.kind]}
                </option>
              ))}
            </select>
          </label>
          <TimingInput path={`${p}.when`} form="when" />
          <div className="fields-2">
            <CurrencyInput path={`${p}.costToday`} label="Cost" />
            <CurrencyInput
              path={`${p}.addsToValueToday`}
              label="Adds to value"
              hint="Enter 0 if nothing."
              info="What it adds to the sale price. On a cottage or rental the whole cost also counts as its cost for tax."
            />
          </div>
          <p className="note">Paid from savings, then the property’s HELOC if savings run short.</p>
        </>
      );
    case 'inheritance_cash':
      return (
        <>
          <TimingInput path={`${p}.when`} form="when" />
          <CurrencyInput path={`${p}.amountToday`} label="Amount (today’s $)" />
          <SpouseChoice
            legend="For"
            value={e.recipient}
            onChange={(v) => setInput(`${p}.recipient`, v)}
          />
          <p className="note">Tax-free. Saved like money left over in a year.</p>
        </>
      );
    case 'life_insurance':
      return (
        <>
          <InsuredChoice e={e} />
          <div className="fields-2">
            <CurrencyInput
              path={`${p}.amount`}
              label="Pays"
              info="As on the policy: it doesn’t rise with inflation."
            />
            <CurrencyInput path={`${p}.premiumYear`} label="Premium" suffix="/ year" />
          </div>
          <AgeInput path={`${p}.endAge`} label="Ends at age" hint="Blank for a permanent policy." />
          <p className="note">
            Tax-free, to the survivor; with no survivor, to a named beneficiary outside probate.
          </p>
        </>
      );
    case 'extra_cost':
      return (
        <>
          <TextInput path={`${p}.name`} label="What" />
          <TimingInput path={`${p}.when`} form="when" />
          <CurrencyInput path={`${p}.amountToday`} label="Amount (today’s $)" />
          {repeatFields(e)}
          <p className="note">Paid from savings, then HELOC room if savings run short.</p>
        </>
      );
    default:
      return (
        <>
          <TextInput path={`${p}.name`} label="What" />
          <TimingInput path={`${p}.when`} form="when" />
          <CurrencyInput path={`${p}.amountToday`} label="Amount (today’s $)" />
          <SpouseChoice
            legend="For"
            value={e.recipient}
            onChange={(v) => setInput(`${p}.recipient`, v)}
          />
          <SegmentedChoice<'free' | 'taxable'>
            legend="Tax"
            options={[
              { value: 'free', label: 'Tax-free' },
              { value: 'taxable', label: 'Taxable income' },
            ]}
            value={e.taxable ? 'taxable' : 'free'}
            onChange={(v) => setInput(`${p}.taxable`, v === 'taxable')}
          />
          {repeatFields(e)}
          {e.repeat && (
            <SegmentedChoice<'grows' | 'fixed'>
              legend="Each time"
              options={[
                { value: 'grows', label: 'Grows with inflation' },
                { value: 'fixed', label: 'Same dollars' },
              ]}
              value={e.growsWithInflation === false ? 'fixed' : 'grows'}
              onChange={(v) => setInput(`${p}.growsWithInflation`, v === 'grows')}
            />
          )}
        </>
      );
  }
}

function InsuredChoice({ e }: { e: Extract<FutureEvent, { kind: 'life_insurance' }> }) {
  const setInput = usePlan((s) => s.setInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  if (single) return null;
  return (
    <SegmentedChoice<string>
      legend="Insured"
      options={[
        { value: '0', label: names[0]! },
        { value: '1', label: names[1]! },
        { value: 'joint_first', label: 'Both, first death' },
        { value: 'joint_second', label: 'Both, second death' },
      ]}
      value={String(e.insured)}
      onChange={(v) =>
        setInput(`futureEvents.${e.id}.insured`, v === '0' || v === '1' ? Number(v) : v)
      }
    />
  );
}

/** The grouped Add menu (the mockup): property, money in, money out, insurance. */
function AddMenu({ onAdded }: { onAdded(t: Target): void }) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<'buy' | 'inherit' | 'sell' | undefined>();
  const addEvent = usePlan((s) => s.addFutureEvent);
  const addAsset = usePlan((s) => s.addOwnedAsset);
  const setInput = usePlan((s) => s.setInput);
  const assets = usePlan((s) => s.inputs.ownedAssets ?? []);
  const events = usePlan((s) => s.inputs.futureEvents ?? NO_EVENTS);
  const kinds: AssetKind[] = ['home', 'cottage', 'rental'];
  const fullEvents = events.length >= MAX_FUTURE_EVENTS;
  const fullAssets = assets.length >= MAX_OWNED_ASSETS;
  const done = (t: Target | undefined) => {
    setOpen(false);
    setSub(undefined);
    if (t) onAdded(t);
  };
  const event = (kind: FutureEventKind) => {
    const id = addEvent(kind);
    done(id ? { eventId: id } : undefined);
  };
  const unsold = assets.filter((a) => !a.sale && !a.downsize);
  return (
    <div className="fp-add">
      <button
        type="button"
        className="btn btn-primary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        + Add a future plan
      </button>
      {open && (
        <div className="fp-menu" role="menu">
          <div className="fp-menu-group">Property</div>
          <button
            type="button"
            role="menuitem"
            disabled={fullAssets}
            onClick={() => setSub(sub === 'buy' ? undefined : 'buy')}
          >
            <Icon tone="p" />
            Buy a property
          </button>
          {sub === 'buy' &&
            kinds.map((k) => (
              <button
                key={k}
                type="button"
                role="menuitem"
                className="fp-menu-sub"
                onClick={() => {
                  const id = addAsset(k, 'bought');
                  done(id ? { assetId: id, part: 'acquire' } : undefined);
                }}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          <button
            type="button"
            role="menuitem"
            disabled={unsold.length === 0}
            onClick={() => setSub(sub === 'sell' ? undefined : 'sell')}
          >
            <Icon tone="p" />
            Sell or downsize
          </button>
          {sub === 'sell' &&
            unsold.map((a) => (
              <button
                key={a.id}
                type="button"
                role="menuitem"
                className="fp-menu-sub"
                onClick={() => {
                  setInput(`ownedAssets.${a.id}.sale`, { year: null });
                  done({ assetId: a.id, part: 'sell' });
                }}
              >
                {a.name || KIND_LABELS[a.kind]}
              </button>
            ))}
          <button
            type="button"
            role="menuitem"
            disabled={fullEvents || assets.length === 0}
            onClick={() => event('renovation')}
          >
            <Icon tone="p" />
            Renovate
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={fullAssets}
            onClick={() => setSub(sub === 'inherit' ? undefined : 'inherit')}
          >
            <Icon tone="p" />
            Inherit a property
          </button>
          {sub === 'inherit' &&
            kinds.map((k) => (
              <button
                key={k}
                type="button"
                role="menuitem"
                className="fp-menu-sub"
                onClick={() => {
                  const id = addAsset(k, 'inherited');
                  done(id ? { assetId: id, part: 'acquire' } : undefined);
                }}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          <div className="fp-menu-group">Money in</div>
          <button
            type="button"
            role="menuitem"
            disabled={fullEvents}
            onClick={() => event('inheritance_cash')}
          >
            <Icon tone="in" />
            Inheritance
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={fullEvents}
            onClick={() => event('extra_money_in')}
          >
            <Icon tone="in" />
            Other money in
          </button>
          <div className="fp-menu-group">Money out</div>
          <button
            type="button"
            role="menuitem"
            disabled={fullEvents}
            onClick={() => event('extra_cost')}
          >
            <Icon tone="out" />
            Extra cost
          </button>
          <div className="fp-menu-group">Insurance</div>
          <button
            type="button"
            role="menuitem"
            disabled={fullEvents}
            onClick={() => event('life_insurance')}
          >
            <Icon tone="ins" />
            Life insurance
          </button>
        </div>
      )}
    </div>
  );
}

export function FuturePlansTab() {
  const draft = usePlan((s) => s.inputs);
  const removeEvent = usePlan((s) => s.removeFutureEvent);
  const removeAsset = usePlan((s) => s.removeOwnedAsset);
  const clearInput = usePlan((s) => s.clearInput);
  const focus = usePlan((s) => s.focus);
  const names = [useSpouseName(0), useSpouseName(1)];
  const [target, setTarget] = useState<Target | undefined>();
  const { leftOut, noYear } = useProblems();
  // A link to an event (a notice, a difference) opens its editor.
  useEffect(() => {
    const m = focus ? /^futureEvents\.([^.]+)/.exec(focus) : null;
    if (m) setTarget({ eventId: m[1]! });
  }, [focus]);
  const cards = cardsOf(draft, names);
  const policies = (draft.futureEvents ?? []).filter((e) => e.kind === 'life_insurance');
  const years = [...new Set(cards.map((c) => c.year))].sort(
    (a, b) => (a ?? -Infinity) - (b ?? -Infinity),
  );
  const agesIn = (y: number | undefined) =>
    y === undefined
      ? ''
      : draft.spouses
          .map((sp, i) => (sp.birthYear === null ? undefined : `${names[i]} ${y - sp.birthYear}`))
          .filter(Boolean)
          .join(' · ');
  const openEvent =
    target && 'eventId' in target
      ? (draft.futureEvents ?? []).find((e) => e.id === target.eventId)
      : undefined;
  const openAsset =
    target && 'assetId' in target
      ? (draft.ownedAssets ?? []).find((a) => a.id === target.assetId)
      : undefined;
  const statusOf = (c: Card) => {
    const id = 'eventId' in c.target ? c.target.eventId : undefined;
    if (id && leftOut.has(id))
      return { pill: 'Can’t be paid · left out', note: `${money(leftOut.get(id)!)} short` };
    if (id && noYear.has(id)) return { pill: 'Doesn’t happen in the plan', note: undefined };
    return undefined;
  };
  return (
    <div className="content">
      <section className="card fp" aria-labelledby="fp-h">
        <div className="fp-head">
          <div>
            <h2 id="fp-h" className="card-title">
              Future plans
            </h2>
            <p className="card-sub">
              What the plan expects to happen later, by year. Amounts in today’s dollars.
            </p>
          </div>
          <AddMenu onAdded={setTarget} />
        </div>
        {policies.map((e) => (
          <button
            type="button"
            key={e.id}
            className="fp-ongoing"
            data-path={`futureEvents.${e.id}`}
            onClick={() => setTarget({ eventId: e.id })}
          >
            <Icon tone="ins" />
            <span className="fp-card-text">
              <span className="fp-label">Ongoing</span>
              <b>
                Life insurance on {typeof e.insured === 'number' ? names[e.insured] : 'both of you'}
              </b>
              <span className="note">
                {e.endAge ? `Term to ${e.endAge}` : 'Permanent'} · {dollars(e.premiumYear)} a year
              </span>
            </span>
            <span className="fp-amount">{dollars(e.amount)}</span>
          </button>
        ))}
        {cards.length === 0 && policies.length === 0 && (
          <p className="note">
            Nothing planned yet. Add a purchase, a sale, a renovation, an inheritance or other money
            in or out.
          </p>
        )}
        <ol className="fp-timeline">
          {years.map((y) => (
            <li key={y ?? 'none'} className="fp-year">
              <div className="fp-when">
                <b>{y ?? 'Year not set'}</b>
                <small>{agesIn(y)}</small>
              </div>
              <div className="fp-items">
                {cards
                  .filter((c) => c.year === y)
                  .map((c) => {
                    const st = statusOf(c);
                    return (
                      <button
                        type="button"
                        key={c.key}
                        className="fp-card"
                        data-path={
                          'eventId' in c.target
                            ? `futureEvents.${c.target.eventId}`
                            : `ownedAssets.${c.target.assetId}`
                        }
                        onClick={() => setTarget(c.target)}
                      >
                        <Icon tone={c.tone} />
                        <span className="fp-card-text">
                          <b>{c.title}</b>
                          <span className="note">{c.detail}</span>
                          {st && <span className="fp-pill">{st.pill}</span>}
                        </span>
                        <span className={`fp-amount fp-amount-${c.tone}`}>
                          {c.amount}
                          {(st?.note ?? c.amountNote) && <small>{st?.note ?? c.amountNote}</small>}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </li>
          ))}
        </ol>
      </section>
      {openEvent && (
        <Sheet
          title={KIND_TITLES[openEvent.kind]}
          tone={
            openEvent.kind === 'renovation'
              ? 'p'
              : openEvent.kind === 'extra_cost'
                ? 'out'
                : openEvent.kind === 'life_insurance'
                  ? 'ins'
                  : 'in'
          }
          onClose={() => setTarget(undefined)}
          onRemove={() => {
            setTarget(undefined);
            removeEvent(openEvent.id);
          }}
          footer={<AlsoIn what={{ eventId: openEvent.id }} />}
        >
          <EventFields e={openEvent} />
        </Sheet>
      )}
      {openAsset && target && 'part' in target && (
        <Sheet
          title={
            target.part === 'sell'
              ? `Sell or downsize the ${openAsset.name || KIND_LABELS[openAsset.kind]}`
              : openAsset.name || KIND_LABELS[openAsset.kind]
          }
          tone="p"
          onClose={() => setTarget(undefined)}
          onRemove={() => {
            setTarget(undefined);
            if (target.part === 'acquire') removeAsset(openAsset.id);
            else {
              if (openAsset.sale) clearInput(`ownedAssets.${openAsset.id}.sale`);
              if (openAsset.downsize) clearInput(`ownedAssets.${openAsset.id}.downsize`);
            }
          }}
          footer={
            openAsset.owned !== 'now' ? <AlsoIn what={{ assetId: openAsset.id }} /> : undefined
          }
        >
          {target.part === 'acquire' ? (
            <AssetEditor a={openAsset} place="future" />
          ) : (
            <Selling a={openAsset} />
          )}
        </Sheet>
      )}
    </div>
  );
}
