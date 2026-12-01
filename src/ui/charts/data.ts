// Chart rows in today's dollars, from the engine's future-dollar rows.
import type { Result, StrategyResult, YearRow } from '../../engine/types';

export type ToToday = (nominal: number, year: number) => number;

export const SOURCES = [
  'work',
  'db',
  'cpp',
  'oas',
  'registered',
  'nonreg',
  'tfsa',
  'rent',
  'sales',
] as const;
export type Source = (typeof SOURCES)[number];

export const SOURCE_NAMES: Record<Source, string> = {
  work: 'Pay',
  db: 'Workplace pension',
  cpp: 'CPP',
  oas: 'OAS',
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
  /** Asset costs and mortgage payments. */
  assetCosts: number;
  purchases: number;
}

export function incomeRows(rows: StrategyResult['rows'], toToday: ToToday): IncomeRow[] {
  return rows.map((r) => {
    const t = (n: number) => toToday(n, r.year);
    return {
      year: r.year,
      work: t(r.incomeBySourceNom.work),
      db: t(r.incomeBySourceNom.db),
      cpp: t(r.incomeBySourceNom.cpp),
      oas: t(r.incomeBySourceNom.oas),
      registered: t(r.incomeBySourceNom.registered),
      nonreg: t(r.incomeBySourceNom.nonreg),
      tfsa: t(r.incomeBySourceNom.tfsa),
      rent: t(r.incomeBySourceNom.rent),
      sales: t(r.incomeBySourceNom.sales),
      tax: t(r.taxNom),
      clawback: t(r.clawbackNom),
      savedToTfsa: t(r.savedToTfsaNom),
      spendNeed: t(r.spendNeedNom),
      assetCosts: t(r.assetCostsNom),
      purchases: t(r.purchasesNom),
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
  /** Owned assets less their mortgages (Stage A). */
  property: number;
}

export type BalanceGroup = Exclude<keyof BalanceRow, 'year'>;

/** The Balances chart's bands, bottom to top, with their names (AR2-R3). */
export const BALANCE_GROUPS: { id: BalanceGroup; name: string }[] = [
  { id: 'registered', name: 'RRSP / RRIF' },
  { id: 'locked', name: 'LIRA / LIF' },
  { id: 'pension', name: 'Workplace pension (DC)' },
  { id: 'nonreg', name: 'Non-registered' },
  { id: 'tfsa', name: 'TFSA' },
  { id: 'property', name: 'Property less mortgages' },
];

/** The bands with money in some year; an empty band is left out of the chart. */
export const usedGroups = (rows: BalanceRow[]) =>
  BALANCE_GROUPS.filter((g) => rows.some((r) => r[g.id] > 0));

export const balanceTotal = (r: BalanceRow | undefined) =>
  r ? r.registered + r.locked + r.pension + r.nonreg + r.tfsa + r.property : 0;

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
      property: 0,
    };
    for (const a of Object.values(r.ownedAssets ?? {})) {
      out.property += toToday(a.endNom - a.mortgageEndNom, r.year + 1);
    }
    for (const [id, v] of Object.entries(r.balancesEndNom)) {
      const type = id.split('-')[0];
      const group: BalanceGroup = pensionIds.has(id)
        ? 'pension'
        : type === 'tfsa'
          ? 'tfsa'
          : type === 'nonreg'
            ? 'nonreg'
            : type === 'lira' || type === 'lif'
              ? 'locked'
              : 'registered';
      out[group] += toToday(v, r.year + 1);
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

/** The first year a spouse is no longer alive, for the charts' marker. */
export function firstDeathYear(rows: YearRow[]): number | undefined {
  return rows.find((r) => !r.spouse[0].alive || !r.spouse[1].alive)?.year;
}

export interface WaterfallStep {
  name: string;
  /** Where the bar starts and its height; negative steps go down from the running total. */
  base: number;
  value: number;
  kind: 'total' | 'add' | 'less';
}

export function estateSteps(estate: Result['estate']): WaterfallStep[] {
  const start = estate.balancesToday;
  const withProperty = start + estate.propertyToday;
  const afterMortgages = withProperty - estate.mortgagesToday;
  const afterDebt = afterMortgages - estate.purchaseDebtToday;
  const afterTax = afterDebt - estate.finalReturnTaxToday;
  const steps: WaterfallStep[] = [
    { name: 'Balances', base: 0, value: start, kind: 'total' },
    { name: 'Property', base: start, value: estate.propertyToday, kind: 'add' },
    { name: 'Mortgages', base: afterMortgages, value: estate.mortgagesToday, kind: 'less' },
  ];
  if (estate.purchaseDebtToday > 0) {
    steps.push({
      name: 'Purchase debt',
      base: afterDebt,
      value: estate.purchaseDebtToday,
      kind: 'less',
    });
  }
  steps.push(
    { name: 'Final-return tax', base: afterTax, value: estate.finalReturnTaxToday, kind: 'less' },
    {
      name: 'Probate',
      base: afterTax - estate.probateToday,
      value: estate.probateToday,
      kind: 'less',
    },
    { name: 'After-tax legacy', base: 0, value: estate.afterTaxLegacyToday, kind: 'total' },
  );
  return steps;
}
