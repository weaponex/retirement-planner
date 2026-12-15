import { describe, expect, it } from 'vitest';
import type { YearRow } from '../../src/engine/types';
import {
  balanceRows,
  drawdownRows,
  estateSteps,
  firstDeathYear,
  usedGroups,
} from '../../src/ui/charts/data';
import type { Result } from '../../src/engine/types';

describe('balanceRows (AR2-R1)', () => {
  it('converts a year-end balance with the next year’s deflator', () => {
    const row = (year: number) =>
      ({
        year,
        balancesEndNom: {
          'rrsp-0-1': 1000,
          'lira-0-1': 300,
          'lira-0-2': 400,
          'tfsa-0-1': 500,
          'nonreg-1-1': 200,
        },
      }) as unknown as YearRow;
    // 2% a year from 2026.
    const toToday = (n: number, year: number) => n / 1.02 ** (year - 2026);
    const [first, second] = balanceRows([row(2026), row(2027)], toToday, new Set(['lira-0-2']));
    expect(first!.registered).toBeCloseTo(1000 / 1.02, 9);
    expect(first!.tfsa).toBeCloseTo(500 / 1.02, 9);
    // LIRA and LIF have their own band (AR2-R3).
    expect(first!.locked).toBeCloseTo(300 / 1.02, 9);
    expect(second!.nonreg).toBeCloseTo(200 / 1.02 ** 2, 9);
  });
  it('puts a workplace DC pension in its own band and leaves out empty bands (AR2-R4)', () => {
    const rows = balanceRows(
      [{ year: 2026, balancesEndNom: { 'lira-0-2': 400, 'rrsp-0-1': 100 } } as unknown as YearRow],
      (n) => n,
      new Set(['lira-0-2']),
    );
    expect(rows[0]).toMatchObject({ pension: 400, locked: 0, registered: 100 });
    expect(usedGroups(rows).map((g) => g.id)).toEqual(['registered', 'pension']);
  });
});

describe('drawdownRows (A16)', () => {
  it('sums each group’s start, draws and end; the end in the next year’s dollars', () => {
    const acct = (startNom: number, drawsNom: number, endNom: number) => ({
      startNom,
      drawsNom,
      endNom,
    });
    const row = {
      year: 2027,
      accounts: {
        'rrsp-0-1': acct(100_000, 10_000, 94_500),
        'rrif-1-1': acct(50_000, 5_000, 47_000),
        'tfsa-0-1': acct(20_000, 0, 27_000),
        'lira-0-2': acct(30_000, 0, 31_500),
      },
    } as unknown as YearRow;
    const toToday = (n: number, year: number) => n / 1.02 ** (year - 2026);
    const [r] = drawdownRows([row], toToday, new Set(['lira-0-2']));
    expect(r!.groups.registered.start).toBeCloseTo(150_000 / 1.02, 9);
    expect(r!.groups.registered.drawn).toBeCloseTo(15_000 / 1.02, 9);
    expect(r!.groups.registered.end).toBeCloseTo(141_500 / 1.02 ** 2, 9);
    expect(r!.groups.tfsa).toMatchObject({ drawn: 0 });
    expect(r!.groups.pension.start).toBeCloseTo(30_000 / 1.02, 9);
    expect(r!.groups.locked.start).toBe(0);
  });
});

describe('firstDeathYear (Stage S)', () => {
  const row = (year: number, alive: [boolean, boolean]) =>
    ({ year, spouse: [{ alive: alive[0] }, { alive: alive[1] }] }) as unknown as YearRow;
  it('marks the first death of a couple, and none for one person', () => {
    expect(firstDeathYear([row(2026, [true, true]), row(2027, [true, false])])).toBe(2027);
    expect(firstDeathYear([row(2026, [true, false]), row(2027, [true, false])])).toBeUndefined();
    expect(firstDeathYear([])).toBeUndefined();
  });
});

describe('estateSteps (Stage D, D16)', () => {
  const estate = {
    year: 2060,
    balancesToday: 300_000,
    propertyToday: 900_000,
    mortgagesToday: 50_000,
    purchaseDebtToday: 0,
    propertyLoansToday: 120_000,
    finalReturnTaxToday: 40_000,
    probateToday: 14_000,
    afterTaxLegacyToday: 976_000,
  } as Result['estate'];

  it('takes what is owed on HELOCs and reverse mortgages off after the mortgages', () => {
    const steps = estateSteps(estate);
    expect(steps.map((s) => s.name)).toEqual([
      'Balances',
      'Property',
      'Mortgages',
      'HELOC and reverse mortgage',
      'Final-return tax',
      'Probate',
      'After-tax legacy',
    ]);
    // Each step down starts where the running total ends, down to the legacy.
    const loan = steps[3]!;
    expect(loan.base).toBe(300_000 + 900_000 - 50_000 - 120_000);
    const probate = steps[5]!;
    expect(probate.base).toBe(estate.afterTaxLegacyToday);
  });

  it('shows every step in the estate’s own dollars when asked (RA10)', () => {
    const today = estateSteps(estate);
    const future = estateSteps(estate, 2.5);
    expect(future.map((s) => s.name)).toEqual(today.map((s) => s.name));
    future.forEach((s, i) => {
      expect(s.value).toBeCloseTo(today[i]!.value * 2.5, 6);
      expect(s.base).toBeCloseTo(today[i]!.base * 2.5, 6);
    });
  });

  it('has no loan step when nothing is owed', () => {
    const names = estateSteps({ ...estate, propertyLoansToday: 0 }).map((s) => s.name);
    expect(names).not.toContain('HELOC and reverse mortgage');
  });
});

describe('estateMoney (RA12)', () => {
  it('shows millions as $M so the Estate labels fit a phone', async () => {
    const { estateMoney } = await import('../../src/ui/charts/charts');
    expect(estateMoney(3_422_000)).toBe('$3.42M');
    expect(estateMoney(6_000_000)).toBe('$6M');
    expect(estateMoney(4_500_000)).toBe('$4.5M');
    expect(estateMoney(400_000)).toBe('$400k');
  });
});
