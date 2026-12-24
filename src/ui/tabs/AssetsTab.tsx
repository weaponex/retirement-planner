// Assets (design: Screens, Assets tab and the changes to other tabs; Stage A):
// one section, open at the start and laid out like Savings' sections (UX25): a
// card per owned asset, each opening its form in the editor panel (IF2), and a
// button per kind to add one. Since Stage EV (EV2) it shows only
// properties owned now; purchases, inheritances, sales and downsizes are on
// Future plans, which shares the form (`PropertyEditor`).
import { House, KeyRound, TreePine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MAX_OWNED_ASSETS } from '../../engine/constants';
import { ADDABLE_ASSET_KINDS } from '../../state/defaults';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { Section } from '../common';
import { EditorPanel } from '../EditorSheet';
import { EntryCard, EntryList } from '../EntryCard';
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

function AssetIcon({ kind }: { kind: Asset['kind'] }) {
  if (kind === 'rental') return <KeyRound />;
  if (kind === 'cottage') return <TreePine />;
  return <House />;
}

/** One asset: kind, owner and loan, what happens to it, and its value (UX25). */
function AssetCard({ a, onOpen }: { a: Asset; onOpen(): void }) {
  const remove = usePlan((s) => s.removeOwnedAsset);
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  const owner = useOwnerName(a);
  const kind = KIND_LABELS[a.kind];
  const name = a.name || kind;
  const value = assetValue(a);
  const owed = assetOwed(a);
  return (
    <EntryCard
      icon={<AssetIcon kind={a.kind} />}
      name={name}
      detail={[
        name !== kind && kind,
        !single && owner,
        owed > 0 && `owing ${money(owed)}`,
        whatHappens(a),
      ]
        .filter(Boolean)
        .join(' · ')}
      value={value === null ? '—' : money(value)}
      path={`ownedAssets.${a.id}`}
      onOpen={onOpen}
      onRemove={() => remove(a.id)}
    />
  );
}

function AddAsset({ count, onAdded }: { count: number; onAdded: (id: string) => void }) {
  const add = usePlan((s) => s.addOwnedAsset);
  if (count >= MAX_OWNED_ASSETS) return <p className="note">Up to {MAX_OWNED_ASSETS} assets.</p>;
  return (
    <div className="entry-add">
      <p className="mix-group">{count > 0 ? 'Add another asset' : 'Add an asset'}</p>
      <div className="row" role="group" aria-label="Add asset">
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
  const removeAsset = usePlan((s) => s.removeOwnedAsset);
  const openAsset = assets.find((a) => a.id === openId);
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
      <Section
        title="Assets"
        defaultOpen
        focusPaths={['ownedAssets']}
        summary={assets.length === 0 ? ['No assets yet'] : summary}
      >
        <p className="note">
          Homes, cottages and rentals, in today’s dollars. A car goes under Spending.
        </p>
        {assets.length > 0 && (
          <EntryList>
            {assets.map((a) => (
              <AssetCard key={a.id} a={a} onOpen={() => setOpenId(a.id)} />
            ))}
          </EntryList>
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
            icon={<AssetIcon kind={openAsset.kind} />}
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
        <p className="note">
          Sales, downsizes, renting out your home, and properties bought or inherited later are on{' '}
          <button type="button" className="link" onClick={() => setView('future')}>
            Future plans
          </button>
          {later > 0 ? ` (${later} there now)` : ''}.
        </p>
        <AddAsset count={all.length} onAdded={setOpenId} />
      </Section>
    </div>
  );
}
