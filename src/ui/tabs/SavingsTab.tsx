// Savings (design: Screens, Savings tab; mockup Investing; author review
// AR-S1 to AR-S6): accounts with their balances and each account's own mix,
// workplace pensions (DB and DC), each opening its form in the editor panel (IF2), returns and fees, and the growth-to-safety
// shape, each a section with a summary beside its title.
import { useEffect, useMemo, useState } from 'react';
import { CHOICE_NAMES } from '../results/differenceFormat';
import { ASSET_CLASSES, type AssetClass } from '../../engine/config/keys';
import { planObject, planValue } from '../../engine/config/read';
import type { AccountType, FeeLevel, MixId, Owner, ShapeId } from '../../engine/types';
import type { PlanDraft } from '../../state/draft';
import { money, moneyShort, percent } from '../../state/format';
import { mixTotal, setMixShare } from '../../state/mix';
import { possessive } from '../../state/labels';
import { usePlan } from '../../state/react';
import { CLASS_COLOURS, RuleValue, Section, useSpouseName } from '../common';
import { planConfig } from '../config';
import { SHAPES } from '../content/explanations';
import { AgeInput } from '../inputs/AgeInput';
import { CurrencyInput, parseMoney } from '../inputs/CurrencyInput';
import { InfoNote } from '../inputs/Field';
import { PercentInput, parsePercent, shownPercent } from '../inputs/PercentInput';
import { SegmentedChoice } from '../inputs/SegmentedChoice';
import { useSelectOnTab } from '../inputs/useSelectOnTab';
import { ChoiceRow, FormSection, Nested, SelectRow, SwitchRow, WhoRow } from '../inputs/FormRows';
import { EditorPanel } from '../EditorSheet';
import { usePhone } from '../phone';

export const CLASS_NAMES: Record<AssetClass, string> = {
  cad_equity: 'Canadian',
  us_equity: 'U.S.',
  intl_equity: 'International developed',
  em_equity: 'Emerging markets',
  bonds: 'Bonds',
  cash: 'Cash and GICs',
};
const STOCKS: AssetClass[] = ['cad_equity', 'us_equity', 'intl_equity', 'em_equity'];
const TYPE_NAMES: Record<AccountType, string> = {
  rrsp: 'RRSP',
  lira: 'LIRA',
  tfsa: 'TFSA',
  nonreg: 'Non-registered',
};
const FEE_NAMES: Record<Exclude<FeeLevel, 'custom'>, string> = CHOICE_NAMES.feeLevel;

type Investing = PlanDraft['investing'];
type Account = PlanDraft['accounts'][number];
type Mix = Investing['mix'];

const MIX_NAMES: Record<MixId, string> = CHOICE_NAMES.mixId;

/** The weighted expected return before and after the fee, from the rule values in use. */
export function expectedReturn(
  investing: Pick<Investing, 'feeLevel' | 'customFee' | 'returnOverride'> & { mix: Mix },
  overrides: PlanDraft['ruleOverrides'],
) {
  const cfg = planConfig(overrides);
  const levels = planObject<Record<string, number>>(cfg, 'planning.fee_levels');
  const fee =
    investing.feeLevel === 'custom'
      ? (investing.customFee ?? 0)
      : (levels[investing.feeLevel] ?? 0);
  let gross = 0;
  for (const c of ASSET_CLASSES) {
    const r = investing.returnOverride?.[c] ?? planValue(cfg, `market.${c}.geometric_return`);
    gross += ((investing.mix[c] ?? 0) / 100) * r;
  }
  return { gross, net: gross - fee, fee };
}

/** The Details column: what happens to the account, in one line. */
function details(a: Account): string {
  if (a.type === 'rrsp') return `Becomes a RRIF at ${a.conversionAge ?? '?'}`;
  if (a.type === 'lira') {
    return `Becomes a LIF at ${a.conversionAge ?? '?'} · unlock 50%: ${a.lifUnlock50 ? 'yes' : 'no'}`;
  }
  if (a.type === 'tfsa') return `Unused room today ${money(a.tfsaRoomToday ?? 0)}`;
  if (a.positions) {
    const cost = Object.values(a.positions).reduce((s, p) => s + (p?.originalCostToday ?? 0), 0);
    return `Original cost ${money(cost)} (by asset class)`;
  }
  return a.originalCostToday === undefined || a.originalCostToday === null
    ? 'Original cost not entered (taken as the balance)'
    : `Original cost ${money(a.originalCostToday)}`;
}

/** One account's mix: a starting mix or custom shares (AR-S3). */
function AccountMix({ a }: { a: Account }) {
  const chooseAccountMix = usePlan((s) => s.chooseAccountMix);
  const setInput = usePlan((s) => s.setInput);
  const shareMix = usePlan((s) => s.shareAccountMix);
  const shared = usePlan((s) => s.inputs.investing.mixFromAccount === a.id);
  const mix = (a.mix ?? {}) as Mix;
  const total = mixTotal(mix);
  const setShare = (c: AssetClass, v: number) => {
    setInput(`accounts.${a.id}.mix`, setMixShare(mix as Record<AssetClass, number>, c, v));
    if (a.mixId !== 'custom') setInput(`accounts.${a.id}.mixId`, 'custom');
  };
  return (
    <FormSection title="Investment mix" side={mixTotals(mix)}>
      <ChoiceRow<MixId>
        label="Mix"
        options={(Object.keys(MIX_NAMES) as MixId[]).map((k) => ({
          value: k,
          label: MIX_NAMES[k],
        }))}
        value={a.mixId ?? 'balanced'}
        onChange={(v) => chooseAccountMix(a.id, v)}
        stack
      />
      <SwitchRow
        label="Use this mix for every account"
        hint="Workplace DC pensions included"
        checked={shared}
        onChange={(on) => shareMix(a.id, on)}
      />
      {shared && (
        <InfoNote about="the shared mix" text="How the shared mix works">
          Every account follows this mix. Changing another account’s mix turns this off; each
          account then keeps the mix it has.
        </InfoNote>
      )}
      <MixBar mix={mix} />
      {/* The presets lead; the six classes fold below, open for a custom mix (UX12). */}
      <details
        className="mix-detail"
        open={a.mixId === 'custom'}
        key={a.mixId === 'custom' ? 'c' : 'p'}
      >
        <summary>Mix by asset class</summary>
        <div>
          {ASSET_CLASSES.map((c) => (
            <div key={c} className="mix-row two">
              <span className="class-name">
                <span className="swatch" style={{ background: CLASS_COLOURS[c] }} />
                {CLASS_NAMES[c]}
              </span>
              <span className="share">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={mix[c] ?? 0}
                  aria-label={`${CLASS_NAMES[c]} share`}
                  onChange={(e) => setShare(c, Number(e.target.value))}
                />
                <span className="with-unit">
                  <input
                    className="num"
                    inputMode="numeric"
                    value={mix[c] ?? 0}
                    aria-label={`${CLASS_NAMES[c]} share, percent`}
                    onChange={(e) => setShare(c, Number(e.target.value) || 0)}
                  />
                  <span className="unit">%</span>
                </span>
              </span>
            </div>
          ))}
          {total !== 100 && (
            <p className="message" role="alert">
              The mix adds up to {total}%. Make it 100%.
            </p>
          )}
        </div>
      </details>
    </FormSection>
  );
}

function mixTotals(mix: Mix): string {
  const stocks = STOCKS.reduce((s, c) => s + (mix[c] ?? 0), 0);
  return `Stocks ${stocks}% · Bonds ${mix.bonds ?? 0}% · Cash ${mix.cash ?? 0}%`;
}

/** A balance typed straight into the accounts table (AR-S2). */
function BalanceCell({ a, label }: { a: Account; label: string }) {
  const setInput = usePlan((s) => s.setInput);
  const [text, setText] = useState<string | null>(null);
  const selectOnTab = useSelectOnTab(text !== null);
  const value = a.balanceToday;
  const shown =
    text ?? (value === null || value === undefined ? '' : money(value).replace('$', ''));
  return (
    <span className="with-unit" style={{ justifyContent: 'flex-end' }}>
      <span className="unit">$</span>
      <input
        className="num"
        inputMode="decimal"
        aria-label={label}
        style={{ width: 130 }}
        value={shown}
        {...selectOnTab}
        onFocus={() => setText(value ? String(value) : '')}
        onBlur={() => setText(null)}
        onChange={(e) => {
          setText(e.target.value);
          setInput(`accounts.${a.id}.balanceToday`, parseMoney(e.target.value) ?? 0);
        }}
      />
    </span>
  );
}

/**
 * The first year's TFSA saving beyond the unused room goes to non-registered
 * savings (design: TFSA room). Room is per person, shared by all their TFSAs,
 * and saving lands only while they still work.
 */
export function tfsaOverflow(
  inputs: Pick<PlanDraft, 'spouses' | 'accounts' | 'planStartYear'>,
  owner: Owner,
): { room: number; saving: number; count: number } | undefined {
  const s = inputs.spouses[owner];
  const start = inputs.planStartYear;
  if (!s || start === null) return undefined;
  if (s.retirementYear !== null && s.retirementYear <= start) return undefined;
  const tfsas = inputs.accounts.filter((x) => x.type === 'tfsa' && x.owner === owner);
  const room = tfsas.reduce((t, x) => t + (x.tfsaRoomToday ?? 0), 0);
  const saving = tfsas.reduce((t, x) => t + (x.annualContributionToday ?? 0), 0);
  return saving > room ? { room, saving, count: tfsas.length } : undefined;
}

function TfsaRoomAlert({ a }: { a: Account }) {
  const inputs = usePlan((s) => s.inputs);
  const over = tfsaOverflow(inputs, a.owner);
  if (!over) return null;
  const which = over.count > 1 ? 'these TFSAs' : 'this TFSA';
  return (
    <p className="message" role="alert">
      Only {money(over.room)} of room is left this year, so {money(over.saving - over.room)} of the{' '}
      {money(over.saving)} saved to {which} goes to non-registered savings.
    </p>
  );
}

/**
 * The accounts as rows on a phone (PH4), grouped under each owner: the type,
 * its mix and details, the balance typed in the row, and an arrow that opens
 * the editor full screen.
 */
function AccountList({
  accounts,
  names,
  single,
  sharedFrom,
  onOpen,
}: {
  accounts: Account[];
  names: string[];
  single: boolean;
  sharedFrom: string | undefined;
  onOpen(id: string): void;
}) {
  const owners = single ? [0] : [0, 1];
  return (
    <div className="phone-list">
      {owners.map((o) => {
        const mine = accounts.filter((a) => a.owner === o);
        if (mine.length === 0) return null;
        return (
          <div key={o}>
            {!single && <p className="phone-list-group">{names[o]}</p>}
            {mine.map((a) => {
              const name = `${possessive(names[a.owner]!)} ${TYPE_NAMES[a.type]}`;
              return (
                <div
                  key={a.id}
                  className="phone-row"
                  data-account={a.id}
                  data-path={`accounts.${a.id}`}
                >
                  <div className="phone-row-main">
                    <div className="phone-row-name">{TYPE_NAMES[a.type]}</div>
                    <MixBar mix={(a.mix ?? {}) as Mix} small />
                    <div className="phone-row-sub">
                      {MIX_NAMES[a.mixId ?? 'balanced']}
                      {sharedFrom === a.id && ' · used for every account'} · {details(a)}
                      {(a.annualContributionToday ?? 0) > 0 &&
                        ` · saving ${money(a.annualContributionToday ?? 0)} a year`}
                    </div>
                  </div>
                  <BalanceCell a={a} label={`${name} balance`} />
                  <button
                    type="button"
                    className="phone-row-open"
                    aria-label={`Edit ${name}`}
                    onClick={() => onOpen(a.id)}
                  >
                    ›
                  </button>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** "Unlock 50%" of a locked-in account when it becomes a LIF. */
function Unlock({ a }: { a: Account }) {
  const setInput = usePlan((s) => s.setInput);
  return (
    <SwitchRow
      label="Unlock 50% into the RRSP when it becomes a LIF"
      checked={a.lifUnlock50 ?? false}
      onChange={(on) => setInput(`accounts.${a.id}.lifUnlock50`, on)}
    />
  );
}

function AccountEditor({ a }: { a: Account }) {
  const p = `accounts.${a.id}`;
  return (
    <>
      <FormSection title="What’s in it">
        <CurrencyInput path={`${p}.balanceToday`} label="Balance today" />
        {a.type === 'nonreg' && !a.positions && (
          <CurrencyInput
            path={`${p}.originalCostToday`}
            label="Original cost"
            hint="Blank uses the balance"
            info="What was paid for the investments: it sets the capital gain when they are sold."
          />
        )}
        <CurrencyInput
          path={`${p}.annualContributionToday`}
          label="Yearly saving, until retiring"
        />
        {a.type === 'tfsa' && (
          <CurrencyInput
            path={`${p}.tfsaRoomToday`}
            label="Unused room today"
            hint="As CRA’s My Account shows it"
          />
        )}
        {a.type === 'tfsa' && <TfsaRoomAlert a={a} />}
      </FormSection>
      {(a.type === 'rrsp' || a.type === 'lira') && (
        <FormSection title="Turning it into income">
          <AgeInput
            path={`${p}.conversionAge`}
            label={a.type === 'rrsp' ? 'Becomes a RRIF at age' : 'Becomes a LIF at age'}
            min={55}
            max={71}
          />
          {a.type === 'lira' && <Unlock a={a} />}
        </FormSection>
      )}
      <AccountMix a={a} />
    </>
  );
}

function AddAccount({ onDone }: { onDone(id: string): void }) {
  const addAccount = usePlan((s) => s.addAccount);
  const accounts = usePlan((s) => s.inputs.accounts);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const [type, setType] = useState<AccountType>('rrsp');
  const [owner, setOwner] = useState<Owner>(0);
  return (
    <div className="row" style={{ alignItems: 'flex-end' }}>
      <div className="field" style={{ width: 180 }}>
        <label htmlFor="new-type">Type</label>
        <select id="new-type" value={type} onChange={(e) => setType(e.target.value as AccountType)}>
          {(Object.keys(TYPE_NAMES) as AccountType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_NAMES[t]}
            </option>
          ))}
        </select>
      </div>
      {!single && (
        <div className="field" style={{ width: 180 }}>
          <label htmlFor="new-owner">Owner</label>
          <select
            id="new-owner"
            value={owner}
            onChange={(e) => setOwner(Number(e.target.value) as Owner)}
          >
            <option value={0}>{names[0]}</option>
            <option value={1}>{names[1]}</option>
          </select>
        </div>
      )}
      <button
        type="button"
        className="btn"
        onClick={() => {
          // The store gives the next free id of this type and owner; open its fields.
          const taken = new Set(accounts.map((a) => a.id));
          let n = 1;
          while (taken.has(`${type}-${owner}-${n}`)) n += 1;
          addAccount(type, owner);
          onDone(`${type}-${owner}-${n}`);
        }}
      >
        Add
      </button>
    </div>
  );
}

/** The id in a link to a field inside `list` ("accounts.rrsp-0-1.mix"), not to the item itself. */
function fieldOwner(focus: string | null | undefined, list: string): string | undefined {
  const [head, id, field] = (focus ?? '').split('.');
  return head === list && field !== undefined ? id : undefined;
}

function AccountsSection() {
  const all = usePlan((s) => s.inputs.accounts);
  const accounts = useMemo(() => all.filter((a) => !a.dcPension), [all]);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const removeAccount = usePlan((s) => s.removeAccount);
  const sharedFrom = usePlan((s) => s.inputs.investing.mixFromAccount);
  const [editing, setEditing] = useState<string | undefined>();
  const [adding, setAdding] = useState(false);
  const phone = usePhone();
  const editingAccount = accounts.find((a) => a.id === editing);
  // A link to one of an account's fields opens its form.
  const linked = usePlan((s) => fieldOwner(s.focus, 'accounts'));
  useEffect(() => {
    if (linked) setEditing(linked);
  }, [linked]);
  const total = accounts.reduce((s, a) => s + (a.balanceToday ?? 0), 0);
  const saving = accounts.reduce((s, a) => s + (a.annualContributionToday ?? 0), 0);
  const byType = (['rrsp', 'tfsa', 'nonreg', 'lira'] as const)
    .map(
      (t) =>
        [
          t,
          accounts.filter((a) => a.type === t).reduce((s, a) => s + (a.balanceToday ?? 0), 0),
        ] as const,
    )
    .filter(([, v]) => v > 0)
    .map(([t, v]) => `${TYPE_NAMES[t]} ${moneyShort(v)}`)
    .join(' · ');
  return (
    <Section
      title="Accounts"
      focusPaths={accounts.map((a) => `accounts.${a.id}`)}
      summary={[
        <>
          <b>{money(total)}</b> in {accounts.length} account{accounts.length === 1 ? '' : 's'}
        </>,
        byType,
        `Saving ${money(saving)} a year`,
      ].filter(Boolean)}
    >
      <p className="note">
        Balances in today’s dollars. A workplace DC pension goes under Workplace pensions.
      </p>
      {accounts.length > 0 && phone && (
        <AccountList
          accounts={accounts}
          names={names}
          single={single}
          sharedFrom={sharedFrom}
          onOpen={setEditing}
        />
      )}
      {editingAccount && (
        <EditorPanel
          title={
            single
              ? TYPE_NAMES[editingAccount.type]
              : `${possessive(names[editingAccount.owner]!)} ${TYPE_NAMES[editingAccount.type]}`
          }
          subtitle={[
            money(editingAccount.balanceToday ?? 0),
            (editingAccount.annualContributionToday ?? 0) > 0 &&
              `saving ${money(editingAccount.annualContributionToday ?? 0)} a year`,
          ]
            .filter(Boolean)
            .join(' · ')}
          tone="in"
          backLabel="Savings"
          onClose={() => setEditing(undefined)}
          removeLabel="Remove this account"
          onRemove={() => {
            setEditing(undefined);
            removeAccount(editingAccount.id);
          }}
        >
          <AccountEditor a={editingAccount} />
        </EditorPanel>
      )}
      {accounts.length > 0 && !phone && (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Type</th>
              {!single && <th scope="col">Owner</th>}
              <th scope="col" className="num">
                Balance
              </th>
              <th scope="col">Mix</th>
              <th scope="col">Details</th>
              <th scope="col">
                <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
                  Edit or remove
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.id} data-account={a.id} data-path={`accounts.${a.id}`}>
                <td>{TYPE_NAMES[a.type]}</td>
                {!single && <td>{names[a.owner]}</td>}
                <td className="num">
                  <BalanceCell
                    a={a}
                    label={`${possessive(names[a.owner]!)} ${TYPE_NAMES[a.type]} balance`}
                  />
                </td>
                <td>
                  <span className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                    <MixBar mix={(a.mix ?? {}) as Mix} small />
                    {MIX_NAMES[a.mixId ?? 'balanced']}
                    {sharedFrom === a.id && ' · used for every account'}
                  </span>
                </td>
                <td>
                  {details(a)}
                  {(a.annualContributionToday ?? 0) > 0 &&
                    ` · saving ${money(a.annualContributionToday ?? 0)} a year`}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button
                    type="button"
                    className="link"
                    aria-label={`Edit ${possessive(names[a.owner]!)} ${TYPE_NAMES[a.type]}`}
                    onClick={() => setEditing(a.id)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="link"
                    style={{ marginLeft: 12 }}
                    aria-label={`Remove ${possessive(names[a.owner]!)} ${TYPE_NAMES[a.type]}`}
                    onClick={() => removeAccount(a.id)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div>
        <button type="button" className="btn" onClick={() => setAdding(!adding)}>
          Add account
        </button>
      </div>
      {adding && (
        <AddAccount
          onDone={(id) => {
            setAdding(false);
            setEditing(id);
          }}
        />
      )}
    </Section>
  );
}

/** A defined contribution pension's form: an invested balance, like an account. */
function DcFields({ a }: { a: Account }) {
  const p = `accounts.${a.id}`;
  const gross = usePlan((s) => s.inputs.spouses[a.owner]?.grossPayToday ?? null);
  // "≈ 4% of pay" under each contribution while gross pay is entered (UX12).
  const ofPay = (v: number | null | undefined) =>
    gross !== null && gross > 0 && v ? `≈ ${percent(v / gross, 1)} of pay` : undefined;
  return (
    <>
      <FormSection
        title="What’s in it"
        info="On leaving the employer, a DC pension moves to a LIRA and is drawn as a LIF; the plan holds it that way from the start."
      >
        <CurrencyInput path={`${p}.balanceToday`} label="Value today" />
        <CurrencyInput
          path={`${p}.annualContributionToday`}
          label="Your yearly contribution, until retiring"
          under={ofPay(a.annualContributionToday)}
        />
        <CurrencyInput
          path={`${p}.employerContributionToday`}
          label="Employer’s yearly contribution"
          under={ofPay(a.employerContributionToday)}
        />
      </FormSection>
      <FormSection title="Turning it into income">
        <AgeInput path={`${p}.conversionAge`} label="Becomes a LIF at age" min={55} max={71} />
        <Unlock a={a} />
      </FormSection>
      <AccountMix a={a} />
    </>
  );
}

type Db = PlanDraft['dbPensions'][number];

/** A defined benefit pension's form: the pension, a bridge if it pays one, and the survivor's share. */
function DbFields({ d }: { d: Db }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const names = [useSpouseName(0), useSpouseName(1)];
  const p = `dbPensions.${d.id}`;
  const bridge = d.bridgeAnnualToday !== undefined || d.bridgeEndAge !== undefined;
  const amounts =
    d.indexing === 'full' ? 'In today’s dollars' : 'As on the statement, at the start age';
  return (
    <>
      <FormSection title="The pension">
        <WhoRow label="Owner" value={d.owner} onChange={(v) => setInput(`${p}.owner`, v)} />
        <CurrencyInput
          path={`${p}.lifetimeAnnualToday`}
          label="Yearly pension"
          term="DB pension"
          hint={amounts}
        />
        <AgeInput path={`${p}.startAge`} label="Starts at age" />
        <SelectRow
          label="Indexing"
          hint="How it rises each year"
          options={[
            { value: 'full', label: CHOICE_NAMES.indexing.full },
            { value: 'fixed', label: CHOICE_NAMES.indexing.fixed },
            { value: 'none', label: CHOICE_NAMES.indexing.none },
          ]}
          value={d.indexing}
          onChange={(v) => setInput(`${p}.indexing`, v)}
        />
        {d.indexing === 'fixed' && (
          <Nested label="Indexing rate">
            <PercentInput path={`${p}.indexRate`} label="Yearly increase" stored="fraction" />
          </Nested>
        )}
      </FormSection>
      <FormSection title="Bridge" side="Optional">
        <SwitchRow
          label="It pays a bridge"
          hint="Extra pension until a set age"
          checked={bridge}
          onChange={(on) => {
            if (on) {
              setInput(`${p}.bridgeAnnualToday`, null);
              setInput(`${p}.bridgeEndAge`, null);
            } else {
              clearInput(`${p}.bridgeAnnualToday`);
              clearInput(`${p}.bridgeEndAge`);
            }
          }}
        />
        {bridge && (
          <Nested label="Bridge">
            <CurrencyInput
              path={`${p}.bridgeAnnualToday`}
              label="Bridge, yearly"
              term="bridge"
              hint={amounts}
            />
            <AgeInput path={`${p}.bridgeEndAge`} label="Bridge until age" />
          </Nested>
        )}
      </FormSection>
      {!single && (
        <FormSection title={`If ${names[d.owner]} dies first`}>
          <PercentInput path={`${p}.survivorPct`} label="Survivor gets" stored="percent" />
        </FormSection>
      )}
    </>
  );
}

/** One pension in the list; its form opens in the editor panel. */
function PensionRow({
  name,
  detail,
  path,
  account,
  onOpen,
  onRemove,
}: {
  name: string;
  detail: string;
  path: string;
  account?: string | undefined;
  onOpen(): void;
  onRemove(): void;
}) {
  return (
    <div className="phone-row" data-path={path} data-account={account}>
      <div className="phone-row-main">
        <div className="phone-row-name">{name}</div>
        <div className="phone-row-sub">{detail}</div>
      </div>
      <button type="button" className="link" aria-label={`Edit ${name}`} onClick={onOpen}>
        Edit
      </button>
      <button type="button" className="link" aria-label={`Remove ${name}`} onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}

function AddPension({ onAdd }: { onAdd(id: string): void }) {
  const addDbPension = usePlan((s) => s.addDbPension);
  const addDcPension = usePlan((s) => s.addDcPension);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const [kind, setKind] = useState<'db' | 'dc'>('db');
  const [owner, setOwner] = useState<Owner>(0);
  return (
    <div className="row" style={{ alignItems: 'flex-end' }}>
      <div className="field" style={{ width: 200 }}>
        <label htmlFor="new-pension-kind">Pension type</label>
        <select
          id="new-pension-kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as 'db' | 'dc')}
        >
          <option value="db">Defined benefit</option>
          <option value="dc">Defined contribution</option>
        </select>
      </div>
      {!single && (
        <div className="field" style={{ width: 180 }}>
          <label htmlFor="new-pension-owner">Owner</label>
          <select
            id="new-pension-owner"
            value={owner}
            onChange={(e) => setOwner(Number(e.target.value) as Owner)}
          >
            <option value={0}>{names[0]}</option>
            <option value={1}>{names[1]}</option>
          </select>
        </div>
      )}
      <button
        type="button"
        className="btn"
        onClick={() => onAdd(kind === 'db' ? addDbPension(owner) : addDcPension(owner))}
      >
        Add pension
      </button>
    </div>
  );
}

function PensionsSection() {
  const dbs = usePlan((s) => s.inputs.dbPensions);
  const all = usePlan((s) => s.inputs.accounts);
  const dcs = useMemo(() => all.filter((a) => a.dcPension), [all]);
  const removeAccount = usePlan((s) => s.removeAccount);
  const removeDbPension = usePlan((s) => s.removeDbPension);
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const [editing, setEditing] = useState<string | undefined>();
  const linked = usePlan(
    (s) => fieldOwner(s.focus, 'accounts') ?? fieldOwner(s.focus, 'dbPensions'),
  );
  useEffect(() => {
    if (linked) setEditing(linked);
  }, [linked]);
  const dc = dcs.find((a) => a.id === editing);
  const db = dbs.find((d) => d.id === editing);
  const dcName = (a: Account) => `${names[a.owner]}: defined contribution pension`;
  const dbName = (d: Db) => `${names[d.owner]}: defined benefit pension`;
  const dcDetail = (a: Account) =>
    [
      money(a.balanceToday ?? 0),
      `${money((a.annualContributionToday ?? 0) + (a.employerContributionToday ?? 0))} a year going in`,
    ].join(' · ');
  const dbDetail = (d: Db) =>
    [
      `${money(d.lifetimeAnnualToday ?? 0)} a year from ${d.startAge ?? '?'}`,
      d.bridgeAnnualToday && `bridge ${money(d.bridgeAnnualToday)} to ${d.bridgeEndAge ?? '?'}`,
    ]
      .filter(Boolean)
      .join(' · ');
  const summary =
    dbs.length === 0 && dcs.length === 0
      ? ['None']
      : [
          ...dcs.map((a) => (
            <>
              {names[a.owner]}: DC pension <b>{money(a.balanceToday ?? 0)}</b> · You{' '}
              {money(a.annualContributionToday ?? 0)} · Employer{' '}
              {money(a.employerContributionToday ?? 0)} a year
            </>
          )),
          ...dbs.flatMap((d) => [
            <>
              {names[d.owner]}: <b>{money(d.lifetimeAnnualToday ?? 0)}</b> a year from{' '}
              {d.startAge ?? '?'}
            </>,
            ...(d.bridgeAnnualToday
              ? [`Bridge ${money(d.bridgeAnnualToday)} to ${d.bridgeEndAge ?? '?'}`]
              : []),
            ...(single ? [] : [`${d.survivorPct ?? 0}% to survivor`]),
          ]),
        ];
  return (
    <Section
      title="Workplace pensions"
      summary={summary}
      focusPaths={[...dcs.map((a) => `accounts.${a.id}`), ...dbs.map((d) => `dbPensions.${d.id}`)]}
      info="A defined benefit pension pays a set amount for life; a defined contribution pension is an invested balance."
    >
      {(dcs.length > 0 || dbs.length > 0) && (
        <div className="phone-list">
          {dcs.map((a) => (
            <PensionRow
              key={a.id}
              name={dcName(a)}
              detail={dcDetail(a)}
              path={`accounts.${a.id}`}
              account={a.id}
              onOpen={() => setEditing(a.id)}
              onRemove={() => removeAccount(a.id)}
            />
          ))}
          {dbs.map((d) => (
            <PensionRow
              key={d.id}
              name={dbName(d)}
              detail={dbDetail(d)}
              path={`dbPensions.${d.id}`}
              onOpen={() => setEditing(d.id)}
              onRemove={() => removeDbPension(d.id!)}
            />
          ))}
        </div>
      )}
      <AddPension onAdd={setEditing} />
      {(dc || db) && (
        <EditorPanel
          title={dc ? dcName(dc) : dbName(db!)}
          subtitle={dc ? dcDetail(dc) : dbDetail(db!)}
          tone="in"
          backLabel="Savings"
          onClose={() => setEditing(undefined)}
          removeLabel="Remove this pension"
          onRemove={() => {
            setEditing(undefined);
            if (dc) removeAccount(dc.id);
            else removeDbPension(db!.id!);
          }}
        >
          {dc ? <DcFields a={dc} /> : <DbFields d={db!} />}
        </EditorPanel>
      )}
    </Section>
  );
}

function MixBar({ mix, small }: { mix: Mix; small?: boolean | undefined }) {
  return (
    <span className={small ? 'mix-bar small' : 'mix-bar'} aria-hidden="true">
      {ASSET_CLASSES.map((c) => (
        <span key={c} style={{ width: `${mix[c] ?? 0}%`, background: CLASS_COLOURS[c] }} />
      ))}
    </span>
  );
}

function ReturnRow({ c }: { c: AssetClass }) {
  const investing = usePlan((s) => s.inputs.investing);
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const dflt = planValue(planConfig(overrides), `market.${c}.geometric_return`);
  const override = investing.returnOverride?.[c];
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="mix-row two">
      <span className="class-name">
        <span className="swatch" style={{ background: CLASS_COLOURS[c] }} />
        {CLASS_NAMES[c]}
      </span>
      <span className="row" style={{ gap: 12 }}>
        <span className="with-unit" style={{ width: 120 }}>
          <input
            className="num"
            inputMode="decimal"
            aria-label={`${CLASS_NAMES[c]} expected return, percent`}
            value={text ?? shownPercent(override ?? dflt, 'fraction')}
            onFocus={() => setText(shownPercent(override ?? dflt, 'fraction'))}
            onBlur={() => setText(null)}
            onChange={(e) => {
              setText(e.target.value);
              const v = parsePercent(e.target.value, 'fraction');
              if (v === null || Math.abs(v - dflt) < 1e-9)
                clearInput(`investing.returnOverride.${c}`);
              else setInput(`investing.returnOverride.${c}`, v);
            }}
          />
          <span className="unit">%</span>
        </span>
        {override !== undefined && override !== null && (
          <span className="note">Default {percent(dflt, 1)}</span>
        )}
      </span>
    </div>
  );
}

/**
 * The balance-weighted mix of every account, for the portfolio's expected
 * return (AR2-S4); undefined while every balance is $0.
 */
function useHouseholdMix(): Mix | undefined {
  const accounts = usePlan((s) => s.inputs.accounts);
  const fallback = usePlan((s) => s.inputs.investing.mix);
  return useMemo(() => {
    const total = accounts.reduce((s, a) => s + (a.balanceToday ?? 0), 0);
    if (total <= 0) return undefined;
    const mix = {} as Mix;
    for (const c of ASSET_CLASSES) {
      mix[c] =
        accounts.reduce((s, a) => s + (a.balanceToday ?? 0) * ((a.mix ?? fallback)[c] ?? 0), 0) /
        total;
    }
    return mix;
  }, [accounts, fallback]);
}

function ReturnsSection() {
  const investing = usePlan((s) => s.inputs.investing);
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  const setInput = usePlan((s) => s.setInput);
  const levels = planObject<Record<string, number>>(planConfig(overrides), 'planning.fee_levels');
  const mix = useHouseholdMix();
  const r = expectedReturn({ ...investing, mix: mix ?? investing.mix }, overrides);
  const noBalance = 'Needs an account balance';
  return (
    <Section
      title="Returns and fees"
      focusPaths={['investing.returnOverride']}
      summary={[
        mix ? (
          <>
            <b>{percent(r.gross, 1)}</b> a year before fees, across all accounts
          </>
        ) : (
          'Expected return needs an account balance'
        ),
        `Fees ${percent(r.fee, 2)}`,
        investing.rebalance ? 'Rebalanced yearly' : 'Not rebalanced',
      ]}
    >
      <div data-path="investing.returnOverride">
        <p className="mix-group">
          Expected return, before fees{' '}
          <InfoNote about="expected returns">
            Defaults are long-term planning estimates, before fees; sources are in Settings. Each
            class earns the same return every year.
          </InfoNote>
        </p>
        {ASSET_CLASSES.map((c) => (
          <ReturnRow key={c} c={c} />
        ))}
      </div>
      <div className="tiles">
        <div className="tile">
          <p className="label">Expected return, before fees</p>
          <p className="value num">{mix ? `${percent(r.gross, 2)} a year` : noBalance}</p>
        </div>
        <div className="tile">
          <p className="label">After fees</p>
          <p className="value num">{mix ? `${percent(r.net, 2)} a year` : noBalance}</p>
        </div>
        <div className="tile">
          <p className="label">Inflation</p>
          <p className="value num">
            <RuleValue ruleKey="market.inflation" /> <EditLink ruleKey="market.inflation" />
          </p>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div>
          <p style={{ fontWeight: 600 }}>
            Yearly fees{' '}
            <InfoNote about="fees">
              What you pay in fund fees and advice, as a share of your savings. Fees compound like
              returns, so this matters. The values behind each choice are set in Settings.
            </InfoNote>
          </p>
        </div>
        <div className="row" style={{ alignItems: 'center' }}>
          <SegmentedChoice<FeeLevel>
            legend="Yearly fees"
            hideLegend
            options={[
              ...(Object.keys(FEE_NAMES) as Exclude<FeeLevel, 'custom'>[]).map((k) => ({
                value: k,
                label: `${FEE_NAMES[k]} · ${percent(levels[k] ?? 0, 2)}`,
              })),
              { value: 'custom' as const, label: CHOICE_NAMES.feeLevel.custom },
            ]}
            value={investing.feeLevel}
            onChange={(v) => setInput('investing.feeLevel', v)}
          />
          {investing.feeLevel === 'custom' && (
            <div className="inline-fee">
              <PercentInput path="investing.customFee" label="Yearly fee" stored="fraction" />
            </div>
          )}
        </div>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={investing.rebalance}
          onChange={(e) => setInput('investing.rebalance', e.target.checked)}
        />
        <span>
          <b>Rebalance once a year</b> back to each account’s mix. Without it, the mix drifts toward
          whatever grew fastest.
        </span>
      </label>
    </Section>
  );
}

function EditLink({ ruleKey, label = 'Edit' }: { ruleKey: string; label?: string | undefined }) {
  const setView = usePlan((s) => s.setView);
  return (
    <button
      type="button"
      className="link"
      style={{ fontSize: 'var(--size-body)', fontWeight: 400 }}
      onClick={() => setView('settings', ruleKey)}
    >
      {label}
    </button>
  );
}

function ShapeDrawing({ points, label }: { points: string; label: string }) {
  return (
    <svg viewBox="0 0 160 48" width="100%" height="48" role="img" aria-label={label}>
      <line x1="0" y1="44" x2="160" y2="44" stroke="var(--line)" strokeWidth="1" />
      <line
        x1="70"
        y1="0"
        x2="70"
        y2="48"
        stroke="var(--input-line)"
        strokeDasharray="3 3"
        strokeWidth="1"
      />
      <polyline
        points={points}
        fill="none"
        stroke="var(--chart-total)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShapeSection() {
  const shapeId = usePlan((s) => s.inputs.investing.shapeId);
  const rebalance = usePlan((s) => s.inputs.investing.rebalance);
  const setInput = usePlan((s) => s.setInput);
  return (
    <Section
      title="As you get older"
      summary={[<b key="t">{SHAPES[shapeId].title}</b>, SHAPES[shapeId].text]}
      info="Whether each account’s stock share stays the same or shifts toward bonds over time. Dashed line on the chart: your first retirement. Each class earns the same return every year, so a safer path shows its lower return but not its protection in a bad market."
    >
      <fieldset className="choice-cards" disabled={!rebalance}>
        <legend style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
          Mix over time
        </legend>
        {(Object.keys(SHAPES) as ShapeId[]).map((k) => (
          <label key={k} className={k === shapeId ? 'choice-card selected' : 'choice-card'}>
            <ShapeDrawing
              points={SHAPES[k].points}
              label={`${SHAPES[k].title}: ${SHAPES[k].text}`}
            />
            <span className="name">
              <input
                type="radio"
                name="shape"
                value={k}
                checked={k === shapeId}
                onChange={() => setInput('investing.shapeId', k)}
              />
              {SHAPES[k].title}
            </span>
            <span className="desc">{SHAPES[k].text}</span>
          </label>
        ))}
      </fieldset>
      {!rebalance && (
        <p className="note">
          With rebalancing off, nothing moves money between classes, so a shape has no effect.
        </p>
      )}
    </Section>
  );
}

export function SavingsTab() {
  return (
    <div className="content">
      <AccountsSection />
      <PensionsSection />
      <ReturnsSection />
      <ShapeSection />
    </div>
  );
}
