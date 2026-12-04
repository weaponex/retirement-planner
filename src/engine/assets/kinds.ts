// The five owned-asset kinds and their tax flags (design: Assets data
// contracts, "Fields by kind" and "Flags"). Asset kinds are defined only here.
import type { AssetKind } from '../types';

export interface KindInfo {
  /** The gain on a sale is never taxed (the home). */
  principalResidence: boolean;
  /** A loss on a sale is nil; a gain is taxed (ITA s. 40(2)(g)(iii)). */
  personalUse: boolean;
  /** Rent, costs and mortgage interest make an operating income (rentals). */
  incomeProducing: boolean;
  /** No tax at all on a sale or at death (vehicles, A10). */
  noTax: boolean;
  /** Real property: its mortgage is deducted from the probate base. */
  realProperty: boolean;
  /** Can carry a HELOC or reverse mortgage: real estate only (Stage D, D4, D10). */
  canBorrow: boolean;
}

export const KINDS: Record<AssetKind, KindInfo> = {
  home: {
    principalResidence: true,
    personalUse: true,
    incomeProducing: false,
    noTax: false,
    realProperty: true,
    canBorrow: true,
  },
  cottage: {
    principalResidence: false,
    personalUse: true,
    incomeProducing: false,
    noTax: false,
    realProperty: true,
    canBorrow: true,
  },
  rental: {
    principalResidence: false,
    personalUse: false,
    incomeProducing: true,
    noTax: false,
    realProperty: true,
    canBorrow: true,
  },
  vehicle: {
    principalResidence: false,
    personalUse: true,
    incomeProducing: false,
    noTax: true,
    realProperty: false,
    canBorrow: false,
  },
  other: {
    principalResidence: false,
    personalUse: true,
    incomeProducing: false,
    noTax: false,
    realProperty: true,
    canBorrow: false,
  },
};

export const ASSET_KINDS = Object.keys(KINDS) as AssetKind[];

/** An "other" asset is personal use unless it is held as an investment. */
export function isPersonalUse(kind: AssetKind, otherUse?: 'personal' | 'investment'): boolean {
  if (kind === 'other') return otherUse !== 'investment';
  return KINDS[kind].personalUse;
}
