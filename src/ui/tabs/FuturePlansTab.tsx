// Future plans (design: Future plans (EV), Screens; Stage EV; the approved
// mockup docs/designs/mockups/ux/future-plans.html, EV18): one timeline of
// what the plan expects to happen later, grouped by year, with life insurance
// in an "Ongoing" strip above it. Each card opens its editor in a side sheet (a
// bottom sheet on a phone); "+ Add a future plan" opens one grouped menu. A
// purchase, an inheritance of property, and a sale or downsize live on the
// property itself (EV2); the other kinds are `futureEvents`.
import { useEffect, useState } from 'react';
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
import { ChoiceRow, FormSection, Nested, SelectRow, SwitchRow, WhoRow } from '../inputs/FormRows';
import { TimingInput } from '../inputs/TimingInput';
import { Sheet, ToneIcon as Icon, type Tone } from '../EditorSheet';
import { AssetEditor, KIND_LABELS, Selling, useBuyNextHome, withoutSteps } from './PropertyEditor';
import {
  saleComesFirst,
  stepOf,
  stepYear,
  unansweredHome,
  type Unanswered,
} from '../../state/homeSteps';
import { todayIn } from '../config';
import { leftOutPart } from '../results/leftOut';

type Asset = PlanDraft['ownedAssets'][number];
type FutureEvent = NonNullable<PlanDraft['futureEvents']>[number];
const NO_EVENTS: FutureEvent[] = [];

/** What a card opens: a Future plans event, or a property's purchase, inheritance, or what happens to it later. */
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
    } else if (a.rentOut) {
      cards.push({
        key: `${a.id}-sell`,
        target: { assetId: a.id, part: 'sell' },
        year: resolveWhen(a.rentOut.when, draft),
        tone: 'p',
        title: `Rent out the ${nameOf(a)}`,
        detail: `${dollars(a.rentOut.rentMonthlyToday)} a month in rent`,
      });
    }
    // After a downsize or a move, its own row (HC1, HC2).
    if (a.sale && (a.downsize || a.rentOut)) {
      const from = stepYear(a, draft);
      cards.push({
        key: `${a.id}-later`,
        target: { assetId: a.id, part: 'sell' },
        year: resolveWhen(a.sale, draft),
        tone: 'p',
        title: a.downsize ? 'Sell the next home' : `Sell the ${nameOf(a)}`,
        detail: saleComesFirst(a, draft)
          ? 'Before anything else happens to it'
          : a.downsize
            ? 'After the downsize'
            : from
              ? `A rental since ${from}`
              : 'After renting it out',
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

/**
 * The last run's problems: costs and properties left out, with what was missing in today's
 * dollars, and events that don't happen (EV6, PU1).
 */
function useProblems(): { leftOut: Map<string, number>; noYear: Set<string> } {
  const rows = usePlan((s) => s.result?.plan.rows);
  const draft = usePlan((s) => s.inputs);
  const leftOut = new Map<string, number>();
  const noYear = new Set<string>();
  const toToday = todayIn(draft.ruleOverrides, rows?.[0]?.year ?? 0);
  for (const r of rows ?? []) {
    const missing = (id: string) => toToday(r.events.leftOutNom[id] ?? 0, r.year);
    for (const id of r.events.leftOutIds) {
      leftOut.set(id, (leftOut.get(id) ?? 0) + missing(id));
    }
    // A property's card: its purchase, or its downsize (PU1, PU3).
    for (const id of r.events.leftOutAssetIds) {
      const a = (draft.ownedAssets ?? []).find((x) => x.id === id);
      if (!a) continue;
      const bought = leftOutPart(a, r.year, draft) === 'purchase';
      leftOut.set(`${id}-${bought ? 'acquire' : 'sell'}`, missing(id));
      // Never bought, so never sold either.
      if (bought) {
        noYear.add(`${id}-sell`);
        noYear.add(`${id}-later`);
        // The current home isn't rented out without the next one (HC4).
        for (const h of a.kind === 'home' ? (draft.ownedAssets ?? []) : []) {
          if (h.rentOut && resolveWhen(h.rentOut.when, draft) === r.year)
            noYear.add(`${h.id}-sell`);
        }
      }
    }
    for (const id of r.events.noYearIds) noYear.add(id);
  }
  // A sale at the first death or when care starts that comes first (HC1).
  for (const a of draft.ownedAssets ?? []) {
    if (saleComesFirst(a, draft)) noYear.add(`${a.id}-sell`);
  }
  return { leftOut, noYear };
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
    <FormSection title="Also in" side="Copies it as it is now">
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
    </FormSection>
  );
}

const IN_TODAYS = 'In today’s dollars';

type Repeating = Extract<FutureEvent, { repeat?: unknown }>;

/** How many times it happens, once its first and last years are known. */
function timesOf(e: Repeating, draft: PlanDraft): string | undefined {
  const every = e.repeat?.everyYears;
  const from = resolveWhen(e.when, draft);
  const until = e.repeat ? resolveWhen(e.repeat.until, draft) : undefined;
  if (!every || from === undefined || until === undefined || until < from) return undefined;
  const n = Math.floor((until - from) / every) + 1;
  return n === 1 ? 'Once' : `${n} times`;
}

function RepeatSection({ e }: { e: Repeating }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const draft = usePlan((s) => s.inputs);
  const p = `futureEvents.${e.id}`;
  return (
    <FormSection title="Repeats" side={timesOf(e, draft)}>
      <SwitchRow
        label="Happens more than once"
        checked={!!e.repeat}
        onChange={(on) =>
          on
            ? setInput(`${p}.repeat`, { everyYears: 1, until: { year: null } })
            : clearInput(`${p}.repeat`)
        }
      />
      {e.repeat && (
        <Nested label="How it repeats">
          <AgeInput path={`${p}.repeat.everyYears`} label="Every (years)" min={1} max={50} />
          <TimingInput path={`${p}.repeat.until`} form="when" label="Until" />
          {e.kind === 'extra_money_in' && (
            <SelectRow
              label="Each time"
              options={[
                { value: 'grows', label: 'With inflation' },
                { value: 'fixed', label: 'Same dollars' },
              ]}
              value={e.growsWithInflation === false ? 'fixed' : 'grows'}
              onChange={(v) => setInput(`${p}.growsWithInflation`, v === 'grows')}
            />
          )}
        </Nested>
      )}
    </FormSection>
  );
}

/** The form for one Future plans event, by kind: what and when, how much, then what is optional. */
function EventFields({ e }: { e: FutureEvent }) {
  const setInput = usePlan((s) => s.setInput);
  const assets = usePlan((s) => s.inputs.ownedAssets ?? []);
  const p = `futureEvents.${e.id}`;
  switch (e.kind) {
    case 'renovation':
      return (
        <>
          <FormSection title="What and when">
            <SelectRow
              label="Property"
              options={assets.map((a) => ({ value: a.id, label: a.name || KIND_LABELS[a.kind] }))}
              value={e.assetId}
              onChange={(v) => setInput(`${p}.assetId`, v)}
            />
            <TimingInput path={`${p}.when`} form="when" />
          </FormSection>
          <FormSection
            title="How much"
            info="Paid from savings, then the property’s HELOC if savings run short."
          >
            <CurrencyInput path={`${p}.costToday`} label="Cost" hint={IN_TODAYS} />
            <CurrencyInput
              path={`${p}.addsToValueToday`}
              label="Adds to value"
              hint="Enter 0 if nothing"
              info="What it adds to the sale price. On a cottage or rental the whole cost also counts as its cost for tax."
            />
          </FormSection>
        </>
      );
    case 'inheritance_cash':
      return (
        <>
          <FormSection title="Who and when">
            <WhoRow
              label="For"
              value={e.recipient}
              onChange={(v) => setInput(`${p}.recipient`, v)}
            />
            <TimingInput path={`${p}.when`} form="when" />
          </FormSection>
          <FormSection title="How much" info="Tax-free. Saved like money left over in a year.">
            <CurrencyInput path={`${p}.amountToday`} label="Amount" hint={IN_TODAYS} />
          </FormSection>
        </>
      );
    case 'life_insurance':
      return <PolicyFields e={e} />;
    case 'extra_cost':
      return (
        <>
          <FormSection title="What and when">
            <TextInput path={`${p}.name`} label="What" />
            <TimingInput path={`${p}.when`} form="when" />
          </FormSection>
          <FormSection
            title="How much"
            info="Paid from savings, then HELOC room if savings run short."
          >
            <CurrencyInput path={`${p}.amountToday`} label="Amount" hint={IN_TODAYS} />
          </FormSection>
          <RepeatSection e={e} />
        </>
      );
    default:
      return (
        <>
          <FormSection title="What and when">
            <TextInput path={`${p}.name`} label="What" />
            <TimingInput path={`${p}.when`} form="when" />
            <WhoRow
              label="For"
              value={e.recipient}
              onChange={(v) => setInput(`${p}.recipient`, v)}
            />
          </FormSection>
          <FormSection title="How much">
            <CurrencyInput path={`${p}.amountToday`} label="Amount" hint={IN_TODAYS} />
            <ChoiceRow
              label="Tax"
              options={[
                { value: 'free', label: 'Tax-free' },
                { value: 'taxable', label: 'Taxable' },
              ]}
              value={e.taxable ? 'taxable' : 'free'}
              onChange={(v) => setInput(`${p}.taxable`, v === 'taxable')}
            />
          </FormSection>
          <RepeatSection e={e} />
        </>
      );
  }
}

function PolicyFields({ e }: { e: Extract<FutureEvent, { kind: 'life_insurance' }> }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const p = `futureEvents.${e.id}`;
  const term = e.endAge !== undefined;
  return (
    <>
      <FormSection
        title="The policy"
        info="Tax-free, to the survivor; with no survivor, to a named beneficiary outside probate."
      >
        {!single && (
          <SelectRow
            label="Insured"
            options={[
              { value: '0', label: names[0]! },
              { value: '1', label: names[1]! },
              { value: 'joint_first', label: 'Both, first death' },
              { value: 'joint_second', label: 'Both, second death' },
            ]}
            value={String(e.insured)}
            onChange={(v) => setInput(`${p}.insured`, v === '0' || v === '1' ? Number(v) : v)}
          />
        )}
        <CurrencyInput
          path={`${p}.amount`}
          label="Pays"
          info="As on the policy: it doesn’t rise with inflation."
        />
        <ChoiceRow
          label="Lasts"
          options={[
            { value: 'term', label: 'To an age' },
            { value: 'life', label: 'For life' },
          ]}
          value={term ? 'term' : 'life'}
          onChange={(v) =>
            v === 'life' ? clearInput(`${p}.endAge`) : !term && setInput(`${p}.endAge`, null)
          }
        />
        {term && <AgeInput path={`${p}.endAge`} label="Ends at age" />}
      </FormSection>
      <FormSection title="What it costs">
        <CurrencyInput path={`${p}.premiumYear`} label="Premium" suffix="/ year" />
      </FormSection>
    </>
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
  const unsold = assets.filter((a) => stepOf(a) === undefined);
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
            Sell, downsize or rent out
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

/** The home the plan leaves with nowhere to live next, and a button for each answer (HC5). */
function NoHomeNotice({ home, open }: { home: Unanswered; open(t: Target): void }) {
  const setInput = usePlan((s) => s.setInput);
  const buyNext = useBuyNextHome();
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const { asset, year, how } = home;
  const path = `ownedAssets.${asset.id}.housingAfter`;
  return (
    <div className="fp-notice" role="note" aria-labelledby="fp-no-home">
      <b id="fp-no-home">No home from {year}, and no rent counted</b>
      <p>
        Under these assumptions you {how === 'rented' ? 'rent out' : 'sell'} the{' '}
        {asset.name || KIND_LABELS[asset.kind]} in {year}, and the plan has nowhere else for you to
        live. Results look better than they would with housing costs.
      </p>
      <div className="fp-notice-actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setInput(path, { rentMonthlyToday: null });
            open({ assetId: asset.id, part: 'sell' });
          }}
        >
          Add rent
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const id = buyNext(asset);
            if (id) open({ assetId: id, part: 'acquire' });
          }}
        >
          Buy a home
        </button>
        <button type="button" className="btn" onClick={() => setInput(path, { none: true })}>
          {single ? 'I' : 'We'} won’t pay for housing
        </button>
      </div>
    </div>
  );
}

/** "2036 · rent it out, then sell in 2046": the plan for a property so far. */
function stepsSummary(a: Asset, draft: PlanDraft): string {
  const what = { sell: 'sell', downsize: 'downsize', rent: 'rent it out' }[stepOf(a) ?? 'sell'];
  const sold = a.downsize || a.rentOut ? resolveWhen(a.sale, draft) : undefined;
  return `${stepYear(a, draft) ?? 'Year not set'} · ${what}${sold ? `, then sell in ${sold}` : ''}`;
}

/** "2031 · $620,000": what a form's heading says it holds so far. */
function cardSummary(c: Card | undefined): string | undefined {
  if (!c) return undefined;
  const parts = [c.year ?? 'Year not set', c.amount];
  return parts.filter((x) => x !== undefined && x !== '—').join(' · ');
}

function eventSummary(e: FutureEvent, cards: Card[], names: string[]): string | undefined {
  if (e.kind !== 'life_insurance') return cardSummary(cards.find((c) => c.key === e.id));
  const who = typeof e.insured === 'number' ? names[e.insured] : 'both of you';
  const pays = e.amount === null ? '' : `${dollars(e.amount)} `;
  return `On ${who} · ${pays}${e.endAge ? `to age ${e.endAge}` : 'for life'}`;
}

export function FuturePlansTab() {
  const draft = usePlan((s) => s.inputs);
  const removeEvent = usePlan((s) => s.removeFutureEvent);
  const removeAsset = usePlan((s) => s.removeOwnedAsset);
  const setInput = usePlan((s) => s.setInput);
  const focus = usePlan((s) => s.focus);
  const names = [useSpouseName(0), useSpouseName(1)];
  const [target, setTarget] = useState<Target | undefined>();
  const { leftOut, noYear } = useProblems();
  // A link to an event (a notice, a difference) opens its editor.
  useEffect(() => {
    const event = focus ? /^futureEvents\.([^.]+)/.exec(focus) : null;
    if (event) setTarget({ eventId: event[1]! });
    // A property's sale, or a property that joins the plan later, opens its form here (EV2).
    const asset = focus ? /^ownedAssets\.([^.]+)(?:\.(\w+))?/.exec(focus) : null;
    const a = asset && (draft.ownedAssets ?? []).find((x) => x.id === asset[1]);
    if (a) setTarget({ assetId: a.id, part: a.owned === 'now' ? 'sell' : 'acquire' });
    // Only when a link is followed, not on every edit after it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);
  const cards = cardsOf(draft, names);
  const noHome = unansweredHome(draft);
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
    if (leftOut.has(c.key))
      return { pill: 'Can’t be paid · left out', note: `${money(leftOut.get(c.key)!)} short` };
    if (noYear.has(c.key)) return { pill: 'Doesn’t happen in the plan', note: undefined };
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
        {noHome && <NoHomeNotice home={noHome} open={setTarget} />}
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
          subtitle={eventSummary(openEvent, cards, names)}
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
        >
          <EventFields e={openEvent} />
          <AlsoIn what={{ eventId: openEvent.id }} />
        </Sheet>
      )}
      {openAsset && target && 'part' in target && (
        <Sheet
          title={
            target.part === 'sell'
              ? `${openAsset.kind === 'home' ? 'Sell, downsize or rent out' : 'Sell'} the ${openAsset.name || KIND_LABELS[openAsset.kind]}`
              : openAsset.name || KIND_LABELS[openAsset.kind]
          }
          subtitle={
            target.part === 'sell'
              ? stepsSummary(openAsset, draft)
              : cardSummary(cards.find((c) => c.key === `${openAsset.id}-acquire`))
          }
          tone="p"
          onClose={() => setTarget(undefined)}
          onRemove={() => {
            setTarget(undefined);
            if (target.part === 'acquire') removeAsset(openAsset.id);
            else setInput(`ownedAssets.${openAsset.id}`, withoutSteps(openAsset));
          }}
        >
          {target.part === 'acquire' ? <AssetEditor a={openAsset} /> : <Selling a={openAsset} />}
          {openAsset.owned !== 'now' && <AlsoIn what={{ assetId: openAsset.id }} />}
        </Sheet>
      )}
    </div>
  );
}
