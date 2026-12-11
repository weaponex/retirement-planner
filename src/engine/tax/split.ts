// Pension income splitting (design: Withdrawal strategies, Pension income
// splitting; M13, C2). Eligible pension income is DB payments at any age, and
// RRIF and LIF payments when the transferring spouse is at least
// `federal.split.min_age_rrif`. The search tries 0 up to
// `federal.split.max_share` in `SPLIT_STEP` steps, in both directions, and keeps
// the lowest household tax; ties go to the smaller transfer, then to spouse 1
// transferring.
import { SPLIT_STEP, SPLIT_TIE_TOLERANCE } from '../constants';
import { plain } from '../config/read';
import { workingTax } from './payroll';
import type { Owner, SplitChoice, TaxableIncome, YearContext } from '../types';
import { incomeTotals } from '../jurisdiction/federal';
import { personalTax } from './personalTax';

export interface SplitSpouse {
  income: TaxableIncome;
  age: number;
  /** Eligible pension income this spouse could transfer. */
  eligible: number;
  /** A spouse who is working or not alive is left out of splitting. */
  excluded: boolean;
  /** A spouse not alive pays no tax. */
  noTax?: boolean;
  /** A still-working spouse's gross pay this year: their tax is `workingTax` (A8). */
  grossPayNom?: number;
  /** Their RRSP and pension contributions from the pay, deducted (lines 20700 and 20800). */
  payDeductionNom?: number;
}

/** Moves `amount` of eligible pension income from one return to the other. */
export function transfer(
  from: TaxableIncome,
  to: TaxableIncome,
  amount: number,
): [TaxableIncome, TaxableIncome] {
  const fromPension = Math.min(amount, from.pensionEligible);
  const fromOther = amount - fromPension;
  return [
    {
      ...from,
      pensionEligible: from.pensionEligible - fromPension,
      otherOrdinary: from.otherOrdinary - fromOther,
    },
    { ...to, pensionEligible: to.pensionEligible + amount },
  ];
}

export interface SpouseTax {
  total: number;
  clawback: number;
  taxableIncome: number;
}

/**
 * One spouse's tax: 0 for a spouse not alive; for a still-working spouse, the
 * tax their other income adds to their pay (A8, `workingTax`); else `personalTax`.
 */
export function spouseTax(s: SplitSpouse, income: TaxableIncome, ctx: YearContext): SpouseTax {
  if (s.noTax)
    return { total: 0, clawback: 0, taxableIncome: incomeTotals(income, ctx).taxableIncome };
  if (s.grossPayNom !== undefined) {
    const w = workingTax(s.grossPayNom, income, s.age, ctx, s.payDeductionNom);
    return { total: w.total, clawback: w.clawback, taxableIncome: w.taxableIncome };
  }
  const t = personalTax(income, s.age, ctx.jurisdiction, ctx);
  return {
    total: t.total,
    clawback: t.clawback,
    taxableIncome: incomeTotals(income, ctx).taxableIncome,
  };
}

/** Both spouses' incomes after applying a split choice. */
export function applySplit(
  a: SplitSpouse,
  b: SplitSpouse,
  choice: SplitChoice,
): [TaxableIncome, TaxableIncome] {
  const spouses = [a, b];
  const from = spouses[choice.from]!;
  const to = spouses[1 - choice.from]!;
  if (choice.share <= 0 || from.excluded || to.excluded) return [a.income, b.income];
  const [fromIncome, toIncome] = transfer(from.income, to.income, choice.share * from.eligible);
  return choice.from === 0 ? [fromIncome, toIncome] : [toIncome, fromIncome];
}

export function householdTax(
  a: SplitSpouse,
  b: SplitSpouse,
  choice: SplitChoice,
  ctx: YearContext,
): [SpouseTax, SpouseTax] {
  const [ia, ib] = applySplit(a, b, choice);
  return [spouseTax(a, ia, ctx), spouseTax(b, ib, ctx)];
}

/** The split choices searched, in tie-break order: 0, then each step for spouse 1 then spouse 2. */
export function splitChoices(ctx: YearContext): SplitChoice[] {
  const max = plain(ctx, 'federal.split.max_share');
  const steps = Math.round(max / SPLIT_STEP);
  const out: SplitChoice[] = [{ from: 0, share: 0 }];
  for (let k = 1; k <= steps; k++) {
    for (const from of [0, 1] as Owner[]) out.push({ from, share: k * SPLIT_STEP });
  }
  return out;
}

export interface BestSplit extends SplitChoice {
  householdTax: number;
}

/** The split with the lowest household tax (2 × (max ÷ step) + 1 points). */
export function bestSplit(a: SplitSpouse, b: SplitSpouse, ctx: YearContext): BestSplit {
  let best: BestSplit = { from: 0, share: 0, householdTax: Infinity };
  for (const choice of splitChoices(ctx)) {
    const spouses = [a, b];
    const from = spouses[choice.from]!;
    if (
      choice.share > 0 &&
      (from.excluded || spouses[1 - choice.from]!.excluded || from.eligible <= 0)
    )
      continue;
    const [ta, tb] = householdTax(a, b, choice, ctx);
    const total = ta.total + tb.total;
    // A tie (within floating-point noise) keeps the earlier choice: the smaller
    // transfer, then spouse 1 transferring.
    if (total < best.householdTax - SPLIT_TIE_TOLERANCE) best = { ...choice, householdTax: total };
  }
  return best;
}
