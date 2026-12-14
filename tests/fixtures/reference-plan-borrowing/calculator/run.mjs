// Entry point: reads ../inputs.json and config/<CURRENT_YEAR>/*.json, runs the independent
// calculator and writes ../expected-rows.csv (design: Data contracts, "Reference file", and
// Assets (Stage A) data contracts, "Reference file"), with the Stage D columns: the estate's
// propertyLoansNom after its other fields, each asset's loan fields after its Stage A fields
// (in OwnedAssetYear's order), and the row's borrowedNom, loanRepaidNom and
// loanExtraInterestNom at the end [D11].
// Run from anywhere: node tests/fixtures/reference-plan-borrowing/calculator/run.mjs [--summary]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, rebaseConfig } from './config.mjs';
import { runPlan } from './plan.mjs';
import { OWNED_ASSET_FIELDS } from './assets.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, '..');
const root = join(here, '..', '..', '..', '..');

const inputs = JSON.parse(readFileSync(join(fixtureDir, 'inputs.json'), 'utf8'));
if (inputs.ruleOverrides && Object.keys(inputs.ruleOverrides).length > 0)
  throw new Error('this calculator does not apply rule overrides');
const cfg = rebaseConfig(loadConfig(root), inputs.planStartYear);
const rows = runPlan(inputs, cfg);

// Stage G: gisNom, gainsNom and gisIncomeNom after oasNom (this plan gets GIS).
const SPOUSE_FIELDS = [
  'age',
  'alive',
  'cppNom',
  'oasNom',
  'gisNom',
  'gainsNom',
  'gisIncomeNom',
  'dbNom',
  'payNom',
];
const SPOUSE_FIELDS_AFTER = [
  'forcedDrawsNom',
  'realizedGainsNom',
  'taxableIncomeNom',
  'taxNom',
  'clawbackNom',
  'splitShare',
];
const ACCOUNT_FIELDS = [
  'startNom',
  'contributionsNom',
  'depositsNom',
  'reinvestedYieldNom',
  'withholdingNom',
  'priceReturnNom',
  'drawsNom',
  'endNom',
];
const ESTATE_FIELDS = [
  'deemedRegisteredNom',
  'deemedGainsNom',
  'finalReturnTaxNom',
  'propertyNom',
  'mortgagesNom',
  'purchaseDebtNom',
  'probateNom',
  'afterTaxLegacyNom',
  'propertyLoansNom',
];
const ROW_LOAN_FIELDS = ['borrowedNom', 'loanRepaidNom', 'loanExtraInterestNom'];

const ids = [...new Set(rows.flatMap((r) => Object.keys(r.accounts)))].sort();
const assetIds = [...new Set(rows.flatMap((r) => Object.keys(r.ownedAssets)))].sort();

const header = ['year'];
for (const s of [0, 1]) {
  for (const f of SPOUSE_FIELDS) header.push(`spouse.${s}.${f}`);
  for (const id of ids) header.push(`spouse.${s}.withdrawals.${id}`);
  for (const f of SPOUSE_FIELDS_AFTER) header.push(`spouse.${s}.${f}`);
}
for (const id of ids) for (const f of ACCOUNT_FIELDS) header.push(`accounts.${id}.${f}`);
for (const id of ids) header.push(`balancesEndNom.${id}`);
header.push('cashYieldNom', 'spendNeedNom', 'afterTaxCashNom', 'surplusNom', 'shortfallNom');
for (const f of ESTATE_FIELDS) header.push(`estate.${f}`);
for (const id of assetIds)
  for (const f of OWNED_ASSET_FIELDS) header.push(`ownedAssets.${id}.${f}`);
header.push('assetCashInNom', 'assetCashOutNom', 'purchaseShortfallNom', ...ROW_LOAN_FIELDS);

// Numbers: plain decimals with 2 places; -0.00 is written 0.00 [N01].
const num = (x) => {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`bad number ${x}`);
  const s = x.toFixed(2);
  return s === '-0.00' ? '0.00' : s;
};
const cell = (x) => (typeof x === 'boolean' ? String(x) : num(x ?? 0));

const lines = [header.join(',')];
for (const r of rows) {
  const out = [cell(r.year)];
  for (const s of [0, 1]) {
    const sp = r.spouse[s];
    for (const f of SPOUSE_FIELDS) out.push(cell(sp[f]));
    for (const id of ids) out.push(cell(sp.withdrawals[id] ?? 0));
    for (const f of SPOUSE_FIELDS_AFTER) out.push(cell(sp[f]));
  }
  for (const id of ids) for (const f of ACCOUNT_FIELDS) out.push(cell(r.accounts[id]?.[f] ?? 0));
  for (const id of ids) out.push(cell(r.balancesEndNom[id] ?? 0));
  for (const f of ['cashYieldNom', 'spendNeedNom', 'afterTaxCashNom', 'surplusNom', 'shortfallNom'])
    out.push(cell(r[f]));
  for (const f of ESTATE_FIELDS) out.push(cell(r.estate[f]));
  for (const id of assetIds)
    for (const f of OWNED_ASSET_FIELDS) out.push(cell(r.ownedAssets[id]?.[f] ?? 0));
  out.push(cell(r.assetCashInNom), cell(r.assetCashOutNom), cell(r.purchaseShortfallNom));
  for (const f of ROW_LOAN_FIELDS) out.push(cell(r[f]));
  if (out.length !== header.length) throw new Error('column count');
  lines.push(out.join(','));
}
writeFileSync(join(fixtureDir, 'expected-rows.csv'), lines.join('\n') + '\n');

if (process.argv.includes('--summary')) {
  const k = (x) => (x / 1000).toFixed(1);
  for (const r of rows) {
    const s = r.spouse;
    const tot = Object.values(r.balancesEndNom).reduce((a, b) => a + b, 0);
    console.log(
      r.year,
      s
        .map(
          (x) =>
            `${x.alive ? 'A' : '-'}${x.age} pay ${k(x.payNom)} tax ${k(x.taxNom)} ti ${k(x.taxableIncomeNom)} rg ${k(x.realizedGainsNom)} sp ${x.splitShare.toFixed(2)}`,
        )
        .join(' | '),
      `| need ${k(r.spendNeedNom)} in ${k(r.assetCashInNom)} out ${k(r.assetCashOutNom)} cash ${k(r.afterTaxCashNom)} sur ${k(r.surplusNom)} short ${k(r.shortfallNom)} pshort ${k(r.purchaseShortfallNom)} W ${k(r._diag.W)} accts ${k(tot)}`,
      `op ${Object.values(r.ownedAssets)
        .map((a) => k(a.operatingIncomeNom))
        .join('/')}`,
      `ncl ${r._diag.losses.map(k).join('/')} cl ${r._diag.carried.map(k).join('/')}`,
      r._diag.events.join(' '),
    );
    console.log(
      '      loans',
      Object.entries(r.ownedAssets)
        .filter(([, a]) => a.loanStartNom || a.loanLimitNom || a.loanEndNom)
        .map(
          ([id, a]) =>
            `${id} start ${k(a.loanStartNom)} lim ${k(a.loanLimitNom)} int ${k(a.loanInterestNom)} drawn ${k(a.loanDrawnNom)} rep ${k(a.loanRepaidNom)} payoff ${k(a.loanPayoffNom)} end ${k(a.loanEndNom)}`,
        )
        .join(' | '),
      `| borrowed ${k(r.borrowedNom)} repaid ${k(r.loanRepaidNom)} extra ${k(r.loanExtraInterestNom)}`,
    );
  }
  console.log(rows[rows.length - 1].estate);
}
console.log(`wrote ${rows.length} rows, ${header.length} columns`);
