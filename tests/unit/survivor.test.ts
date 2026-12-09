import { describe, expect, it } from 'vitest';
import { paidSurvivorIncome, survivorBenefits } from '../../src/engine/benefits/survivor';
import { planConfig, valueOf, yearContext } from './helpers/couplePlan';

const cfg = planConfig();
const ctx = yearContext(0, cfg);
const pct65 = valueOf<number>(cfg, 'federal.cpp.survivor.pct_65_plus');
const flat = valueOf<number>(cfg, 'federal.cpp.survivor.flat_under_65');
const pctUnder = valueOf<number>(cfg, 'federal.cpp.survivor.pct_under_65');
const maxCombined = valueOf<number>(cfg, 'federal.cpp.survivor.max_combined');

const deceased = (cpp: number) => ({ deceasedCppFullYear: cpp, deceasedDb: [] });

describe('CPP survivor benefit', () => {
  it('pays a percentage to a survivor 65 or older', () => {
    expect(
      survivorBenefits(deceased(10_000), { age: 70, ownCpp: 0, ownAt65: 0 }, ctx).cpp,
    ).toBeCloseTo(pct65 * 10_000, 6);
  });

  it('pays a flat amount plus a percentage under 65', () => {
    expect(
      survivorBenefits(deceased(10_000), { age: 60, ownCpp: 0, ownAt65: 0 }, ctx).cpp,
    ).toBeCloseTo(flat + pctUnder * 10_000, 6);
  });

  it('reduces the share while the survivor’s own CPP is paid (CPP s. 58(2))', () => {
    const offset = valueOf<number>(cfg, 'federal.cpp.survivor.own_pension_offset');
    // The deceased's pension at 65 and the survivor's own at 65, a year each.
    const dead = 13_800;
    const ownAt65 = 10_300.08;
    // Under 65: the flat rate, plus 37.5% less the lesser of 40% of it and 40% of her own.
    const under = pctUnder * dead;
    expect(
      survivorBenefits(deceased(dead), { age: 64, ownCpp: 6_592, ownAt65 }, ctx).cpp,
    ).toBeCloseTo(flat + under - Math.min(offset * under, offset * ownAt65), 6);
    // 65 or older: 60% less the lesser of 40% of it and 40% of her own.
    const over = pct65 * dead;
    expect(
      survivorBenefits(deceased(dead), { age: 66, ownCpp: 6_592, ownAt65 }, ctx).cpp,
    ).toBeCloseTo(over - Math.min(offset * over, offset * ownAt65), 6);
    // A small own pension takes 40% of itself, not 40% of the share.
    expect(
      survivorBenefits(deceased(dead), { age: 66, ownCpp: 1_000, ownAt65: 1_000 }, ctx).cpp,
    ).toBeCloseTo(over - offset * 1_000, 6);
  });

  it('caps own plus survivor CPP at the combined maximum, in both age bands', () => {
    const own = maxCombined - 1_000;
    expect(
      survivorBenefits(deceased(15_000), { age: 70, ownCpp: own, ownAt65: 0 }, ctx).cpp,
    ).toBeCloseTo(1_000, 6);
    expect(
      survivorBenefits(deceased(15_000), { age: 60, ownCpp: own, ownAt65: 0 }, ctx).cpp,
    ).toBeCloseTo(1_000, 6);
    expect(
      survivorBenefits(deceased(15_000), { age: 70, ownCpp: maxCombined, ownAt65: 0 }, ctx).cpp,
    ).toBe(0);
  });
});

describe('DB survivor share', () => {
  it('pays each pension survivor percentage of the lifetime amount', () => {
    const b = survivorBenefits(
      { deceasedCppFullYear: 0, deceasedDb: [{ lifetimeFullYear: 20_000, survivorPct: 60 }] },
      { age: 70, ownCpp: 0, ownAt65: 0 },
      ctx,
    );
    expect(b.db).toBeCloseTo(12_000, 6);
    expect(b.cpp).toBe(0);
  });
});

describe('survivor income already being paid (one person, S3)', () => {
  const later = yearContext(5, cfg);
  const inflation5 = later.deflator(5);
  const income = (db?: { indexing: 'full' | 'fixed' | 'none'; indexRate?: number }) => ({
    cppAnnualNom: 6_000,
    ...(db && { db: { annualNom: 10_000, fromAge: 60, ...db } }),
  });

  it('pays nothing without survivor income', () => {
    expect(paidSurvivorIncome(undefined, 60, 0, ctx)).toEqual({ cpp: 0, db: 0 });
  });

  it('raises the CPP survivor benefit with inflation from the plan start', () => {
    expect(paidSurvivorIncome(income(), 60, 0, ctx).cpp).toBeCloseTo(6_000, 6);
    expect(paidSurvivorIncome(income(), 65, 0, later).cpp).toBeCloseTo(6_000 * inflation5, 6);
  });

  it('caps it with the person’s own CPP at the combined maximum, the cap used at a first death', () => {
    expect(paidSurvivorIncome(income(), 70, maxCombined - 1_000, ctx).cpp).toBeCloseTo(1_000, 6);
    expect(paidSurvivorIncome(income(), 70, maxCombined, ctx).cpp).toBe(0);
    expect(paidSurvivorIncome(income(), 70, maxCombined - 1_000, ctx).cpp).toBeCloseTo(
      survivorBenefits(deceased(100_000), { age: 70, ownCpp: maxCombined - 1_000, ownAt65: 0 }, ctx)
        .cpp,
      6,
    );
  });

  it('indexes the workplace pension share by its own indexing', () => {
    expect(paidSurvivorIncome(income({ indexing: 'full' }), 65, 0, later).db).toBeCloseTo(
      10_000 * inflation5,
      6,
    );
    expect(
      paidSurvivorIncome(income({ indexing: 'fixed', indexRate: 0.01 }), 65, 0, later).db,
    ).toBeCloseTo(10_000 * 1.01 ** 5, 6);
    expect(paidSurvivorIncome(income({ indexing: 'none' }), 65, 0, later).db).toBe(10_000);
  });
});
