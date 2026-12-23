// The whole portfolio's mix and expected return, from the plan's inputs and the
// rule values in use (Savings, and "How this works").
import { ASSET_CLASSES } from '../engine/config/keys';
import { planObject, planValue } from '../engine/config/read';
import type { PlanDraft } from '../state/draft';
import { planConfig } from './config';

type Investing = PlanDraft['investing'];
type Mix = Investing['mix'];

/** The weighted expected return before and after the fee. */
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

/** The balance-weighted mix of every account (AR2-S4); undefined while every balance is $0. */
export function householdMix(accounts: PlanDraft['accounts'], fallback: Mix): Mix | undefined {
  const total = accounts.reduce((s, a) => s + (a.balanceToday ?? 0), 0);
  if (total <= 0) return undefined;
  const mix = {} as Mix;
  for (const c of ASSET_CLASSES) {
    mix[c] =
      accounts.reduce((s, a) => s + (a.balanceToday ?? 0) * ((a.mix ?? fallback)[c] ?? 0), 0) /
      total;
  }
  return mix;
}
