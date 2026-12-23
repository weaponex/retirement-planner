// Engine settings. These are not rule values (those come from config/) and
// have no outside source. This is the only engine file exempt from the
// no-magic-numbers lint rule.

export const MONTHS_PER_YEAR = 12;

/**
 * Half-yearly compounding of a fixed-rate mortgage: the monthly rate is
 * (1 + rate / 2)^(1 / 6) − 1 (config/SOURCES.md, "Mortgage interest
 * compounding": the Interest Act s. 6 and the usual Canadian practice).
 */
export const MORTGAGE_COMPOUNDINGS_PER_YEAR = 2;

/**
 * Years a non-capital loss may be carried forward (config/SOURCES.md, "Non-capital
 * losses carried forward": CRA line 25200, read 2026-11-30). A rule without a
 * config key, so it is kept here with its source.
 */
export const NON_CAPITAL_LOSS_YEARS = 20;

/** At most this many owned assets per plan (design decision A3). */
export const MAX_OWNED_ASSETS = 6;

/**
 * A short year for Goal 1 (Stage EV, data contracts): spending not covered, a
 * Future plans cost left out (EV6) or interest the HELOC lent on an event part (EV8).
 */
export function isShortYear(row: {
  shortfallNom: number;
  events?: { interestBorrowedNom: number; unaffordableNom: number } | undefined;
}): boolean {
  return (
    row.shortfallNom > COVERED_TOLERANCE ||
    (row.events?.interestBorrowedNom ?? 0) > COVERED_TOLERANCE ||
    (row.events?.unaffordableNom ?? 0) > COVERED_TOLERANCE
  );
}

/** At most this many future events per scenario (Stage EV, data contracts). */
export const MAX_FUTURE_EVENTS = 20;

/** Bisection stops when the withdrawal is known to within one cent. */
export const SOLVER_PRECISION = 0.01;
/** Enough steps to narrow $10 billion to $0.01. */
export const SOLVER_MAX_STEPS = 40;

/** Pension-split search: 0% to 50% in 5% steps. */
export const SPLIT_STEP = 0.05;
/**
 * Two splits whose household tax differs by less than this are a tie (decided by
 * the tie rule), so floating-point noise never picks the split. One millionth of
 * a dollar, far below a cent.
 */
export const SPLIT_TIE_TOLERANCE = 1e-6;
/**
 * Solves per year while the best split keeps changing (stage 2 decision 15). Three
 * passes matched the full search exactly over 1,054 plans; two missed by up to 57.
 */
export const MAX_SPLIT_PASSES = 3;

/** Accounting checks compare within five cents. */
export const INVARIANT_TOLERANCE = 0.05;

/** Blend weights must sum to 1 within this tolerance. */
export const WEIGHT_SUM_TOLERANCE = 1e-9;

/** Sanity range for a config entry's tax year. */
export const CONFIG_YEAR_MIN = 2000;
export const CONFIG_YEAR_MAX = 2100;

/**
 * The age the CPP estimate (`cppAt65Today`) and the OAS base (`federal.oas.base_at_65`)
 * refer to. Fixed by the design's input and key definitions, not a rule value
 * of its own: start-age adjustments count months from here.
 */
export const BENEFIT_REFERENCE_AGE = 65;

/** Upper bound for a fee level in `planning.fee_levels` (5% a year). */
export const MAX_FEE = 0.05;

/**
 * Ranges a rule override must fall in, by the key's unit (design: Config
 * contract, User changes to rule values). Dollar amounts must be 0 or more.
 */
export const OVERRIDE_RANGES = {
  rate: { min: 0, max: 1 },
  age: { min: 40, max: 110 },
  years: { min: 0, max: 100 },
  count: { min: 0, max: 100 },
  /** The life-expectancy tables (`planning.life_expectancy.*`). */
  lifeExpectancy: { min: 60, max: 110 },
} as const;

/** Years of the plan with a shortfall above this are counted as not covered. */
export const COVERED_TOLERANCE = 0.01;
