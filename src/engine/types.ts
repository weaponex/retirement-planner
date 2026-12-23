// Engine data contracts (design: Data contracts). Money fields ending in `Today`
// are in today's dollars; fields ending in `Nom` are in future dollars.
// This file declares shapes only.
import type { AssetClass } from './config/keys';
import type { Config, ConfigStatus } from './config/load';
import type { ClassReturns } from './invest/returns';
import type { Jurisdiction } from './jurisdiction/types';

export type { AssetClass };

/** Everything an engine function needs to read and index rule values for one year. */
export interface YearContext {
  /** Years after the plan's start year (0 in the start year). */
  yearIndex: number;
  /** Inflation factor for a year index: (1 + inflation)^t, counting from the plan start. */
  deflator: (yearIndex: number) => number;
  /** Rule values after overrides and `rebaseConfig`. */
  cfg: Config;
  jurisdiction: Jurisdiction;
  /** A stress test's class returns this year, in place of the usual ones. */
  returns?: ClassReturns;
}

/**
 * One person's income for one year's return, after any pension split, in
 * future dollars.
 *
 * - `pensionEligible`: income that gets the pension credit: DB payments at any
 *   age, RRIF/LIF payments when the owner is at least
 *   `federal.credits.pension.min_age_rrif`.
 * - `otherOrdinary`: RRSP and LIRA withdrawals, RRIF/LIF below that age, interest.
 * - `eligibleDividends`: the cash amount received; the tax code grosses it up.
 * - `foreignDividends`: received in a non-registered account; taxed as
 *   ordinary income.
 * - `capitalGains`: the full realized gain, after same-year losses and any
 *   carried-forward loss; the tax code applies the inclusion rate.
 */
export interface TaxableIncome {
  pensionEligible: number;
  oas: number;
  /**
   * GIS received (line 14600, Stage G): in total and net income, deducted on
   * line 25000, so not in taxable income. 0 or absent when none.
   */
  gis?: number;
  cpp: number;
  otherOrdinary: number;
  eligibleDividends: number;
  foreignDividends: number;
  capitalGains: number;
  /**
   * Non-capital losses carried forward and available this year (Stage A, A8).
   * `incomeTotals` deducts min(this, net income) after net income (line 25200),
   * so it lowers taxable income but not the OAS clawback base. 0 or absent when none.
   */
  lossDeductionNom?: number;
  /**
   * Base CPP contributions and EI premiums on employment income (lines 30800
   * and 31200): a non-refundable credit amount, federal and Ontario, taken
   * with the other credits (before the Ontario surtax). 0 or absent when none.
   */
  payrollCreditNom?: number;
  /**
   * Employment income on this return (lines 10100 and 10400): the Canada
   * employment amount (line 31260, federal only) is the lesser of this and
   * `federal.credits.employment.amount`. 0 or absent when none.
   */
  employmentIncomeNom?: number;
  /**
   * Medical expenses claimed on this return (Stage C, C4): the credit amount is
   * what is above the lesser of a share of net income and a threshold, federal
   * and Ontario. 0 or absent when none.
   */
  medicalExpensesNom?: number;
}

export type Owner = 0 | 1;
export type StrategyId = 'registered_last' | 'fill_brackets' | 'early_rrsp';
export type BracketLevel = 'first_bracket' | 'oas_threshold';
export type MixId = 'conservative' | 'balanced' | 'growth' | 'custom';
export type ShapeId = 'steady' | 'gradual_shift' | 'safety_first_regrow';
export type PresetId = 'bonds_sheltered_first' | 'growth_tax_free_first' | 'own_mix';
export type FeeLevel = 'index_etf' | 'robo' | 'advisor' | 'custom';
export type AccountType = 'rrsp' | 'lira' | 'tfsa' | 'nonreg';
/** Account types inside the engine: an RRSP converts to a RRIF and a LIRA to a LIF. */
export type EngineAccountType = 'rrsp' | 'rrif' | 'lira' | 'lif' | 'tfsa' | 'nonreg';
export type DbIndexing = 'full' | 'fixed' | 'none';

/** A rule-value override from Settings, in the key's published unit and its default's tax-year dollars. */
export type RuleOverrides = Record<string, { value: unknown; defaultTaxYear: number }>;

// ---------------------------------------------------------------- plan inputs

export interface SpouseInput {
  /** Shown on the Household tab. */
  name: string;
  birthYear: number;
  birthMonth: number;
  sexAtBirth: 'F' | 'M';
  retirementYear: number;
  lifeExpectancyTarget: number;
  /** Monthly estimate at 65, as My Service Canada shows it. */
  cppAt65Today?: number;
  /** Monthly estimate at `cppStartAge` (AR-H2); replaces `cppAt65Today` when given. */
  cppAtStartToday?: number;
  cppStartAge: number;
  oasStartAge: number;
  /** Years in Canada after 18 by 65. */
  yearsInCanadaAt65?: number;
  /** Year of arrival in Canada (AR-H4); with neither field, born in Canada. */
  arrivedInCanadaYear?: number;
  /** Gross yearly pay while working (AR-H5, A8). */
  grossPayToday?: number;
  /** One-person plans only: survivor pensions already being paid (S1, S3). */
  survivorIncome?: SurvivorIncomeInput;
  /** A care period ending with the death year (Stage C, C1); absent means none. */
  care?: CareInput;
}

/** Long-term care before death (C1): whole years ending with the death year, and the monthly cost. */
export interface CareInput {
  years: number;
  monthlyToday: number;
}

/** A survivor pension already being paid, entered as it is today (S1, S3). */
export interface SurvivorIncomeInput {
  /** The CPP survivor benefit, monthly; rises with inflation. */
  cppMonthlyToday?: number;
  /** A workplace pension survivor share, yearly. */
  dbAnnualToday?: number;
  dbIndexing?: 'full' | 'fixed' | 'none';
  dbIndexRate?: number;
}

export interface PositionInput {
  valueToday: number;
  originalCostToday: number;
}

export interface AccountInput {
  /** '<type>-<owner>-<n>', for example 'rrsp-0-1'. */
  id: string;
  owner: Owner;
  type: AccountType;
  balanceToday: number;
  annualContributionToday: number;
  /** Non-registered only: the first rebalance sells positions and realizes gains. */
  positions?: Partial<Record<AssetClass, PositionInput>>;
  /** Non-registered without positions: the original cost of the whole balance (AR-S2). */
  originalCostToday?: number;
  /** TFSA only. */
  tfsaRoomToday?: number;
  /** RRSP to RRIF, LIRA to LIF. */
  conversionAge?: number;
  /** LIRA only. */
  lifUnlock50?: boolean;
  /** The account's own mix (AR-S3), used with the `own_mix` preset; whole percents. */
  mixId?: MixId;
  mix?: Record<AssetClass, number>;
  /** A LIRA that holds a defined contribution pension (AR-S6); shown as a pension. */
  dcPension?: boolean;
  /**
   * DC pension only: the employer's yearly contribution, until the owner retires
   * (A27). It goes into the pension but is not paid from pay;
   * `annualContributionToday` is the owner's own, from pay.
   */
  employerContributionToday?: number;
}

export interface DbPensionInput {
  /** `db-<owner>-<n>`, never reused (SC6). The engine never reads it. */
  id?: string;
  owner: Owner;
  /** Today's dollars with `full` indexing; the nominal statement amount otherwise. */
  lifetimeAnnualToday: number;
  startAge: number;
  bridgeAnnualToday?: number;
  bridgeEndAge?: number;
  indexing: DbIndexing;
  indexRate?: number;
  survivorPct: number;
}

export interface SpendingCategoryInput {
  monthlyToday: number;
  /** Slower and later phase overrides; null means use keepPct. */
  laterOverrideToday?: [number | null, number | null];
}

export interface SpendingPhase {
  /** Counts from the first retirement. */
  fromYear: number;
  /** Percent of the active amount kept. */
  keepPct: number;
}

export interface InvestingInputs {
  mixId: MixId;
  /** Whole numbers summing to 100. */
  mix: Record<AssetClass, number>;
  shapeId: ShapeId;
  presetId: PresetId;
  rebalance: boolean;
  returnOverride?: Partial<Record<AssetClass, number>>;
  feeLevel: FeeLevel;
  customFee?: number;
  /**
   * The account whose mix every account follows (AR2-S1). Screens only: the
   * store copies the mix into each account, so the engine reads the accounts.
   */
  mixFromAccount?: string;
}

export interface WithdrawalInputs {
  strategyId: StrategyId;
  bracketLevel: BracketLevel;
}

// ------------------------------------------------------------- owned assets

export type AssetKind = 'home' | 'cottage' | 'rental' | 'vehicle' | 'other';
export type AssetOwner = Owner | 'joint';

/** A mortgage renewal: from January 1 of `year`, a new yearly rate (Stage D, D6). */
export interface MortgageRenewal {
  year: number;
  rate: number;
}

/**
 * When an event happens (Stage EV, EV4): a calendar year, or the year a spouse
 * reaches an age (birth year + age, whether or not that spouse is alive, EV5).
 */
export type EventWhen = { year: number } | { age: number; spouse: Owner };

/**
 * When a property is sold (A2, C3, EV4): an `EventWhen`, January 1 after the
 * first death, or the first year nobody lives at home.
 */
export type When = EventWhen | { atFirstDeath: true } | { whenCareStarts: true };

/** A repeat of an extra cost or money in: every N years, up to and including `until` (EV4). */
export interface EventRepeat {
  everyYears: number;
  until: EventWhen;
}

/** A future event on the Future plans tab (Stage EV; design: Future plans data contracts). */
export type FutureEventInput = { id: string } & (
  | {
      kind: 'renovation';
      assetId: string;
      when: EventWhen;
      costToday: number;
      addsToValueToday: number;
    }
  | { kind: 'inheritance_cash'; when: EventWhen; amountToday: number; recipient: Owner }
  | {
      kind: 'life_insurance';
      insured: Owner | 'joint_first' | 'joint_second';
      /** Fixed dollars, as on the policy (EV9). */
      amount: number;
      premiumYear: number;
      /** A term policy's end age (of the insured; the older spouse on a joint policy). */
      endAge?: number;
    }
  | {
      kind: 'extra_cost';
      name: string;
      when: EventWhen;
      amountToday: number;
      repeat?: EventRepeat;
      /** Ties the cost to a property's HELOC (EV6). */
      assetId?: string;
      /** Entered as "Winters away" (EV22). Screens only: the engine sees a yearly extra cost. */
      winters?: true;
    }
  | {
      kind: 'extra_money_in';
      name: string;
      when: EventWhen;
      amountToday: number;
      recipient: Owner;
      taxable: boolean;
      repeat?: EventRepeat;
      /** A repeat only; on by default (EV14). */
      growsWithInflation?: boolean;
    }
);

export type FutureEventKind = FutureEventInput['kind'];

/** A mortgage taken out with a purchase or downsize, in today's dollars. */
export interface NewMortgage {
  balanceToday: number;
  rate: number;
  paymentMonthlyToday: number;
  renewals?: MortgageRenewal[];
}

export type PropertyLoanKind = 'heloc' | 'reverse_mortgage';

/**
 * A HELOC or reverse mortgage on a home, cottage or rental (Stage D, D1 to D5,
 * D17, D18): drawn only when savings can't cover a year.
 */
export interface PropertyLoanInput {
  kind: PropertyLoanKind;
  /** The share of the property's value that can be owed, 0 to 1 (D2). */
  limitPct: number;
  /** Yearly, as the lender quotes it. */
  rate: number;
  /** Reverse mortgage only: the youngest owner's age from which it can be drawn (D5). */
  fromAge?: number;
  /** Owed at the plan start, from the statement (nominal; D18). */
  balanceNom?: number;
  /**
   * HELOC only: a further amount owed at the plan start that was borrowed to
   * invest (D20). Interest only, repaid at a sale or from the estate (D21); its
   * interest is deducted (D20, ITA s. 20(1)(c)); it counts against the limit (D23).
   */
  investNom?: number;
  /** Who owns the investments it bought, and so deducts the interest (D22); the property's owner if absent. */
  investOwner?: AssetOwner;
}

/** An owned asset on the Assets tab (Stage A; design: Assets data contracts). */
export interface OwnedAssetInput {
  /** '<kind>-<n>', for example 'cottage-1'. */
  id: string;
  kind: AssetKind;
  name: string;
  /** 'joint' is 50/50. */
  owner: AssetOwner;
  /** Owned now, or bought later in a year or at a spouse's age (EV4). */
  owned:
    | 'now'
    | { purchaseYear: number; priceToday: number; mortgage?: NewMortgage }
    | { purchaseWhen: EventWhen; priceToday: number; mortgage?: NewMortgage }
    /** Inherited in a year or at an age; its value then is its tax cost; `owner` inherits (EV3). */
    | { inherited: EventWhen; valueToday: number };
  valueToday?: number;
  /** Dollars actually paid; never adjusted for inflation. */
  originalCostPaidNom?: number;
  growth: { mode: 'inflation' | 'inflation_plus' | 'fixed'; rate?: number };
  costs?: {
    propertyTaxYearToday?: number;
    insuranceYearToday?: number;
    maintenanceYearToday?: number;
    utilitiesYearToday?: number;
  };
  /** Held at the plan start, as on the statement (nominal, never indexed). */
  mortgage?: {
    balanceNom: number;
    rate: number;
    paymentMonthlyNom: number;
    renewals?: MortgageRenewal[];
  };
  /** A HELOC or reverse mortgage (Stage D); home, cottage or rental only. */
  borrowing?: PropertyLoanInput;
  rent?: { monthlyToday: number; otherExpensesYearToday?: number };
  /** A year, January 1 after the first death, or the first year nobody lives at home (C3). */
  sale?: When;
  /** Home only. Exactly one of `year` and `when` (EV4). */
  downsize?: { year?: number; when?: EventWhen; toPriceToday: number; mortgage?: NewMortgage };
  /**
   * Home only: rented out from January 1 of `when` (HC2). With this or a downsize,
   * `sale` is the later sale (HC1).
   */
  rentOut?: { when: EventWhen; rentMonthlyToday: number; otherExpensesYearToday?: number };
  /** Selling costs of the sale after a downsize, as a share of the price (HC1). */
  laterSellingCostPct?: number;
  /** Home only: where the household lives once this home is left for good (HC5). */
  housingAfter?: { rentMonthlyToday: number } | { none: true };
  /** Vehicle only (A10). */
  replacement?: { priceToday: number; everyYears: number };
  /** Other only. */
  otherUse?: 'personal' | 'investment';
  /** Commission and legal fees on a sale or downsize, as a share of the price (A30). */
  sellingCostPct?: number;
  /** Land transfer tax, legal fees and other closing costs on a purchase or downsize, as a share of the price (A30). */
  buyingCostPct?: number;
}

/** A couple's plan: both spouse entries present. */
export type CouplePlanInputs = PlanInputs & { spouses: [SpouseInput, SpouseInput] };

export interface PlanInputs {
  schemaVersion: 1;
  planStartYear: number;
  /** One person or a couple (Stage S, S2). */
  spouses: [SpouseInput] | [SpouseInput, SpouseInput];
  accounts: AccountInput[];
  dbPensions: DbPensionInput[];
  spending: {
    mode: 'by_category' | 'one_total';
    monthlyTotalToday: number;
    categories: Record<string, SpendingCategoryInput>;
    /** A group's own monthly amount, used instead of its categories (AR-P1). */
    groupsMonthlyToday?: Record<string, number>;
    /** Slower, later. */
    phases: [SpendingPhase, SpendingPhase];
    /** Living costs while working (A5); required while anyone works. */
    workingMonthlyToday?: number;
    /** The A4 tick: the user has taken asset costs out of these amounts. */
    assetCostsExcluded?: boolean;
  };
  estate: { survivorPct: number; legacyGoalToday: number };
  /** At most 6 (A3). */
  ownedAssets: OwnedAssetInput[];
  /** Future plans (Stage EV), per scenario (EV11); at most `MAX_FUTURE_EVENTS`. */
  futureEvents?: FutureEventInput[];
  investing: InvestingInputs;
  withdrawal: WithdrawalInputs;
  /** From Settings. */
  ruleOverrides?: RuleOverrides;
}

// ---------------------------------------------------------- normalized inputs
// PlanInputs with every …Today field replaced by …Nom at the plan start
// (`normalizeInputs` in units.ts). Rule overrides are already applied to the config.

export interface NormalizedSpouse {
  birthYear: number;
  birthMonth: number;
  sexAtBirth: 'F' | 'M';
  retirementYear: number;
  lifeExpectancyTarget: number;
  /** Monthly estimate at 65. */
  cppAt65Nom: number;
  cppStartAge: number;
  oasStartAge: number;
  yearsInCanadaAt65: number;
  /** Gross yearly pay at the plan start (0 when not working). */
  grossPayNom: number;
  /**
   * False for the empty second slot of a one-person plan: never alive (its
   * death year is the year before the plan start), owning nothing.
   */
  present: boolean;
  /** A care period ending with the death year, its cost at the plan start (C1). */
  care?: { years: number; monthlyNom: number };
  /** One-person plans: survivor pensions already being paid, at the plan start. */
  survivorIncome?: {
    cppAnnualNom: number;
    db?: {
      annualNom: number;
      indexing: 'full' | 'fixed' | 'none';
      indexRate?: number;
      fromAge: number;
    };
  };
}

export interface NormalizedPosition {
  valueNom: number;
  costNom: number;
}

export interface NormalizedAccount {
  id: string;
  owner: Owner;
  type: AccountType;
  balanceNom: number;
  annualContributionNom: number;
  /** DC pension only: the employer's yearly contribution, not paid from pay (A27). */
  employerContributionNom: number;
  /** A LIRA that holds a DC pension: the owner's contributions from pay are deducted (line 20700). */
  dcPension?: boolean;
  positions?: Partial<Record<AssetClass, NormalizedPosition>>;
  originalCostNom?: number;
  tfsaRoomNom?: number;
  conversionAge?: number;
  lifUnlock50?: boolean;
  mixId?: MixId;
  mix?: Record<AssetClass, number>;
}

export interface NormalizedDbPension {
  owner: Owner;
  lifetimeAnnualNom: number;
  startAge: number;
  bridgeAnnualNom?: number;
  bridgeEndAge?: number;
  indexing: DbIndexing;
  indexRate?: number;
  survivorPct: number;
}

/** A renewal's year and its new monthly rate (D6). */
export interface NormalizedRenewal {
  year: number;
  rateMonthly: number;
}

/** A new mortgage in nominal dollars, with its monthly rate. */
export interface NormalizedMortgage {
  balanceNom: number;
  rateMonthly: number;
  paymentMonthlyNom: number;
  /** Ascending by year; absent when none. */
  renewals?: NormalizedRenewal[];
}

/** A property loan in the engine's terms (Stage D). */
export interface NormalizedPropertyLoan {
  kind: PropertyLoanKind;
  limitPct: number;
  /** A HELOC: rate ÷ 12; a reverse mortgage: compounded twice a year (D19). */
  rateMonthly: number;
  /** The youngest living owner's age from which it can be drawn; 0 for a HELOC (D5). */
  fromAge: number;
  /** Owed at the plan start (D18). */
  balanceNom: number;
  /** Owed at the plan start for investments (D20); 0 without. */
  investNom: number;
  /** Who deducts its interest, as shares (D22). */
  investShares: [number, number];
}

export interface NormalizedOwnedAsset {
  id: string;
  kind: AssetKind;
  ownerShares: [number, number];
  /** Nominal yearly growth rate. */
  growthRate: number;
  /** Plan-start value; absent for a future purchase. */
  valueNom?: number;
  costNom?: number;
  mortgage?: NormalizedMortgage;
  /** Plan-start yearly amounts, indexed each year by `assets.startOfYear`. */
  rentYearNom: number;
  otherExpensesYearNom: number;
  costsYearNom: number;
  replacementYearNom: number;
  otherUse?: 'personal' | 'investment';
  borrowing?: NormalizedPropertyLoan;
  /** A home's yearly rent to live elsewhere once it is left, at plan-start dollars (HC5). */
  housingRentYearNom?: number;
  /** The plan says where the household lives once this home is left, rent or not (HC5). */
  housingAnswered?: true;
}

/** Sorted by year, then sales, then a home rented out (HC2), then purchases. */
export interface AssetEvent {
  year: number;
  assetId: string;
  /** Stage EV adds an inherited property and a renovation (EV3). */
  kind: 'sale' | 'rent_out' | 'purchase' | 'inherit' | 'renovation';
  priceNom?: number;
  newMortgage?: NormalizedMortgage;
  /** The sale's selling costs or the purchase's closing costs, as a share of the price (A30). */
  costPct?: number;
  /** An inherited property's value, which is also its tax cost (EV3). */
  valueNom?: number;
  /** A renovation's Future plans id and its place in the list (EV6). */
  eventId?: string;
  listIndex?: number;
  /** A renovation's cost and the value it adds. */
  costNom?: number;
  addsToValueNom?: number;
}

/** A Future plans cash event in one year (Stage EV data contracts), nominal. */
export type CashEvent = { year: number; eventId: string; listIndex: number } & (
  | { kind: 'money_in'; amountNom: number; recipient: Owner; taxable: boolean }
  | { kind: 'cost'; amountNom: number; assetId?: string }
  | { kind: 'premium'; amountNom: number; policyId: string }
  | { kind: 'payout'; amountNom: number; recipient: Owner | 'beneficiary' }
);

/**
 * A future cost the year must pay (EV6), in list order. A purchase's cash (PU1) is one
 * too, its property's id as `eventId`.
 */
export interface EventCost {
  eventId: string;
  listIndex: number;
  amountNom: number;
  /** The property whose HELOC it draws first. */
  assetId?: string;
  /** A rental's renovation: its HELOC draws are deductible by the rental's owners (EV7). */
  rentalId?: string;
  /** A purchase (PU1): the property bought, which can't lend for itself (PU2). */
  buysId?: string;
}

export interface NormalizedInputs {
  planStartYear: number;
  spouses: [NormalizedSpouse, NormalizedSpouse];
  accounts: NormalizedAccount[];
  dbPensions: NormalizedDbPension[];
  spending: {
    mode: 'by_category' | 'one_total';
    monthlyTotalNom: number;
    categories: Record<
      string,
      { monthlyNom: number; laterOverrideNom?: [number | null, number | null] }
    >;
    /** Group amounts, which follow the phases' usual change. */
    groupsMonthlyNom: number[];
    phases: [SpendingPhase, SpendingPhase];
    /** Living costs while working, plan-start nominal; 0 when unused. */
    workingMonthlyNom: number;
  };
  estate: { survivorPct: number; legacyGoalNom: number };
  investing: InvestingInputs;
  withdrawal: WithdrawalInputs;
  ownedAssets: NormalizedOwnedAsset[];
  assetEvents: AssetEvent[];
  /** Future plans money in, costs, premiums and payouts, by year then list order (Stage EV). */
  cashEvents: CashEvent[];
}

// ---------------------------------------------------------------- engine state

export interface PositionState {
  valueNom: number;
  /** Original cost; used for non-registered accounts only. */
  costNom: number;
}

export interface AccountState {
  id: string;
  owner: Owner;
  type: EngineAccountType;
  holdings: Record<AssetClass, PositionState>;
  /** The age the user chose for conversion (RRSP and LIRA). */
  conversionAge?: number;
  lifUnlock50?: boolean;
  /** RRIF/LIF: the year it opened (no minimum that year). */
  openedYear?: number;
  /** LIF: last year's investment earnings (yield plus price return, after fees). */
  lifPrevEarningsNom?: number;
  /** The account's own mix, carried through conversions (AR-S3). */
  mixId?: MixId;
  mix?: Record<AssetClass, number>;
}

export interface SpouseYearState {
  alive: boolean;
  age: number;
  /** Still working in this year (before their retirement year). */
  working: boolean;
  carriedLossNom: number;
  /** Room belongs to the person, shared by all their TFSAs. */
  tfsaRoomNom: number;
  /** Added back to room next January 1. */
  tfsaWithdrawnThisYearNom: number;
  /** Carried rental operating losses (A8), oldest first; kept 20 years. */
  nonCapitalLosses: { year: number; amountNom: number }[];
  /** Last year's income for GIS (Stage G, GS4); absent in the plan's first year. */
  gisIncomeNom?: number;
}

export interface OwnedAssetState {
  id: string;
  kind: AssetKind;
  ownerShares: [number, number];
  /** Nominal yearly growth rate, copied from the normalized asset. */
  growthRate: number;
  otherUse?: 'personal' | 'investment';
  held: boolean;
  valueNom: number;
  costNom: number;
  mortgageBalanceNom: number;
  rateMonthly: number;
  paymentMonthlyNom: number;
  /** The current mortgage's renewals still to come (D6). */
  renewals: NormalizedRenewal[];
  /** What the HELOC or reverse mortgage owes for spending (Stage D); 0 without one. */
  loanBalanceNom: number;
  /** What the HELOC owes for investments (D20): fixed until a sale repays it. */
  loanInvestNom: number;
  /** What the HELOC owes for Future plans costs (EV7), kept apart from the spending part. */
  loanEventNom: number;
  /** Within the event part: rental id → what was drawn for that rental's renovation (EV7). */
  loanEventDeductibleNom: Record<string, number>;
}

export interface SplitChoice {
  /** The transferring spouse. */
  from: Owner;
  /** Share of their eligible pension income transferred, 0 to `federal.split.max_share`. */
  share: number;
}

export interface PlanState {
  year: number;
  yearIndex: number;
  spouses: [SpouseYearState, SpouseYearState];
  accounts: AccountState[];
  splitShare: SplitChoice;
  firstDeathYear?: number;
  ownedAssets: OwnedAssetState[];
  /** The home last sold or rented out: its `housingAfter` applies while no home is held (HC5). */
  leftHomeId?: string;
  /** Running nominal sum of purchase shortfalls; no interest, never repaid (A9). */
  purchaseDebtNom: number;
}

/** One asset's amounts for the year, worked out by `assets.startOfYear`. */
export interface AssetAmounts {
  /** Value at the start of the year, before events. */
  startNom: number;
  purchaseNom: number;
  /** Value sold. */
  saleNom: number;
  rentNom: number;
  costsNom: number;
  otherExpensesNom: number;
  replacementNom: number;
  mortgageStartNom: number;
  mortgageNewNom: number;
  mortgagePaymentsNom: number;
  mortgageInterestNom: number;
  mortgagePayoffNom: number;
  mortgageEndNom: number;
  purchaseCashNom: number;
  /** Sale proceeds after the mortgage payoff. */
  saleProceedsNom: number;
  gainNom: number;
  /** Rent − costs − other expenses − mortgage interest (rentals only). */
  operatingIncomeNom: number;
  /** The property loan owed on January 1, after any sale's repayment (Stage D). */
  loanStartNom: number;
  /** A HELOC's interest on the January 1 balance for the year, in `cashOutNom` (D19). */
  loanBaseInterestNom: number;
  /** The most that can be owed this year: `limitPct` × the value; 0 when it can't lend (D2, D5). */
  loanLimitNom: number;
  /** Repaid from a sale's proceeds (D14). */
  loanPayoffNom: number;
  /** Filled by `loanMonths` after the withdrawal solve (D19). */
  loanDrawnNom: number;
  loanRepaidNom: number;
  /** Interest charged in the year's months. */
  loanInterestNom: number;
  /** The part of it paid in cash: all of a HELOC's, none of a reverse mortgage's. */
  loanInterestPaidNom: number;
  /** The interest on the investment segment, deducted (D20). */
  loanDeductibleInterestNom: number;
  /** Value added by this year's renovations (EV3). */
  improvementNom: number;
  /** Value of a property inherited this year (EV3). */
  inheritedNom: number;
  /** Future plans costs tied to this property and paid this year (EV6). */
  eventCostNom: number;
  /** Interest on the HELOC's event part as of January 1, for the year (EV8). */
  eventInterestNom: number;
  /** Drawn on this HELOC for event costs this year (EV6). */
  eventDrawnNom: number;
  /** Of the HELOC's repayments from money left over, the event part's (EV7). */
  eventRepaidNom: number;
}

export interface AssetYearAmounts {
  events: AssetEvent[];
  perAsset: Record<string, AssetAmounts>;
  bySpouse: [
    { operatingIncomeNom: number; gainsNom: number; interestDeductionNom: number },
    { operatingIncomeNom: number; gainsNom: number; interestDeductionNom: number },
  ];
  /** Gross rent + sale proceeds after payoff. */
  cashInNom: number;
  /** Costs + other expenses + mortgage payments + purchase cash out + vehicle replacement + HELOC interest on the January 1 balance + housing rent. */
  cashOutNom: number;
  /** Rent the household pays in a year with no home (HC5). */
  housingRentNom: number;
  /** Purchase cash out alone. */
  purchaseCashNom: number;
  saleProceedsByOwner: [number, number];
  /** This year's renovations to pay, in list order (EV6). */
  renovationCosts: EventCost[];
  /** The year's purchases as costs to pay, in the order they are judged (PU6). */
  purchaseCosts: EventCost[];
  /** Future plans events with no effect this year: a renovation on a property not held. */
  noYearIds: string[];
}

export interface OwnedAssetYear {
  startNom: number;
  purchaseNom: number;
  growthNom: number;
  saleNom: number;
  endNom: number;
  rentNom: number;
  costsNom: number;
  otherExpensesNom: number;
  replacementNom: number;
  mortgageStartNom: number;
  mortgageNewNom: number;
  mortgagePaymentsNom: number;
  mortgageInterestNom: number;
  mortgagePayoffNom: number;
  mortgageEndNom: number;
  purchaseCashNom: number;
  saleProceedsNom: number;
  operatingIncomeNom: number;
  gainNom: number;
  ownerShare0: number;
  ownerShare1: number;
  /** The property loan (Stage D): start + interest − interest paid + drawn − repaid − payoff = end. */
  loanStartNom: number;
  /** The most that can be owed this year (D2); 0 when it can't lend. */
  loanLimitNom: number;
  loanInterestNom: number;
  loanInterestPaidNom: number;
  loanDrawnNom: number;
  loanRepaidNom: number;
  loanPayoffNom: number;
  loanEndNom: number;
  /** Of the loan, what is owed for investments at the end of the year (D20). */
  loanInvestEndNom: number;
  /** The year's interest on the investment segment, deducted (D20). */
  loanDeductibleInterestNom: number;
  /** Value added by this year's renovations (EV3). */
  improvementNom: number;
  /** Value of a property inherited this year (EV3). */
  inheritedNom: number;
  /** Future plans costs tied to this property and paid this year (EV6). */
  eventCostNom: number;
  /** Interest on the HELOC's event part as of January 1, for the year (EV8). */
  eventInterestNom: number;
  /** Drawn on this HELOC for event costs this year (EV6). */
  eventDrawnNom: number;
  /** Of the HELOC's repayments from money left over, the event part's (EV7). */
  eventRepaidNom: number;
}

export type DrawIncomeType = 'pensionEligible' | 'otherOrdinary' | 'tfsa' | 'nonregPrincipal';

export interface Draw {
  accountId: string;
  amountNom: number;
  incomeType: DrawIncomeType;
  /** Non-registered sales only (negative for a loss). */
  realizedGainNom: number;
}

export interface Variant {
  id: string;
  strategyId: StrategyId;
  presetId: PresetId | 'same_mix';
}

export interface Death {
  spouse: Owner;
  year: number;
}

export interface YearInProgress {
  state: PlanState;
  inputs: NormalizedInputs;
  /** Each spouse's taxable income so far this year, before splitting. */
  incomeSoFar: [TaxableIncome, TaxableIncome];
  /** Draws already taken this year. */
  drawsSoFar: Draw[];
}

/** What an `EngineIntegrityError` carries (design: Data contracts). */
export interface IntegrityFailure {
  year: number;
  variantId: string;
  check: string;
  before: PlanState;
  after: PlanState;
}

// --------------------------------------------------------------------- results

export interface SpouseYear {
  age: number;
  alive: boolean;
  cppNom: number;
  oasNom: number;
  /** Guaranteed Income Supplement (Stage G): not taxed. */
  gisNom: number;
  /** Ontario GAINS (Stage G): not taxed. */
  gainsNom: number;
  /** Last year's income for GIS that this year's GIS used. */
  gisIncomeNom: number;
  dbNom: number;
  payNom: number;
  /** Gross draws by account id. */
  withdrawals: Record<string, number>;
  /** Required draws: RRIF/LIF minimums and the bracket top-up. */
  forcedDrawsNom: number;
  realizedGainsNom: number;
  /** Taxable income (line 26000) after the pension split. */
  taxableIncomeNom: number;
  /** Total tax, including the clawback. */
  taxNom: number;
  clawbackNom: number;
  /** Share of this spouse's eligible pension income moved to the other (0 if receiving). */
  splitShare: number;
  /** Long-term care costs claimed on this return as medical expenses (C4). */
  medicalExpensesNom: number;
}

export interface AccountYear {
  startNom: number;
  contributionsNom: number;
  depositsNom: number;
  reinvestedYieldNom: number;
  withholdingNom: number;
  priceReturnNom: number;
  drawsNom: number;
  endNom: number;
  /**
   * The account's type and owner during the year, after January 1's conversions
   * and any transfer at a death (E13): an id keeps the type and owner it was made with.
   */
  type: EngineAccountType;
  owner: Owner;
  /**
   * Money moved into (+) or out of (−) the account on January 1, before
   * `startNom`, which already includes it: the LIF unlock's share (E13). Last
   * year's end plus this is the January 1 balance.
   */
  movedInNom: number;
}

/** The second death year's final return and estate (all 0 in other years). */
export interface EstateYear {
  /** RRSP, RRIF, LIRA and LIF balances counted as income on the final return. */
  deemedRegisteredNom: number;
  /** Deemed non-registered gains, after the carried-forward loss. */
  deemedGainsNom: number;
  /** Tax on the final return beyond what the year's ordinary tax already paid. */
  finalReturnTaxNom: number;
  /** Gross end-of-year value of the assets still held. */
  propertyNom: number;
  mortgagesNom: number;
  purchaseDebtNom: number;
  /** HELOCs and reverse mortgages owed (Stage D, D16). */
  propertyLoansNom: number;
  probateNom: number;
  afterTaxLegacyNom: number;
}

/** A year's Future plans figures (Stage EV data contracts). */
export interface EventsYear {
  /** Tax-free and taxable money in, both spouses. */
  moneyInNom: number;
  taxableBySpouseNom: [number, number];
  premiumsNom: number;
  payoutToSpouseNom: number;
  /** Adds to the after-tax legacy, outside probate (EV10). */
  payoutToBeneficiaryNom: number;
  /** Event costs paid (a cost left out is not in it). */
  costsPaidNom: number;
  /** Drawn on HELOCs for event costs. */
  helocDrawnNom: number;
  /** The HELOCs' event parts at the year's end. */
  helocEventEndNom: number;
  /** Interest on the January 1 event parts (EV8). */
  eventInterestNom: number;
  /** Of it, what the HELOC had to lend (EV8); a short year for Goal 1. */
  interestBorrowedNom: number;
  /** What was missing for the costs (EV6) and purchases (PU1) left out of the plan. */
  unaffordableNom: number;
  happenedIds: string[];
  leftOutIds: string[];
  /** Properties whose purchase or downsize is left out of the plan this year (PU1, PU3). */
  leftOutAssetIds: string[];
  /** What was missing for each cost and property left out, by id; sums to `unaffordableNom`. */
  leftOutNom: Record<string, number>;
  /** Timing in no plan year, or a property not held. */
  noYearIds: string[];
}

export interface YearRow {
  year: number;
  spouse: [SpouseYear, SpouseYear];
  accounts: Record<string, AccountYear>;
  /** Equals accounts[id].endNom. */
  balancesEndNom: Record<string, number>;
  /** Non-registered yield paid out as cash. */
  cashYieldNom: number;
  /**
   * The employers' DC pension contributions this year (A27): part of
   * `accounts[id].contributionsNom`, but not paid from pay.
   */
  employerContributionsNom: number;
  /** Usual spending (after C2) plus the year's long-term care costs. */
  spendNeedNom: number;
  /** The year's long-term care costs, part of spendNeedNom (C1). */
  careNom: number;
  afterTaxCashNom: number;
  surplusNom: number;
  shortfallNom: number;
  estate: EstateYear;
  ownedAssets: Record<string, OwnedAssetYear>;
  /** Gross rent + sale proceeds after mortgage payoff. */
  assetCashInNom: number;
  /** Costs + other expenses + mortgage payments + purchase cash out + vehicle replacement + HELOC interest on the January 1 balance + housing rent. */
  assetCashOutNom: number;
  /** Of it, rent the household pays in a year with no home (HC5). */
  housingRentNom: number;
  purchaseShortfallNom: number;
  /** Drawn on HELOCs and reverse mortgages this year (money in; D1). */
  borrowedNom: number;
  /** HELOCs repaid from money left over (D3). */
  loanRepaidNom: number;
  /** Future plans (Stage EV data contracts); every figure 0 in a plan without events. */
  events: EventsYear;
  /**
   * HELOC interest beyond the January 1 balance's: on what was drawn during the
   * year (positive) or saved by repaying (negative) (D19).
   */
  loanExtraInterestNom: number;
}

export interface PlanSummary {
  spendingCovered: boolean;
  firstShortfallYear?: number;
  totalShortfallNom: number;
  totalShortfallToday: number;
  lifetimeTaxNom: number;
  lifetimeTaxToday: number;
  /**
   * The income tax on pay over the plan (SC14), which lifetime tax leaves out;
   * the comparison's "Lifetime tax, pay included" adds the two.
   */
  payTaxNom: number;
  payTaxToday: number;
  afterTaxLegacyNom: number;
  /** False from stage 3: the legacy is after the final return and probate. */
  legacyIsPreTax: boolean;
  clawbackYears: number;
  savedToTfsaNom: number;
  /** Each plan warning that fires, by warning id: its measure (M1). */
  warningFacts: Record<string, number>;
}

export interface IncomeBySourceNom {
  work: number;
  db: number;
  cpp: number;
  oas: number;
  /** GIS and Ontario GAINS (Stage G). */
  gis: number;
  registered: number;
  nonreg: number;
  tfsa: number;
  /** Gross rent. */
  rent: number;
  /** Sale proceeds after mortgage payoff. */
  sales: number;
}

/** What if (design: What if): the plan as entered, then the three stress tests (WI11). */
export type StressTestId =
  | 'plan'
  | 'stagflation'
  | 'bad_timing'
  | 'lifestyle_creep'
  /** Stage EV (EV12): only for a couple with a single-life or joint first-death policy. */
  | 'early_death';

/** One run of What if, in that run's today's dollars (WI3). */
export interface StressTestOutcome {
  id: StressTestId;
  /** Spending covered every year to the end; borrowing against property counts (D11). */
  covered: boolean;
  firstShortfallYear?: number;
  totalShortfallToday: number;
  legacyToday: number;
  /** Total savings at each year's end. */
  savings: { year: number; savingsToday: number }[];
}

export interface StrategyResult {
  strategyId: StrategyId;
  summary: PlanSummary;
  rows: {
    year: number;
    incomeBySourceNom: IncomeBySourceNom;
    taxNom: number;
    clawbackNom: number;
    savedToTfsaNom: number;
    spendNeedNom: number;
    /** Long-term care costs, part of spendNeedNom (C1). */
    careNom: number;
    /** Costs + other expenses + mortgage payments + vehicle replacement + HELOC interest and paydown. */
    assetCostsNom: number;
    /** Of assetCostsNom: interest paid on HELOCs (D3, D19). */
    propertyLoanInterestNom: number;
    /** Of assetCostsNom: money left over that paid HELOCs down (D3). */
    propertyLoanRepaidNom: number;
    /** Purchase cash out. */
    purchasesNom: number;
    /** Drawn on HELOCs and reverse mortgages for living costs (money in; Stage D). */
    propertyLoanNom: number;
    /** Drawn on HELOCs for future plans and purchases (money in; EV6, PU2). */
    eventHelocNom: number;
    /** Contributions paid from pay (`accounts[id].contributionsNom`). */
    contributionsNom: number;
    /** Money not needed that year, deposited to a non-registered account. */
    savedToNonregNom: number;
    /** Spending not covered (`shortfallNom`). */
    shortfallNom: number;
    /** Future plans (Stage EV): money in (EV9). */
    eventMoneyInNom: number;
    /** A life insurance payout to the survivor (EV10). */
    insurancePayoutNom: number;
    /** Of spendNeedNom: life insurance premiums (EV10). */
    premiumsNom: number;
    /** Event costs paid (EV6). */
    eventCostsNom: number;
    /** Outside the totals: event costs left out, and interest the HELOC lent on the event part (EV6, EV8). */
    leftOutNom: number;
    eventInterestBorrowedNom: number;
  }[];
}

// ------------------------------------------------- results for the screens

/** This variant − the other (design: Data contracts, Results for the screens). */
export interface Comparison {
  lifetimeTaxDiffToday: number;
  legacyDiffToday: number;
  /** One of the two is better and the other worse: lower tax but a smaller legacy, or the reverse. */
  oppositeDirections: boolean;
}

export type WarningCode =
  | 'money_runs_out'
  | 'oas_clawback'
  | 'rrif_forced_income'
  | 'large_registered_at_second_death'
  | 'legacy_missed'
  | 'bridge_years'
  | 'survivor_tax_jump'
  | 'money_locked_in_lira'
  | 'borrows_against_property'
  | 'optimistic_returns'
  | 'gis_lost_to_oas_deferral'
  | 'event_left_out'
  | 'no_home_after_sale'
  | 'no_home'
  | 'event_interest_borrowed'
  | 'event_no_year'
  | 'term_ends_before_death'
  | 'early_death_skipped';

export type WarningUnit = 'years' | 'dollars_today' | 'points';

/** One warning on the user's plan (design: Warning contract, M1). */
export interface Warning {
  /** The code, plus ':<spouse>' or ':<account id>' for a per-spouse or per-account warning. */
  id: string;
  code: WarningCode;
  basis: 'plan' | 'inputs';
  scope: 'household' | Owner;
  /** Calendar years it fires in, ascending; [] for an inputs warning. */
  years: number[];
  /** The collapsed years: "in 2041", "first in 2041 (age 72), for 6 years". */
  when: string;
  /** What tips move, in `unit`; larger is worse. */
  measure: number;
  unit: WarningUnit;
  title: string;
  text: string;
  inputPaths: string[];
}

export interface Result {
  revision: number;
  appVersion: string;
  configStatus: ConfigStatus;
  /** The user's plan, full detail. */
  plan: { variantId: string; summary: PlanSummary; rows: YearRow[] };
  goals: {
    spending: {
      met: boolean;
      /** Counted from the plan start to the second death year, both included (A6). */
      yearsCovered: number;
      yearsTotal: number;
      shortYears: number[];
      firstShortfallYear?: number;
      totalShortfallToday: number;
    };
    legacy: {
      status: 'met' | 'missed' | 'no_goal';
      afterTaxLegacyToday: number;
      goalToday: number;
      /** Legacy − goal; 0 with no goal. */
      differenceToday: number;
    };
  };
  /** In the order registered_last, fill_brackets, early_rrsp. */
  strategies: (StrategyResult & { vsRegisteredLast: Comparison })[];
  placement: {
    baseline: PlanSummary;
    /** Each side's lifetime tax leaves out its own year-one sale tax. */
    vsBaseline: Comparison;
  };
  /** The tax on the first year's sale of the user's own non-registered positions. */
  yearOneSale: { gainsNom: number; taxNom: number; taxToday: number };
  /** The Estate chart, at the end of the second death year. */
  estate: {
    year: number;
    /**
     * Today's dollars × this = the estate's own dollars, those of December 31
     * of the second death year (AR2-R1). The Estate chart's future-dollar view
     * (RA10).
     */
    toFuture: number;
    balancesToday: number;
    propertyToday: number;
    mortgagesToday: number;
    purchaseDebtToday: number;
    /** HELOCs and reverse mortgages owed (Stage D). */
    propertyLoansToday: number;
    deemedRegisteredToday: number;
    deemedGainsToday: number;
    finalReturnTaxToday: number;
    probateToday: number;
    /** Life insurance paid to a named beneficiary at the last death: outside probate, part of the legacy (EV10). */
    lifeInsuranceToday: number;
    afterTaxLegacyToday: number;
  };
  /** The user's plan's warnings, in the design's order. */
  warnings: Warning[];
}

export interface Tip {
  inputPath: string;
  /** For example "+2 years". */
  change: string;
  effect: number;
  text: string;
}

export interface Tips {
  revision: number;
  /** At most 3 per warning id, the largest effects first. */
  byWarning: Record<string, Tip[]>;
  /** Lines shown under a warning's tips that are not fixes: the returns 0.5 point lower. */
  notes: Record<string, string[]>;
}

export interface EngineError {
  revision: number;
  appVersion: string;
  kind: 'integrity' | 'unexpected';
  year?: number;
  variantId?: string;
  check?: string;
  message: string;
}
