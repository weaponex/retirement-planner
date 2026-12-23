// The workbook's Inputs sheet (A17): plain names, no internal ones, nothing missing.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from '../../src/engine/config/load';
import type { PlanInputs } from '../../src/engine/types';
import { readyToRun } from '../../src/state/readiness';
import { samplePlan } from '../../src/state/samplePlan';
import { kindOf } from '../../src/state/differenceKinds';
import type { PlanDraft } from '../../src/state/draft';
import { formatDifference } from '../../src/ui/results/differenceFormat';
import { inputsSheet } from '../../src/ui/export/inputsSheet';
import type { Cell } from '../../src/ui/export/xlsx';

const FIXTURES = join(import.meta.dirname, '..', 'fixtures');
const read = (dir: string) =>
  JSON.parse(readFileSync(join(FIXTURES, dir, 'inputs.json'), 'utf8')) as PlanInputs;
const plans = readdirSync(FIXTURES)
  .filter((d) => existsSync(join(FIXTURES, d, 'inputs.json')))
  .map((d) => [d, read(d)] as const);

const raw = (c: Cell | undefined) => (c && typeof c === 'object' ? c.v : c);
const rowsOf = (p: PlanInputs) => inputsSheet('Inputs', p).rows;
/** The value in the row for a place in the plan file. */
const at = (p: PlanInputs, path: string) => {
  const row = rowsOf(p).find((r) => r[3] === path);
  return row && { label: row[0], value: raw(row[1]), unit: row[2] };
};

describe('the Inputs sheet', () => {
  const ready = readyToRun(samplePlan(loadConfig(), new Date(2026, 5, 1)), loadConfig());
  if (!ready.ready) throw new Error('the sample should be complete');

  it.each([['the sample plan', ready.inputs] as const, ...plans])(
    'uses plain names and values for %s',
    (_, plan) => {
      const lines = rowsOf(plan).filter((r) => r.length === 4 && raw(r[3]) !== 'In the plan file');
      expect(lines.length).toBeGreaterThan(20);
      for (const [label, value] of lines) {
        // No camelCase, snake_case, dotted paths or item ids.
        for (const text of [String(label), String(raw(value))])
          expect(text).not.toMatch(/[a-z][A-Z]|[a-z]_[a-z]|[a-z]\.[a-z]|\b[a-z]+-\d|undefined|NaN/);
      }
      const labels = lines.map((r) => r[0]);
      expect(labels.length).toBe(new Set(labels).size);
    },
  );

  it('lists every dollar amount above zero that the plan uses', () => {
    for (const [, plan] of plans) {
      const shown = new Set(rowsOf(plan).map((r) => r[3]));
      const walk = (v: unknown, path: string): void => {
        if (Array.isArray(v))
          v.forEach((x: { id?: string }, i) => walk(x, `${path}.${x?.id ?? i}`));
        else if (v && typeof v === 'object')
          for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
        else if (typeof v === 'number' && v > 0 && kindOf(path) === 'money') {
          const unused =
            plan.spending.mode === 'one_total'
              ? /^spending\.(categories|groups)/
              : /^spending\.monthlyTotal/;
          if (!unused.test(path)) expect(shown.has(path), path).toBe(true);
        }
      };
      walk(plan, '');
    }
  });

  it('gives amounts a unit and shares as percents', () => {
    const p = read('reference-plan-borrowing');
    expect(at(p, 'ownedAssets.home-1.borrowing.limitPct')).toMatchObject({ value: 0.5 });
    expect(at(p, 'estate.survivorPct')!.value).toBeCloseTo(p.estate.survivorPct / 100, 9);
    const events = read('reference-plan-events');
    const policy = events.futureEvents!.find((e) => e.kind === 'life_insurance')!;
    expect(at(events, `futureEvents.${policy.id}.premiumYear`)).toMatchObject({
      unit: '$ a year',
    });
  });

  it('writes a timing at an age with its year', () => {
    const p = read('reference-plan-home');
    expect(at(p, 'ownedAssets.home-2.sale')!.value).toBe('when Quinn is 83, 2047');
  });
});

describe('"What differs" values the sheet shares', () => {
  const draft = read('reference-plan-events') as unknown as PlanDraft;
  const show = (path: string, v: unknown) => formatDifference(kindOf(path)!, path, v, draft);

  it('shows a borrowing limit, a return and a premium at their real size', () => {
    expect(show('ownedAssets.home-1.borrowing.limitPct', 0.5)).toBe('50.00%');
    expect(show('investing.returnOverride', { us_equity: 0.066 })).toBe('U.S. stocks 6.60%');
    expect(show('futureEvents.ev-1.premiumYear', 1200)).toBe('$1,200');
  });

  it('names people and properties, not their ids', () => {
    expect(show('futureEvents.ev-1.recipient', 1)).toBe('Jordan');
    expect(show('futureEvents.ev-1.insured', 'joint_first')).toBe('Both, first death');
    const home = draft.ownedAssets[0]!;
    expect(show('futureEvents.ev-1.assetId', home.id)).toBe(home.name);
  });
});
