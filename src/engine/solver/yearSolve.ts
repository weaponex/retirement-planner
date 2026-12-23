// The year solver for retired-household years (design: The year solver). Each
// year, for each variant: the first-death transfer, the start-of-year step,
// the rebalance, fixed income, required draws, the withdrawal solve with the
// two-pass pension split, the surplus, price returns, then the invariants.
// Everything here is in future dollars.
import { lifLimits } from '../accounts/liraLif';
import { netGains } from '../accounts/nonRegistered';
import { rrifMinimum } from '../accounts/rrspRrif';
import { fitsInRoom, recordWithdrawal, useRoom } from '../accounts/tfsa';
import * as assets from '../assets/step';
import { incomeTotals } from '../jurisdiction/federal';
import { NO_INCOME, withPay, workingTax } from '../tax/payroll';
import { cppAt, cppFullYear, yearShare } from '../benefits/cpp';
import { dbPayment, dbSurvivorBase } from '../benefits/db';
import { gisAndGains, incomeForGis, type GisCase } from '../benefits/gis';
import { oasAt } from '../benefits/oas';
import { paidSurvivorIncome, survivorBenefits } from '../benefits/survivor';
import { ASSET_CLASSES } from '../config/keys';
import { plain } from '../config/read';
import { checkLeftOut, checkYear, EngineIntegrityError, type YearChecks } from '../invariants';
import { targetHoldings } from '../invest/placement';
import {
  accountValue,
  buy,
  currentWeights,
  rebalance,
  sellProRataHoldings,
  type Weights,
} from '../invest/rebalance';
import { classReturns, type ClassReturns } from '../invest/returns';
import { deaths, firstDeathTransfer } from '../project/death';
import { mixOfFor, yearMix } from '../project/initialState';
import { careCostNom } from '../project/care';
import { spendingNeed } from '../project/spendingNeed';
import {
  applySplit,
  bestSplit,
  householdTax,
  type SplitSpouse,
  type SpouseTax,
} from '../tax/split';
import type {
  AccountState,
  AccountYear,
  AssetYearAmounts,
  EventCost,
  EventsYear,
  Draw,
  EstateYear,
  NormalizedInputs,
  Owner,
  PlanState,
  SplitChoice,
  SpouseYear,
  TaxableIncome,
  Variant,
  YearContext,
  YearInProgress,
  YearRow,
} from '../types';
import { drawDownYears, earlyRrsp } from '../withdraw/earlyRrsp';
import { bracketTopUp } from '../withdraw/fillBrackets';
import { available, registeredDraw, registeredLast, withDraws } from '../withdraw/registeredLast';
import { placeSurplus, surplusShares, type Deposit } from '../withdraw/surplus';
import { BENEFIT_REFERENCE_AGE, MAX_SPLIT_PASSES, NON_CAPITAL_LOSS_YEARS } from '../constants';
import { bisect } from './bisect';
import { assembleIncome, noFixedIncome, splitEligible, type FixedIncome } from './incomeAssembly';
import { deathYear, spouseForYear, startOfYear } from './startOfYear';

const OWNERS: Owner[] = [0, 1];
const other = (o: Owner): Owner => (o === 0 ? 1 : 0);

// ------------------------------------------------------------ start of year

export interface PreparedYear {
  /** After the first-death transfer, the start-of-year step and the rebalance. */
  state: PlanState;
  /** Each account's value after the start-of-year step, before the rebalance. */
  startValues: Record<string, number>;
  /** Money moved in (+) or out (−) on January 1 (E13): start value less the value carried in. */
  movedIn: Record<string, number>;
  rebalanceGains: [number, number];
  /** Each RRIF/LIF's minimum and maximum, on its start-of-year balance. */
  limits: Record<string, { min: number; max: number }>;
  tfsaRoomStart: [number, number];
  /** This year's overall mix. */
  mix: Weights;
  /** Each account's mix this year (the overall mix unless it has its own, AR-S3). */
  mixOf: (a: AccountState) => Weights;
  /** The owned assets' amounts for the year (Stage A, `assets.startOfYear`). */
  assets: AssetYearAmounts;
}

/** Steps 0 to 2. */
export function prepareYear(
  state: PlanState,
  inputs: NormalizedInputs,
  ctx: YearContext,
  variant: Variant,
  excluded: ReadonlySet<string> = new Set(),
): PreparedYear {
  let s = state.firstDeathYear === state.year - 1 ? firstDeathTransfer(state) : state;
  // The owned assets: the handover, this year's sales and purchases, and the
  // year's mortgage schedule, rent and costs (A1).
  const assetStart = assets.startOfYear(s, inputs, ctx, excluded);
  s = startOfYear(assetStart.state, ctx);
  // A non-capital loss more than NON_CAPITAL_LOSS_YEARS old can no longer be used.
  s = {
    ...s,
    spouses: s.spouses.map((sp) => ({
      ...sp,
      nonCapitalLosses: sp.nonCapitalLosses.filter(
        (l) => s.year - l.year <= NON_CAPITAL_LOSS_YEARS,
      ),
    })) as PlanState['spouses'],
  };
  const startValues = Object.fromEntries(s.accounts.map((a) => [a.id, accountValue(a)]));
  const carriedIn = Object.fromEntries(state.accounts.map((a) => [a.id, accountValue(a)]));
  const movedIn = Object.fromEntries(
    s.accounts.map((a) => [a.id, startValues[a.id]! - (carriedIn[a.id] ?? 0)]),
  );
  const limits: PreparedYear['limits'] = {};
  for (const a of s.accounts) {
    const startAge = s.spouses[a.owner].age - 1;
    if (a.type === 'rrif') {
      // A RRIF has no maximum.
      limits[a.id] = { min: rrifMinimum(a, startAge, s.year, ctx), max: Infinity };
    } else if (a.type === 'lif') {
      limits[a.id] = lifLimits(a, startAge, s.year, ctx);
    }
  }
  const mix = yearMix(inputs, s.year, ctx);
  const mixOf = mixOfFor(inputs, s.year, ctx);
  let rebalanceGains: [number, number] = [0, 0];
  if (inputs.investing.rebalance || state.yearIndex === 0) {
    const r = rebalance(
      s.accounts,
      targetHoldings(s.accounts, mix, variant.presetId, ctx.cfg, mixOf),
    );
    s = { ...s, accounts: r.accounts };
    rebalanceGains = r.realizedGains;
  }
  return {
    state: s,
    startValues,
    movedIn,
    rebalanceGains,
    limits,
    tfsaRoomStart: [s.spouses[0].tfsaRoomNom, s.spouses[1].tfsaRoomNom],
    mix,
    mixOf,
    assets: assetStart.amounts,
  };
}

// ------------------------------------------------------------- fixed income

/** A still-working spouse's gross pay this year, or undefined when not working. */
export function grossPayFor(
  state: PlanState,
  inputs: NormalizedInputs,
  o: Owner,
  ctx: YearContext,
): number | undefined {
  const sp = state.spouses[o];
  if (!sp.alive || !sp.working) return undefined;
  return inputs.spouses[o].grossPayNom * ctx.deflator(ctx.yearIndex);
}

/**
 * A still-working spouse's RRSP and DC pension contributions from pay this
 * year, deducted from their income (lines 20800 and 20700): to an RRSP or a DC
 * pension that has not become a RRIF or LIF (one that has takes none). TFSA and
 * non-registered contributions are not deducted; RRSP room is not checked.
 */
export function payDeductionFor(
  state: PlanState,
  inputs: NormalizedInputs,
  o: Owner,
  ctx: YearContext,
): number {
  const open = new Map(state.accounts.map((a) => [a.id, a.type]));
  return plannedContributions(state, inputs, ctx)
    .filter((c) => c.owner === o && c.fromPay)
    .filter((c) => {
      const input = inputs.accounts.find((a) => a.id === c.accountId)!;
      const type = open.get(c.accountId);
      return (
        (input.type === 'rrsp' && type === 'rrsp') ||
        (input.type === 'lira' && input.dcPension === true && type === 'lira')
      );
    })
    .reduce((t, c) => t + c.amount, 0);
}

/**
 * Step 3: CPP, OAS, GIS and GAINS, DB, survivor benefits and a working
 * spouse's after-tax pay. `operating` is each spouse's rental operating income,
 * used only for the first year's income for GIS (GS4).
 */
export function fixedIncome(
  state: PlanState,
  inputs: NormalizedInputs,
  ctx: YearContext,
  operating: [number, number] = [0, 0],
): [FixedIncome, FixedIncome] {
  const out: [FixedIncome, FixedIncome] = [noFixedIncome(), noFixedIncome()];
  for (const o of OWNERS) {
    const sp = state.spouses[o];
    if (!sp.alive) continue;
    const input = inputs.spouses[o];
    const f = out[o];
    f.cpp = cppAt(input.cppAt65Nom, input.cppStartAge, sp.age, input.birthMonth, ctx);
    f.oas = oasAt(input.yearsInCanadaAt65, input.oasStartAge, sp.age, input.birthMonth, ctx);
    f.db = inputs.dbPensions
      .filter((db) => db.owner === o)
      .reduce((s, db) => s + dbPayment(db, sp.age, input.birthMonth, ctx, true).total, 0);
    const gross = grossPayFor(state, inputs, o, ctx);
    if (gross !== undefined) {
      const ded = payDeductionFor(state, inputs, o, ctx);
      f.pay = workingTax(gross, NO_INCOME, sp.age, ctx, ded).afterTaxPay;
    }
    // Survivor benefits start the year after the first death.
    const d = other(o);
    if (!state.spouses[d].alive && state.firstDeathYear !== undefined) {
      const dead = inputs.spouses[d];
      const deadAge = state.year - dead.birthYear;
      const b = survivorBenefits(
        {
          // At 65, without the deceased's start adjustment (CPP s. 58(3)).
          deceasedCppFullYear: cppFullYear(dead.cppAt65Nom, BENEFIT_REFERENCE_AGE, ctx),
          deceasedDb: inputs.dbPensions
            .filter((db) => db.owner === d)
            .map((db) => ({
              lifetimeFullYear: dbSurvivorBase(db, deadAge, ctx),
              survivorPct: db.survivorPct,
            })),
        },
        {
          age: sp.age,
          ownCpp: f.cpp,
          // The survivor's own pension at 65, for the months it is paid (s. 58(2)).
          ownAt65:
            cppFullYear(input.cppAt65Nom, BENEFIT_REFERENCE_AGE, ctx) *
            yearShare(input.cppStartAge, sp.age, input.birthMonth),
        },
        ctx,
      );
      f.survivorCpp = b.cpp;
      f.survivorDb = b.db;
    }
    // A one-person plan's survivor pensions already being paid (S3).
    if (input.survivorIncome) {
      const b = paidSurvivorIncome(input.survivorIncome, sp.age, f.cpp, ctx);
      f.survivorCpp = b.cpp;
      f.survivorDb = b.db;
    }
  }
  addGis(out, state, inputs, ctx, operating);
  return out;
}

/**
 * The first year's income for GIS (GS4): that year's income other than account
 * withdrawals and realized gains, without a pension split.
 */
function firstYearGisIncome(
  f: FixedIncome,
  state: PlanState,
  inputs: NormalizedInputs,
  o: Owner,
  ctx: YearContext,
  operating: number,
): number {
  const other: TaxableIncome = {
    ...NO_INCOME,
    pensionEligible: f.db + f.survivorDb,
    cpp: f.cpp + f.survivorCpp,
    otherOrdinary: operating,
  };
  const gross = grossPayFor(state, inputs, o, ctx);
  const income =
    gross === undefined
      ? other
      : withPay(gross, other, ctx, payDeductionFor(state, inputs, o, ctx));
  return incomeForGis(income, ctx);
}

/** GIS and GAINS for each spouse whose OAS is paid this year (Stage G). */
function addGis(
  out: [FixedIncome, FixedIncome],
  state: PlanState,
  inputs: NormalizedInputs,
  ctx: YearContext,
  operating: [number, number],
): void {
  const alive = OWNERS.map((o) => inputs.spouses[o].present && state.spouses[o].alive);
  const income = OWNERS.map((o) =>
    alive[o]
      ? (state.spouses[o].gisIncomeNom ??
        firstYearGisIncome(out[o], state, inputs, o, ctx, operating[o]))
      : 0,
  );
  for (const o of OWNERS) {
    const f = out[o];
    f.gisIncome = income[o]!;
    if (!alive[o] || f.oas <= 0) continue;
    const input = inputs.spouses[o];
    const d = other(o);
    const gisCase: GisCase = !alive[d] ? 'single' : out[d].oas > 0 ? 'both_oas' : 'spouse_no_oas';
    const share = yearShare(input.oasStartAge, state.spouses[o].age, input.birthMonth);
    const g = gisAndGains(gisCase, income[o]!, income[0]! + income[1]!, share, ctx);
    f.gis = g.gis;
    f.gains = g.gains;
  }
}

export const fixedTotal = (f: FixedIncome) =>
  f.cpp + f.oas + f.gis + f.gains + f.db + f.survivorCpp + f.survivorDb + f.pay;

// ------------------------------------------------------------- the solve

interface Evaluation {
  cash: number;
  draws: Draw[];
  taxes: [SpouseTax, SpouseTax];
  /** Each spouse's income before the split. */
  incomes: [TaxableIncome, TaxableIncome];
  spouses: [SplitSpouse, SplitSpouse];
  /** The medical expenses claimed on each return (C4). */
  medicalBy: [number, number];
}

interface YearSetup {
  state: PlanState;
  inputs: NormalizedInputs;
  ctx: YearContext;
  fixed: [FixedIncome, FixedIncome];
  /** The rebalance's realized gains plus each owner's asset gains. */
  rebalanceGains: [number, number];
  /** Each owner's share of rental operating income, less interest on money borrowed to invest (may be negative). */
  operating: [number, number];
  /** Gross rent and sale proceeds after payoff (cash in). */
  assetCashIn: number;
  /** Each owner's share of gross rent. */
  rentBy: [number, number];
  saleProceedsByOwner: [number, number];
  /** A still-working spouse's gross pay this year. */
  grossPay: [number | undefined, number | undefined];
  /** Their RRSP and pension contributions from pay, deducted (`payDeductionFor`). */
  payDeduction: [number, number];
  owners: ReadonlyMap<string, Owner>;
  types: ReadonlyMap<string, string>;
  /** The year's long-term care costs, claimed as medical expenses on one return (C4). */
  medicalNom: number;
  /** Future plans money in and payouts to a spouse: cash in (Stage EV). */
  eventCashIn: number;
  /** Each spouse's taxable money in, ordinary income (EV14). */
  eventTaxable: [number, number];
}

function incomesFor(setup: YearSetup, draws: Draw[]): [TaxableIncome, TaxableIncome] {
  return OWNERS.map((o) =>
    assembleIncome(
      setup.state.spouses[o],
      setup.fixed[o],
      draws.filter((d) => setup.owners.get(d.accountId) === o),
      setup.rebalanceGains[o],
      setup.operating[o] + setup.eventTaxable[o],
    ),
  ) as [TaxableIncome, TaxableIncome];
}

function splitSpouses(
  setup: YearSetup,
  draws: Draw[],
  incomes: [TaxableIncome, TaxableIncome],
): [SplitSpouse, SplitSpouse] {
  const splitAge = plain(setup.ctx, 'federal.split.min_age_rrif');
  return OWNERS.map((o) => {
    const sp = setup.state.spouses[o];
    const gross = setup.grossPay[o];
    return {
      income: incomes[o],
      age: sp.age,
      eligible: splitEligible(
        setup.fixed[o],
        draws.filter((d) => setup.owners.get(d.accountId) === o),
        setup.types,
        sp.age,
        splitAge,
      ),
      excluded: !sp.alive || sp.working,
      ...(!sp.alive && { noTax: true }),
      ...(gross !== undefined && {
        grossPayNom: gross,
        payDeductionNom: setup.payDeduction[o],
      }),
    };
  }) as [SplitSpouse, SplitSpouse];
}

function evaluate(setup: YearSetup, draws: Draw[], split: SplitChoice): Evaluation {
  const before = incomesFor(setup, draws);
  // C4: the care costs go on the living spouse's return that gives the lower household tax.
  const claimants = setup.medicalNom > 0 ? OWNERS.filter((o) => setup.state.spouses[o].alive) : [];
  const options = (claimants.length > 0 ? claimants : [undefined]).map((claimant) => {
    const incomes = before.map((inc, o) =>
      o === claimant ? { ...inc, medicalExpensesNom: setup.medicalNom } : inc,
    ) as [TaxableIncome, TaxableIncome];
    const spouses = splitSpouses(setup, draws, incomes);
    const taxes = householdTax(spouses[0], spouses[1], split, setup.ctx);
    const medicalBy: [number, number] = [0, 0];
    if (claimant !== undefined) medicalBy[claimant] = setup.medicalNom;
    return { incomes, spouses, taxes, medicalBy };
  });
  const { incomes, spouses, taxes, medicalBy } = options.reduce((best, o) =>
    o.taxes[0].total + o.taxes[1].total < best.taxes[0].total + best.taxes[1].total ? o : best,
  );
  const cash =
    fixedTotal(setup.fixed[0]) +
    fixedTotal(setup.fixed[1]) +
    setup.assetCashIn +
    setup.eventCashIn +
    draws.reduce((s, d) => s + d.amountNom, 0) -
    taxes[0].total -
    taxes[1].total;
  return { cash, draws, taxes, incomes, spouses, medicalBy };
}

/** Each owner's share of the year's gross rent. */
function rentByOwner(s: PlanState, am: AssetYearAmounts): [number, number] {
  const out: [number, number] = [0, 0];
  for (const a of s.ownedAssets) {
    const rent = am.perAsset[a.id]?.rentNom ?? 0;
    for (const o of OWNERS) out[o] += a.ownerShares[o] * rent;
  }
  return out;
}

interface PlannedContribution {
  accountId: string;
  owner: Owner;
  amount: number;
  /** False for an employer's DC pension contribution (A27). */
  fromPay: boolean;
}

/**
 * This year's contributions of each spouse still working, indexed: their own,
 * paid from the year's cash, and an employer's to a DC pension, which is not (A27).
 */
export function plannedContributions(
  s: PlanState,
  inputs: NormalizedInputs,
  ctx: YearContext,
): PlannedContribution[] {
  const indexed = ctx.deflator(ctx.yearIndex);
  const out: PlannedContribution[] = [];
  for (const input of inputs.accounts) {
    const sp = s.spouses[input.owner];
    if (!sp.alive || !sp.working) continue;
    if (!s.accounts.some((a) => a.id === input.id)) continue;
    const own = input.annualContributionNom * indexed;
    const employer = input.employerContributionNom * indexed;
    if (own > 0) out.push({ accountId: input.id, owner: input.owner, amount: own, fromPay: true });
    if (employer > 0) {
      out.push({ accountId: input.id, owner: input.owner, amount: employer, fromPay: false });
    }
  }
  return out;
}

/**
 * Contributions land at the end of the year, after the price returns: a TFSA
 * within room; a converted RRIF or LIF takes none. What the owner paid that
 * can't go in goes to their first non-registered account; an employer's
 * contribution to a pension that is already a LIF stops (A27).
 */
function landContributions(
  accounts: AccountState[],
  spousesIn: PlanState['spouses'],
  planned: PlannedContribution[],
  mixOf: (a: AccountState) => Weights,
): {
  accounts: AccountState[];
  spouses: PlanState['spouses'];
  byAccount: Record<string, number>;
  employerTotal: number;
} {
  let spouses = spousesIn;
  const byAccount: Record<string, number> = {};
  let employerTotal = 0;
  const add = (id: string, v: number) => (byAccount[id] = (byAccount[id] ?? 0) + v);
  for (const c of planned) {
    const current = accounts.find((a) => a.id === c.accountId)!;
    let put = c.amount;
    if (current.type === 'tfsa') {
      put = fitsInRoom(spouses[current.owner], c.amount);
      spouses = spouses.map((sp, i) =>
        i === current.owner ? useRoom(sp, put) : sp,
      ) as PlanState['spouses'];
    } else if (current.type === 'rrif' || current.type === 'lif') {
      put = 0;
    }
    if (put > 0) add(current.id, put);
    if (!c.fromPay) {
      employerTotal += put;
      continue;
    }
    if (c.amount - put > 0) {
      const nonreg = accounts
        .filter((a) => a.type === 'nonreg' && a.owner === current.owner)
        .sort((a, b) => a.id.localeCompare(b.id))[0]!;
      add(nonreg.id, c.amount - put);
    }
  }
  const next = accounts.map((a) => {
    const v = byAccount[a.id] ?? 0;
    return v > 0 ? { ...a, holdings: buy(a.holdings, v, currentWeights(a.holdings, mixOf(a))) } : a;
  });
  return { accounts: next, spouses, byAccount, employerTotal };
}

/** The non-capital losses after this year: the used part taken oldest first, a new loss added (A8). */
export function updateLosses(
  losses: { year: number; amountNom: number }[],
  totals: { lossUsed: number; newNonCapitalLoss: number },
  year: number,
): { year: number; amountNom: number }[] {
  let used = totals.lossUsed;
  const out: { year: number; amountNom: number }[] = [];
  for (const l of losses) {
    const take = Math.min(used, l.amountNom);
    used -= take;
    if (l.amountNom - take > 0) out.push({ year: l.year, amountNom: l.amountNom - take });
  }
  if (totals.newNonCapitalLoss > 0) out.push({ year, amountNom: totals.newNonCapitalLoss });
  return out;
}

const sameSplit = (a: SplitChoice, b: SplitChoice) =>
  (a.share === 0 && b.share === 0) || (a.from === b.from && a.share === b.share);

// ------------------------------------------------------------- the year

export interface SolveOptions {
  /** Solve once at this split, with no search (used to compare against the full search in tests). */
  fixedSplit?: SplitChoice;
  /**
   * Treat the gains the rebalance realizes as zero: used once, on the first
   * year, to measure the tax on the year-one sale (design: Result contract).
   */
  ignoreRebalanceGains?: boolean;
  /** Future costs (EV6) and properties (PU1), by id, left out of this year's solve. */
  excludedIds?: ReadonlySet<string>;
}

/** The prepared year, with the rebalance gains set to zero when asked. */
export function gainsFor(p: PreparedYear, options: SolveOptions): PreparedYear {
  return options.ignoreRebalanceGains ? { ...p, rebalanceGains: [0, 0] } : p;
}

/** Each spouse's income for the year (after any split) and the tax settled on it. */
export interface TaxedIncome {
  income: TaxableIncome;
  tax: number;
}

export interface SolvedYear {
  nextState: PlanState;
  row: YearRow;
  /** The state at the end of the year, before it advances (the final return reads it). */
  endState: PlanState;
  taxed: [TaxedIncome, TaxedIncome];
  /** The year's income tax on pay, both spouses (SC14); beside the row, not in it. */
  payTaxNom: number;
}

/** A year with no Future plans (Stage EV): every figure 0. */
export const noEvents = (): EventsYear => ({
  moneyInNom: 0,
  taxableBySpouseNom: [0, 0],
  premiumsNom: 0,
  payoutToSpouseNom: 0,
  payoutToBeneficiaryNom: 0,
  costsPaidNom: 0,
  helocDrawnNom: 0,
  helocEventEndNom: 0,
  eventInterestNom: 0,
  interestBorrowedNom: 0,
  unaffordableNom: 0,
  happenedIds: [],
  leftOutIds: [],
  leftOutAssetIds: [],
  leftOutNom: {},
  noYearIds: [],
});

/** A row's estate fields outside the second death year. */
export const noEstate = (): EstateYear => ({
  deemedRegisteredNom: 0,
  deemedGainsNom: 0,
  finalReturnTaxNom: 0,
  propertyNom: 0,
  mortgagesNom: 0,
  purchaseDebtNom: 0,
  propertyLoansNom: 0,
  probateNom: 0,
  afterTaxLegacyNom: 0,
});

/** Applies the year's draws, then the deposits, to the accounts and the TFSA room. */
function settle(
  state: PlanState,
  draws: Draw[],
  deposits: Deposit[],
  mixOf: (a: AccountState) => Weights,
): { state: PlanState; drawnBy: Record<string, number>; depositedBy: Record<string, number> } {
  const drawnBy: Record<string, number> = {};
  const depositedBy: Record<string, number> = {};
  for (const d of draws) drawnBy[d.accountId] = (drawnBy[d.accountId] ?? 0) + d.amountNom;
  for (const d of deposits)
    depositedBy[d.accountId] = (depositedBy[d.accountId] ?? 0) + d.amountNom;
  let spouses = state.spouses;
  const accounts = state.accounts.map((a) => {
    let holdings = a.holdings;
    const out = drawnBy[a.id] ?? 0;
    if (out > 0) {
      holdings = sellProRataHoldings(holdings, out).holdings;
      if (a.type === 'tfsa') {
        spouses = spouses.map((s, i) =>
          i === a.owner ? recordWithdrawal(s, out) : s,
        ) as PlanState['spouses'];
      }
    }
    const into = depositedBy[a.id] ?? 0;
    if (into > 0) {
      holdings = buy(holdings, into, currentWeights(holdings, mixOf(a)));
      if (a.type === 'tfsa') {
        spouses = spouses.map((s, i) =>
          i === a.owner ? useRoom(s, into) : s,
        ) as PlanState['spouses'];
      }
    }
    return { ...a, holdings };
  });
  return { state: { ...state, accounts, spouses }, drawnBy, depositedBy };
}

/** Step 7: the whole return after fees, as growth, on what remains (A29). Returns the new accounts and each account's return. */
export function applyPriceReturns(
  accounts: AccountState[],
  returns: ClassReturns,
): { accounts: AccountState[]; priceReturn: Record<string, number> } {
  const priceReturn: Record<string, number> = {};
  const next = accounts.map((a) => {
    const holdings = { ...a.holdings };
    let gained = 0;
    for (const cls of ASSET_CLASSES) {
      const g = a.holdings[cls].valueNom * returns[cls].total;
      gained += g;
      holdings[cls] = { ...a.holdings[cls], valueNom: a.holdings[cls].valueNom + g };
    }
    priceReturn[a.id] = gained;
    return { ...a, holdings };
  });
  return { accounts: next, priceReturn };
}

/** The state for the next year: ages, who is alive, the split and the first death. */
export function advance(state: PlanState, inputs: NormalizedInputs, split: SplitChoice): PlanState {
  const year = state.year + 1;
  const diedThisYear = OWNERS.some((o) => deathYear(inputs, o) === state.year);
  const firstDeathYear = state.firstDeathYear ?? (diedThisYear ? state.year : undefined);
  return {
    ...state,
    year,
    yearIndex: state.yearIndex + 1,
    spouses: OWNERS.map((o) =>
      spouseForYear(state.spouses[o], inputs, o, year),
    ) as PlanState['spouses'],
    splitShare: split,
    ...(firstDeathYear !== undefined && { firstDeathYear }),
  };
}

/** The year's Future plans money and costs (Stage EV, data flow step 2). */
interface YearEvents {
  moneyIn: number;
  premiums: number;
  payoutToSpouse: number;
  payoutToBeneficiary: number;
  taxableBy: [number, number];
  cashInByOwner: [number, number];
  costs: EventCost[];
  happenedIds: string[];
  noYearIds: string[];
}

/**
 * The year's cash events. Money for a spouse who has died goes to the survivor
 * (EV5); costs are listed in Future plans order (EV6). A cost left out of the
 * year is skipped, and one tied to a property not held has no effect.
 */
function yearEvents(
  inputs: NormalizedInputs,
  s: PlanState,
  am: AssetYearAmounts,
  excluded: ReadonlySet<string>,
): YearEvents {
  const alive = OWNERS.map((o) => s.spouses[o].alive);
  const recipientOf = (o: Owner): Owner => (alive[o] || !alive[other(o)] ? o : other(o));
  const out: YearEvents = {
    moneyIn: 0,
    premiums: 0,
    payoutToSpouse: 0,
    payoutToBeneficiary: 0,
    taxableBy: [0, 0],
    cashInByOwner: [0, 0],
    costs: [...am.renovationCosts],
    happenedIds: [],
    noYearIds: [...am.noYearIds],
  };
  for (const e of inputs.cashEvents) {
    if (e.year !== s.year) continue;
    if (e.kind === 'money_in') {
      const r = recipientOf(e.recipient);
      out.moneyIn += e.amountNom;
      out.cashInByOwner[r] += e.amountNom;
      if (e.taxable) out.taxableBy[r] += e.amountNom;
      out.happenedIds.push(e.eventId);
    } else if (e.kind === 'premium') {
      // A living cost, fixed dollars, never scaled (EV6); no marker (G-EV10).
      out.premiums += e.amountNom;
    } else if (e.kind === 'payout') {
      if (e.recipient === 'beneficiary') out.payoutToBeneficiary += e.amountNom;
      else {
        const r = recipientOf(e.recipient);
        out.payoutToSpouse += e.amountNom;
        out.cashInByOwner[r] += e.amountNom;
      }
      out.happenedIds.push(e.eventId);
    } else if (e.kind === 'cost') {
      if (excluded.has(e.eventId)) continue;
      const tied =
        e.assetId === undefined ? undefined : s.ownedAssets.find((a) => a.id === e.assetId);
      if (e.assetId !== undefined && !tied?.held) {
        out.noYearIds.push(e.eventId);
        continue;
      }
      out.costs.push({
        eventId: e.eventId,
        listIndex: e.listIndex,
        amountNom: e.amountNom,
        ...(e.assetId !== undefined && { assetId: e.assetId }),
      });
    }
  }
  out.costs.sort((x, y) => x.listIndex - y.listIndex);
  for (const c of out.costs) out.happenedIds.push(c.eventId);
  return out;
}

/** A cost's or purchase's unmet part at or below this is paid in full (EV6, PU1). */
const PAID_IN_FULL = 1e-6;

/**
 * One year with its purchases and Future plans judged (EV6, PU1): solved with
 * every one; if one can't be paid in full, they are judged one at a time,
 * purchases first (PU6), each kept that can still be paid in full with those
 * already kept, and the year is solved again without the rest. A left-out one's
 * "short" figure is what was missing for it in the first solve, or, if the gap
 * fell on others there, in its own.
 */
export function solveYear(
  state: PlanState,
  inputs: NormalizedInputs,
  ctx: YearContext,
  variant: Variant,
  options: SolveOptions = {},
): SolvedYear {
  const attempt = (excluded: ReadonlySet<string>) =>
    solveOneYear(state, inputs, ctx, variant, { ...options, excludedIds: excluded });
  const missing = (r: AttemptedYear, ids: readonly string[]) =>
    ids.reduce((sum, id) => sum + (r.unmetNom[id] ?? 0), 0);
  const unpaid = (r: AttemptedYear, ids: readonly string[]) =>
    ids.some((id) => (r.unmetNom[id] ?? 0) > PAID_IN_FULL);
  const first = attempt(options.excludedIds ?? new Set());
  const all = [...first.purchaseIds, ...first.costIds];
  if (!unpaid(first, all)) return first.solved;
  const kept: string[] = [];
  const leftOutNom: Record<string, number> = {};
  for (const c of all) {
    const tried = [...kept, c];
    const trial = attempt(new Set(all.filter((x) => !tried.includes(x))));
    if (unpaid(trial, tried)) {
      const atFirst = first.unmetNom[c] ?? 0;
      leftOutNom[c] = atFirst > PAID_IN_FULL ? atFirst : missing(trial, tried);
    } else kept.push(c);
  }
  const { solved } = attempt(new Set(Object.keys(leftOutNom)));
  const events = {
    ...solved.row.events,
    leftOutIds: first.costIds.filter((id) => id in leftOutNom),
    leftOutAssetIds: first.purchaseIds.filter((id) => id in leftOutNom),
    leftOutNom,
    unaffordableNom: Object.values(leftOutNom).reduce((a, b) => a + b, 0),
  };
  const row = { ...solved.row, events };
  checkLeftOut(state, solved.endState, row, variant.id);
  return { ...solved, row };
}

interface AttemptedYear {
  solved: SolvedYear;
  /** What neither savings nor a HELOC could pay of each purchase and future cost, by id. */
  unmetNom: Record<string, number>;
  purchaseIds: string[];
  costIds: string[];
}

/**
 * One retired-household year (design: The year solver, steps 0 to 9; the
 * final return is stage 3). Throws EngineIntegrityError when the solve does not converge or an invariant fails.
 */
function solveOneYear(
  state: PlanState,
  inputs: NormalizedInputs,
  ctx: YearContext,
  variant: Variant,
  options: SolveOptions = {},
): AttemptedYear {
  const returns = ctx.returns ?? classReturns(ctx.cfg, inputs.investing);
  const excluded = options.excludedIds ?? new Set<string>();
  const p = gainsFor(prepareYear(state, inputs, ctx, variant, excluded), options);
  const s = p.state;
  const am = p.assets;
  const ev = yearEvents(inputs, s, am, excluded);
  const eventCostTotal = ev.costs.reduce((sum, c) => sum + c.amountNom, 0);
  // Everything judged this year, purchases first (PU6).
  const costs = [...am.purchaseCosts, ...ev.costs];
  const costTotal = am.purchaseCashNom + eventCostTotal;
  const eventInterestTotal = Object.values(am.perAsset).reduce(
    (sum, a) => sum + a.eventInterestNom,
    0,
  );
  const careNom = careCostNom(inputs, s, ctx);
  // Interest on money borrowed to invest is deducted like a rental loss (D20).
  const operating: [number, number] = [
    am.bySpouse[0].operatingIncomeNom - am.bySpouse[0].interestDeductionNom,
    am.bySpouse[1].operatingIncomeNom - am.bySpouse[1].interestDeductionNom,
  ];

  const setup: YearSetup = {
    state: s,
    inputs,
    ctx,
    fixed: fixedIncome(s, inputs, ctx, operating),
    // Asset gains are taxed in their own year and net with the carried loss (step 2).
    rebalanceGains: [
      p.rebalanceGains[0] + am.bySpouse[0].gainsNom,
      p.rebalanceGains[1] + am.bySpouse[1].gainsNom,
    ],
    operating,
    assetCashIn: am.cashInNom,
    rentBy: rentByOwner(s, am),
    saleProceedsByOwner: am.saleProceedsByOwner,
    grossPay: [grossPayFor(s, inputs, 0, ctx), grossPayFor(s, inputs, 1, ctx)],
    payDeduction: [payDeductionFor(s, inputs, 0, ctx), payDeductionFor(s, inputs, 1, ctx)],
    owners: new Map(s.accounts.map((a) => [a.id, a.owner])),
    types: new Map(s.accounts.map((a) => [a.id, a.type])),
    medicalNom: careNom,
    eventCashIn: ev.moneyIn + ev.payoutToSpouse,
    eventTaxable: ev.taxableBy,
  };

  // Step 4: required draws: minimums, then the bracket top-up.
  const progress = (draws: Draw[]): YearInProgress => ({
    state: s,
    inputs,
    incomeSoFar: incomesFor(setup, draws),
    drawsSoFar: draws,
  });
  let forced: Draw[] = [];
  for (const a of s.accounts) {
    const min = p.limits[a.id]?.min ?? 0;
    if (min > 0) forced.push(registeredDraw(progress([]), a, min, ctx));
  }
  if (variant.strategyId === 'fill_brackets') {
    forced = [...forced, ...bracketTopUp(progress(forced), inputs.withdrawal.bracketLevel, ctx)];
  }
  const base = progress(forced);
  const forcedBy: [number, number] = [0, 0];
  for (const d of forced) forcedBy[setup.owners.get(d.accountId)!] += d.amountNom;

  // Step 5: solve for W. The target is the need, the asset costs and purchase
  // cash, and this year's contributions, all paid from the year's cash.
  // Premiums are living costs added after the phase, survivor and care scaling (EV6).
  const need = spendingNeed(inputs, s, ctx) + careNom + ev.premiums;
  const planned = plannedContributions(s, inputs, ctx);
  const contributionTotal = planned.reduce((sum, c) => sum + (c.fromPay ? c.amount : 0), 0);
  // Future plans costs join the target, outside the need (Stage EV).
  const target = need + am.cashOutNom + contributionTotal + eventCostTotal;
  const drawDown = variant.strategyId === 'early_rrsp' ? drawDownYears(inputs, deaths(inputs)) : [];
  const extra = (W: number): Draw[] =>
    W <= 0
      ? []
      : variant.strategyId === 'early_rrsp'
        ? earlyRrsp(W, base, drawDown, ctx)
        : registeredLast(W, base, ctx);
  const evalAt = (W: number, split: SplitChoice) =>
    evaluate(setup, [...forced, ...extra(W)], split);
  const most = available(base, ctx);
  // While every living spouse works, savings pay for nothing but a purchase,
  // a Future plans cost and the interest on the HELOCs' event parts (A28, EV6):
  // living costs, other asset costs and contributions come from the year's
  // income, and what it can't cover is not covered.
  const working = s.spouses.every((sp) => !sp.alive || sp.working);
  const fromSavings = costTotal + eventInterestTotal;
  const nonPurchase = target - fromSavings;
  const solve = (split: SplitChoice): number => {
    let goal = target;
    if (working) {
      const cash0 = evalAt(0, split).cash;
      const savingsNeed = Math.max(0, fromSavings - Math.max(0, cash0 - nonPurchase));
      if (savingsNeed <= 0) return 0;
      goal = cash0 + savingsNeed;
    }
    const f = (W: number) => evalAt(W, split).cash - goal;
    if (f(0) >= 0) return 0;
    if (f(most) < 0) return most;
    const r = bisect(f, 0, most);
    if (!r.converged) {
      throw new EngineIntegrityError({
        year: s.year,
        variantId: variant.id,
        check: 'withdrawal solve did not converge',
        before: state,
        after: s,
      });
    }
    return r.x;
  };

  // The split passes: solve at last year's split, search at that answer, and
  // re-solve while the best split changes, up to MAX_SPLIT_PASSES solves.
  let split = options.fixedSplit ?? state.splitShare;
  let W = solve(split);
  let result = evalAt(W, split);
  for (let pass = 1; !options.fixedSplit && pass < MAX_SPLIT_PASSES; pass++) {
    const best = bestSplit(result.spouses[0], result.spouses[1], ctx);
    if (sameSplit(best, split)) break;
    split = { from: best.from, share: best.share };
    W = solve(split);
    result = evalAt(W, split);
  }

  // Step 6: surplus or shortfall.
  const surplus = Math.max(0, result.cash - target);
  const short = Math.max(0, target - result.cash);
  // While working, the gap in what income must cover is not covered (A28).
  const livingShort = working
    ? Math.min(short, Math.max(0, nonPurchase - evalAt(0, split).cash))
    : 0;
  // What savings can't pay falls on purchases and Future plans costs (EV6, PU2),
  // then on the event parts' interest, then on living (EV8).
  const costGap = Math.min(short - livingShort, costTotal);
  const interestBorrowed = Math.min(
    eventInterestTotal,
    Math.max(0, short - livingShort - costTotal),
  );
  const unfunded = short - costGap;
  // It falls on the last costs in the judging order: savings pay the earlier ones first.
  const eventGaps: EventCost[] = [];
  let left = costGap;
  for (const c of [...costs].reverse()) {
    const take = Math.min(left, c.amountNom);
    left -= take;
    if (take > 0) eventGaps.unshift({ ...c, amountNom: take });
  }
  // Stage D: the property loans, month by month (D19). The living gap is offered
  // only when not every living spouse works (A28, D1), the event parts' interest
  // and the event costs in every year (EV6); money left over repays HELOCs
  // before anything is saved (D3).
  const gap = working ? Math.min(unfunded, interestBorrowed) : unfunded;
  const loans = assets.loanMonths(s, am, inputs, gap, surplus, eventGaps);
  for (const c of ev.costs) {
    if (c.assetId === undefined) continue;
    const a = loans.amounts.perAsset[c.assetId];
    if (a) loans.amounts.perAsset[c.assetId] = { ...a, eventCostNom: a.eventCostNom + c.amountNom };
  }
  const unmetOf = (list: readonly EventCost[]) =>
    list.reduce((sum, c) => sum + (loans.eventUnmetNom[c.eventId] ?? 0), 0);
  // Only in a trial solve: a purchase that can't be paid in full is left out (PU1).
  const purchaseUnmet = unmetOf(am.purchaseCosts);
  const shortfall = unfunded - gap + loans.shortfallNom;
  const saved = loans.surplusNom;
  const afterDraws = withDraws({ ...base, drawsSoFar: [] }, result.draws);
  const deposits = placeSurplus(
    saved,
    afterDraws,
    combinedShares(saved, setup, afterDraws, forcedBy, ev.cashInByOwner),
  );
  const settled = settle(loans.state, result.draws, deposits, p.mixOf);

  // Step 7: price returns, LIF earnings, the assets' growth, contributions, carried losses.
  const priced = applyPriceReturns(settled.state.accounts, returns);
  const pricedAccounts = priced.accounts.map((a) =>
    a.type === 'lif'
      ? {
          ...a,
          lifPrevEarningsNom: priced.priceReturn[a.id]!,
        }
      : a,
  );
  const contributed = landContributions(pricedAccounts, settled.state.spouses, planned, p.mixOf);
  const accounts = contributed.accounts;
  const gainsBy: [number, number] = [setup.rebalanceGains[0], setup.rebalanceGains[1]];
  for (const d of result.draws) gainsBy[setup.owners.get(d.accountId)!] += d.realizedGainNom;
  const afterSplit = applySplit(result.spouses[0], result.spouses[1], split);
  // The income on each spouse's return: a working spouse's includes the pay.
  const returnIncome = OWNERS.map((o) => {
    const g = setup.grossPay[o];
    return g === undefined ? afterSplit[o] : withPay(g, afterSplit[o], ctx, setup.payDeduction[o]);
  }) as [TaxableIncome, TaxableIncome];
  const spousesEnd = contributed.spouses.map((sp, o) => ({
    ...sp,
    carriedLossNom: netGains(gainsBy[o]!, sp.carriedLossNom).carriedLoss,
    nonCapitalLosses: sp.alive
      ? updateLosses(sp.nonCapitalLosses, incomeTotals(returnIncome[o]!, ctx), s.year)
      : sp.nonCapitalLosses,
    // Next year's GIS uses this year's return (GS4).
    gisIncomeNom: sp.alive ? incomeForGis(returnIncome[o]!, ctx) : 0,
  })) as PlanState['spouses'];
  const endState: PlanState = assets.endOfYear(
    {
      ...settled.state,
      accounts,
      spouses: spousesEnd,
    },
    loans.amounts,
  );

  // The row.
  const accountRows: Record<string, AccountYear> = {};
  for (const a of accounts) {
    accountRows[a.id] = {
      startNom: p.startValues[a.id] ?? 0,
      contributionsNom: contributed.byAccount[a.id] ?? 0,
      depositsNom: settled.depositedBy[a.id] ?? 0,
      // No account pays a yield (A29); the fields stay so the reference files keep their columns.
      reinvestedYieldNom: 0,
      withholdingNom: 0,
      priceReturnNom: priced.priceReturn[a.id] ?? 0,
      drawsNom: settled.drawnBy[a.id] ?? 0,
      endNom: accountValue(a),
      type: a.type,
      owner: a.owner,
      movedInNom: p.movedIn[a.id] ?? 0,
    };
  }
  const spouseRows = OWNERS.map((o): SpouseYear => {
    const f = setup.fixed[o];
    const own = result.draws.filter((d) => setup.owners.get(d.accountId) === o);
    return {
      age: s.spouses[o].age,
      alive: s.spouses[o].alive,
      cppNom: f.cpp + f.survivorCpp,
      oasNom: f.oas,
      gisNom: f.gis,
      gainsNom: f.gains,
      gisIncomeNom: f.gisIncome,
      dbNom: f.db + f.survivorDb,
      payNom: f.pay,
      withdrawals: Object.fromEntries(
        Object.entries(
          own.reduce<Record<string, number>>((m, d) => {
            m[d.accountId] = (m[d.accountId] ?? 0) + d.amountNom;
            return m;
          }, {}),
        ),
      ),
      forcedDrawsNom: forcedBy[o],
      realizedGainsNom: gainsBy[o],
      taxableIncomeNom: result.taxes[o].taxableIncome,
      taxNom: result.taxes[o].total,
      clawbackNom: result.taxes[o].clawback,
      splitShare:
        split.from === o && !result.spouses[0].excluded && !result.spouses[1].excluded
          ? split.share
          : 0,
      medicalExpensesNom: result.medicalBy[o],
    };
  }) as [SpouseYear, SpouseYear];
  const row: YearRow = {
    year: s.year,
    spouse: spouseRows,
    accounts: accountRows,
    balancesEndNom: Object.fromEntries(accounts.map((a) => [a.id, accountValue(a)])),
    cashYieldNom: 0,
    employerContributionsNom: contributed.employerTotal,
    spendNeedNom: need,
    careNom,
    afterTaxCashNom: result.cash,
    surplusNom: saved,
    shortfallNom: shortfall,
    estate: noEstate(),
    ownedAssets: assets.yearRecord(endState, loans.amounts),
    assetCashInNom: am.cashInNom,
    assetCashOutNom: am.cashOutNom,
    housingRentNom: am.housingRentNom,
    purchaseShortfallNom: purchaseUnmet > PAID_IN_FULL ? purchaseUnmet : 0,
    borrowedNom: loans.borrowedNom,
    loanRepaidNom: loans.repaidNom,
    loanExtraInterestNom: loans.extraInterestNom,
    events: {
      moneyInNom: ev.moneyIn,
      taxableBySpouseNom: [...ev.taxableBy],
      premiumsNom: ev.premiums,
      payoutToSpouseNom: ev.payoutToSpouse,
      payoutToBeneficiaryNom: ev.payoutToBeneficiary,
      // A trial solve may leave part of a cost unpaid; only what was paid counts (EV6).
      costsPaidNom: eventCostTotal - unmetOf(ev.costs),
      helocDrawnNom: loans.eventDrawnNom,
      helocEventEndNom: loans.state.ownedAssets.reduce((sum, a) => sum + a.loanEventNom, 0),
      eventInterestNom: eventInterestTotal,
      interestBorrowedNom: interestBorrowed,
      unaffordableNom: 0,
      happenedIds: ev.happenedIds,
      leftOutIds: [],
      leftOutAssetIds: [],
      leftOutNom: {},
      noYearIds: ev.noYearIds,
    },
  };

  const nextState = advance(endState, inputs, split);
  const tfsaIn: [number, number] = [0, 0];
  for (const d of deposits) {
    const a = s.accounts.find((x) => x.id === d.accountId);
    if (a?.type === 'tfsa') tfsaIn[a.owner] += d.amountNom;
  }
  for (const [id, amount] of Object.entries(contributed.byAccount)) {
    const a = accounts.find((x) => x.id === id);
    if (a?.type === 'tfsa') tfsaIn[a.owner] += amount;
  }
  const checks: YearChecks = {
    variantId: variant.id,
    limits: p.limits,
    tfsaRoomStart: p.tfsaRoomStart,
    tfsaIn,
  };
  checkYear(state, endState, row, ctx, checks);
  // A working spouse's return includes the pay and the tax on it (for the final return).
  const payTaxes = OWNERS.map((o) => {
    const g = setup.grossPay[o];
    return g === undefined
      ? 0
      : workingTax(g, NO_INCOME, s.spouses[o].age, ctx, setup.payDeduction[o]).payTax;
  });
  const taxed = OWNERS.map((o) => ({
    income: returnIncome[o],
    tax: result.taxes[o].total + payTaxes[o]!,
  })) as [TaxedIncome, TaxedIncome];
  const payTaxNom = payTaxes[0]! + payTaxes[1]!;
  return {
    solved: { nextState, row, endState, taxed, payTaxNom },
    unmetNom: loans.eventUnmetNom,
    purchaseIds: am.purchaseCosts.map((c) => c.eventId),
    costIds: ev.costs.map((c) => c.eventId),
  };
}

/**
 * The surplus shares (step 6): sale money's part, min(surplus, the sale
 * proceeds), goes to the sellers by their proceeds; the rest by the blended
 * shares, with each spouse's rent counted with their fixed income.
 */
function combinedShares(
  surplus: number,
  setup: YearSetup,
  afterDraws: YearInProgress,
  forcedBy: [number, number],
  eventCashInByOwner: [number, number] = [0, 0],
): [number, number] {
  const blended = surplusShares(afterDraws, forcedBy, [
    fixedTotal(setup.fixed[0]) + setup.rentBy[0],
    fixedTotal(setup.fixed[1]) + setup.rentBy[1],
  ]);
  if (surplus <= 0) return blended;
  // Sale proceeds and Future plans money in are saved by whose they are (step 6, Stage EV).
  const proceeds = OWNERS.map((o) =>
    Math.max(0, setup.saleProceedsByOwner[o] + eventCashInByOwner[o]),
  ) as [number, number];
  const totalProceeds = proceeds[0] + proceeds[1];
  const salePart = Math.min(surplus, totalProceeds);
  const rest = surplus - salePart;
  return OWNERS.map(
    (o) =>
      ((totalProceeds > 0 ? (salePart * proceeds[o]) / totalProceeds : 0) + rest * blended[o]) /
      surplus,
  ) as [number, number];
}
