// The reference plan (design file 58): the engine must match every cell of
// expected-rows.csv, built by a separate session from the design alone. Money
// cells match within $1; every other cell (year, age, alive, splitShare)
// exactly, as written with 2 decimal places.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig, rebaseConfig } from '../../src/engine/config/load';
import { applyRuleOverrides } from '../../src/engine/config/overrides';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { runPath } from '../../src/engine/project/runPath';
import type { PlanInputs, YearRow } from '../../src/engine/types';
import { normalizeInputs } from '../../src/engine/units';

const DIR = join(import.meta.dirname, '..', 'fixtures', 'reference-plan');
const MONEY_TOLERANCE = 1;

const EXACT = new Set(['year', 'age', 'alive', 'splitShare', 'ownerShare0', 'ownerShare1']);

/** The order of an owned asset's columns (design: Assets data contracts, Reference file). */
const ASSET_FIELDS = [
  'startNom',
  'purchaseNom',
  'growthNom',
  'saleNom',
  'endNom',
  'rentNom',
  'costsNom',
  'otherExpensesNom',
  'replacementNom',
  'mortgageStartNom',
  'mortgageNewNom',
  'mortgagePaymentsNom',
  'mortgageInterestNom',
  'mortgagePayoffNom',
  'mortgageEndNom',
  'purchaseCashNom',
  'saleProceedsNom',
  'operatingIncomeNom',
  'gainNom',
  'ownerShare0',
  'ownerShare1',
];

/** Stage D's loan fields of an owned asset, after the Stage A ones (OwnedAssetYear's order). */
const LOAN_FIELDS = [
  'loanStartNom',
  'loanLimitNom',
  'loanInterestNom',
  'loanInterestPaidNom',
  'loanDrawnNom',
  'loanRepaidNom',
  'loanPayoffNom',
  'loanEndNom',
];

/** Stage EV's fields of an owned asset, after its loan fields (design: Future plans data contracts). */
const EVENT_ASSET_FIELDS = [
  'improvementNom',
  'inheritedNom',
  'eventCostNom',
  'eventInterestNom',
  'eventDrawnNom',
  'eventRepaidNom',
];

/** Stage EV's `YearRow.events` columns, after `loanExtraInterestNom` (the id lists are left out). */
const EVENT_FIELDS = [
  'events.moneyInNom',
  'events.taxableBySpouseNom.0',
  'events.taxableBySpouseNom.1',
  'events.premiumsNom',
  'events.payoutToSpouseNom',
  'events.payoutToBeneficiaryNom',
  'events.costsPaidNom',
  'events.helocDrawnNom',
  'events.helocEventEndNom',
  'events.eventInterestNom',
  'events.interestBorrowedNom',
  'events.unaffordableNom',
];

/** Stage PU's columns: what the purchases left out were short, and their ids (`leftOut`). */
const LEFT_OUT_FIELDS = ['events.unaffordableNom', 'events.leftOutAssetIds'];

/**
 * Options for a reference file. `loans`: the file has Stage D's property loan columns.
 * `gis`: it has Stage G's `gisNom`, `gainsNom` and `gisIncomeNom` after each `oasNom`.
 * `events`: it has Stage EV's asset and `events` columns (EV17); off, the header is unchanged.
 * `leftOut`: it has Stage PU's two columns at the end (PU7), and no other event figure.
 * `housing`: it has Stage HC's `housingRentNom` as its last column (HC9).
 */
export interface ReferenceOptions {
  loans?: boolean;
  gis?: boolean;
  events?: boolean;
  leftOut?: boolean;
  housing?: boolean;
}

/**
 * Flattens rows into the design's CSV columns (design: Data contracts, Reference file). With
 * `loans`, Stage D's columns follow their groups: `estate.propertyLoansNom` after the other
 * estate fields, each asset's loan fields after its Stage A fields, and the row's
 * `borrowedNom`, `loanRepaidNom` and `loanExtraInterestNom` at the end.
 */
// Stage G's GIS fields, after `oasNom`: only in the reference files of plans that get GIS
// (`gis`); for the others `differences` checks GIS and GAINS are 0.
const GIS_FIELDS = new Set(['gisNom', 'gainsNom', 'gisIncomeNom']);

export function flatten(
  rows: YearRow[],
  options: ReferenceOptions = {},
): { header: string[]; cells: (string | number)[][] } {
  const ids = [
    ...new Set(rows.flatMap((r) => [...Object.keys(r.accounts), ...Object.keys(r.balancesEndNom)])),
  ].sort();
  const header: string[] = ['year'];
  // Stage C's medical expenses are in no reference file; `differences` checks they are 0.
  const spouseFields = Object.keys(rows[0]!.spouse[0]).filter(
    (f) => f !== 'medicalExpensesNom' && (options.gis || !GIS_FIELDS.has(f)),
  );
  // E13's type, owner and January 1 move describe the account; they are in no reference file.
  const accountFields = Object.keys(Object.values(rows[0]!.accounts)[0]!).filter(
    (f) => f !== 'type' && f !== 'owner' && f !== 'movedInNom',
  );
  // Stage D's property loans are not in the reference files written before it;
  // a plan with no loan owes nothing, which `differences` checks below.
  const estateFields = Object.keys(rows[0]!.estate).filter((f) => f !== 'propertyLoansNom');
  if (options.loans) estateFields.push('propertyLoansNom');
  const assetFields = [
    ...ASSET_FIELDS,
    ...(options.loans ? LOAN_FIELDS : []),
    ...(options.events ? EVENT_ASSET_FIELDS : []),
  ];
  for (const i of [0, 1]) {
    for (const f of spouseFields) {
      if (f === 'withdrawals') ids.forEach((id) => header.push(`spouse.${i}.withdrawals.${id}`));
      else header.push(`spouse.${i}.${f}`);
    }
  }
  ids.forEach((id) => accountFields.forEach((f) => header.push(`accounts.${id}.${f}`)));
  ids.forEach((id) => header.push(`balancesEndNom.${id}`));
  header.push('cashYieldNom', 'spendNeedNom', 'afterTaxCashNom', 'surplusNom', 'shortfallNom');
  estateFields.forEach((f) => header.push(`estate.${f}`));
  const assetIds = [...new Set(rows.flatMap((r) => Object.keys(r.ownedAssets)))].sort();
  assetIds.forEach((id) => assetFields.forEach((f) => header.push(`ownedAssets.${id}.${f}`)));
  header.push('assetCashInNom', 'assetCashOutNom', 'purchaseShortfallNom');
  if (options.loans) header.push('borrowedNom', 'loanRepaidNom', 'loanExtraInterestNom');
  if (options.events) header.push(...EVENT_FIELDS);
  if (options.leftOut) header.push(...LEFT_OUT_FIELDS);
  if (options.housing) header.push('housingRentNom');

  const cells = rows.map((r) =>
    header.map((h) => {
      const parts = h.split('.');
      let v: unknown = r;
      for (const part of parts) v = (v as Record<string, unknown> | undefined)?.[part];
      if (typeof v === 'boolean') return String(v);
      if (h === 'events.leftOutAssetIds') return (v as string[]).join(' ');
      return typeof v === 'number' ? v : 0;
    }),
  );
  return { header, cells };
}

function readCsv(path: string): { header: string[]; rows: string[][] } {
  const lines = readFileSync(path, 'utf8').trim().split(/\r?\n/);
  return { header: lines[0]!.split(','), rows: lines.slice(1).map((l) => l.split(',')) };
}

function engineRows(dir: string): YearRow[] {
  const plan = JSON.parse(readFileSync(join(dir, 'inputs.json'), 'utf8')) as PlanInputs;
  const cfg = rebaseConfig(applyRuleOverrides(loadConfig(), {}), plan.planStartYear);
  const inputs = normalizeInputs(plan, cfg);
  const variant = {
    id: 'reference',
    strategyId: plan.withdrawal.strategyId,
    presetId: plan.investing.presetId,
  };
  return runPath(inputs, cfg, ontario, variant, 'full').rows;
}

/**
 * Every cell that differs: column, year, expected, engine. Without `loans`, the plan has no
 * property loan and every loan amount must be 0.
 */
export function differences(
  dir: string = DIR,
  options: ReferenceOptions = {},
): {
  column: string;
  year: string;
  expected: string;
  engine: string;
}[] {
  const expected = readCsv(join(dir, 'expected-rows.csv'));
  const rows = engineRows(dir);
  const { header, cells } = flatten(rows, options);
  const out: { column: string; year: string; expected: string; engine: string }[] = [];
  // These plans have no property loan (Stage D), so every loan amount is 0.
  for (const r of options.loans ? [] : rows) {
    const loanCells = [
      r.borrowedNom,
      r.loanRepaidNom,
      r.loanExtraInterestNom,
      r.estate.propertyLoansNom,
      ...Object.values(r.ownedAssets).flatMap((a) => [
        a.loanStartNom,
        a.loanDrawnNom,
        a.loanEndNom,
      ]),
    ];
    if (loanCells.some((v) => v !== 0)) {
      out.push({
        column: '(property loans)',
        year: String(r.year),
        expected: '0',
        engine: 'not 0',
      });
    }
  }
  // A plan whose reference file has no GIS columns gets none (Stage G).
  for (const r of options.gis ? [] : rows) {
    if (r.spouse.some((sp) => sp.gisNom !== 0 || sp.gainsNom !== 0)) {
      out.push({ column: '(GIS)', year: String(r.year), expected: '0', engine: 'not 0' });
    }
  }
  // A plan whose reference file has no Stage EV columns has no events, so every figure is 0.
  for (const r of options.events ? [] : rows) {
    const ev =
      (
        r as unknown as {
          events?: Record<string, number | number[] | string[] | Record<string, number>>;
        }
      ).events ?? {};
    // With `leftOut`, its own columns are compared cell by cell instead.
    const checked = Object.entries(ev).filter(
      ([k]) => !options.leftOut || !['unaffordableNom', 'leftOutNom'].includes(k),
    );
    const any = checked.some(([, v]) =>
      Array.isArray(v)
        ? v.some((x) => typeof x === 'number' && x !== 0)
        : typeof v === 'object'
          ? Object.keys(v).length > 0 // what was missing for each cost left out (PU1)
          : v !== 0,
    );
    if (any) out.push({ column: '(events)', year: String(r.year), expected: '0', engine: 'not 0' });
  }
  // A plan whose reference file has no housing rent column pays none (Stage HC).
  for (const r of options.housing ? [] : rows) {
    if (r.housingRentNom !== 0) {
      out.push({
        column: '(housing rent)',
        year: String(r.year),
        expected: '0',
        engine: 'not 0',
      });
    }
  }
  // No reference plan has long-term care (Stage C), so its amounts are 0.
  for (const r of rows) {
    if (r.careNom !== 0 || r.spouse.some((sp) => sp.medicalExpensesNom !== 0)) {
      out.push({ column: '(care)', year: String(r.year), expected: '0', engine: 'not 0' });
    }
  }
  if (header.join(',') !== expected.header.join(',')) {
    out.push({
      column: '(header)',
      year: '',
      expected: expected.header.join(','),
      engine: header.join(','),
    });
    return out;
  }
  expected.rows.forEach((row, r) => {
    row.forEach((want, c) => {
      const got = cells[r]?.[c];
      const column = header[c]!;
      const field = column.split('.').at(-1)!;
      const engine = typeof got === 'number' ? got.toFixed(2) : String(got);
      const same =
        field === 'leftOutAssetIds' || EXACT.has(field)
          ? engine === want || (typeof got === 'number' && Number(want) === Number(engine))
          : typeof got === 'number' && Math.abs(got - Number(want)) <= MONEY_TOLERANCE;
      if (!same) out.push({ column, year: row[0]!, expected: want, engine });
    });
  });
  if (cells.length !== expected.rows.length) {
    out.push({
      column: '(rows)',
      year: '',
      expected: String(expected.rows.length),
      engine: String(cells.length),
    });
  }
  return out;
}

describe('reference plan', () => {
  it('matches every cell of expected-rows.csv (money within $1)', () => {
    const diffs = differences(DIR, { gis: true });
    expect(diffs.slice(0, 20)).toEqual([]);
  });
});
