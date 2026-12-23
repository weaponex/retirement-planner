import { planValue } from '../../src/engine/config/read';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import type { Result } from '../../src/engine/types';
import { CATEGORY_IDS, categoryName } from '../../src/state/categories';
import { changeSummary, describeEdits } from '../../src/state/changeSummary';
import { emptyPlan } from '../../src/state/defaults';
import { deleteAt, getAt, setAt } from '../../src/state/draft';
import { money, moneyDiff, moneyShort, percent } from '../../src/state/format';
import { fieldLabel } from '../../src/state/labels';
import { mixTotal, setMixShare } from '../../src/state/mix';
import { readyToRun } from '../../src/state/readiness';
import { completePlan, TODAY } from './helpers/draftPlan';

const cfg = loadConfig();

describe('draft paths', () => {
  const d = completePlan();
  it('reads and writes by path, with accounts addressed by id', () => {
    expect(getAt(d, 'spouses.0.birthYear')).toBe(1961);
    expect(getAt(d, 'accounts.rrsp-0-1.balanceToday')).toBe(500_000);
    expect(getAt(d, 'accounts.nope.balanceToday')).toBeUndefined();
    expect(getAt(d, 'spouses.0.birthYear.x')).toBeUndefined();
    const e = setAt(d, 'accounts.rrsp-0-1.balanceToday', 1);
    expect(getAt(e, 'accounts.rrsp-0-1.balanceToday')).toBe(1);
    expect(getAt(d, 'accounts.rrsp-0-1.balanceToday')).toBe(500_000); // a copy
    const f = setAt(d, 'investing.returnOverride.bonds', 0.03);
    expect(getAt(f, 'investing.returnOverride.bonds')).toBe(0.03);
  });

  it('deletes optional keys, and leaves the draft alone for a path that is not an object', () => {
    const f = setAt(d, 'investing.returnOverride.bonds', 0.03);
    expect(
      getAt(deleteAt(f, 'investing.returnOverride.bonds'), 'investing.returnOverride'),
    ).toEqual({});
    expect(deleteAt(d, 'spouses.0.birthYear.x')).toBe(d);
    expect(deleteAt(d, 'accounts.0')).toBe(d); // an array, not an object
    expect('schemaVersion' in deleteAt(d, 'schemaVersion')).toBe(false);
  });
});

describe('readyToRun', () => {
  it('accepts a complete plan and fills unused fields', () => {
    const r = readyToRun(completePlan());
    expect(r.ready).toBe(true);
    if (r.ready) {
      expect(r.inputs.spouses[0].grossPayToday).toBeUndefined();
      expect(r.inputs.spouses[0].arrivedInCanadaYear).toBeUndefined();
    }
    const byCategory = setAt(completePlan(), 'spending.mode', 'by_category');
    const r2 = readyToRun(setAt(byCategory, 'spending.monthlyTotalToday', null));
    expect(r2.ready).toBe(true);
  });

  it('uses the average CPP at 65 for an empty estimate, and drops empty group amounts', () => {
    let d = setAt(completePlan(), 'spouses.0.cppAtStartToday', null);
    d = setAt(d, 'spending.groupsMonthlyToday', { home: 1200, food: null });
    const r = readyToRun(d, cfg);
    expect(r.ready).toBe(true);
    if (r.ready) {
      expect(r.inputs.spouses[0].cppAtStartToday).toBeUndefined();
      expect(r.inputs.spouses[0].cppAt65Today).toBeCloseTo(
        planValue(cfg, 'federal.cpp.average_at_65') / 12,
      );
      expect(r.inputs.spending.groupsMonthlyToday).toEqual({ home: 1200 });
    }
    const both = readyToRun(setAt(completePlan(), 'spouses.0.cppAt65Today', undefined));
    expect(both.ready).toBe(false);
  });

  it('checks each account mix adds up to 100', () => {
    const d = setAt(completePlan(), 'accounts.rrsp-0-1.mix', {
      cad_equity: 50,
      us_equity: 0,
      intl_equity: 0,
      em_equity: 0,
      bonds: 0,
      cash: 0,
    });
    const r = readyToRun(d);
    expect(r.ready).toBe(false);
    if (!r.ready) expect(r.missing[0]!.path).toBe('accounts.rrsp-0-1.mix');
  });

  it('lists empty fields as not entered yet, with labels', () => {
    const r = readyToRun(emptyPlan(cfg, TODAY));
    expect(r.ready).toBe(false);
    if (!r.ready) {
      expect(r.missing.map((m) => m.path)).toContain('spouses.0.birthYear');
      expect(r.missing.find((m) => m.path === 'spouses.1.birthYear')!.message).toBe(
        'Birth year, Spouse 2: not entered yet',
      );
    }
  });

  it('needs gross pay only for a spouse still working', () => {
    const d = setAt(completePlan(), 'spouses.1.retirementYear', 2030);
    const r = readyToRun(d);
    expect(r.ready).toBe(false);
    if (!r.ready) expect(r.missing.map((m) => m.path)).toEqual(['spouses.1.grossPayToday']);
  });

  it('reports rule breaks: mix total, phase order, target, account fields by id', () => {
    let d = completePlan();
    d = setAt(d, 'investing.mix.cash', 6);
    d = setAt(d, 'spending.phases.1.fromYear', 10);
    d = setAt(d, 'spouses.0.lifeExpectancyTarget', 64);
    d = setAt(d, 'accounts.rrsp-0-1.balanceToday', -5);
    const r = readyToRun(d);
    expect(r.ready).toBe(false);
    if (!r.ready) {
      const paths = r.missing.map((m) => m.path);
      expect(paths).toEqual(
        expect.arrayContaining([
          'investing.mix',
          'spending.phases.1.fromYear',
          'spouses.0.lifeExpectancyTarget',
          'accounts.rrsp-0-1.balanceToday',
        ]),
      );
      expect(r.missing.find((m) => m.path === 'investing.mix')!.message).toContain('101%');
    }
  });

  it('refuses a vehicle that gains value: its rate is kept as a fall (A19)', () => {
    const vehicle = {
      id: 'vehicle-1',
      kind: 'vehicle',
      name: 'Car',
      owner: 'joint',
      owned: 'now',
      valueToday: 30_000,
      growth: { mode: 'fixed', rate: 0.15 },
      replacement: { priceToday: 45_000, everyYears: 10 },
    };
    const d = { ...completePlan(), ownedAssets: [vehicle] } as never;
    const r = readyToRun(d);
    if (r.ready) throw new Error('expected the vehicle rate to be refused');
    expect(r.missing.map((m) => m.path)).toContain('ownedAssets.vehicle-1.growth.rate');
    const ok = readyToRun({
      ...completePlan(),
      ownedAssets: [{ ...vehicle, growth: { mode: 'fixed', rate: -0.15 } }],
    } as never);
    expect(ok.ready).toBe(true);
  });

  it('caps accounts and DB pensions per spouse', () => {
    const d = completePlan();
    const accounts = Array.from({ length: 9 }, (_, n) => ({
      id: `tfsa-0-${n + 1}`,
      owner: 0 as const,
      type: 'tfsa' as const,
      balanceToday: 1,
      annualContributionToday: 0,
    }));
    const dbs = Array.from({ length: 3 }, () => ({
      owner: 1 as const,
      lifetimeAnnualToday: 1,
      startAge: 65,
      indexing: 'full' as const,
      survivorPct: 60,
    }));
    const r = readyToRun({ ...d, accounts, dbPensions: dbs });
    expect(r.ready).toBe(false);
    if (!r.ready) {
      expect(r.missing.map((m) => m.message).join(' ')).toContain('At most 8 accounts');
      expect(r.missing.map((m) => m.path)).toContain('dbPensions');
    }
  });
});

describe('labels', () => {
  const d = completePlan();
  it('names spouse, account, pension, mix, category and other paths', () => {
    expect(fieldLabel('spouses.0.retirementYear', d)).toBe('Retirement age, Alex');
    expect(fieldLabel('spouses.0.unknownField', d)).toBe('unknownField, Alex');
    expect(fieldLabel('accounts.rrsp-0-1.balanceToday', d)).toBe("Alex's RRSP balance");
    expect(fieldLabel('accounts.tfsa-1-2.tfsaRoomToday', d)).toBe("Sam's TFSA 2 contribution room");
    expect(fieldLabel('accounts.zzz-1-1.other', d)).toBe("Sam's zzz other");
    const db = (owner: 0 | 1, id: string) => ({
      id,
      owner,
      lifetimeAnnualToday: 1,
      startAge: 65,
      indexing: 'full' as const,
      survivorPct: 60,
    });
    const withDb = { ...d, dbPensions: [db(0, 'db-0-1'), db(1, 'db-1-1'), db(0, 'db-0-3')] };
    expect(fieldLabel('dbPensions.db-0-1.startAge', withDb)).toBe(
      "Alex's workplace pension: Starts at age",
    );
    // Two pensions of one owner get different labels (SC6).
    expect(fieldLabel('dbPensions.db-0-3.startAge', withDb)).toBe(
      "Alex's workplace pension 2: Starts at age",
    );
    expect(fieldLabel('dbPensions.db-1-1.survivorPct', withDb)).toBe(
      "Sam's workplace pension: Survivor gets",
    );
    expect(fieldLabel('investing.mix.bonds', d)).toBe('Mix: bonds');
    expect(fieldLabel('investing.returnOverride.bonds', d)).toBe('Expected return');
    expect(fieldLabel('spending.categories.travel_gear.monthlyToday', d)).toBe('Travel: Gear');
    expect(fieldLabel('ruleOverrides.federal.oas.recovery.threshold', d)).toBe(
      'A rule value in Settings',
    );
    expect(fieldLabel('estate.survivorPct', d)).toBe('Survivor spending');
    expect(fieldLabel('something.else', d)).toBe('something.else');
    expect(fieldLabel('spouses.1.name', setAt(d, 'spouses.1.name', '  '))).toBe('Name, Spouse 2');
  });

  it('knows every category id', () => {
    expect(CATEGORY_IDS).toHaveLength(29);
    expect(new Set(CATEGORY_IDS).size).toBe(29);
    expect(categoryName('groceries')).toBe('Groceries');
    expect(categoryName('nope')).toBe('nope');
  });
});

describe('setMixShare', () => {
  const mix = { cad_equity: 20, us_equity: 25, intl_equity: 10, em_equity: 5, bonds: 35, cash: 5 };
  it('moves the other classes in proportion, in whole percent adding up to 100', () => {
    const m = setMixShare(mix, 'bonds', 50);
    expect(m.bonds).toBe(50);
    expect(mixTotal(m)).toBe(100);
    expect(m.cad_equity).toBeLessThan(20);
  });
  it('keeps a class at 0% at 0%, and clamps to 0..100', () => {
    const m = setMixShare({ ...mix, em_equity: 0, cad_equity: 25 }, 'bonds', 40);
    expect(m.em_equity).toBe(0);
    expect(setMixShare(mix, 'cash', 140).cash).toBe(100);
    expect(setMixShare(mix, 'cash', -3).cash).toBe(0);
  });
  it('leaves the total off 100 when nothing else is held', () => {
    const only = { cad_equity: 100, us_equity: 0, intl_equity: 0, em_equity: 0, bonds: 0, cash: 0 };
    expect(mixTotal(setMixShare(only, 'cad_equity', 80))).toBe(80);
    expect(mixTotal({ ...only, bonds: null })).toBe(100);
  });
});

describe('format', () => {
  it('formats money, short money, differences and percents', () => {
    expect(money(1234.4)).toBe('$1,234');
    expect(money(-1234)).toBe('−$1,234');
    expect(moneyShort(999)).toBe('$999');
    expect(moneyShort(62_400)).toBe('$62k');
    expect(moneyShort(-62_400)).toBe('−$62k');
    expect(moneyDiff(-6_400)).toBe('6,000');
    expect(moneyDiff(437)).toBe('440');
    expect(percent(0.072, 1)).toBe('7.2%');
    expect(percent(0.5)).toBe('50%');
  });
});

describe('changeSummary', () => {
  const d = completePlan();
  const result = (o: {
    met?: boolean;
    first?: number;
    legacy?: number;
    tax?: number;
    clawback?: number;
    warnings?: string[];
  }) =>
    ({
      goals: {
        spending: { met: o.met ?? true, firstShortfallYear: o.first },
        legacy: { afterTaxLegacyToday: o.legacy ?? 100_000 },
      },
      plan: { summary: { lifetimeTaxToday: o.tax ?? 50_000, clawbackYears: o.clawback ?? 0 } },
      warnings: (o.warnings ?? []).map((id) => ({ id, title: `Title ${id}` })),
    }) as unknown as Result;

  it('names one edit, counts several, and says when there were none', () => {
    expect(describeEdits([], d)).toBe('No change');
    expect(describeEdits(['spouses.0.retirementYear', 'spouses.0.retirementYear'], d)).toBe(
      'Retirement age, Alex',
    );
    expect(describeEdits(['spouses.0.retirementYear', 'estate.survivorPct'], d)).toBe(
      '2 changes: Retirement age, Alex, Survivor spending',
    );
  });

  it('lists the headline numbers that changed', () => {
    const s = changeSummary(
      result({}),
      result({ met: false, first: 2041, legacy: 38_000, tax: 56_000, clawback: 3 }),
      ['estate.survivorPct'],
      d,
    );
    expect(s.changes).toEqual([
      'spending covered: yes → no',
      'first shortfall year none → 2041',
      'legacy 62,000 lower',
      'tax 6,000 higher',
      'clawback years 0 → 3',
    ]);
    const back = changeSummary(result({ met: false, first: 2041 }), result({}), [], d);
    expect(back.changes).toEqual([
      'spending covered: no → yes',
      'first shortfall year 2041 → none',
    ]);
    expect(changeSummary(result({}), result({ legacy: 100_000.4 }), [], d).changes).toEqual([]);
  });

  it('lists warnings added and cleared, by id', () => {
    const s = changeSummary(
      result({ warnings: ['oas_clawback:0', 'bridge_years'] }),
      result({ warnings: ['oas_clawback:0', 'oas_clawback:1'] }),
      [],
      d,
    );
    expect(s.changes).toEqual([
      'new warning: Title oas_clawback:1',
      'warning cleared: Title bridge_years',
    ]);
  });
});

describe('borrowing and renewals in the plan file (Stage D, DD8)', () => {
  const withAsset = (asset: Record<string, unknown>) => {
    const d = completePlan();
    return { ...d, ownedAssets: [asset] } as unknown as typeof d;
  };
  const home = {
    id: 'home-1',
    kind: 'home',
    name: 'Home',
    owner: 0,
    owned: 'now',
    valueToday: 500_000,
    growth: { mode: 'inflation' },
  };
  const messages = (d: ReturnType<typeof completePlan>) => {
    const r = readyToRun(d, cfg);
    return r.ready ? [] : r.missing.map((m) => m.message);
  };

  it('accepts a HELOC with a balance and a reverse mortgage with its age', () => {
    expect(
      messages(
        withAsset({
          ...home,
          borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06, balanceNom: 10_000 },
        }),
      ),
    ).toEqual([]);
    expect(
      messages(
        withAsset({
          ...home,
          borrowing: { kind: 'reverse_mortgage', limitPct: 0.55, rate: 0.06, fromAge: 62 },
        }),
      ),
    ).toEqual([]);
  });

  it('asks for the age a reverse mortgage opens from', () => {
    const m = messages(
      withAsset({ ...home, borrowing: { kind: 'reverse_mortgage', limitPct: 0.55, rate: 0.06 } }),
    );
    expect(m.join(' ')).toContain('Enter the age the reverse mortgage opens from');
  });

  it('refuses a renewal before the mortgage starts, or two in one year', () => {
    const mortgage = (renewals: { year: number; rate: number }[]) =>
      withAsset({
        ...home,
        mortgage: { balanceNom: 100_000, rate: 0.04, paymentMonthlyNom: 1_000, renewals },
      });
    expect(messages(mortgage([{ year: 2026, rate: 0.05 }])).join(' ')).toContain(
      'A renewal must be after the mortgage starts',
    );
    expect(
      messages(
        mortgage([
          { year: 2030, rate: 0.05 },
          { year: 2030, rate: 0.06 },
        ]),
      ).join(' '),
    ).toContain("Two renewals can't share a year");
  });

  it('takes money borrowed to invest on a HELOC owned now, and nowhere else (D20, D22)', () => {
    const heloc = { kind: 'heloc', limitPct: 0.5, rate: 0.06 };
    expect(
      messages(withAsset({ ...home, borrowing: { ...heloc, investNom: 80_000, investOwner: 1 } })),
    ).toEqual([]);
    expect(
      messages(
        withAsset({
          ...home,
          borrowing: {
            kind: 'reverse_mortgage',
            limitPct: 0.5,
            rate: 0.06,
            fromAge: 62,
            investNom: 1,
          },
        }),
      ).join(' '),
    ).toContain('Only a HELOC can carry money borrowed to invest');
    expect(
      messages(
        withAsset({
          ...home,
          owned: { purchaseYear: 2030, priceToday: 500_000 },
          valueToday: undefined,
          borrowing: { ...heloc, investNom: 80_000 },
        }),
      ).join(' '),
    ).toContain('Money borrowed to invest needs the property owned now');
    // An empty amount means none, and its owner is dropped with it.
    const r = readyToRun(
      withAsset({ ...home, borrowing: { ...heloc, investNom: null, investOwner: 1 } }),
      cfg,
    );
    expect(r.ready && r.inputs.ownedAssets[0]!.borrowing).toEqual(heloc);
  });

  it('labels the new fields', () => {
    const d = withAsset(home);
    expect(fieldLabel('ownedAssets.home-1.borrowing.investNom', d)).toBe(
      'Home: owed today for investments',
    );
    expect(fieldLabel('ownedAssets.home-1.borrowing.limitPct', d)).toBe('Home: borrowing limit');
    expect(fieldLabel('ownedAssets.home-1.mortgage.renewals.1.rate', d)).toBe(
      'Home: renewal 2 rate',
    );
  });
});

describe('long-term care in the plan file (Stage C, DC6)', () => {
  const home = {
    id: 'home-1',
    kind: 'home',
    name: 'Home',
    owner: 0,
    owned: 'now',
    valueToday: 500_000,
    growth: { mode: 'inflation' },
  };
  const plan = (care: unknown, asset?: Record<string, unknown>) => {
    const d = completePlan();
    const spouses = d.spouses.map((s, i) => (i === 0 && care ? { ...s, care } : s));
    return { ...d, spouses, ownedAssets: asset ? [asset] : [] } as unknown as typeof d;
  };
  const messages = (d: ReturnType<typeof completePlan>) => {
    const r = readyToRun(d, cfg);
    return r.ready ? [] : r.missing.map((m) => m.message);
  };

  it('takes a care period of 1 to 15 whole years and a cost of $0 or more', () => {
    expect(messages(plan({ years: 3, monthlyToday: 2129 }))).toEqual([]);
    expect(messages(plan({ years: 0, monthlyToday: 2129 })).join(' ')).toContain('Years of care');
    expect(messages(plan({ years: 16, monthlyToday: 2129 })).join(' ')).toContain('Years of care');
    expect(messages(plan({ years: 3, monthlyToday: -1 })).join(' ')).toContain('Monthly care cost');
  });

  it('sells real estate when care starts only with a care period', () => {
    const selling = { ...home, sale: { whenCareStarts: true } };
    expect(messages(plan({ years: 3, monthlyToday: 2129 }, selling))).toEqual([]);
    expect(messages(plan(undefined, selling)).join(' ')).toContain(
      'Selling when care starts needs a care period on the Spending tab',
    );
  });
});
