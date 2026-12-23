// The reference file's columns (design: Data contracts, "Reference file"; Assets (Stage A) data
// contracts, "Reference file"; the Stage D columns [D11]; and "The fifth reference file's
// columns" in the Future plans (Stage EV) data contracts): the borrowing file's columns
// (`loans: true`, `gis: true`), then, with `events`, each owned asset's six Stage EV fields after
// its loan fields and the row's `events.*` figures after `loanExtraInterestNom` [E17].
import { OWNED_ASSET_FIELDS, EVENT_ASSET_FIELDS } from './assets.mjs';

// Stage G: gisNom, gainsNom and gisIncomeNom after oasNom.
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
export const EVENT_ROW_FIELDS = [
  'moneyInNom',
  'taxableBySpouseNom.0',
  'taxableBySpouseNom.1',
  'premiumsNom',
  'payoutToSpouseNom',
  'payoutToBeneficiaryNom',
  'costsPaidNom',
  'helocDrawnNom',
  'helocEventEndNom',
  'eventInterestNom',
  'interestBorrowedNom',
  'unaffordableNom',
];

// Numbers: plain decimals with 2 places; -0.00 is written 0.00 [N01].
const num = (x) => {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`bad number ${x}`);
  const s = x.toFixed(2);
  return s === '-0.00' ? '0.00' : s;
};
const cell = (x) => (typeof x === 'boolean' ? String(x) : num(x ?? 0));
const pick = (obj, path) => path.split('.').reduce((v, p) => v?.[p], obj);

export function toCsv(rows, { events = false } = {}) {
  const ids = [...new Set(rows.flatMap((r) => Object.keys(r.accounts)))].sort();
  const assetIds = [...new Set(rows.flatMap((r) => Object.keys(r.ownedAssets)))].sort();
  const assetFields = events ? [...OWNED_ASSET_FIELDS, ...EVENT_ASSET_FIELDS] : OWNED_ASSET_FIELDS;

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
  for (const id of assetIds) for (const f of assetFields) header.push(`ownedAssets.${id}.${f}`);
  header.push('assetCashInNom', 'assetCashOutNom', 'purchaseShortfallNom', ...ROW_LOAN_FIELDS);
  if (events) for (const f of EVENT_ROW_FIELDS) header.push(`events.${f}`);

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
    for (const f of [
      'cashYieldNom',
      'spendNeedNom',
      'afterTaxCashNom',
      'surplusNom',
      'shortfallNom',
    ])
      out.push(cell(r[f]));
    for (const f of ESTATE_FIELDS) out.push(cell(r.estate[f]));
    for (const id of assetIds)
      for (const f of assetFields) out.push(cell(r.ownedAssets[id]?.[f] ?? 0));
    out.push(cell(r.assetCashInNom), cell(r.assetCashOutNom), cell(r.purchaseShortfallNom));
    for (const f of ROW_LOAN_FIELDS) out.push(cell(r[f]));
    if (events) for (const f of EVENT_ROW_FIELDS) out.push(cell(pick(r.events, f)));
    if (out.length !== header.length) throw new Error('column count');
    lines.push(out.join(','));
  }
  return { header, text: lines.join('\n') + '\n' };
}
