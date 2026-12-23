// Assets (design: Screens, Assets tab and the changes to other tabs; Stage A):
// one open card, laid out like Savings' Accounts: a table of owned assets, each
// opening its form in the editor panel (IF2), and a button per kind to add one. Since Stage EV (EV2) it shows only
// properties owned now; purchases, inheritances, sales and downsizes are on
// Future plans, which shares the form (`PropertyEditor`).
import { useEffect, useState } from 'react';
import { MAX_OWNED_ASSETS } from '../../engine/constants';
import { ADDABLE_ASSET_KINDS } from '../../state/defaults';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { EditorPanel } from '../EditorSheet';
import { usePhone } from '../phone';
import {
  AssetEditor,
  assetOwed,
  assetValue,
  KIND_LABELS,
  LOAN_LABELS,
  useOwnerName,
  type Asset,
} from './PropertyEditor';

/** "Sold 2041", "Downsize in 2041 to $600,000", "Replacement $45,000 every 10 years". */
function whatHappens(a: Asset): string {
  // What happens later to a property owned now is set on Future plans (EV2, HC2).
  if (a.owned === 'now' && a.rentOut) {
    const w = a.rentOut.when;
    return `Rented out ${'year' in w ? `in ${w.year ?? '…'}` : 'at an age'}, see Future plans`;
  }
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
  } else if (a.rentOut) {
    parts.push(
      `Rented out ${'year' in a.rentOut.when ? (a.rentOut.when.year ?? '…') : 'at an age'}`,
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
  const owner = useOwnerName(a);
  return {
    name: a.name || KIND_LABELS[a.kind],
    owner,
    value: assetValue(a),
    mortgage: assetOwed(a),
  };
}

function AssetRow({ a, onOpen }: { a: Asset; onOpen: () => void }) {
  const remove = usePlan((s) => s.removeOwnedAsset);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const { name, owner, value, mortgage } = useAssetFacts(a);
  return (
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
        <button type="button" className="link" aria-label={`Edit ${name}`} onClick={onOpen}>
          Edit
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
  // A link to an asset (the Household tab's list, S2) or to one of its fields opens its form.
  const focus = usePlan((s) => s.focus);
  useEffect(() => {
    const m = focus ? /^ownedAssets\.([^.]+)/.exec(focus) : null;
    if (m) setOpenId(m[1]!);
  }, [focus]);
  const total = assets.reduce((s, a) => s + ((a.owned === 'now' ? a.valueToday : 0) ?? 0), 0);
  const mortgages = assets.reduce((s, a) => s + assetOwed(a), 0);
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
        {openAsset && (
          <EditorPanel
            title={openAsset.name || KIND_LABELS[openAsset.kind]}
            subtitle={[
              assetValue(openAsset) !== null && `Worth ${money(assetValue(openAsset)!)}`,
              assetOwed(openAsset) > 0 && `owing ${money(assetOwed(openAsset))}`,
            ]
              .filter(Boolean)
              .join(' · ')}
            tone="p"
            backLabel="Assets"
            onClose={() => setOpenId(null)}
            removeLabel="Remove this asset"
            onRemove={() => {
              setOpenId(null);
              removeAsset(openAsset.id);
            }}
          >
            <AssetEditor a={openAsset} />
          </EditorPanel>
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
                <AssetRow key={a.id} a={a} onOpen={() => setOpenId(a.id)} />
              ))}
            </tbody>
          </table>
        )}
        <p className="note">
          Sales, downsizes, renting out your home, and properties bought or inherited later are on{' '}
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
