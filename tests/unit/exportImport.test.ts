import { describe, expect, it } from 'vitest';
import { exportPlan, importPlan } from '../../src/state/persistence/exportImport';
import { planSchema } from '../../src/state/persistence/planSchema';
import { couplePlan, homeAsset, onePersonPlan } from './helpers/couplePlan';
import { completePlan } from './helpers/draftPlan';

describe('exportPlan (AR2-X1)', () => {
  it('wraps the plan in the versioned envelope with the disclaimer', () => {
    const plan = completePlan();
    const file = exportPlan(plan, {
      appVersion: '1.2.3',
      disclaimer: 'Not advice.',
      now: new Date('2026-11-25T12:00:00Z'),
    });
    expect(file.name).toBe('retirement-plan-2026-11-25.json');
    const parsed = JSON.parse(file.text);
    expect(parsed).toEqual({
      schemaVersion: 1,
      inputs: plan,
      meta: {
        exportedAt: '2026-11-25T12:00:00.000Z',
        appVersion: '1.2.3',
        disclaimer: 'Not advice.',
      },
    });
  });
});

describe('importPlan (AR2-X2)', () => {
  const file = (inputs: unknown, schemaVersion = 1) => JSON.stringify({ schemaVersion, inputs });

  it('reads back an exported plan, unfinished or not', () => {
    const plan = completePlan();
    const text = exportPlan(plan, { appVersion: 'x', disclaimer: 'd', now: new Date() }).text;
    expect(importPlan(text, 'a.json')).toEqual({ ok: true, inputs: plan });
    const unfinished = {
      ...plan,
      spouses: [{ ...plan.spouses[0], birthYear: null }, plan.spouses[1]],
    };
    expect(importPlan(file(unfinished), 'b.json').ok).toBe(true);
  });

  it('refuses a file that is not a plan, a newer version, or a damaged plan', () => {
    expect(importPlan('not json', 'a.txt')).toMatchObject({
      ok: false,
      message: expect.stringContaining('could not be read as JSON'),
    });
    expect(importPlan('{"hello":1}', 'b.json')).toMatchObject({
      message: 'b.json is not a plan file exported from this app.',
    });
    expect(importPlan(file(completePlan(), 2), 'c.json')).toMatchObject({
      message: expect.stringContaining('plan version 2); this app reads plan version 1'),
    });
    expect(importPlan(file({ ...completePlan(), accounts: 'x' }), 'd.json')).toMatchObject({
      message: expect.stringContaining('(accounts)'),
    });
  });

  it('refuses a plan saved before the Assets stage (A7)', () => {
    const { ownedAssets: _gone, ...old } = completePlan();
    void _gone;
    const message =
      "old.json was saved by an earlier pre-release version of the app and can't be loaded. Enter the plan again.";
    expect(importPlan(file(old), 'old.json')).toEqual({ ok: false, message });
    const withHome = { ...completePlan(), estate: { ...completePlan().estate, homeValueToday: 1 } };
    expect(importPlan(file(withHome), 'old.json')).toEqual({ ok: false, message });
  });
});

describe('one-person plans in the plan file (Stage S, SS7)', () => {
  const issues = (plan: unknown) => {
    const r = planSchema.safeParse(plan);
    return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  };

  it('accepts a one-person plan with survivor income, and round-trips it', () => {
    const plan = onePersonPlan({
      cppMonthlyToday: 450,
      dbAnnualToday: 7_000,
      dbIndexing: 'fixed',
      dbIndexRate: 0.02,
    });
    expect(issues(plan)).toEqual([]);
    const text = exportPlan(plan as never, {
      appVersion: 'x',
      disclaimer: 'd',
      now: new Date(),
    }).text;
    expect(importPlan(text, 'one.json')).toEqual({ ok: true, inputs: plan });
  });

  it('refuses survivor income on a couple', () => {
    const base = couplePlan();
    const plan = {
      ...base,
      spouses: [{ ...base.spouses[0], survivorIncome: { cppMonthlyToday: 100 } }, base.spouses[1]],
    };
    expect(issues(plan)).toEqual([
      'spouses.0.survivorIncome: Survivor income is only for a plan for one person',
    ]);
  });

  it('refuses anything owned by spouse 2 or jointly, and a sale at a first death', () => {
    const one = onePersonPlan();
    const base = couplePlan();
    const plan = {
      ...one,
      accounts: [...one.accounts, base.accounts.find((a) => a.owner === 1)!],
      ownedAssets: [
        { ...homeAsset(500_000), owner: 'joint' as const, sale: { atFirstDeath: true as const } },
      ],
    };
    const found = issues(plan);
    expect(found).toContain(
      `accounts.${one.accounts.length}.owner: A plan for one person has no spouse 2`,
    );
    expect(found).toContain('ownedAssets.0.owner: In a plan for one person, you own it');
    expect(found).toContain('ownedAssets.0.sale: A plan for one person has no first death');
  });
});
