// Assets (design: Screens, Assets tab and the changes to other tabs; Stage A):
// one open card, laid out like Savings' Accounts: a table of owned assets, an
// editor row for one asset at a time with its kind's fields in labelled
// groups, and a button per kind to add one. Since Stage EV (EV2) it shows only
// properties owned now; purchases, inheritances, sales and downsizes are on
// Future plans, which reuses this file's editor and selling fields.
import { useEffect, useState, type ReactNode } from 'react';
import { CHOICE_NAMES } from '../results/differenceFormat';
import { MAX_OWNED_ASSETS } from '../../engine/constants';
import type { AssetKind } from '../../engine/types';
import { ADDABLE_ASSET_KINDS, BORROWING_KINDS, newPropertyLoan } from '../../state/defaults';
import type { PlanDraft } from '../../state/draft';
import { money } from '../../state/format';
import { getAt } from '../../state/draft';
import { usePlan } from '../../state/react';
import { RuleValue, useSpouseName } from '../common';
import { AgeInput } from '../inputs/AgeInput';
import { CurrencyInput } from '../inputs/CurrencyInput';
import { InfoNote } from '../inputs/Field';
import { TextInput } from '../inputs/Field';
import { PercentInput } from '../inputs/PercentInput';
import { SegmentedChoice } from '../inputs/SegmentedChoice';
import { FullScreenEditor, usePhone } from '../phone';
import { careSaleYear } from './spendingTotals';
import { TimingInput } from '../inputs/TimingInput';

type Asset = PlanDraft['ownedAssets'][number];
type Renewal = { year: number | null; rate: number | null };

export const KIND_LABELS: Record<AssetKind, string> = {
  home: 'Home',
  cottage: 'Cottage or second home',
  rental: 'Rental property',
  vehicle: 'Vehicle',
  other: 'Other asset',
};

type Loan = NonNullable<Asset['borrowing']>;

const LOAN_LABELS: Record<Loan['kind'], string> = CHOICE_NAMES.loanKind;

/** "Sold 2041", "Downsize in 2041 to $600,000", "Replacement $45,000 every 10 years". */
function whatHappens(a: Asset): string {
  // A sale or downsize of a property owned now is set on Future plans (EV2).
  if (a.owned === 'now' && (a.sale || a.downsize)) {
    const when = a.downsize
      ? (a.downsize.year ?? (a.downsize.when ? 'at an age' : '…'))
      : a.sale && 'atFirstDeath' in a.sale
        ? 'at the first death'
        : a.sale && 'whenCareStarts' in a.sale
          ? 'when care starts'
          : a.sale && 'year' in a.sale
            ? (a.sale.year ?? '…')
            : 'at an age';
    return `${a.downsize ? 'Downsized' : 'Sold'} ${typeof when === 'number' ? `in ${when}` : when}, see Future plans`;
  }
  const parts: string[] = [];
  if (a.owned !== 'now' && 'purchaseYear' in a.owned && a.owned.purchaseYear !== null)
    parts.push(`Bought ${a.owned.purchaseYear}`);
  if (a.rent?.monthlyToday) parts.push(`Rent ${money(a.rent.monthlyToday)} a month`);
  if (a.downsize) {
    parts.push(
      `Downsize in ${a.downsize.year ?? '…'} to ${a.downsize.toPriceToday === null ? '…' : money(a.downsize.toPriceToday)}`,
    );
  } else if (a.sale && 'atFirstDeath' in a.sale) {
    parts.push('Sold at the first death');
  } else if (a.sale && 'year' in a.sale) {
    parts.push(`Sold ${a.sale.year ?? '…'}`);
  } else if (a.replacement) {
    const price = a.replacement.priceToday === null ? '…' : money(a.replacement.priceToday);
    parts.push(`Replacement ${price} every ${a.replacement.everyYears ?? '…'} years`);
  } else {
    parts.push('Kept');
  }
  const b = a.borrowing;
  if (b) {
    const from = b.kind === 'reverse_mortgage' && b.fromAge ? ` from age ${b.fromAge}` : '';
    parts.push(`${LOAN_LABELS[b.kind]}${from}`);
  }
  return parts.join(' · ');
}

/** One labelled group of the editor: the heading and its note on the left, the fields on the right. */
function Group({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="asset-group" role="group" aria-label={title}>
      <div className="asset-group-head">
        <h4>{title}</h4>
        {note && <p className="note">{note}</p>}
      </div>
      <div className="asset-group-body">{children}</div>
    </div>
  );
}

/**
 * A folded row of the Home form (UX6, the Assets mockup): the title and a
 * one-word status; open when it holds a value, and opened by a link to a field
 * inside it (any input path starting with one of `prefixes`).
 */
function Fold({
  title,
  status,
  holds,
  prefixes,
  children,
}: {
  title: string;
  status: string;
  holds: boolean;
  prefixes: string[];
  children: ReactNode;
}) {
  const focus = usePlan((s) => s.focus);
  const wanted = focus !== undefined && prefixes.some((x) => focus.startsWith(x));
  const [open, setOpen] = useState(holds || wanted);
  useEffect(() => {
    if (wanted) setOpen(true);
  }, [wanted, focus]);
  return (
    <div className="asset-fold">
      <button
        type="button"
        className="asset-fold-head"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="asset-fold-title">{title}</span>
        <span className="note">{status}</span>
        <span className="chev" aria-hidden="true">
          {open ? '▾' : '›'}
        </span>
      </button>
      {open && <div className="asset-fold-body">{children}</div>}
    </div>
  );
}

function OwnerChoice({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  // One person owns everything (S2).
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  if (single) return null;
  return (
    <SegmentedChoice
      legend="Owner"
      options={[
        { value: '0', label: names[0]! },
        { value: '1', label: names[1]! },
        { value: 'joint', label: 'Joint' },
      ]}
      value={String(a.owner)}
      onChange={(v) => setInput(`ownedAssets.${a.id}.owner`, v === 'joint' ? 'joint' : Number(v))}
    />
  );
}

function OtherUse({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  if (a.kind !== 'other') return null;
  return (
    <SegmentedChoice
      legend="Held for"
      options={[
        { value: 'personal', label: CHOICE_NAMES.otherUse.personal },
        { value: 'investment', label: CHOICE_NAMES.otherUse.investment },
      ]}
      value={a.otherUse ?? 'personal'}
      onChange={(v) => setInput(`ownedAssets.${a.id}.otherUse`, v)}
    />
  );
}

function Basics({ a }: { a: Asset }) {
  const p = `ownedAssets.${a.id}`;
  const needsCost = a.kind === 'cottage' || a.kind === 'rental' || a.kind === 'other';
  const note =
    a.kind === 'home'
      ? 'Principal residence: no capital gains tax on the home, so no original cost is needed.'
      : a.kind === 'vehicle'
        ? 'A vehicle has no capital gains tax.'
        : 'What was paid sets the capital gain when it is sold.';
  return (
    <Group title="The asset" note={note}>
      <div className="fields-3">
        <TextInput path={`${p}.name`} label="Name" />
        {a.owned === 'now' && <CurrencyInput path={`${p}.valueToday`} label="Value today" />}
        {a.owned === 'now' && needsCost && (
          <CurrencyInput
            path={`${p}.originalCostPaidNom`}
            label="What was paid for it"
            hint="The dollars actually paid."
          />
        )}
      </div>
      <div className="choice-row">
        <OwnerChoice a={a} />
        <OtherUse a={a} />
      </div>
      {a.owned !== 'now' && 'inherited' in a.owned && (
        <div className="fields-3">
          <TimingInput path={`${p}.owned.inherited`} form="when" label="Inherited" />
          <CurrencyInput
            path={`${p}.owned.valueToday`}
            label="Value then (today’s $)"
            info="Also its cost for tax. Rises with inflation to the year it is inherited."
          />
        </div>
      )}
      {a.owned !== 'now' && !('inherited' in a.owned) && (
        <div className="fields-3">
          <TimingInput path={`${p}.owned`} form="purchase" label="Bought" />
          <CurrencyInput
            path={`${p}.owned.priceToday`}
            label="Price (today’s $)"
            info="Rises with inflation to the purchase year."
          />
          <BuyingCost path={p} />
        </div>
      )}
    </Group>
  );
}

/** Closing costs on a purchase or a downsize's new home (A30). */
function BuyingCost({ path }: { path: string }) {
  return (
    <PercentInput
      path={`${path}.buyingCostPct`}
      label="Buying costs"
      stored="fraction"
      info="Land transfer tax, legal fees and other closing costs, as a share of the price. Paid with the purchase and added to its original cost."
    />
  );
}

/** Commission and legal fees on a sale or a downsize (A30). */
function SellingCost({ path }: { path: string }) {
  return (
    <PercentInput
      path={`${path}.sellingCostPct`}
      label="Selling costs"
      stored="fraction"
      info="Real estate commission, legal fees and other costs, as a share of the sale price. They come off the proceeds and the capital gain."
    />
  );
}

function Growth({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const p = `ownedAssets.${a.id}.growth`;
  const vehicle = a.kind === 'vehicle';
  if (vehicle) {
    // A vehicle only loses value: the rate is entered as depreciation, a positive
    // share, and kept as a negative yearly change.
    return (
      <Group
        title="Depreciation"
        note="A vehicle loses this share of its value every year; its value never falls below $0."
      >
        <div className="fields-3">
          <PercentInput path={`${p}.rate`} label="Loses each year" stored="fraction" negate />
        </div>
      </Group>
    );
  }
  return (
    <Group
      title="Value over time"
      note={
        <>
          Inflation in this plan: <RuleValue ruleKey="market.inflation" /> a year. A value never
          falls below $0.
        </>
      }
    >
      <SegmentedChoice
        legend="Yearly change in value"
        hideLegend
        options={[
          { value: 'inflation', label: CHOICE_NAMES.growthMode.inflation },
          { value: 'inflation_plus', label: CHOICE_NAMES.growthMode.inflation_plus },
          { value: 'fixed', label: CHOICE_NAMES.growthMode.fixed },
        ]}
        value={a.growth.mode}
        onChange={(mode) =>
          setInput(p, mode === 'inflation' ? { mode } : { mode, rate: a.growth.rate ?? null })
        }
      />
      {a.growth.mode !== 'inflation' && (
        <div className="fields-3">
          <PercentInput
            path={`${p}.rate`}
            label={a.growth.mode === 'fixed' ? 'Yearly change' : 'Above or below inflation'}
            stored="fraction"
          />
        </div>
      )}
    </Group>
  );
}

function Rent({ a }: { a: Asset }) {
  if (a.kind !== 'rental') return null;
  const p = `ownedAssets.${a.id}.rent`;
  return (
    <Group title="Rent" note="Rent and these expenses rise with inflation.">
      <div className="fields-3">
        <CurrencyInput path={`${p}.monthlyToday`} label="Monthly rent" />
        <CurrencyInput
          path={`${p}.otherExpensesYearToday`}
          label="Other rental expenses (yearly)"
        />
      </div>
    </Group>
  );
}

function Costs({ a }: { a: Asset }) {
  if (a.kind === 'vehicle') return null;
  const p = `ownedAssets.${a.id}.costs`;
  return (
    <Group
      title="Yearly costs"
      note="These rise with inflation. Spending shows a notice naming them, so they aren’t counted twice."
    >
      <div className="fields-4">
        <CurrencyInput path={`${p}.propertyTaxYearToday`} label="Property tax" />
        <CurrencyInput path={`${p}.insuranceYearToday`} label="Insurance" />
        <CurrencyInput path={`${p}.maintenanceYearToday`} label="Upkeep" />
        <CurrencyInput path={`${p}.utilitiesYearToday`} label="Utilities" />
      </div>
    </Group>
  );
}

/** A tick box that adds or clears a mortgage at `path`, then its three fields. */
function MortgageFields({
  path,
  present,
  tick,
  empty,
  fields,
  renews,
}: {
  path: string;
  present: boolean;
  tick: string;
  empty: Record<string, null>;
  fields: [balance: string, payment: string, balanceLabel: string, paymentLabel: string];
  /** The mortgage's renewals (Stage D, D6): real estate only. */
  renews?: boolean;
}) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const [balance, payment, balanceLabel, paymentLabel] = fields;
  return (
    <>
      <label className="check">
        <input
          type="checkbox"
          checked={present}
          onChange={(e) => (e.target.checked ? setInput(path, empty) : clearInput(path))}
        />
        {tick}
      </label>
      {present && (
        <div className="fields-3">
          <CurrencyInput path={`${path}.${balance}`} label={balanceLabel} />
          <PercentInput path={`${path}.rate`} label="Rate" stored="fraction" />
          <CurrencyInput path={`${path}.${payment}`} label={paymentLabel} />
        </div>
      )}
      {present && renews && <RenewalsFold path={`${path}.renewals`} />}
    </>
  );
}

/** The most renewals one mortgage can list (the plan schema's limit). */
const MAX_RENEWALS = 10;

/**
 * A mortgage's renewals (Stage D, D6): a year and a new rate each. The payment
 * is worked out again so the mortgage still ends when it would have.
 */
function Renewals({ path }: { path: string }) {
  const list = usePlan((s) => getAt(s.inputs, path) as Renewal[] | undefined) ?? [];
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const remove = (k: number) => {
    const rest = list.filter((_, i) => i !== k);
    if (rest.length === 0) clearInput(path);
    else setInput(path, rest);
  };
  return (
    <div className="renewals" role="group" aria-label="Renewals" style={{ marginTop: 12 }}>
      {list.length > 0 && (
        <p className="note" style={{ marginBottom: 8 }}>
          <InfoNote about="renewals" text="How renewals work">
            At each renewal the payment changes so the mortgage is still paid off when it would have
            been.
          </InfoNote>
        </p>
      )}
      {list.map((_, k) => (
        <div className="fields-3" key={k}>
          <AgeInput path={`${path}.${k}.year`} label={`Renewal ${k + 1} year`} />
          <PercentInput
            path={`${path}.${k}.rate`}
            label={`Renewal ${k + 1} rate`}
            stored="fraction"
          />
          <button
            type="button"
            className="link"
            aria-label={`Remove renewal ${k + 1}`}
            onClick={() => remove(k)}
          >
            Remove
          </button>
        </div>
      ))}
      {list.length < MAX_RENEWALS && (
        <button
          type="button"
          className="btn"
          onClick={() => setInput(path, [...list, { year: null, rate: null }])}
        >
          Add renewal
        </button>
      )}
    </div>
  );
}

function RenewalsFold({ path }: { path: string }) {
  const n = usePlan((s) => (getAt(s.inputs, path) as Renewal[] | undefined)?.length ?? 0);
  return (
    <Fold
      title="Renewals"
      status={n === 0 ? 'none' : `${n} renewal${n === 1 ? '' : 's'}`}
      holds={n > 0}
      prefixes={[path]}
    >
      <Renewals path={path} />
    </Fold>
  );
}

/** A mortgage taken out with a purchase or a downsize, in today's dollars (A9). */
function NewMortgage({ path, present }: { path: string; present: boolean }) {
  return (
    <MortgageFields
      path={path}
      present={present}
      tick="New mortgage"
      renews
      empty={{ balanceToday: null, rate: null, paymentMonthlyToday: null }}
      fields={[
        'balanceToday',
        'paymentMonthlyToday',
        'Mortgage (today’s $)',
        'Monthly payment (today’s $)',
      ]}
    />
  );
}

function Mortgage({ a }: { a: Asset }) {
  const p = `ownedAssets.${a.id}`;
  if (a.kind === 'vehicle') {
    // A vehicle loan held today (A14); a replacement is paid in cash.
    return (
      <Group
        title="Loan"
        note="Fixed payment, as on your statement, compounded monthly. Replacements are paid in cash."
      >
        <MortgageFields
          path={`${p}.mortgage`}
          present={!!a.mortgage}
          tick="Loan today"
          empty={{ balanceNom: null, rate: null, paymentMonthlyNom: null }}
          fields={['balanceNom', 'paymentMonthlyNom', 'Balance today', 'Monthly payment']}
        />
      </Group>
    );
  }
  if (a.owned !== 'now') {
    return (
      <Group title="Mortgage" note="Taken out at the purchase; no more than the price.">
        <NewMortgage
          path={`${p}.owned.mortgage`}
          present={'mortgage' in a.owned && !!a.owned.mortgage}
        />
      </Group>
    );
  }
  if (!(a.kind === 'home' || a.kind === 'cottage' || a.kind === 'rental')) return null;
  return (
    <Group title="Mortgage" note="Fixed payment, as on your statement.">
      <MortgageFields
        path={`${p}.mortgage`}
        present={!!a.mortgage}
        tick="Mortgage today"
        renews
        empty={{ balanceNom: null, rate: null, paymentMonthlyNom: null }}
        fields={['balanceNom', 'paymentMonthlyNom', 'Balance today', 'Monthly payment']}
      />
    </Group>
  );
}

type LoanChoice = 'none' | Loan['kind'];

/**
 * A HELOC or reverse mortgage on a home, cottage or rental (Stage D, D1 to D5,
 * D17, D18): drawn only in years the accounts can't cover.
 */
function Borrowing({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  if (!BORROWING_KINDS.includes(a.kind)) return null;
  const p = `ownedAssets.${a.id}.borrowing`;
  const b = a.borrowing;
  const choose = (v: LoanChoice) =>
    v === 'none' ? clearInput(p) : setInput(p, newPropertyLoan(v, a.owned === 'now', b));
  const note =
    b?.kind === 'reverse_mortgage'
      ? 'Nothing is paid back while you live there: each month’s interest is added to what is owed, which comes off the estate. Drawn only after any HELOC is used up.'
      : 'Interest is paid each month. Money left over in a year pays down what was borrowed for spending. HELOCs are drawn before any reverse mortgage.';
  return (
    <Fold
      title="Borrow against it"
      status={b ? LOAN_LABELS[b.kind] : 'none'}
      holds={!!b}
      prefixes={[p]}
    >
      <Group
        title="Borrowing against it"
        note={
          <>
            Drawn only once someone has retired, in years savings can’t cover what is needed, up to
            the limit. Borrowed money isn’t taxed, and interest on money borrowed for spending isn’t
            deducted. {b && note}
          </>
        }
      >
        <SegmentedChoice<LoanChoice>
          legend="Kind of loan"
          hideLegend
          options={[
            { value: 'none', label: CHOICE_NAMES.loanKind.none },
            { value: 'heloc', label: LOAN_LABELS.heloc },
            { value: 'reverse_mortgage', label: LOAN_LABELS.reverse_mortgage },
          ]}
          value={b?.kind ?? 'none'}
          onChange={choose}
        />
        {b && (
          <div className="fields-4">
            <PercentInput
              path={`${p}.limitPct`}
              label="Limit"
              stored="fraction"
              hint="As a share of the value each year."
            />
            <PercentInput path={`${p}.rate`} label="Interest rate" stored="fraction" />
            {a.owned === 'now' && (
              <CurrencyInput
                path={`${p}.balanceNom`}
                label="Owed on it today"
                hint="From the statement; empty means nothing."
              />
            )}
            {b.kind === 'reverse_mortgage' && (
              <AgeInput
                path={`${p}.fromAge`}
                label="Opens from age"
                hint="The youngest owner’s age when the lender allows it."
                min={18}
                max={110}
              />
            )}
            {b.kind === 'heloc' && a.owned === 'now' && (
              <CurrencyInput
                path={`${p}.investNom`}
                label="Owed today for investments"
                info="Borrowed to buy investments that earn income. Its interest is deducted; it is repaid only when the property is sold, or from the estate."
              />
            )}
          </div>
        )}
        {b?.kind === 'heloc' && (b.investNom ?? 0) > 0 && <InvestOwner a={a} path={p} />}
      </Group>
    </Fold>
  );
}

/** Who owns what the HELOC bought, and so deducts its interest (D22); the property's owner by default. */
function InvestOwner({ a, path }: { a: Asset; path: string }) {
  const setInput = usePlan((s) => s.setInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  if (single) return null;
  const value = a.borrowing?.investOwner ?? a.owner;
  return (
    <SegmentedChoice
      legend="Investments held by"
      options={[
        { value: '0', label: names[0]! },
        { value: '1', label: names[1]! },
        { value: 'joint', label: 'Joint' },
      ]}
      value={String(value)}
      onChange={(v) => setInput(`${path}.investOwner`, v === 'joint' ? 'joint' : Number(v))}
    />
  );
}

/** What the care sale (C3) does with the plan as entered. */
function careSaleNote(year: number | undefined): string {
  return year === undefined
    ? 'Not sold: the last death comes without care, so someone still lives at home. Plan care on the Spending tab.'
    : `Sold on January 1, ${year}, when nobody is left living at home.`;
}

type Selling = 'keep' | 'year' | 'downsize' | 'first_death' | 'care' | 'age';

/** The sale or downsize of a property (on Future plans since EV2). */
export function Selling({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const draft = usePlan((s) => s.inputs);
  if (a.kind === 'vehicle') return null;
  // C3: real estate can be sold when care starts, once a care period is planned.
  const realEstate = a.kind === 'home' || a.kind === 'cottage' || a.kind === 'rental';
  const anyCare = draft.spouses.some((sp) => sp.care !== undefined);
  const p = `ownedAssets.${a.id}`;
  const current: Selling = a.downsize
    ? 'downsize'
    : !a.sale
      ? 'keep'
      : 'atFirstDeath' in a.sale
        ? 'first_death'
        : 'whenCareStarts' in a.sale
          ? 'care'
          : 'age' in a.sale
            ? 'age'
            : 'year';
  const choose = (v: Selling) => {
    if (v !== 'downsize' && a.downsize) clearInput(`${p}.downsize`);
    if (v === 'keep' || v === 'downsize') {
      if (a.sale) clearInput(`${p}.sale`);
    }
    if (v === 'year') setInput(`${p}.sale`, { year: null });
    if (v === 'age') setInput(`${p}.sale`, { age: null, spouse: 0 });
    if (v === 'first_death') setInput(`${p}.sale`, { atFirstDeath: true });
    if (v === 'care') setInput(`${p}.sale`, { whenCareStarts: true });
    if (v === 'downsize') setInput(`${p}.downsize`, { year: null, toPriceToday: null });
  };
  const status = {
    keep: 'not planned',
    year: 'in a set year',
    age: 'at an age',
    downsize: 'downsize',
    first_death: 'at the first death',
    care: 'when care starts',
  }[current];
  return (
    <Fold
      title="Sell or downsize"
      status={status}
      holds={current !== 'keep'}
      prefixes={[`${p}.sale`, `${p}.downsize`, `${p}.sellingCostPct`]}
    >
      <Group
        title="Selling"
        note="Sold only in the year you set, never to cover a shortfall. The sale first pays that year’s needs; the rest goes to the TFSA, then non-registered savings."
      >
        <SegmentedChoice<Selling>
          legend="Selling"
          hideLegend
          options={[
            { value: 'keep', label: CHOICE_NAMES.sale.keep },
            { value: 'year', label: CHOICE_NAMES.sale.year },
            { value: 'age', label: 'At an age' },
            ...(a.kind === 'home'
              ? [{ value: 'downsize' as const, label: CHOICE_NAMES.sale.downsize }]
              : []),
            // One person has no first death (S2).
            ...(single
              ? []
              : [{ value: 'first_death' as const, label: CHOICE_NAMES.sale.first_death }]),
            ...(realEstate && (anyCare || current === 'care')
              ? [{ value: 'care' as const, label: CHOICE_NAMES.sale.care }]
              : []),
          ]}
          value={current}
          onChange={choose}
        />
        {(current === 'year' || current === 'age') && (
          <div className="fields-3">
            <TimingInput path={`${p}.sale`} form="when" label="Sold" />
            <SellingCost path={p} />
          </div>
        )}
        {current === 'first_death' && (
          <div className="fields-3">
            <SellingCost path={p} />
          </div>
        )}
        {current === 'care' && (
          <>
            <p className="note">{careSaleNote(careSaleYear(draft))}</p>
            <div className="fields-3">
              <SellingCost path={p} />
            </div>
          </>
        )}
        {current === 'downsize' && a.downsize && (
          <>
            <div className="fields-3">
              <TimingInput path={`${p}.downsize`} form="downsize" label="Downsized" />
              <CurrencyInput
                path={`${p}.downsize.toPriceToday`}
                label="New home’s price (today’s $)"
              />
            </div>
            <div className="fields-3">
              <SellingCost path={p} />
              <BuyingCost path={p} />
            </div>
            <NewMortgage path={`${p}.downsize.mortgage`} present={!!a.downsize.mortgage} />
          </>
        )}
      </Group>
    </Fold>
  );
}

function Replacement({ a }: { a: Asset }) {
  if (a.kind !== 'vehicle') return null;
  const p = `ownedAssets.${a.id}.replacement`;
  return (
    <Group
      title="Replacement"
      note="Counted as a yearly cost: the price ÷ the years, rising with inflation."
    >
      <div className="fields-3">
        <CurrencyInput path={`${p}.priceToday`} label="Replacement price (today’s $)" />
        <AgeInput path={`${p}.everyYears`} label="Replaced every (years)" min={1} max={30} />
      </div>
    </Group>
  );
}

/** Where the editor is shown: Assets (owned now) or Future plans (bought or inherited later). */
type Place = 'assets' | 'future';

/** An asset's editor; on Assets the sale and downsize are left to Future plans (EV2). */
export function AssetEditor({ a, place = 'assets' }: { a: Asset; place?: Place }) {
  return (
    <div className="asset-editor">
      <Basics a={a} />
      <Growth a={a} />
      <Rent a={a} />
      <Costs a={a} />
      <Mortgage a={a} />
      <Replacement a={a} />
      {/* The rarely used parts fold (the Assets mockup). */}
      {place === 'future' && <Selling a={a} />}
      <Borrowing a={a} />
    </div>
  );
}

/** An asset as a row on a phone (PH4): name, kind, owner and loan, what happens, value. */
function AssetPhoneRow({ a, onOpen }: { a: Asset; onOpen(): void }) {
  const { name, owner, value, mortgage } = useAssetFacts(a);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  return (
    <div className="phone-row" data-path={`ownedAssets.${a.id}`}>
      <div className="phone-row-main">
        <div className="phone-row-name">{name}</div>
        <div className="phone-row-sub">
          {[
            KIND_LABELS[a.kind],
            single ? undefined : owner,
            mortgage ? `owing ${money(mortgage)}` : undefined,
          ]
            .filter(Boolean)
            .join(' · ')}
        </div>
        <div className="phone-row-sub">{whatHappens(a)}</div>
      </div>
      <span className="phone-row-value">
        {value === null || value === undefined ? '—' : money(value)}
      </span>
      <button type="button" className="phone-row-open" aria-label={`Edit ${name}`} onClick={onOpen}>
        ›
      </button>
    </div>
  );
}

function useAssetFacts(a: Asset) {
  const names = [useSpouseName(0), useSpouseName(1)];
  const owner = a.owner === 'joint' ? 'Joint' : names[a.owner]!;
  const value =
    a.owned === 'now'
      ? a.valueToday
      : 'inherited' in a.owned
        ? a.owned.valueToday
        : a.owned.priceToday;
  const name = a.name || KIND_LABELS[a.kind];
  // Today's mortgage, or the one taken out with a later purchase.
  // A HELOC or reverse mortgage owing today counts too (D18).
  const mortgage =
    (a.owned === 'now'
      ? (a.mortgage?.balanceNom ?? 0)
      : 'mortgage' in a.owned
        ? (a.owned.mortgage?.balanceToday ?? 0)
        : 0) +
    (a.borrowing?.balanceNom ?? 0) +
    (a.borrowing?.investNom ?? 0);
  return { name, owner, value, mortgage };
}

function AssetRows({ a, open, onToggle }: { a: Asset; open: boolean; onToggle: () => void }) {
  const remove = usePlan((s) => s.removeOwnedAsset);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const { name, owner, value, mortgage } = useAssetFacts(a);
  return (
    <>
      <tr data-path={`ownedAssets.${a.id}`}>
        <td>
          {name}
          <div className="note">{KIND_LABELS[a.kind]}</div>
        </td>
        {!single && <td className="wide-only">{owner}</td>}
        <td className="num">{value === null || value === undefined ? '—' : money(value)}</td>
        <td className="num wide-only">{mortgage ? money(mortgage) : '—'}</td>
        <td>{whatHappens(a)}</td>
        <td className="row-actions">
          <button
            type="button"
            className="link"
            aria-expanded={open}
            aria-label={`${open ? 'Close' : 'Edit'} ${name}`}
            onClick={onToggle}
          >
            {open ? 'Close' : 'Edit'}
          </button>
          <button
            type="button"
            className="link"
            aria-label={`Remove ${name}`}
            onClick={() => remove(a.id)}
          >
            Remove
          </button>
        </td>
      </tr>
      {open && (
        <tr className="edit-row">
          <td colSpan={single ? 5 : 6}>
            <AssetEditor a={a} />
          </td>
        </tr>
      )}
    </>
  );
}

function AddAsset({ count, onAdded }: { count: number; onAdded: (id: string) => void }) {
  const add = usePlan((s) => s.addOwnedAsset);
  if (count >= MAX_OWNED_ASSETS) return <p className="note">Up to {MAX_OWNED_ASSETS} assets.</p>;
  return (
    <div className="row" role="group" aria-label="Add asset">
      <span className="note" style={{ marginRight: 4 }}>
        Add
      </span>
      {ADDABLE_ASSET_KINDS.map((k) => (
        <button
          key={k}
          type="button"
          className="btn"
          onClick={() => {
            const id = add(k);
            if (id) onAdded(id);
          }}
        >
          {KIND_LABELS[k]}
        </button>
      ))}
    </div>
  );
}

export function AssetsTab() {
  const all = usePlan((s) => s.inputs.ownedAssets ?? []);
  // Properties owned now; one bought or inherited later is on Future plans (EV2).
  const assets = all.filter((a) => a.owned === 'now');
  const later = all.length - assets.length;
  const setView = usePlan((s) => s.setView);
  const [openId, setOpenId] = useState<string | null>(null);
  const phone = usePhone();
  const removeAsset = usePlan((s) => s.removeOwnedAsset);
  const openAsset = assets.find((a) => a.id === openId);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  // A link to an asset (the Household tab's list, S2) opens its editor.
  const focus = usePlan((s) => s.focus);
  useEffect(() => {
    const m = focus ? /^ownedAssets.([^.]+)$/.exec(focus) : null;
    if (m) setOpenId(m[1]!);
  }, [focus]);
  const total = assets.reduce((s, a) => s + ((a.owned === 'now' ? a.valueToday : 0) ?? 0), 0);
  const mortgages = assets.reduce(
    (s, a) =>
      s +
      (a.mortgage?.balanceNom ?? 0) +
      (a.borrowing?.balanceNom ?? 0) +
      (a.borrowing?.investNom ?? 0),
    0,
  );
  const rent = assets.reduce((s, a) => s + (a.rent?.monthlyToday ?? 0), 0);
  const summary = [
    <>
      <b>{money(total)}</b> in {assets.length} asset{assets.length === 1 ? '' : 's'}
    </>,
    mortgages > 0 ? `Mortgages and loans ${money(mortgages)}` : undefined,
    rent > 0 ? `Rent ${money(rent)} a month` : undefined,
  ].filter(Boolean);
  return (
    <div className="content">
      <section className="card" aria-labelledby="assets-h">
        <div>
          <h2 id="assets-h" className="card-title">
            Assets
          </h2>
          <p className="card-sub assets-summary">
            {assets.length === 0
              ? 'No assets yet.'
              : summary.map((part, i) => <span key={i}>{part}</span>)}
          </p>
        </div>
        <p className="note">
          Homes, cottages and rentals, in today’s dollars. A car goes under Spending.
        </p>
        {assets.length > 0 && phone && (
          <div className="phone-list">
            {assets.map((a) => (
              <AssetPhoneRow key={a.id} a={a} onOpen={() => setOpenId(a.id)} />
            ))}
          </div>
        )}
        {phone && openAsset && (
          <FullScreenEditor
            title={openAsset.name || KIND_LABELS[openAsset.kind]}
            backLabel="Assets"
            onClose={() => setOpenId(null)}
            removeLabel="Remove this asset"
            onRemove={() => {
              setOpenId(null);
              removeAsset(openAsset.id);
            }}
          >
            <AssetEditor a={openAsset} />
          </FullScreenEditor>
        )}
        {assets.length > 0 && !phone && (
          <table className="table asset-table">
            <thead>
              <tr>
                <th scope="col">Asset</th>
                {!single && (
                  <th scope="col" className="wide-only">
                    Owner
                  </th>
                )}
                <th scope="col" className="num">
                  Value today
                </th>
                <th scope="col" className="num wide-only">
                  Mortgage or loan
                </th>
                <th scope="col">What happens</th>
                <th scope="col">
                  <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
                    Edit or remove
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <AssetRows
                  key={a.id}
                  a={a}
                  open={openId === a.id}
                  onToggle={() => setOpenId(openId === a.id ? null : a.id)}
                />
              ))}
            </tbody>
          </table>
        )}
        <p className="note">
          Sales, downsizes and properties bought or inherited later are on{' '}
          <button type="button" className="link" onClick={() => setView('future')}>
            Future plans
          </button>
          {later > 0 ? ` (${later} there now)` : ''}.
        </p>
        <AddAsset count={all.length} onAdded={setOpenId} />
      </section>
    </div>
  );
}
