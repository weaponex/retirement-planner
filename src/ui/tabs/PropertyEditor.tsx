// A property's form (design: Input forms, IF1 to IF4; Stage A, Stage D, Stage
// EV): the same sections in the same order on Assets (owned now) and on Future
// plans (bought or inherited later), and the sale or downsize form.
import { MONTHS_PER_YEAR } from '../../engine/constants';
import type { AssetKind } from '../../engine/types';
import { BORROWING_KINDS, newPropertyLoan } from '../../state/defaults';
import { getAt, type PlanDraft } from '../../state/draft';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { RuleValue, useSpouseName } from '../common';
import { AgeInput, parseWhole } from '../inputs/AgeInput';
import { CurrencyInput } from '../inputs/CurrencyInput';
import { Field, TextInput } from '../inputs/Field';
import {
  CardChoice,
  LineChoice,
  ChoiceRow,
  FormSection,
  Nested,
  SelectRow,
  SumBox,
  SwitchRow,
  WhoRow,
} from '../inputs/FormRows';
import { PercentInput } from '../inputs/PercentInput';
import { TimingInput, type TimingExtra } from '../inputs/TimingInput';
import { CHOICE_NAMES } from '../results/differenceFormat';
import {
  asksHousing,
  leavesHome,
  nextHome,
  saleComesFirst,
  stepOf,
  stepYear,
  type HomeStep,
} from '../../state/homeSteps';
import { downsizeTiming } from '../../engine/units';
import { careSaleYear } from './spendingTotals';

export type Asset = PlanDraft['ownedAssets'][number];
type Renewal = { year: number | null; rate: number | null };
type Loan = NonNullable<Asset['borrowing']>;

export const KIND_LABELS: Record<AssetKind, string> = {
  home: 'Home',
  cottage: 'Cottage or second home',
  rental: 'Rental property',
  vehicle: 'Vehicle',
  other: 'Other asset',
};

export const LOAN_LABELS: Record<Loan['kind'], string> = CHOICE_NAMES.loanKind;

/** What it is worth today, or its price or value then, all in today's dollars. */
export function assetValue(a: Asset): number | null {
  if (a.owned === 'now') return a.valueToday ?? null;
  return 'inherited' in a.owned ? a.owned.valueToday : a.owned.priceToday;
}

/** Everything owed on it today, or the mortgage taken out with a later purchase (D18). */
export function assetOwed(a: Asset): number {
  const mortgage =
    a.owned === 'now'
      ? (a.mortgage?.balanceNom ?? 0)
      : 'mortgage' in a.owned
        ? (a.owned.mortgage?.balanceToday ?? 0)
        : 0;
  return mortgage + (a.borrowing?.balanceNom ?? 0) + (a.borrowing?.investNom ?? 0);
}

const IN_TODAYS = 'In today’s dollars';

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
function SellingCost({
  path,
  field = 'sellingCostPct',
}: {
  path: string;
  field?: 'sellingCostPct' | 'laterSellingCostPct';
}) {
  return (
    <PercentInput
      path={`${path}.${field}`}
      label="Selling costs"
      stored="fraction"
      info="Real estate commission, legal fees and other costs, as a share of the sale price. They come off the proceeds and the capital gain."
    />
  );
}

/** What it is, whose, and what it is worth or costs. */
function Basics({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const p = `ownedAssets.${a.id}`;
  const now = a.owned === 'now';
  const inherited = a.owned !== 'now' && 'inherited' in a.owned;
  const needsCost = a.kind === 'cottage' || a.kind === 'rental' || a.kind === 'other';
  const title = !now
    ? inherited
      ? 'The inheritance'
      : 'The purchase'
    : {
        home: 'The home',
        cottage: 'The cottage',
        rental: 'The rental',
        vehicle: 'The vehicle',
        other: 'The asset',
      }[a.kind];
  const info =
    a.kind === 'home'
      ? 'Principal residence: no capital gains tax while you live in it, so no original cost is needed.'
      : a.kind === 'vehicle'
        ? 'A vehicle has no capital gains tax.'
        : 'What was paid sets the capital gain when it is sold.';
  return (
    <FormSection title={title} info={info}>
      <TextInput path={`${p}.name`} label="Name" />
      <WhoRow label="Owner" joint value={a.owner} onChange={(v) => setInput(`${p}.owner`, v)} />
      {a.kind === 'other' && (
        <ChoiceRow
          label="Held for"
          options={[
            { value: 'personal', label: CHOICE_NAMES.otherUse.personal },
            { value: 'investment', label: CHOICE_NAMES.otherUse.investment },
          ]}
          value={a.otherUse ?? 'personal'}
          onChange={(v) => setInput(`${p}.otherUse`, v)}
        />
      )}
      {now && <CurrencyInput path={`${p}.valueToday`} label="Value today" />}
      {now && needsCost && (
        <CurrencyInput
          path={`${p}.originalCostPaidNom`}
          label="What was paid for it"
          hint="The dollars actually paid"
        />
      )}
      {inherited && (
        <>
          <TimingInput path={`${p}.owned.inherited`} form="when" />
          <CurrencyInput
            path={`${p}.owned.valueToday`}
            label="Value then"
            hint={IN_TODAYS}
            info="Also its cost for tax. Rises with inflation to the year it is inherited."
          />
        </>
      )}
      {!now && !inherited && (
        <>
          <TimingInput path={`${p}.owned`} form="purchase" />
          <CurrencyInput
            path={`${p}.owned.priceToday`}
            label="Price"
            hint={IN_TODAYS}
            info="Rises with inflation to the purchase year."
          />
          <BuyingCost path={p} />
        </>
      )}
    </FormSection>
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
    <div role="group" aria-label="Renewals">
      {list.map((r, k) => (
        <div className="renewal" key={k}>
          <Field label={`Renewal ${k + 1} year`} path={`${path}.${k}.year`}>
            {(id) => (
              <input
                id={id}
                className="num"
                type="number"
                inputMode="numeric"
                value={r.year ?? ''}
                onChange={(e) => setInput(`${path}.${k}.year`, parseWhole(e.target.value))}
              />
            )}
          </Field>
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
        <Field
          label={list.length === 0 ? 'Renewals' : 'Another renewal'}
          group
          info="At each renewal the payment changes so the mortgage is still paid off when it would have been."
        >
          {() => (
            <button
              type="button"
              className="btn"
              onClick={() => setInput(path, [...list, { year: null, rate: null }])}
            >
              Add renewal
            </button>
          )}
        </Field>
      )}
    </div>
  );
}

/** A mortgage or loan behind a switch: what is owed, its rate and its payment. */
function MortgageFields({
  path,
  present,
  label,
  today,
  info,
  renews,
}: {
  path: string;
  present: boolean;
  label: string;
  /** Owed today, as on the statement; otherwise taken out later, in today's dollars (A9). */
  today: boolean;
  info?: string | undefined;
  /** The mortgage's renewals (Stage D, D6): real estate only. */
  renews: boolean;
}) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const [balance, payment] = today
    ? (['balanceNom', 'paymentMonthlyNom'] as const)
    : (['balanceToday', 'paymentMonthlyToday'] as const);
  return (
    <>
      <SwitchRow
        label={label}
        info={info}
        checked={present}
        onChange={(on) =>
          on ? setInput(path, { [balance]: null, rate: null, [payment]: null }) : clearInput(path)
        }
      />
      {present && (
        <Nested label={label}>
          <CurrencyInput
            path={`${path}.${balance}`}
            label={today ? 'Balance today' : 'Amount'}
            hint={today ? undefined : IN_TODAYS}
          />
          <PercentInput path={`${path}.rate`} label="Interest rate" stored="fraction" />
          <CurrencyInput
            path={`${path}.${payment}`}
            label="Payment"
            suffix="/ month"
            hint={today ? undefined : IN_TODAYS}
          />
          {renews && <Renewals path={`${path}.renewals`} />}
        </Nested>
      )}
    </>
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
  const now = a.owned === 'now';
  const note =
    b?.kind === 'reverse_mortgage'
      ? 'Nothing is paid back while you live there: each month’s interest is added to what is owed, which comes off the estate. Drawn only after any HELOC is used up.'
      : 'Interest is paid each month. Money left over in a year pays down what was borrowed for spending. HELOCs are drawn before any reverse mortgage.';
  return (
    <>
      <SelectRow<LoanChoice>
        label="Borrow against it"
        info={
          <>
            For living costs, drawn only once someone has retired, in years savings can’t cover what
            is needed, up to the limit. A HELOC can also pay a future plan’s cost before then.
            Borrowed money isn’t taxed, and interest on money borrowed for spending isn’t deducted.{' '}
            {b && note}
          </>
        }
        options={[
          { value: 'none', label: CHOICE_NAMES.loanKind.none },
          { value: 'heloc', label: LOAN_LABELS.heloc },
          { value: 'reverse_mortgage', label: LOAN_LABELS.reverse_mortgage },
        ]}
        value={b?.kind ?? 'none'}
        onChange={(v) => (v === 'none' ? clearInput(p) : setInput(p, newPropertyLoan(v, now, b)))}
      />
      {b && (
        <Nested label="Borrowing against it">
          <PercentInput
            path={`${p}.limitPct`}
            label="Limit"
            stored="fraction"
            hint="Share of its value each year"
          />
          <PercentInput path={`${p}.rate`} label="Interest rate" stored="fraction" />
          {b.kind === 'reverse_mortgage' && (
            <AgeInput
              path={`${p}.fromAge`}
              label="Opens from age"
              hint="The youngest owner’s, when the lender allows it"
              min={18}
              max={110}
            />
          )}
          {now && (
            <CurrencyInput
              path={`${p}.balanceNom`}
              label={b.kind === 'heloc' ? 'Owed for spending' : 'Owed on it today'}
              hint="From the statement; blank if none"
            />
          )}
          {b.kind === 'heloc' && now && (
            <CurrencyInput
              path={`${p}.investNom`}
              label="Owed for investments"
              info="Borrowed to buy investments that earn income. Its interest is deducted; it is repaid only when the property is sold, or from the estate."
            />
          )}
          {/* Who owns what it bought, and so deducts its interest (D22). */}
          {b.kind === 'heloc' && (b.investNom ?? 0) > 0 && (
            <WhoRow
              label="Investments held by"
              joint
              value={b.investOwner ?? a.owner}
              onChange={(v) => setInput(`${p}.investOwner`, v)}
            />
          )}
        </Nested>
      )}
    </>
  );
}

/** What is owed on something owned now: a mortgage and a HELOC or reverse mortgage. */
function Owing({ a }: { a: Asset }) {
  if (a.kind === 'other') return null;
  const vehicle = a.kind === 'vehicle';
  const owed = assetOwed(a);
  return (
    <FormSection title="What you owe on it" side={owed > 0 ? money(owed) : undefined}>
      <MortgageFields
        path={`ownedAssets.${a.id}.mortgage`}
        present={!!a.mortgage}
        label={vehicle ? 'Loan' : 'Mortgage'}
        today
        info={
          vehicle
            ? 'Fixed payment, as on your statement, compounded monthly. Replacements are paid in cash.'
            : 'Fixed payment, as on your statement.'
        }
        renews={!vehicle}
      />
      <Borrowing a={a} />
    </FormSection>
  );
}

/** How a later purchase is paid: a mortgage, and the rest from savings. */
function Paying({ a }: { a: Asset }) {
  if (a.owned === 'now' || 'inherited' in a.owned) return null;
  const price = a.owned.priceToday;
  const mortgage = a.owned.mortgage?.balanceToday ?? 0;
  const cost = (price ?? 0) * (1 + (a.buyingCostPct ?? 0));
  return (
    <FormSection title="Paying for it">
      <MortgageFields
        path={`ownedAssets.${a.id}.owned.mortgage`}
        present={!!a.owned.mortgage}
        label="Mortgage"
        today={false}
        info="Taken out at the purchase; no more than the price."
        renews
      />
      {price !== null && (
        <SumBox
          lines={[
            ['Price and buying costs', cost],
            ...(mortgage > 0 ? [['Mortgage', -mortgage] as [string, number]] : []),
          ]}
          total={['Needed from savings', Math.max(0, cost - mortgage)]}
        />
      )}
    </FormSection>
  );
}

function Rent({ a }: { a: Asset }) {
  if (a.kind !== 'rental') return null;
  const p = `ownedAssets.${a.id}.rent`;
  const yearly =
    (a.rent?.monthlyToday ?? 0) * MONTHS_PER_YEAR - (a.rent?.otherExpensesYearToday ?? 0);
  return (
    <FormSection
      title="Rent"
      side={a.rent?.monthlyToday ? `${money(yearly)} a year` : undefined}
      info="Rent and these expenses rise with inflation. The yearly costs below come off it too."
    >
      <CurrencyInput path={`${p}.monthlyToday`} label="Monthly rent" />
      <CurrencyInput
        path={`${p}.otherExpensesYearToday`}
        label="Other rental expenses"
        suffix="/ year"
      />
    </FormSection>
  );
}

function Costs({ a }: { a: Asset }) {
  if (a.kind === 'vehicle') return null;
  const p = `ownedAssets.${a.id}.costs`;
  const c = a.costs;
  const total =
    (c?.propertyTaxYearToday ?? 0) +
    (c?.insuranceYearToday ?? 0) +
    (c?.maintenanceYearToday ?? 0) +
    (c?.utilitiesYearToday ?? 0);
  return (
    <FormSection
      title="Yearly costs"
      side={total > 0 ? `${money(total)} a year` : undefined}
      info="These rise with inflation. Spending shows a notice naming them, so they aren’t counted twice."
    >
      <CurrencyInput path={`${p}.propertyTaxYearToday`} label="Property tax" />
      <CurrencyInput path={`${p}.insuranceYearToday`} label="Insurance" />
      <CurrencyInput path={`${p}.maintenanceYearToday`} label="Upkeep" />
      <CurrencyInput path={`${p}.utilitiesYearToday`} label="Utilities" />
    </FormSection>
  );
}

function Growth({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const p = `ownedAssets.${a.id}.growth`;
  if (a.kind === 'vehicle') {
    // A vehicle only loses value: the rate is entered as depreciation, a positive
    // share, and kept as a negative yearly change.
    return (
      <FormSection
        title="Value over time"
        info="A vehicle loses this share of its value every year; its value never falls below $0."
      >
        <PercentInput path={`${p}.rate`} label="Loses each year" stored="fraction" negate />
      </FormSection>
    );
  }
  return (
    <FormSection title="Value over time" info="A value never falls below $0.">
      <SelectRow
        label="Its value changes"
        hint={
          <>
            Inflation here is <RuleValue ruleKey="market.inflation" /> a year
          </>
        }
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
        <Nested label="Yearly change">
          <PercentInput
            path={`${p}.rate`}
            label={a.growth.mode === 'fixed' ? 'Yearly change' : 'Above or below inflation'}
            stored="fraction"
          />
        </Nested>
      )}
    </FormSection>
  );
}

function Replacement({ a }: { a: Asset }) {
  if (a.kind !== 'vehicle') return null;
  const p = `ownedAssets.${a.id}.replacement`;
  return (
    <FormSection
      title="Replacement"
      info="Counted as a yearly cost: the price ÷ the years, rising with inflation."
    >
      <CurrencyInput path={`${p}.priceToday`} label="Replacement price" hint={IN_TODAYS} />
      <AgeInput path={`${p}.everyYears`} label="Replaced every (years)" min={1} max={30} />
    </FormSection>
  );
}

/** What the care sale (C3) does with the plan as entered. */
function careSaleNote(year: number | undefined): string {
  return year === undefined
    ? 'Not sold: the last death comes without care, so someone still lives at home. Plan care on the Spending tab.'
    : `Sold on January 1, ${year}, when nobody is left living at home.`;
}

const HOME_STEPS = [
  { value: 'sell', label: 'Sell it', text: 'Without buying another home.' },
  { value: 'downsize', label: 'Downsize', text: 'Sell it and buy another home.' },
  { value: 'rent', label: 'Rent it out', text: 'Keep it, move out and collect rent.' },
] as const satisfies readonly { value: HomeStep; label: string; text: string }[];

/** The asset with another first step (HC1, HC2), keeping a year or an age and a later sale. */
function withStep(a: Asset, step: HomeStep): Asset {
  const { sale, downsize, rentOut, ...rest } = a;
  const now = downsize ? downsizeTiming(downsize) : rentOut ? rentOut.when : sale;
  const when = now && ('year' in now || 'age' in now) ? now : { year: null };
  if (step === 'sell') return { ...rest, sale: when };
  const later = (downsize || rentOut) && sale ? { sale } : {};
  if (step === 'rent') return { ...rest, ...later, rentOut: { when, rentMonthlyToday: null } };
  return {
    ...rest,
    ...later,
    downsize: { ...('age' in when ? { when } : { year: when.year }), toPriceToday: null },
  };
}

/** A property without anything planned for it later. */
export function withoutSteps(a: Asset): Asset {
  const next = { ...a };
  for (const k of ['sale', 'downsize', 'rentOut', 'laterSellingCostPct', 'housingAfter'] as const) {
    delete next[k];
  }
  return next;
}

/** Adds the home the household moves to in the year it leaves `a` (HC5); returns its id. */
export function useBuyNextHome(): (a: Asset) => string | undefined {
  const draft = usePlan((s) => s.inputs);
  const add = usePlan((s) => s.addOwnedAsset);
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  return (a) => {
    const left = leavesHome(a, draft);
    const id = left && add('home', 'bought');
    if (!left || !id) return undefined;
    // An age stays an age; a sale at the first death gives its year.
    const t = left.how === 'rented' ? a.rentOut!.when : a.sale!;
    setInput(`ownedAssets.${id}.owned`, {
      ...('age' in t ? { purchaseWhen: t } : { purchaseYear: left.year }),
      priceToday: null,
    });
    setInput(`ownedAssets.${id}.name`, 'Next home');
    if (a.housingAfter) clearInput(`ownedAssets.${a.id}.housingAfter`);
    return id;
  };
}

/** Where the household lives once this home is left (HC5). */
function HousingAfter({ a }: { a: Asset }) {
  const draft = usePlan((s) => s.inputs);
  const setInput = usePlan((s) => s.setInput);
  const remove = usePlan((s) => s.removeOwnedAsset);
  const buyNext = useBuyNextHome();
  const we = draft.spouses.length === 1 ? 'I' : 'We';
  if (!asksHousing(a)) return null;
  const path = `ownedAssets.${a.id}.housingAfter`;
  const left = leavesHome(a, draft);
  const next = nextHome(a, draft);
  const priced =
    next && !(next.owned !== 'now' && 'priceToday' in next.owned && next.owned.priceToday === null);
  const value = next
    ? 'buy'
    : a.housingAfter
      ? 'none' in a.housingAfter
        ? 'none'
        : 'rent'
      : undefined;
  const choose = (v: 'rent' | 'buy' | 'none') => {
    if (v === value) return;
    if (v === 'buy') return void buyNext(a);
    // A next home just added, with no price yet, goes; one filled in is removed on its own card.
    if (next) {
      if (priced) return;
      remove(next.id);
    }
    setInput(path, v === 'none' ? { none: true } : { rentMonthlyToday: null });
  };
  return (
    <FormSection title={left ? `Where you live from ${left.year}` : 'Where you live next'}>
      <LineChoice
        legend="Where you live next"
        options={[
          {
            value: 'rent',
            label: `${we}’ll pay rent`,
            text: 'Counted as a cost every year from the move.',
            more: (
              <CurrencyInput
                path={`${path}.rentMonthlyToday`}
                label="Rent you pay"
                suffix="/ month"
                hint={IN_TODAYS}
              />
            ),
          },
          {
            value: 'buy',
            label: `${we}’ll buy another home`,
            text: left
              ? 'Adds it to your plan for the same year.'
              : 'Enter the year above first. It adds a home for the same year.',
            more: (
              <p className="note">
                {priced
                  ? `${next!.name || 'It'} is in Future plans. To choose something else, remove it there first.`
                  : 'Added to Future plans. Enter its price there.'}
              </p>
            ),
          },
          {
            value: 'none',
            label: `${we} won’t pay for housing`,
            text: 'For example, living with family, or rent already in your spending.',
          },
        ]}
        value={value}
        onChange={choose}
      />
    </FormSection>
  );
}

/** What happens to a property later (on Future plans since EV2): which step, when, and what it frees up. */
export function Selling({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const draft = usePlan((s) => s.inputs);
  const p = `ownedAssets.${a.id}`;
  const name = a.name || KIND_LABELS[a.kind];
  const down = a.downsize;
  const rent = a.rentOut;
  const step: HomeStep = stepOf(a) ?? 'sell';
  const care = !!a.sale && 'whenCareStarts' in a.sale;
  // C3: real estate can be sold when care starts, once a care period is planned.
  const realEstate = a.kind === 'home' || a.kind === 'cottage' || a.kind === 'rental';
  const anyCare = draft.spouses.some((sp) => sp.care !== undefined);
  const extras: TimingExtra[] = [
    // One person has no first death (S2).
    ...(single ? [] : [{ key: 'atFirstDeath', label: 'At the first death' }]),
    ...(realEstate && (anyCare || care)
      ? [{ key: 'whenCareStarts', label: 'When care starts' }]
      : []),
  ];
  const saleTiming = (
    <TimingInput
      path={`${p}.sale`}
      form="when"
      extras={extras}
      under={care ? careSaleNote(careSaleYear(draft)) : undefined}
    />
  );
  const movedIn = rent && stepYear(a, draft);
  const value = assetValue(a);
  const costs = (value ?? 0) * (a.sellingCostPct ?? 0);
  const next = (down?.toPriceToday ?? 0) * (1 + (a.buyingCostPct ?? 0));
  const nextMortgage = down?.mortgage?.balanceToday ?? 0;
  const freed = (value ?? 0) - costs - next + nextMortgage;
  const before = [assetOwed(a) > 0 && 'loans', a.kind !== 'home' && 'tax'].filter(Boolean);
  const later = (
    <FormSection title="Later" side="Optional">
      <SwitchRow
        label={down ? 'Sell the next home too' : 'Sell it'}
        checked={!!a.sale}
        onChange={(on) => (on ? setInput(`${p}.sale`, { year: null }) : clearInput(`${p}.sale`))}
      />
      {a.sale && (
        <Nested label={down ? 'Selling the next home' : 'Selling it'}>
          {saleTiming}
          <SellingCost path={p} field={down ? 'laterSellingCostPct' : 'sellingCostPct'} />
          {saleComesFirst(a, draft) && (
            <p className="note">
              This comes first, so the {down ? 'downsize' : 'move'} doesn’t happen in the plan.
            </p>
          )}
        </Nested>
      )}
    </FormSection>
  );
  return (
    <>
      <FormSection
        title="What happens"
        info={
          rent
            ? 'It becomes a rental on January 1 of that year. No money changes hands, and its mortgage and HELOC carry on.'
            : 'Sold only at the time you set, never to cover a shortfall. The sale first pays that year’s needs, then repays HELOCs on other property, except money borrowed to invest; the rest goes to the TFSA, then non-registered savings.'
        }
      >
        {a.kind === 'home' && (
          <CardChoice
            legend="What happens"
            options={HOME_STEPS}
            value={step}
            onChange={(v) => {
              if (v !== step) setInput(p, withStep(a, v));
            }}
          />
        )}
        {rent && a.borrowing?.kind === 'reverse_mortgage' && (
          <p className="note form-stop" role="alert">
            A reverse mortgage has to be repaid when you move out, so this home can’t be rented out.
            Remove the reverse mortgage, or choose to sell or downsize, which repays it.
          </p>
        )}
        {down ? (
          <TimingInput path={`${p}.downsize`} form="downsize" />
        ) : rent ? (
          <TimingInput path={`${p}.rentOut.when`} form="when" />
        ) : (
          saleTiming
        )}
      </FormSection>
      {rent && (
        <>
          <FormSection title="Renting it out">
            <CurrencyInput
              path={`${p}.rentOut.rentMonthlyToday`}
              label="Rent you collect"
              suffix="/ month"
              hint={IN_TODAYS}
            />
            <CurrencyInput
              path={`${p}.rentOut.otherExpensesYearToday`}
              label="Other rental costs"
              suffix="/ year"
              info="Costs you only have as a landlord, such as advertising or a property manager. They come off the rent for tax."
            />
            <p className="note">
              Its mortgage, property tax, insurance and upkeep carry on as entered
              {a.owned === 'now' ? ' on Assets' : ''}.
            </p>
          </FormSection>
          <HousingAfter a={a} />
          {later}
          {a.sale && (
            <FormSection title="Tax when it’s sold">
              <p className="note">
                Its growth {movedIn ? `up to ${movedIn}` : 'before the move'} is tax-free, because
                it was your home. Its growth after that is taxed as a capital gain.
              </p>
            </FormSection>
          )}
        </>
      )}
      {!rent && (
        <FormSection
          title={`Selling the ${name}`}
          side={
            value === null
              ? undefined
              : a.owned === 'now'
                ? `Worth ${money(value)} today`
                : `${money(value)} when it joins the plan`
          }
        >
          <SellingCost path={p} />
        </FormSection>
      )}
      {down && (
        <FormSection title="Buying the next one">
          <CurrencyInput path={`${p}.downsize.toPriceToday`} label="Price" hint={IN_TODAYS} />
          <BuyingCost path={p} />
          <MortgageFields
            path={`${p}.downsize.mortgage`}
            present={!!down.mortgage}
            label="New mortgage"
            today={false}
            renews
          />
        </FormSection>
      )}
      {!rent && value !== null && (!down || down.toPriceToday !== null) && (
        <FormSection
          title={freed < 0 ? 'What it costs' : 'What it frees up'}
          side={a.owned === 'now' ? 'At today’s value' : IN_TODAYS}
        >
          <SumBox
            lines={[
              [`${name} sold`, value],
              ...(costs > 0 ? [['Selling costs', -costs] as [string, number]] : []),
              ...(down ? [['Next home and buying costs', -next] as [string, number]] : []),
              ...(nextMortgage > 0 ? [['New mortgage', nextMortgage] as [string, number]] : []),
            ]}
            total={[
              `${freed < 0 ? 'Needed from savings' : 'Freed up'}${before.length > 0 ? `, before ${before.join(' and ')}` : ''}`,
              Math.abs(freed),
            ]}
          />
        </FormSection>
      )}
      {down && later}
      {!rent && <HousingAfter a={a} />}
    </>
  );
}

/** A property bought or inherited later can be sold or borrowed against after that. */
function Later({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const p = `ownedAssets.${a.id}`;
  const planned = stepOf(a) !== undefined;
  return (
    <>
      <FormSection title="Later" side="Optional">
        <Borrowing a={a} />
        <SwitchRow
          label={a.kind === 'home' ? 'Sell, downsize or rent it out' : 'Sell it'}
          checked={planned}
          onChange={(on) => {
            if (on) return setInput(`${p}.sale`, { year: null });
            setInput(p, withoutSteps(a));
          }}
        />
      </FormSection>
      {planned && <Selling a={a} />}
    </>
  );
}

/** An asset's form; for one owned now, its sale and downsize are on Future plans (EV2). */
export function AssetEditor({ a }: { a: Asset }) {
  const now = a.owned === 'now';
  return (
    <>
      <Basics a={a} />
      {now ? <Owing a={a} /> : <Paying a={a} />}
      <Rent a={a} />
      <Costs a={a} />
      <Growth a={a} />
      <Replacement a={a} />
      {!now && <Later a={a} />}
    </>
  );
}

/** Its owner's name, "Joint", or nothing for one person. */
export function useOwnerName(a: Asset): string {
  const names = [useSpouseName(0), useSpouseName(1)];
  return a.owner === 'joint' ? 'Joint' : names[a.owner]!;
}
