// Benefits that start for the survivor the year after the first death
// (design: Accounts, CPP survivor benefit; the year solver, step 1).
import { BENEFIT_REFERENCE_AGE } from '../constants';
import { amount, plain } from '../config/read';
import type { NormalizedSpouse, YearContext } from '../types';

export interface SurvivorInputs {
  /**
   * The deceased's CPP pension at 65 for a full year, in this year's dollars:
   * without their early or late start adjustment (CPP s. 58(3), s. 57(2)(c)).
   */
  deceasedCppFullYear: number;
  /** The deceased's DB lifetime payments for a full year, each with its survivor percentage. */
  deceasedDb: { lifetimeFullYear: number; survivorPct: number }[];
}

export interface SurvivorBenefits {
  cpp: number;
  db: number;
}

/**
 * The CPP survivor benefit and the DB survivor shares, for a full year.
 *
 * - CPP, survivor 65 or older: `pct_65_plus` × the deceased's pension at 65.
 * - CPP, survivor under 65: `flat_under_65` + `pct_under_65` × the deceased's pension at 65.
 * - While the survivor's own CPP is paid, that share of the deceased's pension
 *   (not the flat rate) is reduced by the lesser of `own_pension_offset` × the
 *   share and `own_pension_offset` × the survivor's own pension at 65 (CPP
 *   s. 58(2)(a) and (c)). `ownAt65` is that pension for the months it is paid.
 * - Either way the survivor's own CPP plus the benefit is capped at
 *   `federal.cpp.survivor.max_combined` (FR-M11).
 * - DB: each pension's survivor percentage of its lifetime amount.
 */
export function survivorBenefits(
  deceased: SurvivorInputs,
  survivor: { age: number; ownCpp: number; ownAt65: number },
  ctx: YearContext,
): SurvivorBenefits {
  const pension = deceased.deceasedCppFullYear;
  const older = survivor.age >= BENEFIT_REFERENCE_AGE;
  const share =
    plain(ctx, older ? 'federal.cpp.survivor.pct_65_plus' : 'federal.cpp.survivor.pct_under_65') *
    pension;
  const offset = plain(ctx, 'federal.cpp.survivor.own_pension_offset');
  const reduced = share - Math.min(offset * share, offset * Math.max(0, survivor.ownAt65));
  const raw = older ? reduced : amount(ctx, 'federal.cpp.survivor.flat_under_65') + reduced;
  const cpp = pension > 0 ? capWithOwnCpp(raw, survivor.ownCpp, ctx) : 0;
  const db = deceased.deceasedDb.reduce(
    (sum, d) => sum + d.lifetimeFullYear * (d.survivorPct / 100),
    0,
  );
  return { cpp, db };
}

/**
 * The CPP survivor benefit after the cap: the survivor's own CPP plus the
 * benefit never exceeds `federal.cpp.survivor.max_combined` (FR-M11, S3).
 */
export function capWithOwnCpp(survivorCpp: number, ownCpp: number, ctx: YearContext): number {
  const room = Math.max(0, amount(ctx, 'federal.cpp.survivor.max_combined') - ownCpp);
  return Math.min(survivorCpp, room);
}

/**
 * A one-person plan's survivor pensions already being paid (S1, S3), for a full
 * year at `age`: the CPP survivor benefit grown with inflation from the plan
 * start and capped with the person's own CPP; the DB share by its indexing
 * (`full`: inflation; `fixed`: `indexRate` a year from the plan start; `none`: flat).
 */
export function paidSurvivorIncome(
  income: NormalizedSpouse['survivorIncome'],
  age: number,
  ownCpp: number,
  ctx: YearContext,
): SurvivorBenefits {
  if (!income) return { cpp: 0, db: 0 };
  const inflation = ctx.deflator(ctx.yearIndex);
  const cpp = capWithOwnCpp(income.cppAnnualNom * inflation, ownCpp, ctx);
  const db = income.db;
  if (!db) return { cpp, db: 0 };
  const factor =
    db.indexing === 'full'
      ? inflation
      : db.indexing === 'fixed'
        ? (1 + (db.indexRate ?? 0)) ** Math.max(0, age - db.fromAge)
        : 1;
  return { cpp, db: db.annualNom * factor };
}
