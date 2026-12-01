// The gain on selling an owned asset (design: Assets in the year, step 2;
// config/SOURCES.md, "Rules without numbers"): the home's gain is never taxed
// (principal residence); a personal-use gain is taxed but its loss is nil; a
// vehicle has no tax; a rental's or an investment's loss is a capital loss.
import type { AssetKind } from '../types';
import { isPersonalUse, KINDS } from './kinds';

export interface TaxedAsset {
  kind: AssetKind;
  costNom: number;
  otherUse?: 'personal' | 'investment' | undefined;
}

/** The capital gain (negative for a loss) on selling `asset` for `proceedsNom`. */
export function gainOnSale(asset: TaxedAsset, proceedsNom: number): number {
  const info = KINDS[asset.kind];
  if (info.principalResidence || info.noTax) return 0;
  const gain = proceedsNom - asset.costNom;
  return isPersonalUse(asset.kind, asset.otherUse) ? Math.max(0, gain) : gain;
}
