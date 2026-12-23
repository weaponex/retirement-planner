// The audit workbook (A17): the plan's year-by-year numbers as a spreadsheet,
// with live formulas wherever a number follows from others on the sheet, so
// each screen figure can be traced and re-added by hand. Built in the browser
// from the run's result; nothing is sent anywhere.
import type { Config, ConfigDefault } from '../../engine/config/load';
import { yearShare } from '../../engine/benefits/cpp';
import { gisAndGains, type GisCase } from '../../engine/benefits/gis';
import { amount } from '../../engine/config/read';
import { ontario } from '../../engine/jurisdiction/ontario';
import { makeDeflator } from '../../engine/units';
import { assetCash } from '../../engine/assets/step';
import { deaths } from '../../engine/project/death';
import { firstRetirementYear } from '../../engine/solver/startOfYear';
import { monthlyNeed } from '../../engine/project/spendingNeed';
import { usualShareInCare } from '../../engine/project/care';
import type { NormalizedInputs, PlanInputs, Result, YearRow } from '../../engine/types';
import { entryText, EVERY_PLAN, SOME_PLANS, type Entry } from '../content/howItWorks';
import { expectedReturn, householdMix } from '../portfolio';
import { BALANCE_GROUPS, drawdownRows, groupOf } from '../charts/data';
import {
  colName,
  ref,
  sheetRef,
  STYLE,
  type Cell,
  type Formula,
  type Sheet,
  type Style,
} from './xlsx';

export interface AuditSource {
  result: Result;
  inputs: PlanInputs;
  /** The same inputs in plan-start dollars, as the engine read them. */
  normalized: NormalizedInputs;
  /** One name per person: one for a one-person plan (Stage S). */
  names: [string] | [string, string];
  strategyTitle: string;
  inflation: number;
  /** Every rule the run used: its value, unit and source, and whether the plan overrides it. */
  rules: Record<string, ConfigDefault & { overridden: boolean }>;
  /** The rule values the engine ran with, rebased to the plan start (for the GIS sheet's yearly amounts). */
  cfg: Config;
  appVersion: string;
  now: Date;
}

export const SHEETS = {
  start: 'Start here',
  readMe: 'Read me',
  assumptions: 'Assumptions',
  years: 'Year by year',
  today: 'Today dollars',
  accounts: 'Accounts',
  bars: 'Account bars',
  tax: 'Tax',
  gis: 'GIS',
  assets: 'Assets',
  estate: 'Estate',
  events: 'Future plans',
  inputs: 'Inputs',
  rules: 'Rules',
} as const;

const H = (v: string): Cell => ({ v, s: STYLE.header });
const B = (v: string): Cell => ({ v, s: STYLE.bold });
const M = (v: number): Cell => ({ v, s: STYLE.money });
const F = (f: string, v: number | string | undefined, s: Style = STYLE.money): Formula => ({
  f,
  v,
  s,
});
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Where the Assumptions sheet keeps the values the formulas use (column B). */
const A = {
  start: 2,
  inflation: 3,
  firstRetirement: 4,
  working: 5,
  active: 6,
  slowerFrom: 7,
  slower: 8,
  laterFrom: 9,
  later: 10,
  survivor: 11,
  firstDeath: 12,
} as const;
const as = (row: number) => `${sheetRef(SHEETS.assumptions)}$B$${row}`;

/** One year's money in and out, in future dollars (the Year by year sheet's columns). */
interface YearMoney {
  pay: number;
  db: number;
  cpp: number;
  oas: number;
  /** GIS and Ontario GAINS (Stage G). */
  gis: number;
  registered: number;
  nonregDraws: number;
  tfsa: number;
  rent: number;
  sales: number;
  /** Drawn on HELOCs and reverse mortgages for living costs (Stage D). */
  propertyLoan: number;
  /** Drawn on HELOCs for future plans and purchases (EV6, PU2). */
  eventLoan: number;
  tax: number;
  need: number;
  assetCosts: number;
  /** Rent for a place to live, with no home held (Stage HC). */
  housingRent: number;
  purchases: number;
  contributions: number;
  savedTfsa: number;
  savedNonreg: number;
  shortfall: number;
  /** Future plans (Stage EV): money in. */
  eventIn: number;
  /** A life insurance payout to the survivor (EV10). */
  payout: number;
  /** Event costs paid (a cost left out is not in it). */
  eventCosts: number;
  /** Of the need: life insurance premiums. */
  premiums: number;
  /** Outside the totals: costs left out, and interest the HELOC lent on the event part. */
  leftOut: number;
  interestBorrowed: number;
}

const typeOf = (id: string) => id.split('-')[0]!;

export function yearMoney(r: YearRow): YearMoney {
  const draws = (pred: (t: string) => boolean) =>
    sum(Object.entries(r.accounts).map(([id, a]) => (pred(typeOf(id)) ? a.drawsNom : 0)));
  const deposits = (t: string) =>
    sum(Object.entries(r.accounts).map(([id, a]) => (typeOf(id) === t ? a.depositsNom : 0)));
  const assets = Object.values(r.ownedAssets ?? {});
  return {
    pay: sum(r.spouse.map((s) => s.payNom)),
    db: sum(r.spouse.map((s) => s.dbNom)),
    cpp: sum(r.spouse.map((s) => s.cppNom)),
    oas: sum(r.spouse.map((s) => s.oasNom)),
    gis: sum(r.spouse.map((s) => s.gisNom + s.gainsNom)),
    registered: draws((t) => t !== 'tfsa' && t !== 'nonreg'),
    nonregDraws: draws((t) => t === 'nonreg'),
    tfsa: draws((t) => t === 'tfsa'),
    rent: sum(assets.map((a) => a.rentNom)),
    sales: sum(assets.map((a) => assetCash(a).salesNom)),
    propertyLoan: r.borrowedNom - r.events.helocDrawnNom,
    eventLoan: r.events.helocDrawnNom,
    tax: sum(r.spouse.map((s) => s.taxNom)),
    need: r.spendNeedNom,
    assetCosts: sum(assets.map((a) => assetCash(a).costsNom)),
    housingRent: r.housingRentNom,
    purchases: sum(assets.map((a) => a.purchaseCashNom)),
    // From pay: the employers' DC pension contributions are not (A27).
    contributions:
      sum(Object.values(r.accounts).map((a) => a.contributionsNom)) - r.employerContributionsNom,
    savedTfsa: deposits('tfsa'),
    savedNonreg: deposits('nonreg'),
    shortfall: r.shortfallNom,
    eventIn: r.events.moneyInNom,
    payout: r.events.payoutToSpouseNom,
    eventCosts: r.events.costsPaidNom,
    premiums: r.events.premiumsNom,
    leftOut: r.events.unaffordableNom,
    interestBorrowed: r.events.interestBorrowedNom,
  };
}

const IN_KEYS = [
  'pay',
  'db',
  'cpp',
  'oas',
  'gis',
  'registered',
  'nonregDraws',
  'tfsa',
  'rent',
  'sales',
  'propertyLoan',
  'eventLoan',
  'eventIn',
  'payout',
] as const;
const OUT_KEYS = [
  'tax',
  'need',
  'assetCosts',
  'housingRent',
  'purchases',
  'eventCosts',
  'contributions',
  'savedTfsa',
  'savedNonreg',
] as const;
const COLUMN_NAMES: Record<keyof YearMoney, string> = {
  pay: 'Pay, after tax on the pay',
  db: 'Workplace pension (DB)',
  cpp: 'CPP',
  oas: 'OAS',
  gis: 'GIS and GAINS',
  registered: 'RRSP / RRIF / LIF draws',
  nonregDraws: 'Non-registered draws',
  tfsa: 'TFSA draws',
  rent: 'Rent',
  sales: 'Sales, after paying off the mortgage',
  propertyLoan: 'Borrowed against property',
  eventLoan: 'Borrowed for future plans',
  tax: 'Tax (beyond the tax on pay)',
  need: 'Spending need',
  assetCosts: 'Asset costs and mortgage payments',
  housingRent: 'Rent paid, with no home',
  purchases: 'Purchases',
  contributions: 'Contributions from pay',
  savedTfsa: 'Saved to the TFSA',
  savedNonreg: 'Saved to non-registered',
  shortfall: 'Not covered (shortfall)',
  eventIn: 'Future plans: money in',
  payout: 'Life insurance payout',
  eventCosts: 'Future plans: costs',
  premiums: 'Of the need: life insurance premiums',
  leftOut: 'Left out, can’t be paid (not in the totals)',
  interestBorrowed: 'Interest the HELOC lent on future-plans borrowing (not in the totals)',
};

// ------------------------------------------------------------- the sheets

/**
 * Year by year: the year, one age column per person (one for a one-person
 * plan, Stage S), the factor, the money in, then the totals and checks.
 */
function yLayout(people: number) {
  const f = 1 + people;
  const Y = {
    year: 0,
    factor: f,
    firstIn: f + 1,
    totalIn: f + 1 + IN_KEYS.length,
    firstOut: f + 2 + IN_KEYS.length,
    totalOut: f + 2 + IN_KEYS.length + OUT_KEYS.length,
    shortfall: f + 3 + IN_KEYS.length + OUT_KEYS.length,
    check: f + 4 + IN_KEYS.length + OUT_KEYS.length,
    careShare: f + 5 + IN_KEYS.length + OUT_KEYS.length,
    needCheck: f + 6 + IN_KEYS.length + OUT_KEYS.length,
    needDiff: f + 7 + IN_KEYS.length + OUT_KEYS.length,
    premiums: f + 8 + IN_KEYS.length + OUT_KEYS.length,
    leftOut: f + 9 + IN_KEYS.length + OUT_KEYS.length,
    interestBorrowed: f + 10 + IN_KEYS.length + OUT_KEYS.length,
  };
  const yCol = (key: keyof YearMoney) => {
    const i = (IN_KEYS as readonly string[]).indexOf(key);
    if (i >= 0) return Y.firstIn + i;
    const o = (OUT_KEYS as readonly string[]).indexOf(key);
    if (o >= 0) return Y.firstOut + o;
    return Y.shortfall;
  };
  return { Y, yCol };
}

function yearsSheet(src: AuditSource, factors: number[]): Sheet {
  const { result, names } = src;
  const { Y, yCol } = yLayout(names.length);
  const rows: Cell[][] = [
    [
      H('Year'),
      ...names.map((n) => H(`${n} age`)),
      H('Inflation factor (future $ per today $)'),
      ...IN_KEYS.map((k) => H(COLUMN_NAMES[k])),
      H('Total in'),
      ...OUT_KEYS.map((k) => H(COLUMN_NAMES[k])),
      H('Total out'),
      H('Not covered (shortfall)'),
      H('Check: in + not covered − out (0)'),
      H('Usual spending kept during care (1 = all)'),
      H('Spending need, worked out here'),
      H('Need difference (0)'),
      H(COLUMN_NAMES.premiums),
      H(COLUMN_NAMES.leftOut),
      H(COLUMN_NAMES.interestBorrowed),
    ],
  ];
  result.plan.rows.forEach((r, k) => {
    const x = k + 2; // Excel row
    const m = yearMoney(r);
    const totalIn = sum(IN_KEYS.map((key) => m[key]));
    const totalOut = sum(OUT_KEYS.map((key) => m[key]));
    const c = (col: number) => `${colName(col)}${x}`;
    const need = needFor(src, r.year, factors[k]!);
    const careShare = usualShareInCare(src.normalized, { year: r.year, spouses: r.spouse });
    rows.push([
      r.year,
      ...r.spouse.slice(0, names.length).map((s) => (s.alive ? s.age : 'died')),
      F(`(1+${as(A.inflation)})^(${c(Y.year)}-${as(A.start)})`, factors[k], STYLE.factor),
      ...IN_KEYS.map((key) => M(m[key])),
      F(`SUM(${c(Y.firstIn)}:${c(Y.totalIn - 1)})`, totalIn, STYLE.moneyBold),
      ...OUT_KEYS.map((key) => M(m[key])),
      F(`SUM(${c(Y.firstOut)}:${c(Y.totalOut - 1)})`, totalOut, STYLE.moneyBold),
      M(m.shortfall),
      F(`ROUND(${c(Y.totalIn)}+${c(Y.shortfall)}-${c(Y.totalOut)},2)`, 0),
      // During care the usual spending drops (C2): the survivor share while one
      // spouse is in care and the other at home, nothing once nobody is at home.
      { v: careShare, s: STYLE.percent },
      // The need: the usual spending × that share, plus the year's care (Tax sheet).
      F(
        `${needFormula(c(Y.year), c(Y.factor))}*${c(Y.careShare)}+${sheetRef(SHEETS.tax)}${colName(taxCareCol(names.length))}${x}+${c(Y.premiums)}`,
        need * careShare + r.careNom + m.premiums,
      ),
      F(`ROUND(${c(yCol('need'))}-${c(Y.needCheck)},2)`, 0),
      // Premiums are fixed dollars in the need (EV6); the two after are outside the totals.
      M(m.premiums),
      M(m.leftOut),
      M(m.interestBorrowed),
    ]);
  });
  const n = result.plan.rows.length;
  const total = (col: number): Cell =>
    F(`SUM(${colName(col)}2:${colName(col)}${n + 1})`, undefined, STYLE.moneyBold);
  rows.push([
    B('Plan total'),
    ...names.map(() => null),
    null,
    ...IN_KEYS.map((_, i) => total(Y.firstIn + i)),
    total(Y.totalIn),
    ...OUT_KEYS.map((_, i) => total(Y.firstOut + i)),
    total(Y.totalOut),
    total(Y.shortfall),
  ]);
  return {
    name: SHEETS.years,
    rows,
    widths: [7, ...names.map(() => 8), 12, ...Array(Y.interestBorrowed - Y.factor).fill(14)],
    freeze: { rows: 1, cols: 1 },
  };
}

/** The Tax sheet's columns for each person, in order. */
const TAX_PER = [
  'age',
  'alive',
  'taxable income',
  'tax',
  'of which OAS clawback',
  'pension income moved to the other spouse (share)',
  'required draws',
  'realized gains',
  'care costs claimed as medical expenses',
];
/**
 * The Tax sheet's household long-term care column (0 is A): after the year,
 * each person's columns, each person's tax in today's dollars and the total.
 */
const taxCareCol = (people: number) => 1 + people * TAX_PER.length + people + 1;

/** The spending need as a formula from the Assumptions sheet (spendingNeed.ts). */
function needFormula(year: string, factor: string): string {
  const t = `(${year}-${as(A.firstRetirement)})`;
  const monthly = `IF(${year}<${as(A.firstRetirement)},${as(A.working)},IF(${t}>=${as(A.laterFrom)},${as(A.later)},IF(${t}>=${as(A.slowerFrom)},${as(A.slower)},${as(A.active)})))`;
  const survivor = `IF(AND(ISNUMBER(${as(A.firstDeath)}),${year}>${as(A.firstDeath)}),${as(A.survivor)}/100,1)`;
  return `12*${monthly}*${factor}*${survivor}`;
}

/** The year of the first death (at its end), as the engine counts it; none for one person (Stage S). */
const firstDeath = (n: NormalizedInputs): number | undefined =>
  n.spouses[1].present ? deaths(n)[0].year : undefined;

function needFor(src: AuditSource, year: number, factor: number): number {
  const n = src.normalized;
  const first = firstRetirementYear(n);
  const t = year - first;
  const [slower, later] = n.spending.phases;
  const monthly =
    year < first
      ? n.spending.workingMonthlyNom
      : monthlyNeed(n, t >= later.fromYear ? 2 : t >= slower.fromYear ? 1 : 0);
  const death = firstDeath(n);
  const survivor = death !== undefined && year > death ? n.estate.survivorPct / 100 : 1;
  return 12 * monthly * factor * survivor;
}

/** The Today dollars sheet's money in and where it went, in column order. */
const TODAY_IN: { name: string; cols: (keyof YearMoney)[] }[] = [
  { name: 'Pay, after tax on the pay', cols: ['pay'] },
  { name: 'Workplace pension (DB)', cols: ['db'] },
  { name: 'CPP', cols: ['cpp'] },
  { name: 'OAS', cols: ['oas'] },
  { name: 'GIS and GAINS', cols: ['gis'] },
  { name: 'RRSP / RRIF / LIF', cols: ['registered'] },
  { name: 'Non-registered', cols: ['nonregDraws'] },
  { name: 'TFSA', cols: ['tfsa'] },
  { name: 'Rent', cols: ['rent'] },
  { name: 'Sales', cols: ['sales'] },
  { name: 'Borrowed against property', cols: ['propertyLoan'] },
  { name: 'Borrowed for future plans', cols: ['eventLoan'] },
  { name: 'Future plans: money in', cols: ['eventIn'] },
  { name: 'Life insurance payout', cols: ['payout'] },
];
const TODAY_OUT: { name: string; cols: (keyof YearMoney)[] }[] = [
  { name: 'Spending need', cols: ['need'] },
  { name: 'Asset costs and mortgage payments', cols: ['assetCosts'] },
  { name: 'Rent paid, with no home', cols: ['housingRent'] },
  { name: 'Purchases', cols: ['purchases'] },
  { name: 'Future plans: costs', cols: ['eventCosts'] },
  { name: 'Contributions from pay', cols: ['contributions'] },
  { name: 'Tax', cols: ['tax'] },
  { name: 'Saved to the TFSA', cols: ['savedTfsa'] },
  { name: 'Saved to non-registered', cols: ['savedNonreg'] },
];
/**
 * The Today dollars sheet's columns (0 is A): year, factor, the money in,
 * total in, the money out, total out, not covered. The Read me sheet's sums
 * point at them, so they follow the lists above.
 */
const TODAY_COL = {
  totalIn: 2 + TODAY_IN.length,
  firstOut: 3 + TODAY_IN.length,
  short: 3 + TODAY_IN.length + TODAY_OUT.length + 1,
};

/** What the screens show: the Year by year money ÷ the inflation factor. */
function todaySheet(src: AuditSource, factors: number[]): Sheet {
  const { Y, yCol } = yLayout(src.names.length);
  const lines = TODAY_IN;
  const outs = TODAY_OUT;
  const yr = sheetRef(SHEETS.years);
  const firstIn = 2;
  const { totalIn, firstOut, short } = TODAY_COL;
  const totalOut = short - 1;
  const rows: Cell[][] = [
    [
      H('Year'),
      H('Inflation factor'),
      ...lines.map((l) => H(l.name)),
      H('Total in'),
      ...outs.map((l) => H(l.name)),
      H('Total out'),
      H('Not covered (shortfall)'),
      H('Check: in + not covered − out (0)'),
    ],
  ];
  src.result.plan.rows.forEach((r, k) => {
    const x = k + 2;
    const m = yearMoney(r);
    const f = factors[k]!;
    const cell = (l: { cols: (keyof YearMoney)[] }) =>
      F(
        `(${l.cols.map((key) => `${yr}${colName(yCol(key))}${x}`).join('+')})/$B${x}`,
        sum(l.cols.map((key) => m[key])) / f,
      );
    const ins = sum(lines.map((l) => sum(l.cols.map((key) => m[key])))) / f;
    const outsV = sum(outs.map((l) => sum(l.cols.map((key) => m[key])))) / f;
    rows.push([
      { f: `${yr}A${x}`, v: r.year },
      F(`${yr}${colName(Y.factor)}${x}`, f, STYLE.factor),
      ...lines.map(cell),
      F(`SUM(${ref(firstIn, x - 1)}:${ref(totalIn - 1, x - 1)})`, ins, STYLE.moneyBold),
      ...outs.map(cell),
      F(`SUM(${ref(firstOut, x - 1)}:${ref(totalOut - 1, x - 1)})`, outsV, STYLE.moneyBold),
      F(`${yr}${colName(Y.shortfall)}${x}/$B${x}`, m.shortfall / f),
      F(`ROUND(${ref(totalIn, x - 1)}+${ref(short, x - 1)}-${ref(totalOut, x - 1)},2)`, 0),
    ]);
  });
  const n = src.result.plan.rows.length;
  const total = (col: number): Cell =>
    F(`SUM(${colName(col)}2:${colName(col)}${n + 1})`, undefined, STYLE.moneyBold);
  rows.push([B('Plan total'), null, ...Array.from({ length: short - 1 }, (_, i) => total(i + 2))]);
  return {
    name: SHEETS.today,
    rows,
    widths: [7, 10, ...Array(short).fill(14)],
    freeze: { rows: 1, cols: 1 },
  };
}

/** One row per account per year, with the balance worked out again. */
/**
 * The Accounts sheet's columns the Account bars sheet adds up: January 1, the
 * draws and the engine's December 31 balance. They follow the header below.
 */
const ACCOUNT_COL = { start: 'E', draws: 'I', end: 'J' } as const;

function accountsSheet(src: AuditSource, pensionIds: Set<string>): Sheet {
  // The owner and group are the account's in that year (E13): a death moves
  // the deceased's accounts to the survivor, and a LIRA or LIF passes as an RRSP or RRIF.
  const groupName = (id: string, type: string) =>
    BALANCE_GROUPS.find((g) => g.id === groupOf(id, type, pensionIds))!.name;
  const rows: Cell[][] = [
    [
      H('Year'),
      H('Account'),
      H('Owner'),
      H('Group (account bar)'),
      H('January 1 balance'),
      H('Contributions (from pay; a DC pension also the employer’s)'),
      H('Deposits (money not needed)'),
      H('Return (growth, A29)'),
      H('Draws'),
      H('December 31 balance (engine)'),
      H('Balance worked out here'),
      H('Difference (0)'),
      H('Moved in (+) or out (−) on January 1, already in the January 1 balance'),
      H('Last year’s December 31 + moved − January 1 (0)'),
    ],
  ];
  const plan = src.result.plan.rows;
  const last = 1 + plan.reduce((n, r) => n + Object.keys(r.accounts).length, 0);
  const range = (c: string) => `${c}$2:${c}${last}`;
  let x = 1;
  for (const [k, r] of plan.entries()) {
    for (const [id, a] of Object.entries(r.accounts)) {
      x++;
      const end = a.startNom + a.contributionsNom + a.depositsNom + a.priceReturnNom - a.drawsNom;
      const prevEnd = plan[k - 1]?.accounts[id]?.endNom ?? 0;
      rows.push([
        r.year,
        id,
        src.names[a.owner] ?? '',
        groupName(id, a.type),
        M(a.startNom),
        M(a.contributionsNom),
        M(a.depositsNom),
        M(a.priceReturnNom),
        M(a.drawsNom),
        M(a.endNom),
        F(`E${x}+F${x}+G${x}+H${x}-I${x}`, end),
        F(`ROUND(J${x}-K${x},2)`, 0),
        M(a.movedInNom),
        // The first year has no last year: its accounts start from their balances (0 moved).
        k === 0
          ? 0
          : F(
              `ROUND(SUMIFS(${range('J')},${range('A')},A${x}-1,${range('B')},B${x})+M${x}-E${x},2)`,
              Math.round((prevEnd + a.movedInNom - a.startNom) * 100) / 100,
            ),
      ]);
    }
  }
  return {
    name: SHEETS.accounts,
    rows,
    widths: [7, 12, 12, 20, ...Array(10).fill(14)],
    freeze: { rows: 1, cols: 2 },
  };
}

/** The account bars: each group's January 1 balance, draws and end, in today's dollars. */
function barsSheet(src: AuditSource, factors: number[], pensionIds: Set<string>): Sheet {
  const { Y } = yLayout(src.names.length);
  const toToday = (n: number, year: number) =>
    n / (1 + src.inflation) ** (year - src.inputs.planStartYear);
  const dd = drawdownRows(src.result.plan.rows, toToday, pensionIds);
  const groups = BALANCE_GROUPS.filter((g) =>
    dd.some((r) => r.groups[g.id].start > 0 || r.groups[g.id].end > 0),
  );
  const ac = sheetRef(SHEETS.accounts);
  const rows: Cell[][] = [
    [
      H('Year'),
      H('Factor, this year'),
      H('Factor, next year (for December 31)'),
      ...groups.flatMap((g) => [
        H(`${g.name}: January 1`),
        H(`${g.name}: drawn`),
        H(`${g.name}: December 31`),
      ]),
      H('Drawn from savings this year'),
    ],
  ];
  dd.forEach((d, k) => {
    const x = k + 2;
    const sumifs = (col: string, g: string) =>
      `SUMIFS(${ac}$${col}:$${col},${ac}$A:$A,$A${x},${ac}$D:$D,"${g}")`;
    const drawnCols: string[] = [];
    const cells = groups.flatMap((g, i) => {
      const base = 3 + i * 3;
      drawnCols.push(ref(base + 1, x - 1));
      return [
        F(`${sumifs(ACCOUNT_COL.start, g.name)}/$B${x}`, d.groups[g.id].start),
        F(`${sumifs(ACCOUNT_COL.draws, g.name)}/$B${x}`, d.groups[g.id].drawn),
        F(`${sumifs(ACCOUNT_COL.end, g.name)}/$C${x}`, d.groups[g.id].end),
      ];
    });
    rows.push([
      d.year,
      F(`${sheetRef(SHEETS.years)}${colName(Y.factor)}${x}`, factors[k], STYLE.factor),
      F(`$B${x}*(1+${as(A.inflation)})`, factors[k]! * (1 + src.inflation), STYLE.factor),
      ...cells,
      F(drawnCols.join('+'), sum(groups.map((g) => d.groups[g.id].drawn))),
    ]);
  });
  return {
    name: SHEETS.bars,
    rows,
    widths: [7, 10, 12, ...Array(groups.length * 3 + 1).fill(14)],
    freeze: { rows: 1, cols: 1 },
  };
}

function taxSheet(src: AuditSource, factors: number[]): Sheet {
  const { Y } = yLayout(src.names.length);
  const per = TAX_PER;
  const width = per.length;
  // One person's columns for a one-person plan (Stage S).
  const people = src.names.length;
  const rows: Cell[][] = [
    [
      H('Year'),
      ...src.names.flatMap((n) => per.map((p) => H(`${n}: ${p}`))),
      ...src.names.map((n) => H(`${n}: tax, today's dollars`)),
      H("Total tax, today's dollars"),
      H('Long-term care costs'),
    ],
  ];
  src.result.plan.rows.forEach((r, k) => {
    const x = k + 2;
    const f = factors[k]!;
    const taxCol = (o: number) => colName(1 + o * width + 3);
    rows.push([
      r.year,
      ...r.spouse
        .slice(0, people)
        .flatMap((s) => [
          s.age,
          s.alive ? 'yes' : 'no',
          M(s.taxableIncomeNom),
          M(s.taxNom),
          M(s.clawbackNom),
          { v: s.splitShare, s: STYLE.percent },
          M(s.forcedDrawsNom),
          M(s.realizedGainsNom),
          M(s.medicalExpensesNom),
        ]),
      ...r.spouse
        .slice(0, people)
        .map((s, o) =>
          F(`${taxCol(o)}${x}/${sheetRef(SHEETS.years)}${colName(Y.factor)}${x}`, s.taxNom / f),
        ),
      F(
        r.spouse
          .slice(0, people)
          .map((_, o) => `${colName(1 + people * width + o)}${x}`)
          .join('+'),
        (r.spouse[0].taxNom + r.spouse[1].taxNom) / f,
      ),
      M(r.careNom),
    ]);
  });
  return {
    name: SHEETS.tax,
    rows,
    widths: [7, ...Array(people * width + people + 2).fill(13)],
    freeze: { rows: 1, cols: 1 },
  };
}

const GIS_CASE_NAMES: Record<GisCase, string> = {
  single: 'single',
  both_oas: 'both get OAS',
  spouse_no_oas: 'spouse gets no OAS',
};

/** A rule's value on the Rules sheet (its rows are the keys, sorted). */
function ruleRef(src: AuditSource, key: string): string {
  const row = Object.keys(src.rules).sort().indexOf(key) + 2;
  return `${sheetRef(SHEETS.rules)}$B${row}`;
}

/**
 * GIS and GAINS (Stage G): one row per person per year their OAS is paid, with
 * each amount worked out again from last year's income for GIS and the rules.
 */
function gisSheet(src: AuditSource): Sheet {
  const people = src.names.length;
  const deflator = makeDeflator(src.cfg);
  const R = (key: string) => ruleRef(src, key);
  const r = R('federal.gis.reduction_rate');
  const t = R('federal.gis.topup.reduction_rate');
  const rows: Cell[][] = [
    [
      H('Year'),
      H('Person'),
      H('Case'),
      H('Share of the year OAS is paid'),
      H("Last year's income for GIS"),
      H('Both spouses’ income for GIS'),
      H('Most GIS this year (yearly)'),
      H('Top-up ends at income (this year)'),
      H('Half a full OAS (this year)'),
      H('GIS (engine)'),
      H('GIS, worked out here'),
      H('Difference (0)'),
      H('GAINS (engine)'),
      H('GAINS, worked out here'),
      H('Difference (0)'),
    ],
  ];
  src.result.plan.rows.forEach((row) => {
    const yearIndex = row.year - src.inputs.planStartYear;
    const ctx = { yearIndex, deflator, cfg: src.cfg, jurisdiction: ontario };
    for (let o = 0; o < people; o++) {
      const sp = row.spouse[o]!;
      if (!sp.alive || sp.oasNom <= 0) continue;
      const d = row.spouse[o === 0 ? 1 : 0]!;
      const gisCase: GisCase = !d.alive ? 'single' : d.oasNom > 0 ? 'both_oas' : 'spouse_no_oas';
      const input = src.normalized.spouses[o]!;
      const share = yearShare(input.oasStartAge, sp.age, input.birthMonth);
      const combined = row.spouse[0].gisIncomeNom + row.spouse[1].gisIncomeNom;
      const expect = gisAndGains(gisCase, sp.gisIncomeNom, combined, share, ctx);
      const x = rows.length + 1;
      const S = `C${x}="single"`;
      const X = `IF(${S},${R('federal.gis.topup.exemption.single')},${R('federal.gis.topup.exemption.couple')})`;
      const n = `IF(${S},1,2)`;
      const comb = `IF(${S},E${x},F${x})`;
      const D = `IF(${S},E${x},IF(C${x}="both get OAS",F${x}/2,MAX(0,F${x}/2-I${x})))`;
      const A = `MAX(0,${t}*(H${x}-${X})/${n})`;
      const gis = `(MAX(0,G${x}-${A}-${r}*${D})+MAX(0,${A}-${t}*MAX(0,${comb}-${X})/${n}))*D${x}`;
      const G = `12*${R('ontario.gains.max')}`;
      const L = `IF(${S},${R('ontario.gains.cutoff.single')},${R('ontario.gains.cutoff.couple')})`;
      const gains = `IF(K${x}>0,MAX(0,${G}-${G}*IF(${S},1,2)*${D}/${L})*D${x},0)`;
      rows.push([
        row.year,
        src.names[o]!,
        GIS_CASE_NAMES[gisCase],
        { v: share, s: STYLE.percent },
        M(sp.gisIncomeNom),
        M(combined),
        M(amount(ctx, `federal.gis.max.${gisCase}`)),
        M(amount(ctx, `federal.gis.topup_cutoff.${gisCase}`)),
        M(amount(ctx, 'federal.oas.base_at_65') / 2),
        M(sp.gisNom),
        F(gis, expect.gis),
        F(`ROUND(K${x}-J${x},2)`, 0),
        M(sp.gainsNom),
        F(gains, expect.gains),
        F(`ROUND(N${x}-M${x},2)`, 0),
      ]);
    }
  });
  return {
    name: SHEETS.gis,
    rows,
    widths: [7, 12, 18, ...Array(12).fill(14)],
    freeze: { rows: 1, cols: 1 },
  };
}

/**
 * A HELOC's or reverse mortgage's columns (Stage D, D19): the 12 months of the
 * year summed, then rolled forward as a check. They start at column Y.
 */
const LOAN_HEADERS = [
  'HELOC or reverse mortgage, January 1',
  'Most that can be owed this year',
  'Interest charged',
  'Interest paid',
  'Drawn',
  'Repaid from money left over',
  'Repaid at a sale',
  'HELOC or reverse mortgage, December 31 (engine)',
  'Worked out here',
  'Difference (0)',
  'Of which owed for investments, December 31',
  'Interest deducted (on money borrowed to invest)',
];

function assetsSheet(src: AuditSource): Sheet {
  const loans = src.inputs.ownedAssets.some((a) => a.borrowing);
  const names = new Map(src.inputs.ownedAssets.map((a) => [a.id, `${a.name || a.id} (${a.kind})`]));
  const rows: Cell[][] = [
    [
      H('Year'),
      H('Asset'),
      H('January 1 value'),
      H('Bought'),
      H('Change in value'),
      H('Sold'),
      H('December 31 value (engine)'),
      H('Value worked out here'),
      H('Difference (0)'),
      H('Yearly change ÷ January 1 value'),
      H('Rent'),
      H('Costs'),
      H('Other expenses'),
      H('Vehicle replacement, this year’s share'),
      H('Mortgage or loan, January 1'),
      H('New mortgage or loan'),
      H('Interest'),
      H('Payments'),
      H('Paid off at a sale'),
      H('Mortgage or loan, December 31 (engine)'),
      H('Mortgage worked out here'),
      H('Difference (0)'),
      H('Sale proceeds after the payoff'),
      H('Taxable gain'),
      ...(loans ? LOAN_HEADERS.map(H) : []),
    ],
  ];
  let x = 1;
  for (const r of src.result.plan.rows) {
    for (const [id, a] of Object.entries(r.ownedAssets ?? {})) {
      x++;
      rows.push([
        r.year,
        names.get(id) ?? id,
        M(a.startNom),
        M(a.purchaseNom),
        M(a.growthNom),
        M(a.saleNom),
        M(a.endNom),
        F(`C${x}+D${x}+E${x}-F${x}`, a.startNom + a.purchaseNom + a.growthNom - a.saleNom),
        F(`ROUND(G${x}-H${x},2)`, 0),
        F(
          `IF(C${x}>0,E${x}/C${x},"")`,
          a.startNom > 0 ? a.growthNom / a.startNom : '',
          STYLE.percent,
        ),
        M(a.rentNom),
        M(a.costsNom),
        M(a.otherExpensesNom),
        M(a.replacementNom),
        M(a.mortgageStartNom),
        M(a.mortgageNewNom),
        M(a.mortgageInterestNom),
        M(a.mortgagePaymentsNom),
        M(a.mortgagePayoffNom),
        M(a.mortgageEndNom),
        F(
          `O${x}+P${x}+Q${x}-R${x}-S${x}`,
          a.mortgageStartNom +
            a.mortgageNewNom +
            a.mortgageInterestNom -
            a.mortgagePaymentsNom -
            a.mortgagePayoffNom,
        ),
        F(`ROUND(T${x}-U${x},2)`, 0),
        M(a.saleProceedsNom),
        M(a.gainNom),
        ...(loans
          ? [
              M(a.loanStartNom),
              M(a.loanLimitNom),
              M(a.loanInterestNom),
              M(a.loanInterestPaidNom),
              M(a.loanDrawnNom),
              M(a.loanRepaidNom),
              M(a.loanPayoffNom),
              M(a.loanEndNom),
              F(
                `Y${x}+AA${x}-AB${x}+AC${x}-AD${x}-AE${x}`,
                a.loanStartNom +
                  a.loanInterestNom -
                  a.loanInterestPaidNom +
                  a.loanDrawnNom -
                  a.loanRepaidNom -
                  a.loanPayoffNom,
              ),
              F(`ROUND(AF${x}-AG${x},2)`, 0),
              M(a.loanInvestEndNom),
              M(a.loanDeductibleInterestNom),
            ]
          : []),
      ]);
    }
  }
  return {
    name: SHEETS.assets,
    rows,
    widths: [7, 22, ...Array(22 + (loans ? LOAN_HEADERS.length : 0)).fill(13)],
    freeze: { rows: 1, cols: 2 },
  };
}

function estateSheet(src: AuditSource): Sheet {
  const e = src.result.estate;
  return {
    name: SHEETS.estate,
    rows: [
      [H(`The estate at the second death, ${e.year}`), H("Today's dollars")],
      ['Savings balances', M(e.balancesToday)],
      ['Property (homes, cottages, rentals, vehicles, other)', M(e.propertyToday)],
      ['Life insurance paid to a beneficiary (outside probate)', M(e.lifeInsuranceToday)],
      ['less mortgages and loans', M(e.mortgagesToday)],
      ['less HELOCs and reverse mortgages', M(e.propertyLoansToday)],
      ['less tax on the final return', M(e.finalReturnTaxToday)],
      ['less probate', M(e.probateToday)],
      [B('After-tax legacy (engine)'), { v: e.afterTaxLegacyToday, s: STYLE.moneyBold }],
      [
        'Legacy worked out here',
        F(
          'B2+B3+B4-B5-B6-B7-B8',
          e.balancesToday +
            e.propertyToday +
            e.lifeInsuranceToday -
            e.mortgagesToday -
            e.propertyLoansToday -
            e.finalReturnTaxToday -
            e.probateToday,
        ),
      ],
      ['Difference (0)', F('ROUND(B9-B10,0)', 0)],
      [],
      ['Registered balances counted as income on the final return', M(e.deemedRegisteredToday)],
      ['Deemed capital gains on the final return', M(e.deemedGainsToday)],
      ['Legacy goal', M(src.result.goals.legacy.goalToday)],
      [],
      [
        `The estate is valued on December 31, ${e.year}, so each amount is divided by the ${e.year + 1} factor, as the Account bars' December 31 balances are (AR2-R1).`,
      ],
    ],
    widths: [58, 16],
  };
}

/** Every input as a path and a value, as the plan file holds it. */
function inputsSheet(src: AuditSource): Sheet {
  const rows: Cell[][] = [[H('Input'), H('Value')]];
  const walk = (v: unknown, path: string) => {
    if (v === null || v === undefined) return;
    if (Array.isArray(v)) {
      v.forEach((x, i) => {
        const id = x && typeof x === 'object' && 'id' in x ? String((x as { id: unknown }).id) : i;
        walk(x, `${path}.${id}`);
      });
    } else if (typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
    } else {
      rows.push([path, typeof v === 'number' ? v : String(v)]);
    }
  };
  walk(src.inputs, '');
  return { name: SHEETS.inputs, rows, widths: [52, 20], freeze: { rows: 1, cols: 0 } };
}

function rulesSheet(src: AuditSource): Sheet {
  const rows: Cell[][] = [
    [H('Rule'), H('Value'), H('Unit'), H('Overridden in this plan'), H('Source'), H('Where')],
  ];
  for (const key of Object.keys(src.rules).sort()) {
    const r = src.rules[key]!;
    rows.push([
      key,
      typeof r.value === 'number' ? r.value : JSON.stringify(r.value),
      r.unit,
      r.overridden ? 'yes' : '',
      r.source.url,
      r.source.locator,
    ]);
  }
  return {
    name: SHEETS.rules,
    rows,
    widths: [44, 22, 14, 12, 50, 50],
    freeze: { rows: 1, cols: 1 },
  };
}

function assumptionsSheet(src: AuditSource): Sheet {
  const n = src.normalized;
  const death = firstDeath(n);
  const [slower, later] = n.spending.phases;
  const sp = src.inputs.spouses;
  const rows: Cell[][] = [
    [H('Assumption'), H('Value'), H('Where it comes from')],
    ['Plan start year', src.inputs.planStartYear, 'Household tab'],
    ['Inflation, yearly', { v: src.inflation, s: STYLE.percent }, 'Rules: market.inflation'],
    ['First retirement year', firstRetirementYear(n), 'The earlier of the two retirement years'],
    [
      'Living costs while working, monthly (today’s dollars)',
      M(n.spending.workingMonthlyNom),
      'Spending tab',
    ],
    ['Active years, monthly (today’s dollars)', M(monthlyNeed(n, 0)), 'Spending tab'],
    ['Slower years start, years after the first retirement', slower.fromYear, 'Spending tab'],
    ['Slower years, monthly (today’s dollars)', M(monthlyNeed(n, 1)), 'Spending tab'],
    ['Later years start, years after the first retirement', later.fromYear, 'Spending tab'],
    ['Later years, monthly (today’s dollars)', M(monthlyNeed(n, 2)), 'Spending tab'],
    ['Survivor keeps this % of spending after the first death', n.estate.survivorPct, 'Estate tab'],
    [
      'First death year',
      death ?? 'none: a plan for one person',
      'The year the first spouse reaches the life expectancy target; the survivor’s spending starts the next year',
    ],
    ['Withdrawal strategy', src.strategyTitle, 'Retirement income tab'],
    [],
    [B('The household')],
    ...sp.flatMap((s, i) => [
      [`${src.names[i]}: born`, `${s.birthYear}-${String(s.birthMonth).padStart(2, '0')}`],
      [`${src.names[i]}: retires`, s.retirementYear],
      [`${src.names[i]}: life expectancy target`, s.lifeExpectancyTarget],
      [`${src.names[i]}: CPP starts at`, s.cppStartAge],
      [`${src.names[i]}: OAS starts at`, s.oasStartAge],
    ]),
  ];
  return { name: SHEETS.assumptions, rows, widths: [56, 16, 44] };
}

/** The entries of "How this works" that most often move a figure away from another tool's. */
const DIFFER: Entry[] = [
  ...EVERY_PLAN,
  ...SOME_PLANS.filter((e) =>
    ['taxed_when_sold', 'working_years', 'property_tax', 'all_or_nothing'].includes(e.id),
  ),
];

/** The years worth comparing: steady ones, where another tool counts whole years too. */
function yearsToCompare(src: AuditSource): { label: string; year: number }[] {
  const sp = src.inputs.spouses;
  const years = src.result.plan.rows.map((r) => r.year);
  const [first, last] = [years[0]!, years.at(-1)!];
  const death = firstDeath(src.normalized);
  const both = death ?? last;
  const alone = sp.length === 1;
  const picks = [
    {
      label: alone ? 'First year retired' : 'First year you’re both retired',
      year: Math.max(first, ...sp.map((s) => s.retirementYear)),
      until: both,
    },
    {
      // The year after the last start, so no benefit is counted for part of a year.
      label: 'First full year of CPP and OAS',
      year: Math.max(
        first,
        ...sp.map((s) => s.birthYear + Math.max(s.cppStartAge, s.oasStartAge) + 1),
      ),
      until: both,
    },
    { label: 'First year alone', year: death === undefined ? Infinity : death + 1, until: last },
  ];
  return picks
    .filter((x) => x.year <= x.until)
    .filter((x, k, all) => all.findIndex((y) => y.year === x.year) === k)
    .map(({ label, year }) => ({ label, year }));
}

/** Start here (A17): what someone checking the plan needs first, with no formula talk. */
function startHereSheet(src: AuditSource, factors: number[]): Sheet {
  const { result, inputs, names } = src;
  const n = src.normalized;
  const g = result.goals.spending;
  const td = sheetRef(SHEETS.today);
  const count = result.plan.rows.length;
  // The Today dollars sheet's "Not covered" and "Tax" columns.
  const shortCol = colName(TODAY_COL.short);
  const taxAt = TODAY_COL.firstOut + TODAY_OUT.findIndex((l) => l.cols[0] === 'tax');
  const taxCol = colName(taxAt);
  const goal = inputs.estate.legacyGoalToday;
  const changed = Object.values(src.rules).filter((r) => r.overridden).length;
  const mix = householdMix(inputs.accounts, inputs.investing.mix) ?? inputs.investing.mix;
  const returns = expectedReturn({ ...inputs.investing, mix }, inputs.ruleOverrides);
  const pct = (v: number): Cell => ({ v, s: STYLE.percent });

  const picks = yearsToCompare(src).map((x) => ({
    ...x,
    k: result.plan.rows.findIndex((r) => r.year === x.year),
  }));
  const line = (label: string, cell: (k: number) => Cell): Cell[] => [
    label,
    ...picks.map((x) => cell(x.k)),
  ];
  const today = todaySheet(src, factors);
  /** A cell of the Today dollars sheet, by its column. */
  const fromToday = (c: number) => (k: number) => {
    const cell = today.rows[k + 1]![c] as Formula;
    return F(`${td}${ref(c, k + 1)}`, cell.v);
  };
  const inCol = (name: string) => 2 + TODAY_IN.findIndex((l) => l.name === name);

  const rows: Cell[][] = [
    [{ v: 'Start here', s: STYLE.title }],
    ['For an advisor, or anyone else checking this plan. It’s a sketch to talk over, not advice.'],
    [
      `Made ${src.now.toISOString().slice(0, 10)} by the retirement planner, version ${src.appVersion}. Ontario only. Amounts on this page are in today’s dollars.`,
    ],
    [],
    [B('The plan')],
    ...inputs.spouses.map((s, i): Cell[] => [
      names[i]!,
      `Born ${s.birthYear}-${String(s.birthMonth).padStart(2, '0')}, retires in ${s.retirementYear}, CPP at ${s.cppStartAge}, OAS at ${s.oasStartAge}, lives to ${s.lifeExpectancyTarget}`,
    ]),
    ['Savings today', M(sum(inputs.accounts.map((a) => a.balanceToday)))],
    ['Spending a month, first years of retirement', M(monthlyNeed(n, 0))],
    ['Return a year on today’s mix, before fees', pct(returns.gross)],
    ['Fees a year', pct(returns.fee)],
    ['Inflation a year', pct(src.inflation)],
    ['Withdrawal order', src.strategyTitle],
    [
      'Tax and benefit rules changed by hand',
      changed === 0 ? 'none' : `${changed}, marked on the ${SHEETS.rules} sheet`,
    ],
    [],
    [B('How it came out')],
    ['Years with spending covered', `${g.yearsCovered} of ${g.yearsTotal}`],
    ['First year not covered', g.firstShortfallYear ?? 'none'],
    [
      'Spending not covered over the plan',
      F(`SUM(${td}${shortCol}2:${shortCol}${count + 1})`, g.totalShortfallToday),
    ],
    [
      'Tax over the plan, before the final return',
      // Its value is written too, for viewers that don't work out formulas.
      F(
        `SUM(${td}${taxCol}2:${taxCol}${count + 1})`,
        sum(today.rows.slice(1, count + 1).map((r) => Number((r[taxAt] as Formula).v))),
      ),
    ],
    ['Left behind, after tax and probate', M(result.estate.afterTaxLegacyToday)],
    ['Legacy goal', goal > 0 ? M(goal) : 'none'],
    [],
    [B('Years to compare with another tool')],
    ['CPP, OAS and tax are the best test. Savings drift apart more, since small gaps add up.'],
    [H('Today’s dollars'), ...picks.map((x) => H(`${x.label}, ${x.year}`))],
    line('CPP', fromToday(inCol('CPP'))),
    line('OAS', fromToday(inCol('OAS'))),
    line('GIS and GAINS', fromToday(inCol('GIS and GAINS'))),
    line('Workplace pension (DB)', fromToday(inCol('Workplace pension (DB)'))),
    line('From RRSP, RRIF and LIF', fromToday(inCol('RRSP / RRIF / LIF'))),
    line('From non-registered', fromToday(inCol('Non-registered'))),
    line('From the TFSA', fromToday(inCol('TFSA'))),
    ...names.map((name, o) =>
      line(`${name}: taxable income`, (k) =>
        F(
          `${sheetRef(SHEETS.tax)}${ref(1 + o * TAX_PER.length + TAX_PER.indexOf('taxable income'), k + 1)}/${td}${ref(1, k + 1)}`,
          result.plan.rows[k]!.spouse[o]!.taxableIncomeNom / factors[k]!,
        ),
      ),
    ),
    line('Tax', fromToday(taxAt)),
    line('Savings left on December 31', (k) =>
      M(
        sum(Object.values(result.plan.rows[k]!.balancesEndNom)) /
          (factors[k]! * (1 + src.inflation)),
      ),
    ),
    [],
    [B('Why another tool may not match')],
    // One sentence a row: a long line would run off the page.
    ...DIFFER.flatMap((e): Cell[][] => {
      const t = entryText(e, names.length === 1);
      return t.what.split(/(?<=\.) /).map((x, k) => [k === 0 ? t.title : '', x]);
    }),
    [],
    [B('Where to look next')],
    ['Everything that was entered', `${SHEETS.inputs}, and the main ones on ${SHEETS.assumptions}`],
    [
      'One year from start to finish',
      `${SHEETS.today}, or ${SHEETS.years} for the dollars of that year`,
    ],
    ['Tax, credits and pension splitting', SHEETS.tax],
    ['Each account’s balance and withdrawals', SHEETS.accounts],
    ['A home, cottage or rental', SHEETS.assets],
    ['Renovations, inheritances and life insurance', SHEETS.events],
    ['Tax and probate at the end', SHEETS.estate],
    ['The rates and brackets used, with sources', SHEETS.rules],
    ['How the formulas and the steps in a year work', SHEETS.readMe],
  ];
  return { name: SHEETS.start, rows, widths: [54, 22, 22, 22, 22] };
}

function readMeSheet(): Sheet {
  const lines: Cell[][] = [
    [{ v: 'How this workbook works', s: STYLE.title }],
    [
      `The technical page: what each sheet holds and how a year is worked out. The plan and its results are on ${SHEETS.start}.`,
    ],
    [],
    [B('The sheets')],
    [
      `${SHEETS.assumptions}`,
      'The values the formulas use: inflation, the spending amounts and phases, the first death.',
    ],
    [
      `${SHEETS.years}`,
      'One row per year in future dollars (the dollars of that year). Money in, where it went, and what was not covered. "Check" is 0 in every year: total in + not covered = total out. "Spending need, worked out here" recomputes the need from the Assumptions sheet: during care, the usual spending × the share kept (the survivor share while one spouse is in care, nothing once nobody is at home), plus the care cost (Tax sheet).',
    ],
    [
      `${SHEETS.today}`,
      'The same rows divided by the inflation factor: today’s dollars, as every screen shows them. These are the Income by source chart and the breakdown table beside it, line for line.',
    ],
    [
      `${SHEETS.accounts}`,
      'One row per account per year: January 1 balance + contributions + deposits + return − draws = December 31 balance. The next year starts from that balance, plus any money moved on January 1: when a LIRA becomes a LIF with the 50% unlock, that half leaves the LIF and goes to the owner’s RRSP or RRIF. Owner and group are the account’s in that year: after a death the deceased’s accounts are the survivor’s, and a LIRA or LIF passes as an RRSP or RRIF; the id keeps the type and owner it was made with. No account pays dividends or interest: the whole return is growth that stays in the account (A29).',
    ],
    [
      `${SHEETS.bars}`,
      'The account bars under the income chart: each group’s January 1 balance and draws ÷ this year’s factor, and its December 31 balance ÷ next year’s factor, added up from the Accounts sheet.',
    ],
    [
      `${SHEETS.tax}`,
      'Each spouse’s taxable income and tax, and the tax in today’s dollars (the Tax by spouse chart).',
    ],
    [
      `${SHEETS.gis}`,
      'The Guaranteed Income Supplement and Ontario GAINS: one row per person per year their OAS is paid. Each is worked out again from last year’s income for GIS (total income less OAS, GIS, base CPP and EI contributions and the employment exemption), the case (single, both get OAS, or the spouse gets no OAS) and the rules, and the difference with the engine is 0. Neither is taxed.',
    ],
    [
      `${SHEETS.assets}`,
      'Each owned asset and its mortgage or loan, year by year, with both identities worked out again.',
    ],
    [
      `${SHEETS.estate}`,
      'The Estate chart: from the balances and property at the second death to the after-tax legacy.',
    ],
    [
      `${SHEETS.events}`,
      "Future plans, one row per year with any: money in, life insurance paid out, premiums, costs paid and drawn on HELOCs, the HELOCs' part for future plans, its January 1 interest and what the HELOC lent to pay it (a short year), and costs left out because savings and HELOC room could not pay them in full. On Year by year, premiums are part of the spending need, and the left-out costs and borrowed interest sit outside the totals.",
    ],
    [`${SHEETS.inputs}`, 'Every input of the plan, as the exported plan file holds it.'],
    [`${SHEETS.rules}`, 'Every tax and benefit rule the run used, with its source.'],
    [],
    [B('How the engine works out a year')],
    [
      '1',
      'The year starts: ages, a first death if there is one (the survivor takes over the accounts), each owned asset’s purchase, sale, mortgage, rent and costs for the year. A home rented out becomes a rental at its January 1 value: that gain is tax-free, and growth after it is taxed when it is sold.',
    ],
    [
      '2',
      'No account pays dividends or interest: the whole return is growth, added at the end of the year (A29). RRIF and LIF minimums and LIF maximums are set on the January 1 balances.',
    ],
    [
      '3',
      'Fixed income: CPP, OAS, GIS and GAINS (from last year’s income), a DB pension, survivor benefits, and a working spouse’s pay after the tax on that pay.',
    ],
    [
      '4',
      'Required draws: RRIF and LIF minimums, and with “Fill lower brackets first” the draws up to the chosen income level.',
    ],
    [
      '5',
      'The solve: the engine finds the extra draw W, taken in the strategy’s account order, so that the after-tax cash pays for the spending need, the asset costs, purchases, future plans’ costs and contributions. While everyone alive still works, savings pay only for purchases, future plans’ costs and the interest on what was borrowed for them; the rest comes from the year’s income (A28, EV6). Tax is worked out for both spouses at each try, with the best pension split.',
    ],
    [
      '6',
      'If the accounts that can be drawn run out first: a purchase or a future plan’s cost can draw a HELOC, and one that still can’t be paid in full is left out of the plan (EV6, PU1); and once someone has retired, living costs draw a HELOC, then a reverse mortgage, up to its limit (D1, D4). What is still missing is the shortfall (“not covered”). Money not needed first repays HELOCs, except what was borrowed to invest (D3, D21), and the rest is saved: to the TFSA while there is room, then to non-registered.',
    ],
    [
      '7',
      'Price returns are applied to what is left, then the contributions land. The December 31 balances are the next year’s January 1 balances.',
    ],
    [
      '',
      'Steps 3 to 5 use the tax and benefit rules (Rules sheet): brackets, credits, the OAS clawback, CPP and OAS start ages, RRIF and LIF factors. Those are not repeated as formulas here; every amount they produce is on the Year by year and Tax sheets, so the totals around them can be checked.',
    ],
    [],
    [B('Reading a shortfall')],
    [
      '',
      'A year is short for one of four reasons. The accounts that can be drawn are empty or capped (RRSP, non-registered and TFSA used up, and a LIF limited to its yearly maximum) and there is no room left to borrow. Everyone alive still works and the year’s income does not cover living costs, even with savings left. A purchase or a future plan’s cost can’t be paid in full and is left out. Or a HELOC lends the interest on what was borrowed for future plans; these last two are on the Future plans sheet. For the first two, compare the Year by year “Total out” with “Total in”, then look at the Accounts sheet for that year: the balances that are left show which accounts are locked or empty.',
    ],
  ];
  return { name: SHEETS.readMe, rows: lines, widths: [56, 110] };
}

/** Future plans (Stage EV): each year's events, as the engine ran them. */
function eventsSheet(src: AuditSource): Sheet {
  const ids = (xs: string[]) => xs.join(', ');
  const rows: Cell[][] = [
    [
      H('Year'),
      H('Money in (tax-free and taxable)'),
      H('Life insurance to the survivor'),
      H('Life insurance to a beneficiary (outside probate)'),
      H('Premiums'),
      H('Costs paid'),
      H('Drawn on HELOCs for costs'),
      H('HELOC event part at year end'),
      H('Interest on the January 1 event part'),
      H('Of it, lent by the HELOC (a short year)'),
      H('Left out, can’t be paid'),
      H('Happened'),
      H('Left out'),
      H('Doesn’t happen'),
    ],
  ];
  for (const r of src.result.plan.rows) {
    const e = r.events;
    const any =
      e.happenedIds.length + e.leftOutIds.length + e.leftOutAssetIds.length + e.noYearIds.length >
        0 ||
      e.premiumsNom > 0 ||
      e.helocEventEndNom > 0;
    if (!any) continue;
    rows.push([
      r.year,
      M(e.moneyInNom),
      M(e.payoutToSpouseNom),
      M(e.payoutToBeneficiaryNom),
      M(e.premiumsNom),
      M(e.costsPaidNom),
      M(e.helocDrawnNom),
      M(e.helocEventEndNom),
      M(e.eventInterestNom),
      M(e.interestBorrowedNom),
      M(e.unaffordableNom),
      ids(e.happenedIds),
      ids([...e.leftOutAssetIds, ...e.leftOutIds]),
      ids(e.noYearIds),
    ]);
  }
  if (rows.length === 1) rows.push(['No future plans in this plan.']);
  return { name: SHEETS.events, rows, widths: [7, ...Array(10).fill(14), 22, 22, 22] };
}

/** The workbook's sheets, in order. */
export function auditSheets(src: AuditSource): Sheet[] {
  const factors = src.result.plan.rows.map(
    (r) => (1 + src.inflation) ** (r.year - src.inputs.planStartYear),
  );
  const pensionIds = new Set(src.inputs.accounts.filter((a) => a.dcPension).map((a) => a.id));
  const sheets = [
    startHereSheet(src, factors),
    readMeSheet(),
    assumptionsSheet(src),
    yearsSheet(src, factors),
    todaySheet(src, factors),
    accountsSheet(src, pensionIds),
    barsSheet(src, factors, pensionIds),
    taxSheet(src, factors),
    gisSheet(src),
    assetsSheet(src),
    estateSheet(src),
    eventsSheet(src),
    inputsSheet(src),
    rulesSheet(src),
  ];
  // Wrap the long text on Read me.
  for (const row of sheets[1]!.rows) {
    if (typeof row[1] === 'string' && row[1].length > 80) row[1] = { v: row[1], s: STYLE.wrap };
  }
  return sheets;
}
