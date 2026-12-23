// Chart rows in today's dollars, from the engine's future-dollar rows.
import type { Result, StrategyResult, YearRow } from '../../engine/types';

export type ToToday = (nominal: number, year: number) => number;

/**
 * Pay is counted after its income tax and payroll deductions (A8), so the
 * plan's tax leaves out tax on pay. Labels say so while anyone is paid.
 */
export const TAX_NOT_ON_PAY = 'not counting tax on pay';
/** Whether anyone in the plan is paid in some year. */
export const hasPay = (rows: Pick<YearRow, 'spouse'>[]) =>
  rows.some((r) => r.spouse.some((s) => s.payNom > 0));

export const SOURCES = [
  'work',
  'db',
  'cpp',
  'oas',
  'gis',
  'registered',
  'nonreg',
  'tfsa',
  'rent',
  'sales',
] as const;
export type Source = (typeof SOURCES)[number];

export const SOURCE_NAMES: Record<Source, string> = {
  work: 'Pay',
  db: 'Workplace pension (DB)',
  cpp: 'CPP',
  oas: 'OAS',
  gis: 'GIS and GAINS',
  registered: 'RRSP / RRIF / LIF',
  nonreg: 'Non-registered',
  tfsa: 'TFSA',
  rent: 'Rent',
  sales: 'Sales',
};

export interface IncomeRow extends Record<Source, number> {
  year: number;
  tax: number;
  clawback: number;
  savedToTfsa: number;
  spendNeed: number;
  /** Long-term care, part of the spending need (C1). */
  care: number;
  /** Asset costs and mortgage payments. */
  assetCosts: number;
  /** Of assetCosts: interest paid on HELOCs (Stage D). */
  loanInterest: number;
  /** Of assetCosts: money left over that paid HELOCs down (D3). */
  loanRepaid: number;
  purchases: number;
  /** Drawn on HELOCs and reverse mortgages for living costs: money in (Stage D, D11). */
  propertyLoan: number;
  /** Drawn on HELOCs for future plans and purchases: money in (EV6, PU2). */
  eventLoan: number;
  /** Contributions paid from pay. */
  contributions: number;
  /** Money not needed, deposited to a non-registered account. */
  savedToNonreg: number;
  /** Spending not covered. */
  shortfall: number;
  /** Future plans (Stage EV): money in, premiums (of spendNeed), event costs, and two lines outside the totals. */
  eventIn: number;
  /** A life insurance payout to the survivor: money in (EV10). */
  payout: number;
  premiums: number;
  eventCosts: number;
  leftOut: number;
  interestBorrowed: number;
}

/** Everything borrowed in the year, one band on the chart. */
export const borrowing = (r: IncomeRow) => r.propertyLoan + r.eventLoan;
/** Money in from future plans and life insurance, one band on the chart. */
export const eventMoney = (r: IncomeRow) => r.eventIn + r.payout;

/** All the money in: every source, sales included, and borrowing against property. */
export const moneyIn = (r: IncomeRow) =>
  SOURCES.reduce((t, s) => t + r[s], 0) + borrowing(r) + eventMoney(r);
/** Where it went: tax, spending, asset costs, purchases, contributions and savings. */
/** What the year has to pay, after tax: everything out but what was saved (the chart's dashed line, A18). */
export const toPay = (r: IncomeRow) =>
  r.spendNeed + r.assetCosts + r.purchases + r.eventCosts + r.contributions + r.tax;

export const moneyOut = (r: IncomeRow) =>
  r.tax +
  r.spendNeed +
  r.assetCosts +
  r.purchases +
  r.eventCosts +
  r.contributions +
  r.savedToTfsa +
  r.savedToNonreg;

export function incomeRows(rows: StrategyResult['rows'], toToday: ToToday): IncomeRow[] {
  return rows.map((r) => {
    const t = (n: number) => toToday(n, r.year);
    return {
      year: r.year,
      work: t(r.incomeBySourceNom.work),
      db: t(r.incomeBySourceNom.db),
      cpp: t(r.incomeBySourceNom.cpp),
      oas: t(r.incomeBySourceNom.oas),
      gis: t(r.incomeBySourceNom.gis),
      registered: t(r.incomeBySourceNom.registered),
      nonreg: t(r.incomeBySourceNom.nonreg),
      tfsa: t(r.incomeBySourceNom.tfsa),
      rent: t(r.incomeBySourceNom.rent),
      sales: t(r.incomeBySourceNom.sales),
      tax: t(r.taxNom),
      clawback: t(r.clawbackNom),
      savedToTfsa: t(r.savedToTfsaNom),
      spendNeed: t(r.spendNeedNom),
      care: t(r.careNom),
      assetCosts: t(r.assetCostsNom),
      loanInterest: t(r.propertyLoanInterestNom),
      loanRepaid: t(r.propertyLoanRepaidNom),
      purchases: t(r.purchasesNom),
      propertyLoan: t(r.propertyLoanNom),
      eventLoan: t(r.eventHelocNom),
      contributions: t(r.contributionsNom),
      savedToNonreg: t(r.savedToNonregNom),
      shortfall: t(r.shortfallNom),
      eventIn: t(r.eventMoneyInNom),
      payout: t(r.insurancePayoutNom),
      premiums: t(r.premiumsNom),
      eventCosts: t(r.eventCostsNom),
      leftOut: t(r.leftOutNom),
      interestBorrowed: t(r.eventInterestBorrowedNom),
    };
  });
}

export interface BalanceRow {
  year: number;
  registered: number;
  /** LIRA and LIF: locked until the LIRA becomes a LIF (AR2-R3). */
  locked: number;
  /** Workplace DC pensions, held as LIRAs and then LIFs (AR2-R4). */
  pension: number;
  nonreg: number;
  tfsa: number;
}

export type BalanceGroup = Exclude<keyof BalanceRow, 'year'>;

/** The Balances chart's bands, bottom to top, with their names (AR2-R3). */
export const BALANCE_GROUPS: { id: BalanceGroup; name: string }[] = [
  { id: 'registered', name: 'RRSP / RRIF' },
  { id: 'locked', name: 'LIRA / LIF' },
  { id: 'pension', name: 'Workplace pension (DC)' },
  { id: 'nonreg', name: 'Non-registered' },
  { id: 'tfsa', name: 'TFSA' },
];

/** The bands with money in some year; an empty band is left out of the chart. */
export const usedGroups = (rows: BalanceRow[]) =>
  BALANCE_GROUPS.filter((g) => rows.some((r) => r[g.id] > 0));

export const balanceTotal = (r: BalanceRow | undefined) =>
  r ? r.registered + r.locked + r.pension + r.nonreg + r.tfsa : 0;

/**
 * End-of-year balances by account type: the id's type prefix decides the group.
 * A balance at the end of a year is in the dollars of the start of the next
 * one, so it is converted with the next year's deflator (AR2-R1). `pensionIds` are the
 * accounts that hold a workplace DC pension (AR2-R4).
 */
export function balanceRows(
  rows: YearRow[],
  toToday: ToToday,
  pensionIds: ReadonlySet<string> = new Set(),
): BalanceRow[] {
  return rows.map((r) => {
    const out: BalanceRow = {
      year: r.year,
      registered: 0,
      locked: 0,
      pension: 0,
      nonreg: 0,
      tfsa: 0,
    };
    for (const [id, v] of Object.entries(r.balancesEndNom)) {
      out[groupOf(id, r.accounts?.[id]?.type, pensionIds)] += toToday(v, r.year + 1);
    }
    return out;
  });
}

export interface TaxRow {
  year: number;
  spouse0: number;
  spouse1: number;
}

export function taxRows(rows: YearRow[], toToday: ToToday): TaxRow[] {
  return rows.map((r) => ({
    year: r.year,
    spouse0: toToday(r.spouse[0].taxNom, r.year),
    spouse1: toToday(r.spouse[1].taxNom, r.year),
  }));
}

/**
 * The first year a spouse alive at the start is no longer alive, for the
 * charts' marker; none for one person (Stage S), whose empty slot is never alive.
 */
export function firstDeathYear(rows: YearRow[]): number | undefined {
  const start = rows[0]?.spouse;
  if (!start) return undefined;
  return rows.find(
    (r) => (start[0].alive && !r.spouse[0].alive) || (start[1].alive && !r.spouse[1].alive),
  )?.year;
}

/**
 * The income charts' markers: the survivor year, and one per year with future plans
 * (Stage EV, G-EV10): "event", or "3 events" for several. Premiums never get one.
 */
export interface ChartMarker {
  year: number;
  label: string;
  /** The future plan's name, when one happened that year (UX19). */
  plan?: string | undefined;
  /** The ids of the future plans and properties behind it, which choosing it opens (G-EV10). */
  ids?: string[] | undefined;
}

/** Under half a dollar counts as none. */
const NONE = 0.5;

export function chartMarkers(rows: YearRow[], nameOf?: (id: string) => string): ChartMarker[] {
  const death = firstDeathYear(rows);
  const out: ChartMarker[] = death ? [{ year: death, label: 'survivor' }] : [];
  for (const r of rows) {
    const e = r.events;
    const traded = Object.entries(r.ownedAssets ?? {})
      .filter(([, a]) => a.saleNom > NONE || a.purchaseCashNom > NONE)
      .map(([id]) => id);
    const ids = [...new Set([...e.happenedIds, ...e.leftOutIds, ...e.leftOutAssetIds, ...traded])];
    const n = ids.length;
    if (n === 0) continue;
    if (r.year === death) {
      out[0]!.ids = ids;
      continue;
    }
    const only = e.happenedIds.length === 1 ? nameOf?.(e.happenedIds[0]!) : undefined;
    out.push({ year: r.year, label: n === 1 ? 'event' : `${n} events`, plan: only, ids });
  }
  return out;
}

export interface WaterfallStep {
  name: string;
  /** Where the bar starts and its height; negative steps go down from the running total. */
  base: number;
  value: number;
  kind: 'total' | 'add' | 'less';
}

/**
 * The Estate chart's steps, in today's dollars or, with `k` = the estate's
 * `toFuture`, in the dollars of the second death year (RA10).
 */
export function estateSteps(today: Result['estate'], k = 1): WaterfallStep[] {
  const estate = {
    ...today,
    balancesToday: today.balancesToday * k,
    propertyToday: today.propertyToday * k,
    mortgagesToday: today.mortgagesToday * k,
    propertyLoansToday: today.propertyLoansToday * k,
    finalReturnTaxToday: today.finalReturnTaxToday * k,
    probateToday: today.probateToday * k,
    lifeInsuranceToday: (today.lifeInsuranceToday ?? 0) * k,
    afterTaxLegacyToday: today.afterTaxLegacyToday * k,
  };
  const start = estate.balancesToday;
  const withProperty = start + estate.propertyToday;
  const afterMortgages = withProperty - estate.mortgagesToday;
  // What is owed on HELOCs and reverse mortgages, next to the mortgages (D16).
  const afterLoans = afterMortgages - estate.propertyLoansToday;
  const afterTax = afterLoans - estate.finalReturnTaxToday;
  const steps: WaterfallStep[] = [
    { name: 'Balances', base: 0, value: start, kind: 'total' },
    { name: 'Property', base: start, value: estate.propertyToday, kind: 'add' },
    { name: 'Mortgages', base: afterMortgages, value: estate.mortgagesToday, kind: 'less' },
  ];
  if (estate.propertyLoansToday > 0) {
    steps.push({
      name: 'HELOC and reverse mortgage',
      base: afterLoans,
      value: estate.propertyLoansToday,
      kind: 'less',
    });
  }
  const afterProbate = afterTax - estate.probateToday;
  steps.push(
    { name: 'Final-return tax', base: afterTax, value: estate.finalReturnTaxToday, kind: 'less' },
    { name: 'Probate', base: afterProbate, value: estate.probateToday, kind: 'less' },
  );
  // Life insurance to a beneficiary, outside probate (Stage EV, EV10).
  if (estate.lifeInsuranceToday > 0) {
    steps.push({
      name: 'Life insurance to beneficiary (outside probate)',
      base: afterProbate,
      value: estate.lifeInsuranceToday,
      kind: 'add',
    });
  }
  steps.push({
    name: 'After-tax legacy',
    base: 0,
    value: estate.afterTaxLegacyToday,
    kind: 'total',
  });
  return steps;
}

/**
 * An account's balance group in a year: its type that year decides it (AR2-R3,
 * AR2-R4, E13), so a LIRA that passed to the survivor as an RRSP counts as one.
 * A DC pension stays in its own group while it is a LIRA or LIF. Without a type,
 * the id's prefix, the type it was made with.
 */
export function groupOf(
  id: string,
  accountType: string | undefined,
  pensionIds: ReadonlySet<string>,
): BalanceGroup {
  const type = accountType ?? id.split('-')[0];
  if (pensionIds.has(id) && (type === 'lira' || type === 'lif')) return 'pension';
  if (type === 'tfsa') return 'tfsa';
  if (type === 'nonreg') return 'nonreg';
  if (type === 'lira' || type === 'lif') return 'locked';
  return 'registered';
}

export interface Drawdown {
  /** The balance on January 1. */
  start: number;
  /** Withdrawn during the year. */
  drawn: number;
  /** The balance on December 31, after growth and deposits. */
  end: number;
}

export interface DrawdownRow {
  year: number;
  groups: Record<BalanceGroup, Drawdown>;
}

/**
 * Each balance group's start, draws and end in one year, for the account bars
 * (A16). Start and draws are in the year's dollars; the end, like Balances, in
 * the next year's (AR2-R1).
 */
export function drawdownRows(
  rows: YearRow[],
  toToday: ToToday,
  pensionIds: ReadonlySet<string> = new Set(),
): DrawdownRow[] {
  return rows.map((r) => {
    const zero = (): Drawdown => ({ start: 0, drawn: 0, end: 0 });
    const groups: Record<BalanceGroup, Drawdown> = {
      registered: zero(),
      locked: zero(),
      pension: zero(),
      nonreg: zero(),
      tfsa: zero(),
    };
    for (const [id, a] of Object.entries(r.accounts)) {
      const g = groups[groupOf(id, a.type, pensionIds)];
      g.start += toToday(a.startNom, r.year);
      g.drawn += toToday(a.drawsNom, r.year);
      g.end += toToday(a.endNom, r.year + 1);
    }
    return { year: r.year, groups };
  });
}

/** Every one-off amount in a year: sales, purchases and future plans (UX19). */
export const oneOffs = (r: IncomeRow) => r.sales + r.purchases + r.eventCosts + eventMoney(r);

/** The height a year needs: its stack and what it fell short, or everything it has to pay. */
export const yearHeight = (r: IncomeRow, stack: number) => Math.max(stack + r.shortfall, toPay(r));

/** A one-off year this much above every ordinary year is cut at the top of the chart. */
const SPIKE = 1.1;

/**
 * The height the income chart is drawn for (UX19): the tallest year, leaving
 * out a year with a sale, a purchase or a future plan that stands well above
 * every other year. Such a year is cut at the top and labelled with its amounts.
 */
export function usualHeight(rows: IncomeRow[], stack: (r: IncomeRow) => number): number {
  const all = rows.map((r) => ({ h: yearHeight(r, stack(r)), once: oneOffs(r) > 0.5 }));
  const ordinary = Math.max(0, ...all.filter((x) => !x.once).map((x) => x.h));
  const kept = ordinary > 0 ? all.filter((x) => !x.once || x.h <= ordinary * SPIKE) : all;
  return Math.max(0, ...kept.map((x) => x.h));
}

/** "$600k", or "$1.25M" from a million. */
const short = (v: number) =>
  v >= 1_000_000
    ? `$${Number((v / 1_000_000).toFixed(2))}M`
    : `$${Math.round(v / 1000).toLocaleString('en-CA')}k`;

/** A one-off year's amounts in words: "sold $870k, bought $640k". `plan`: the future plan's name. */
export function oneOffText(r: IncomeRow, plan = 'future plans'): string {
  const into = eventMoney(r);
  return [
    r.sales > 500 && `sold ${short(r.sales)}`,
    r.purchases > 500 && `bought ${short(r.purchases)}`,
    into > 500 && `${plan} ${short(into)}${r.eventCosts > 500 ? ' in' : ''}`,
    r.eventCosts > 500 && `${plan} ${short(r.eventCosts)}${into > 500 ? ' out' : ''}`,
  ]
    .filter(Boolean)
    .join(', ');
}
