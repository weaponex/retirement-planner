// A property the last run left out of the plan (Stage PU): which of its two
// events it was, from the year. A purchase left out is the year it is bought;
// any other year is its downsize.
import type { YearRow } from '../../engine/types';
import { purchaseTiming, resolveWhen } from '../../engine/units';
import type { PlanDraft } from '../../state/draft';

type Asset = PlanDraft['ownedAssets'][number];

export function leftOutPart(a: Asset, year: number, draft: PlanDraft): 'purchase' | 'downsize' {
  return a.owned !== 'now' && resolveWhen(purchaseTiming(a.owned), draft) === year
    ? 'purchase'
    : 'downsize';
}

/** "buying Cottage" or "downsizing Home", for Goal 1's note. */
export function leftOutProperty(id: string, year: number, draft: PlanDraft): string {
  const a = (draft.ownedAssets ?? []).find((x) => x.id === id);
  if (!a) return id;
  const verb = leftOutPart(a, year, draft) === 'purchase' ? 'buying' : 'downsizing';
  return `${verb} ${a.name?.trim() || 'a property'}`;
}

/** The plan as the last run counted it: without what it left out, for figures worked out from the inputs. */
export function withoutLeftOut(draft: PlanDraft, rows: readonly YearRow[]): PlanDraft {
  const left = new Map(
    rows.flatMap((r) => r.events.leftOutAssetIds.map((id) => [id, r.year] as const)),
  );
  if (left.size === 0) return draft;
  const ownedAssets = (draft.ownedAssets ?? []).flatMap((a) => {
    const year = left.get(a.id);
    if (year === undefined) return [a];
    if (leftOutPart(a, year, draft) === 'purchase') return [];
    const stays = { ...a };
    delete stays.downsize;
    return [stays];
  });
  return { ...draft, ownedAssets };
}
