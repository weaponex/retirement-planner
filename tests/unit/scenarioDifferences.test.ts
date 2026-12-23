// "What differs" between saved scenarios (design: Saved scenarios, part 6; SC8).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { kindOf } from '../../src/state/differenceKinds';
import { setAt, type PlanDraft } from '../../src/state/draft';
import { hasLabel } from '../../src/state/labels';
import { samplePlan } from '../../src/state/samplePlan';
import { leaves, scenarioDifferences } from '../../src/state/scenarioDifferences';
import {
  isSharedPath,
  NOT_COMPARED,
  type PlanFile,
  type ScenarioEntry,
} from '../../src/state/scenarios';
import { CHOICE_NAMES, formatDifference } from '../../src/ui/results/differenceFormat';
import { completePlan, TODAY } from './helpers/draftPlan';

const cfg = loadConfig();
const FROZEN = join(import.meta.dirname, '..', 'fixtures', 'saved-plans');
const v2 = JSON.parse(readFileSync(join(FROZEN, 'v2.json'), 'utf8')) as PlanFile;

const two = (a: PlanDraft, b: PlanDraft): ScenarioEntry[] => [
  { id: 's1', name: 'Keep', inputs: a },
  { id: 's2', name: 'Sell', inputs: b },
];

describe('scenarioDifferences', () => {
  it('is empty with one scenario, or when nothing differs', () => {
    expect(scenarioDifferences([two(completePlan(), completePlan())[0]!])).toEqual([]);
    expect(scenarioDifferences(two(completePlan(), completePlan()))).toEqual([]);
  });

  it('lists a sold-versus-kept cottage and a changed retirement age', () => {
    const [keep, sell, later] = v2.scenarios;
    const sold = scenarioDifferences([keep!, sell!]);
    const cottage = sold.find((d) => d.path === 'ownedAssets.cottage-1')!;
    expect(cottage).toMatchObject({
      kind: 'presence',
      tab: 'future',
      values: { s1: true, s2: false },
    });
    expect(cottage.label).toBe('Cottage');
    const age = scenarioDifferences([keep!, later!]).find(
      (d) => d.path === 'spouses.0.retirementYear',
    )!;
    expect(age).toMatchObject({
      kind: 'year-as-age',
      tab: 'household',
      label: 'Retirement age, Alex',
    });
    expect(formatDifference(age.kind, age.path, age.values.s3, later!.inputs)).toBe(
      String(later!.inputs.spouses[0]!.retirementYear! - later!.inputs.spouses[0]!.birthYear!),
    );
  });

  it('matches accounts by id and labels an item not in the open scenario from one that has it', () => {
    const a = completePlan();
    const b = { ...a, accounts: [...a.accounts, { ...a.accounts[0]!, id: 'rrsp-0-9' }] };
    const d = scenarioDifferences(two(a, b), 's1');
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({
      path: 'accounts.rrsp-0-9',
      kind: 'presence',
      values: { s1: false, s2: true },
    });
    expect(d[0]!.label).toBe("Alex's RRSP 9");
  });

  it('compares category amounts only in "by category" mode, and the total only in "one total"', () => {
    const a = setAt(
      setAt(completePlan(), 'spending.mode', 'one_total'),
      'spending.monthlyTotalToday',
      5000,
    );
    const b = setAt(
      setAt(a, 'spending.monthlyTotalToday', 6000),
      'spending.categories.travel_gear.monthlyToday',
      999,
    );
    const paths = scenarioDifferences(two(a, b)).map((d) => d.path);
    expect(paths).toEqual(['spending.monthlyTotalToday']);
    const c = setAt(completePlan(), 'spending.mode', 'by_category');
    const e = setAt(
      setAt(c, 'spending.categories.travel_gear.monthlyToday', 999),
      'spending.monthlyTotalToday',
      1,
    );
    expect(scenarioDifferences(two(c, e)).map((d) => d.path)).toEqual([
      'spending.categories.travel_gear.monthlyToday',
    ]);
  });

  it('skips shared fields and mixFromAccount, and compares each account’s stored mix', () => {
    const a = completePlan();
    const id = a.accounts[0]!.id;
    let b = setAt(a, 'spouses.0.name', 'Other');
    b = setAt(b, 'investing.mixFromAccount', id);
    b = setAt(b, `accounts.${id}.mix`, { cad_equity: 50, us_equity: 0, intl_equity: 0, bonds: 50 });
    const d = scenarioDifferences(two(a, b));
    expect(d.map((x) => x.path)).toEqual([`accounts.${id}.mix`]);
    expect(d[0]!.kind).toBe('list');
  });
});

describe('every field the differences list can show has a label and a kind (SC8)', () => {
  // The frozen plans and the sample fill every optional field a plan can have.
  const drafts: PlanDraft[] = [
    ...v2.scenarios.map((s) => s.inputs),
    JSON.parse(readFileSync(join(FROZEN, 'v1-single.json'), 'utf8')).inputs as PlanDraft,
    samplePlan(cfg, TODAY),
  ];

  it('is shared, not compared, an id, or labelled with a kind', () => {
    const bad: string[] = [];
    for (const d of drafts) {
      for (const path of leaves(d).keys()) {
        const last = path.split('.').at(-1)!;
        if (path === 'schemaVersion' || isSharedPath(path) || last === 'id') continue;
        if (NOT_COMPARED.some((n) => path === n || path.startsWith(`${n}.`))) continue;
        if (/^accounts\.[^.]+\.(type|owner)$/.test(path) || /^ownedAssets\.[^.]+\.kind$/.test(path))
          continue;
        if (!hasLabel(path, d)) bad.push(`${path}: no label`);
        if (!kindOf(path) && !/\.(name)$/.test(path) && typeof leaves(d).get(path) !== 'string') {
          bad.push(`${path}: no kind`);
        }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('names every choice value the plans hold', () => {
    for (const [field, names] of Object.entries(CHOICE_NAMES)) {
      for (const [value, name] of Object.entries(names)) {
        expect(name, `${field}.${value}`).toBeTruthy();
      }
    }
    const d = drafts[0]!;
    for (const path of ['withdrawal.strategyId', 'investing.shapeId', 'investing.feeLevel']) {
      const text = formatDifference('choice', path, leaves(d).get(path), d);
      expect(text, path).not.toBe(String(leaves(d).get(path)));
    }
  });
});
