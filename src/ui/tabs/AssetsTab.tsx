// Assets (design: Screens, Assets tab and the changes to other tabs; mockup
// Assets.html; Stage A): one section with a table of owned assets, an editor
// for one asset at a time showing only its kind's fields, and "Add asset".
import { useState } from 'react';
import { MAX_OWNED_ASSETS } from '../../engine/constants';
import type { AssetKind } from '../../engine/types';
import type { PlanDraft } from '../../state/draft';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { RuleValue, Section, useSpouseName } from '../common';
import { AgeInput } from '../inputs/AgeInput';
import { CurrencyInput } from '../inputs/CurrencyInput';
import { TextInput } from '../inputs/Field';
import { PercentInput } from '../inputs/PercentInput';
import { SegmentedChoice } from '../inputs/SegmentedChoice';

type Asset = PlanDraft['ownedAssets'][number];

const MONTHS = 12;

export const KIND_LABELS: Record<AssetKind, string> = {
  home: 'Home',
  cottage: 'Cottage or second home',
  rental: 'Rental property',
  vehicle: 'Vehicle',
  other: 'Other asset',
};

const KINDS = Object.keys(KIND_LABELS) as AssetKind[];

/** "Sold 2041", "Downsize in 2041 to $600,000", "Replacement $45,000 every 10 years". */
export function whatHappens(a: Asset): string {
  const parts: string[] = [];
  if (a.owned !== 'now' && a.owned.purchaseYear !== null)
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
  return parts.join(' · ');
}

function useOwnerName(owner: Asset['owner']): string {
  const names = [useSpouseName(0), useSpouseName(1)];
  return owner === 'joint' ? 'Joint' : names[owner]!;
}

function AssetRow({ a, open, onToggle }: { a: Asset; open: boolean; onToggle: () => void }) {
  const remove = usePlan((s) => s.removeOwnedAsset);
  const owner = useOwnerName(a.owner);
  const value = a.owned === 'now' ? a.valueToday : a.owned.priceToday;
  return (
    <tr>
      <td>
        {a.name || a.id} <span className="note">· {a.kind}</span>
      </td>
      <td>{owner}</td>
      <td className="num">{value === null || value === undefined ? '—' : money(value)}</td>
      <td className="num">{a.mortgage?.balanceNom ? money(a.mortgage.balanceNom) : '—'}</td>
      <td>{whatHappens(a)}</td>
      <td>
        <button type="button" className="link" aria-expanded={open} onClick={onToggle}>
          {open ? 'Close' : 'Edit'}
        </button>
        {' · '}
        <button
          type="button"
          className="link"
          aria-label={`Remove ${a.name || a.id}`}
          onClick={() => remove(a.id)}
        >
          Remove
        </button>
      </td>
    </tr>
  );
}

function OwnerChoice({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const names = [useSpouseName(0), useSpouseName(1)];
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

function OwnedChoice({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const p = `ownedAssets.${a.id}`;
  if (a.kind === 'vehicle') return null;
  return (
    <>
      <SegmentedChoice
        legend="Owned"
        options={[
          { value: 'now', label: 'Owned now' },
          { value: 'later', label: 'Bought later' },
        ]}
        value={a.owned === 'now' ? 'now' : 'later'}
        onChange={(v) =>
          setInput(`${p}.owned`, v === 'now' ? 'now' : { purchaseYear: null, priceToday: null })
        }
      />
      {a.owned !== 'now' && (
        <div className="grid-auto">
          <AgeInput path={`${p}.owned.purchaseYear`} label="Purchase year" />
          <CurrencyInput
            path={`${p}.owned.priceToday`}
            label="Price (today’s $)"
            hint="Rises with inflation to the purchase year."
          />
          <NewMortgage path={`${p}.owned.mortgage`} present={!!a.owned.mortgage} />
        </div>
      )}
    </>
  );
}

/** A mortgage taken out with a purchase or downsize, in today's dollars (A9). */
function NewMortgage({ path, present }: { path: string; present: boolean }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  return (
    <div>
      <label className="check">
        <input
          type="checkbox"
          checked={present}
          onChange={(e) =>
            e.target.checked
              ? setInput(path, { balanceToday: null, rate: null, paymentMonthlyToday: null })
              : clearInput(path)
          }
        />{' '}
        New mortgage
      </label>
      {present && (
        <div className="grid-auto">
          <CurrencyInput
            path={`${path}.balanceToday`}
            label="Mortgage (today’s $)"
            hint="No more than the price."
          />
          <PercentInput path={`${path}.rate`} label="Rate" stored="fraction" />
          <CurrencyInput path={`${path}.paymentMonthlyToday`} label="Monthly payment (today’s $)" />
        </div>
      )}
    </div>
  );
}

function Growth({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const p = `ownedAssets.${a.id}.growth`;
  const vehicle = a.kind === 'vehicle';
  return (
    <div>
      {!vehicle && (
        <SegmentedChoice
          legend="Yearly change in value"
          options={[
            { value: 'inflation', label: 'With inflation' },
            { value: 'inflation_plus', label: 'Inflation ± %' },
            { value: 'fixed', label: 'Fixed % a year' },
          ]}
          value={a.growth.mode}
          onChange={(mode) =>
            setInput(p, mode === 'inflation' ? { mode } : { mode, rate: a.growth.rate ?? null })
          }
        />
      )}
      {a.growth.mode !== 'inflation' && (
        <div style={{ maxWidth: 240 }}>
          <PercentInput
            path={`${p}.rate`}
            label={
              vehicle
                ? 'Yearly change in value (negative falls)'
                : a.growth.mode === 'fixed'
                  ? 'Yearly change'
                  : 'Above or below inflation'
            }
            stored="fraction"
          />
        </div>
      )}
      <p className="note">
        Inflation in this plan: <RuleValue ruleKey="market.inflation" /> a year. A value never falls
        below $0.
      </p>
    </div>
  );
}

function Costs({ a }: { a: Asset }) {
  if (a.kind === 'vehicle') return null;
  const p = `ownedAssets.${a.id}.costs`;
  return (
    <div>
      <p style={{ fontWeight: 600 }}>Yearly costs</p>
      <div className="grid-auto">
        <CurrencyInput path={`${p}.propertyTaxYearToday`} label="Property tax" />
        <CurrencyInput path={`${p}.insuranceYearToday`} label="Insurance" />
        <CurrencyInput path={`${p}.maintenanceYearToday`} label="Upkeep" />
        <CurrencyInput path={`${p}.utilitiesYearToday`} label="Utilities" />
      </div>
      <p className="note">
        These rise with inflation. Spending shows a notice naming them, so they aren’t counted
        twice.
      </p>
    </div>
  );
}

function Mortgage({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  if (!(a.kind === 'home' || a.kind === 'cottage' || a.kind === 'rental')) return null;
  if (a.owned !== 'now') return null;
  const p = `ownedAssets.${a.id}.mortgage`;
  return (
    <div>
      <label className="check">
        <input
          type="checkbox"
          checked={!!a.mortgage}
          onChange={(e) =>
            e.target.checked
              ? setInput(p, { balanceNom: null, rate: null, paymentMonthlyNom: null })
              : clearInput(p)
          }
        />{' '}
        Mortgage today
      </label>
      {a.mortgage && (
        <>
          <div className="grid-auto">
            <CurrencyInput path={`${p}.balanceNom`} label="Balance today" />
            <PercentInput path={`${p}.rate`} label="Rate" stored="fraction" />
            <CurrencyInput path={`${p}.paymentMonthlyNom`} label="Monthly payment" />
          </div>
          <p className="note">Fixed payment, as on your statement.</p>
        </>
      )}
    </div>
  );
}

function Rent({ a }: { a: Asset }) {
  if (a.kind !== 'rental') return null;
  const p = `ownedAssets.${a.id}.rent`;
  return (
    <div className="grid-auto">
      <CurrencyInput path={`${p}.monthlyToday`} label="Monthly rent" />
      <CurrencyInput path={`${p}.otherExpensesYearToday`} label="Other rental expenses (yearly)" />
    </div>
  );
}

type Selling = 'keep' | 'year' | 'downsize' | 'first_death';

function Selling({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  if (a.kind === 'vehicle') return null;
  const p = `ownedAssets.${a.id}`;
  const current: Selling = a.downsize
    ? 'downsize'
    : !a.sale
      ? 'keep'
      : 'atFirstDeath' in a.sale
        ? 'first_death'
        : 'year';
  const choose = (v: Selling) => {
    if (v !== 'downsize' && a.downsize) clearInput(`${p}.downsize`);
    if (v === 'keep' || v === 'downsize') {
      if (a.sale) clearInput(`${p}.sale`);
    }
    if (v === 'year') setInput(`${p}.sale`, { year: null });
    if (v === 'first_death') setInput(`${p}.sale`, { atFirstDeath: true });
    if (v === 'downsize') setInput(`${p}.downsize`, { year: null, toPriceToday: null });
  };
  return (
    <div>
      <SegmentedChoice<Selling>
        legend="Selling"
        options={[
          { value: 'keep', label: 'Keep' },
          { value: 'year', label: 'Sell in year…' },
          ...(a.kind === 'home' ? [{ value: 'downsize' as const, label: 'Downsize' }] : []),
          { value: 'first_death', label: 'Sell at the first death' },
        ]}
        value={current}
        onChange={choose}
      />
      {current === 'year' && (
        <div style={{ maxWidth: 240 }}>
          <AgeInput path={`${p}.sale.year`} label="Sale year" />
        </div>
      )}
      {current === 'downsize' && a.downsize && (
        <div className="grid-auto">
          <AgeInput path={`${p}.downsize.year`} label="Downsize year" />
          <CurrencyInput path={`${p}.downsize.toPriceToday`} label="New home’s price (today’s $)" />
          <NewMortgage path={`${p}.downsize.mortgage`} present={!!a.downsize.mortgage} />
        </div>
      )}
      <p className="note">
        Sold only in the year you set, never to cover a shortfall. The sale first pays that year’s
        needs; the rest goes to the TFSA, then non-registered savings.
      </p>
    </div>
  );
}

function Replacement({ a }: { a: Asset }) {
  if (a.kind !== 'vehicle') return null;
  const p = `ownedAssets.${a.id}.replacement`;
  return (
    <div className="grid-auto">
      <CurrencyInput path={`${p}.priceToday`} label="Replacement price (today’s $)" />
      <AgeInput path={`${p}.everyYears`} label="Replaced every (years)" min={1} max={30} />
      <p className="note">
        Counted as a yearly cost: the price ÷ the years, rising with inflation.
      </p>
    </div>
  );
}

function OtherUse({ a }: { a: Asset }) {
  const setInput = usePlan((s) => s.setInput);
  if (a.kind !== 'other') return null;
  return (
    <SegmentedChoice
      legend="Held for"
      options={[
        { value: 'personal', label: 'Personal use' },
        { value: 'investment', label: 'Investment' },
      ]}
      value={a.otherUse ?? 'personal'}
      onChange={(v) => setInput(`ownedAssets.${a.id}.otherUse`, v)}
    />
  );
}

function Editor({ a }: { a: Asset }) {
  const p = `ownedAssets.${a.id}`;
  const needsCost = a.kind === 'cottage' || a.kind === 'rental' || a.kind === 'other';
  return (
    <div className="asset-editor">
      <div className="grid-auto">
        <TextInput path={`${p}.name`} label="Name" />
        {a.owned === 'now' && <CurrencyInput path={`${p}.valueToday`} label="Value today" />}
        {a.owned === 'now' && needsCost && (
          <CurrencyInput
            path={`${p}.originalCostPaidNom`}
            label="What was paid for it"
            hint="The dollars actually paid, for the capital gains tax."
          />
        )}
      </div>
      <OwnerChoice a={a} />
      <OwnedChoice a={a} />
      {a.kind === 'home' && (
        <p className="note">
          Principal residence: no capital gains tax on the home, so no original cost is needed.
        </p>
      )}
      <OtherUse a={a} />
      <Growth a={a} />
      <Rent a={a} />
      <Costs a={a} />
      <Mortgage a={a} />
      <Replacement a={a} />
      <Selling a={a} />
    </div>
  );
}

function AddAsset({ onAdded }: { onAdded: (id: string) => void }) {
  const add = usePlan((s) => s.addOwnedAsset);
  const count = usePlan((s) => (s.inputs.ownedAssets ?? []).length);
  if (count >= MAX_OWNED_ASSETS) {
    return <p className="note">At most {MAX_OWNED_ASSETS} assets.</p>;
  }
  return (
    <div className="field" style={{ maxWidth: 280 }}>
      <label htmlFor="add-asset">Add asset</label>
      <select
        id="add-asset"
        value=""
        onChange={(e) => {
          const id = add(e.target.value as AssetKind);
          if (id) onAdded(id);
        }}
      >
        <option value="">Choose a kind…</option>
        {KINDS.map((k) => (
          <option key={k} value={k}>
            {KIND_LABELS[k]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function AssetsTab() {
  const assets = usePlan((s) => s.inputs.ownedAssets ?? []);
  const [openId, setOpenId] = useState<string | null>(null);
  const total = assets.reduce((s, a) => s + ((a.owned === 'now' ? a.valueToday : 0) ?? 0), 0);
  const mortgages = assets.reduce((s, a) => s + (a.mortgage?.balanceNom ?? 0), 0);
  const rent = assets.reduce((s, a) => s + (a.rent?.monthlyToday ?? 0), 0);
  const summary =
    assets.length === 0
      ? ['No assets yet']
      : [
          `${money(total)} in ${assets.length} asset${assets.length === 1 ? '' : 's'}`,
          [
            mortgages > 0 ? `Mortgages ${money(mortgages)}` : undefined,
            rent > 0 ? `Rent ${money(rent)} a month (${money(rent * MONTHS)} a year)` : undefined,
            `${assets.length} of ${MAX_OWNED_ASSETS} assets`,
          ]
            .filter(Boolean)
            .join(' · '),
        ];
  return (
    <div className="content">
      <p className="note">
        Open a section to change it. The line beside each title sums up what’s inside.
      </p>
      <Section title="Assets" summary={summary}>
        <p className="card-sub">
          A home, cottage, rental, vehicle or other asset you own or plan to buy, in today’s
          dollars. Rent and costs count in each year’s cash; values count in the estate.
        </p>
        {assets.length > 0 && (
          <table className="asset-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Owner</th>
                <th>Value today</th>
                <th>Mortgage</th>
                <th>What happens</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <AssetRowGroup
                  key={a.id}
                  a={a}
                  open={openId === a.id}
                  onToggle={() => setOpenId(openId === a.id ? null : a.id)}
                />
              ))}
            </tbody>
          </table>
        )}
        <AddAsset onAdded={setOpenId} />
      </Section>
    </div>
  );
}

function AssetRowGroup({ a, open, onToggle }: { a: Asset; open: boolean; onToggle: () => void }) {
  return (
    <>
      <AssetRow a={a} open={open} onToggle={onToggle} />
      {open && (
        <tr>
          <td colSpan={6}>
            <Editor a={a} />
          </td>
        </tr>
      )}
    </>
  );
}
