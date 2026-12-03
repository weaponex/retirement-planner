// Non-registered accounts (design: Accounts; Capital losses, FR-M5). No
// account pays a yield (A29). Positions are pooled per class at original
// cost; sales are spread across positions in proportion, at average cost.
import { sellProRataHoldings } from '../invest/rebalance';
import type { AccountState } from '../types';

export interface Sale {
  account: AccountState;
  cash: number;
  /** Negative for a loss. */
  realizedGain: number;
}

/** Sells `amount` across the account's positions in proportion, at average cost. */
export function sellProRata(account: AccountState, amount: number): Sale {
  const { holdings, realizedGain } = sellProRataHoldings(account.holdings, amount);
  return { account: { ...account, holdings }, cash: amount, realizedGain };
}

/**
 * Applies a carried-forward loss to the year's net realized gains. A net gain
 * is reduced by the carried loss; a net loss adds to it. Losses never offset
 * other income.
 */
export function netGains(
  realized: number,
  carriedLoss: number,
): { taxableGain: number; carriedLoss: number } {
  if (realized <= 0) return { taxableGain: 0, carriedLoss: carriedLoss - realized };
  const used = Math.min(realized, carriedLoss);
  return { taxableGain: realized - used, carriedLoss: carriedLoss - used };
}
