// Entry point: reads ../inputs.json and config/<CURRENT_YEAR>/*.json, runs the independent
// calculator and writes ../expected-rows.csv with the borrowing file's columns and the Stage EV
// columns (csv.mjs, `events: true`) [E17].
// Run from anywhere: node tests/fixtures/reference-plan-events/calculator/run.mjs [--summary]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, rebaseConfig } from './config.mjs';
import { runPlan } from './plan.mjs';
import { toCsv } from './csv.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, '..');
const root = join(here, '..', '..', '..', '..');

const inputs = JSON.parse(readFileSync(join(fixtureDir, 'inputs.json'), 'utf8'));
if (inputs.ruleOverrides && Object.keys(inputs.ruleOverrides).length > 0)
  throw new Error('this calculator does not apply rule overrides');
const cfg = rebaseConfig(loadConfig(root), inputs.planStartYear);
const rows = runPlan(inputs, cfg);
const { header, text } = toCsv(rows, { events: true });
writeFileSync(join(fixtureDir, 'expected-rows.csv'), text);

// Goal 1's short years (isShortYear: shortfallNom, events.interestBorrowedNom or
// events.unaffordableNom above COVERED_TOLERANCE). The tolerance's value is in
// src/engine/constants.ts, which this session may not open; every short year here is far
// above any cent-level tolerance, so $1 is used for this printout only [E18].
const SHORT = 1;
const short = rows.filter(
  (r) =>
    r.shortfallNom > SHORT ||
    r.events.interestBorrowedNom > SHORT ||
    r.events.unaffordableNom > SHORT,
);

if (process.argv.includes('--summary')) {
  const k = (x) => (x / 1000).toFixed(1);
  for (const r of rows) {
    const s = r.spouse;
    const e = r.events;
    const tot = Object.values(r.balancesEndNom).reduce((a, b) => a + b, 0);
    console.log(
      r.year,
      s
        .map(
          (x) =>
            `${x.alive ? 'A' : '-'}${x.age} cpp ${k(x.cppNom)} oas ${k(x.oasNom)} gis ${k(x.gisNom)} ti ${k(x.taxableIncomeNom)} tax ${k(x.taxNom)} sp ${x.splitShare.toFixed(2)}`,
        )
        .join(' | '),
      `| need ${k(r.spendNeedNom)} in ${k(r.assetCashInNom)} out ${k(r.assetCashOutNom)} cash ${k(r.afterTaxCashNom)} sur ${k(r.surplusNom)} short ${k(r.shortfallNom)} W ${k(r._diag.W)} accts ${k(tot)}`,
    );
    console.log(
      '      loans',
      Object.entries(r.ownedAssets)
        .filter(([, a]) => a.loanStartNom || a.loanLimitNom || a.loanEndNom)
        .map(
          ([id, a]) =>
            `${id} start ${k(a.loanStartNom)} lim ${k(a.loanLimitNom)} int ${k(a.loanInterestNom)} drawn ${k(a.loanDrawnNom)} rep ${k(a.loanRepaidNom)} end ${k(a.loanEndNom)} | evInt ${k(a.eventInterestNom)} evDrawn ${k(a.eventDrawnNom)} evRep ${k(a.eventRepaidNom)} evEnd ${k(a._eventEndNom)} ded ${JSON.stringify(Object.fromEntries(Object.entries(a._deductibleEnd).map(([x, v]) => [x, +k(v)])))}`,
        )
        .join(' | '),
      `| borrowed ${k(r.borrowedNom)} repaid ${k(r.loanRepaidNom)} extra ${k(r.loanExtraInterestNom)}`,
    );
    console.log(
      '      events',
      `in ${k(e.moneyInNom)} tax ${e.taxableBySpouseNom.map(k).join('/')} prem ${k(e.premiumsNom)} paySp ${k(e.payoutToSpouseNom)} payBen ${k(e.payoutToBeneficiaryNom)} costs ${k(e.costsPaidNom)} helocDrawn ${k(e.helocDrawnNom)} evEnd ${k(e.helocEventEndNom)} evInt ${k(e.eventInterestNom)} intBorr ${k(e.interestBorrowedNom)} unaff ${k(e.unaffordableNom)}`,
      `happened [${e.happenedIds}] leftOut [${e.leftOutIds}] noYear [${e.noYearIds}] ded ${r._diag.deduction.map(k).join('/')}`,
      r._diag.events.join(' '),
    );
  }
  console.log(rows[rows.length - 1].estate);
  console.log(
    'Goal 1 short years:',
    short
      .map(
        (r) =>
          `${r.year} (short ${r.shortfallNom.toFixed(2)}, interest borrowed ${r.events.interestBorrowedNom.toFixed(2)}, left out ${r.events.unaffordableNom.toFixed(2)})`,
      )
      .join('; ') || 'none',
  );
}
console.log(`wrote ${rows.length} rows, ${header.length} columns`);
