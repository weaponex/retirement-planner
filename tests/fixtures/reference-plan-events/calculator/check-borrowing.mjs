// Self-check: runs the borrowing reference plan's inputs (a plan with no future events) through
// this calculator and confirms that every one of the borrowing file's columns comes out
// byte-identical to tests/fixtures/reference-plan-borrowing/expected-rows.csv, and that every
// Stage EV column (`events: true`) is 0. Reads that file; changes nothing.
// Run: node tests/fixtures/reference-plan-events/calculator/check-borrowing.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, rebaseConfig } from './config.mjs';
import { runPlan } from './plan.mjs';
import { toCsv } from './csv.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..', '..');
const dir = join(root, 'tests', 'fixtures', 'reference-plan-borrowing');
const inputs = JSON.parse(readFileSync(join(dir, 'inputs.json'), 'utf8'));
const rows = runPlan(inputs, rebaseConfig(loadConfig(root), inputs.planStartYear));

const want = readFileSync(join(dir, 'expected-rows.csv'), 'utf8');
const plain = toCsv(rows, { events: false }).text;
const sameFile = plain === want;

const wantLines = want
  .trim()
  .split('\n')
  .map((l) => l.split(','));
const got = toCsv(rows, { events: true });
const gotLines = got.text
  .trim()
  .split('\n')
  .map((l) => l.split(','));
const gotHeader = gotLines[0];
let differing = 0;
let newNonZero = 0;
let newCells = 0;
const wantIndex = new Map(wantLines[0].map((h, i) => [h, i]));
for (let r = 1; r < gotLines.length; r++) {
  gotHeader.forEach((h, c) => {
    if (wantIndex.has(h)) {
      if (wantLines[r][wantIndex.get(h)] !== gotLines[r][c]) differing++;
    } else {
      newCells++;
      if (Number(gotLines[r][c]) !== 0) newNonZero++;
    }
  });
}
const newColumns = gotHeader.filter((h) => !wantIndex.has(h)).length;
console.log(
  `borrowing inputs: ${rows.length} rows; file without the Stage EV columns byte-identical: ${sameFile}; ` +
    `${wantLines[0].length} old columns, ${differing} differing cells; ` +
    `${newColumns} new columns, ${newNonZero} of ${newCells} new cells not 0`,
);
const evNonZero = rows.filter((r) =>
  Object.entries(r.events).some(([, v]) =>
    Array.isArray(v)
      ? v.some((x) => x !== 0 && typeof x === 'number') || (v.length && typeof v[0] === 'string')
      : v !== 0,
  ),
).length;
console.log(`rows with any non-zero events figure or id: ${evNonZero}`);
process.exit(sameFile && differing === 0 && newNonZero === 0 && evNonZero === 0 ? 0 : 1);
