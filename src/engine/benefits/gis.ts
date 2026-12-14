// The Guaranteed Income Supplement and Ontario's GAINS (design: GIS and GAINS
// (Stage G), decisions GS1 to GS5). Both are worked out from last year's income
// for GIS and paid for the months OAS is paid. Amounts here are yearly, in the
// year's dollars: the config's monthly maximums are already × 12.
import { amount, plain } from '../config/read';
import type { TaxableIncome, YearContext } from '../types';
import { incomeTotals } from '../jurisdiction/federal';

/** Which GIS table applies to a spouse this year (GS1). */
export type GisCase = 'single' | 'both_oas' | 'spouse_no_oas';

export interface GisAmounts {
  /** GIS for the year: base plus top-up, for the months OAS is paid. */
  gis: number;
  /** Ontario GAINS for the same months; 0 without GIS. */
  gains: number;
}

/**
 * The yearly GIS and GAINS for one spouse who gets OAS.
 * `ownIncome` and `combinedIncome` are last year's income for GIS
 * (`incomeForGis`); in the single case the two are the same.
 * `paidShare` is the share of the year OAS is paid (0 to 1).
 */
export function gisAndGains(
  gisCase: GisCase,
  ownIncome: number,
  combinedIncome: number,
  paidShare: number,
  ctx: YearContext,
): GisAmounts {
  if (paidShare <= 0) return { gis: 0, gains: 0 };
  const single = gisCase === 'single';
  const n = single ? 1 : 2;
  const combined = single ? ownIncome : combinedIncome;
  const M = amount(ctx, `federal.gis.max.${gisCase}`);
  const K = amount(ctx, `federal.gis.topup_cutoff.${gisCase}`);
  const X = amount(ctx, `federal.gis.topup.exemption.${single ? 'single' : 'couple'}`);
  const r = plain(ctx, 'federal.gis.reduction_rate');
  const t = plain(ctx, 'federal.gis.topup.reduction_rate');
  // Yearly base income (s. 12(6)): half the couple's, less half a full OAS
  // pension when the spouse gets none.
  const D = single
    ? combined
    : gisCase === 'both_oas'
      ? combined / 2
      : Math.max(0, combined / 2 - amount(ctx, 'federal.oas.base_at_65') / 2);
  // The top-up at its highest, worked out from the published cut-off (GS3).
  const A = Math.max(0, (t * (K - X)) / n);
  const topUp = Math.max(0, A - (t * Math.max(0, combined - X)) / n);
  const base = Math.max(0, M - A - r * D);
  const gis = (base + topUp) * paidShare;
  if (gis <= 0) return { gis: 0, gains: 0 };
  const G = amount(ctx, 'ontario.gains.max');
  const L = amount(ctx, `ontario.gains.cutoff.${single ? 'single' : 'couple'}`);
  const I = single ? D : 2 * D;
  const gains = Math.max(0, G - (G * I) / L) * paidShare;
  return { gis, gains };
}

/** The employment exemption on pay (OAS Act s. 2, (b.1)). */
export function employmentExemption(pay: number, ctx: YearContext): number {
  const first = amount(ctx, 'federal.gis.employment_exemption.first');
  const cap = amount(ctx, 'federal.gis.employment_exemption.next_cap');
  const rate = plain(ctx, 'federal.gis.employment_exemption.next_rate');
  const p = Math.max(0, pay);
  return Math.min(p, first) + Math.min(cap, rate * Math.max(0, p - first));
}

/**
 * Income for GIS from a year's return (s. 2): total income less OAS and GIS,
 * the base CPP and EI contributions on pay, and the employment exemption on
 * the pay left after them; never below 0. GAINS is not in income for tax.
 */
export function incomeForGis(income: TaxableIncome, ctx: YearContext): number {
  const total = incomeTotals(income, ctx).totalIncome;
  const contributions = income.payrollCreditNom ?? 0;
  const pay = Math.max(0, (income.employmentIncomeNom ?? 0) - contributions);
  return Math.max(
    0,
    total - income.oas - (income.gis ?? 0) - contributions - employmentExemption(pay, ctx),
  );
}
