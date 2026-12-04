// Checks tax.mjs against tests/fixtures/tax-cases.json and tests/fixtures/tax-cases-assets.json
// (each figure within $1). A case with net income below 0 is taxed as plan.mjs does: net income
// set to 0 and the excess kept as a non-capital loss [A12]; `lossDeductionNom` is deducted after
// net income (line 25200).
// Run: node tests/fixtures/reference-plan-single/calculator/check-tax.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, rebaseConfig, makeCtx } from './config.mjs';
import { personalTax, incomeTotals, addIncome, ZERO_INCOME } from './tax.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const cfg = loadConfig(root);
const year = Number(readFileSync(join(root, 'config', 'CURRENT_YEAR'), 'utf8').trim());
const ctx = makeCtx(rebaseConfig(cfg, year), 0);
const read = (f) => JSON.parse(readFileSync(join(root, 'tests', 'fixtures', f), 'utf8'));
const cases = [...read('tax-cases.json'), ...read('tax-cases-assets.json')];

let failed = 0;
for (const c of cases) {
  const { lossDeductionNom = 0, ...rest } = c.income;
  let inc = addIncome(ZERO_INCOME, rest);
  let newLoss = 0;
  const t = incomeTotals(inc, ctx);
  if (t.net < 0) {
    newLoss = -t.net;
    inc = addIncome(inc, { otherOrdinary: newLoss });
  }
  const r = personalTax(inc, c.age, ctx, { lossDeduction: lossDeductionNom });
  const diffs = [
    ['federalTax', r.federal, c.federalTax],
    ['ontarioTax', r.provincial, c.ontarioTax],
    ['clawback', r.clawback, c.clawback],
  ];
  if (c.newNonCapitalLoss !== undefined)
    diffs.push(['newNonCapitalLoss', newLoss, c.newNonCapitalLoss]);
  const bad = diffs.filter(([, got, want]) => Math.abs(got - want) > 1);
  if (bad.length) failed++;
  const cells = diffs.map(([n, got, want]) => `${n} ${got.toFixed(2)} (want ${want})`).join(', ');
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${c.id}: ${cells}`);
}
console.log(`${cases.length - failed}/${cases.length} cases within $1`);
process.exit(failed ? 1 : 0);
