// What the plan does with a home later (Stage HC; design: Changes to the home): the year the
// household leaves it for good, the home it moves to, and whether where it lives next is still
// unanswered. Read from the inputs alone, before any run.
import { downsizeTiming, purchaseTiming, resolveWhen } from '../engine/units';
import type { PlanDraft } from './draft';

type Asset = PlanDraft['ownedAssets'][number];

/** The first step on a property, before any later sale (HC1, HC2). */
export type HomeStep = 'sell' | 'downsize' | 'rent';
export const stepOf = (a: Asset): HomeStep | undefined =>
  a.downsize ? 'downsize' : a.rentOut ? 'rent' : a.sale ? 'sell' : undefined;

/** The year of the first step, when it is known. */
export function stepYear(a: Asset, draft: PlanDraft): number | undefined {
  if (a.downsize) return resolveWhen(downsizeTiming(a.downsize), draft);
  return resolveWhen(a.rentOut ? a.rentOut.when : a.sale, draft);
}

/** A sale at the first death or when care starts that comes first: the other step never happens. */
export function saleComesFirst(a: Asset, draft: PlanDraft): boolean {
  if (!a.sale || !(a.downsize || a.rentOut)) return false;
  const sold = resolveWhen(a.sale, draft);
  const step = stepYear(a, draft);
  return sold !== undefined && step !== undefined && sold <= step;
}

/** The year the household no longer lives in this home: sold without a next one, or rented out. */
export function leavesHome(
  a: Asset,
  draft: PlanDraft,
): { year: number; how: 'sold' | 'rented' } | undefined {
  if (a.kind !== 'home') return undefined;
  const sold = resolveWhen(a.sale, draft);
  const rented = resolveWhen(a.rentOut?.when, draft);
  if (rented !== undefined && (sold === undefined || rented < sold)) {
    return { year: rented, how: 'rented' };
  }
  return sold === undefined ? undefined : { year: sold, how: 'sold' };
}

const arrives = (a: Asset, draft: PlanDraft): number | undefined =>
  a.owned === 'now' ? undefined : resolveWhen(purchaseTiming(a.owned), draft);

/** Another home that joins the plan in the year this one is left ("We'll buy another home"). */
export function nextHome(a: Asset, draft: PlanDraft): Asset | undefined {
  const left = leavesHome(a, draft);
  if (!left) return undefined;
  return (draft.ownedAssets ?? []).find(
    (b) => b.kind === 'home' && b.id !== a.id && arrives(b, draft) === left.year,
  );
}

/** Whether to ask where the household lives after this home: not once nobody lives at home (C3). */
export function asksHousing(a: Asset): boolean {
  if (a.kind !== 'home' || !(a.sale || a.rentOut)) return false;
  if (!a.rentOut && a.sale && 'whenCareStarts' in a.sale) return false;
  return true;
}

export interface Unanswered {
  asset: Asset;
  year: number;
  how: 'sold' | 'rented';
}

/** The first home left with nowhere to live next and no answer about it (HC5). */
export function unansweredHome(draft: PlanDraft): Unanswered | undefined {
  const last = Math.max(
    ...draft.spouses.map((s) => (s.birthYear ?? NaN) + (s.lifeExpectancyTarget ?? NaN)),
  );
  const nobodyHome = resolveWhen({ whenCareStarts: true }, draft) ?? Infinity;
  const out = (draft.ownedAssets ?? []).flatMap((asset) => {
    const left = leavesHome(asset, draft);
    if (!left || asset.housingAfter || nextHome(asset, draft)) return [];
    // Past the last death, or once nobody lives at home, nobody needs one.
    if (left.year > last || left.year >= nobodyHome) return [];
    return [{ asset, ...left }];
  });
  return out.sort((x, y) => x.year - y.year)[0];
}
