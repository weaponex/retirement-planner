// Future plans in the engine (Stage EV, commit EV-3): cash events, renovations,
// inherited property and the HELOC's event part, worked out on the borrowing
// reference plan's household (read only): Pat (born 1955, dies 2034) and Robin
// (born 1960, dies 2052), a home with a reverse mortgage and a cottage of Pat's
// with a HELOC, sold in 2038; savings run out in the 2030s.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { planValue } from '../../src/engine/config/read';
import { runPlan } from '../../src/engine/index';
import type {
  FutureEventInput,
  OwnedAssetInput,
  PlanInputs,
  YearRow,
} from '../../src/engine/types';

const TODAY = new Date('2026-06-01T00:00:00Z');
const base = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '..', 'fixtures', 'reference-plan-borrowing', 'inputs.json'),
    'utf8',
  ),
) as PlanInputs;
const inflation = planValue(loadConfig(), 'market.inflation');
const factor = (year: number) => (1 + inflation) ** (year - base.planStartYear);

const run = (futureEvents: FutureEventInput[], extra: Partial<PlanInputs> = {}) =>
  runPlan({ ...base, futureEvents, ...extra }, { revision: 1, appVersion: 'test', today: TODAY });
const rowIn = (rows: YearRow[], year: number) => rows.find((r) => r.year === year)!;

const plain = run([]);

describe('a plan with no future events', () => {
  it('gives the same rows as before Stage EV, every event figure 0', () => {
    const before = runPlan(base, { revision: 1, appVersion: 'test', today: TODAY });
    expect(plain.plan.rows).toEqual(before.plan.rows);
    for (const r of plain.plan.rows) {
      expect(r.events.costsPaidNom + r.events.moneyInNom + r.events.helocEventEndNom).toBe(0);
    }
  });
});

describe('money in (EV3, EV14)', () => {
  it('brings a cash inheritance in its year, grown with inflation, as cash', () => {
    const r = run([
      {
        id: 'ev-1',
        kind: 'inheritance_cash',
        when: { year: 2028 },
        amountToday: 50_000,
        recipient: 1,
      },
    ]);
    const row = rowIn(r.plan.rows, 2028);
    expect(row.events.moneyInNom).toBeCloseTo(50_000 * factor(2028), 6);
    expect(row.events.happenedIds).toEqual(['ev-1']);
    expect(r.goals.legacy.afterTaxLegacyToday).toBeGreaterThan(
      plain.goals.legacy.afterTaxLegacyToday,
    );
  });

  it('repeats every N years up to and including `until`, and can stay at its first amount', () => {
    const consult = (grows: boolean): FutureEventInput => ({
      id: 'ev-1',
      kind: 'extra_money_in',
      name: 'Consulting',
      when: { year: 2027 },
      amountToday: 6_000,
      recipient: 1,
      taxable: false,
      repeat: { everyYears: 2, until: { year: 2033 } },
      growsWithInflation: grows,
    });
    const years = (rows: YearRow[]) =>
      rows.filter((x) => x.events.moneyInNom > 0).map((x) => x.year);
    expect(years(run([consult(true)]).plan.rows)).toEqual([2027, 2029, 2031, 2033]);
    const fixed = run([consult(false)]).plan.rows.filter((x) => x.events.moneyInNom > 0);
    expect(fixed.map((x) => x.events.moneyInNom)).toEqual(fixed.map(() => 6_000 * factor(2027)));
  });

  it('taxes taxable money in as the recipient’s ordinary income', () => {
    const money = (taxable: boolean): FutureEventInput => ({
      id: 'ev-1',
      kind: 'extra_money_in',
      name: 'Consulting',
      when: { year: 2027 },
      amountToday: 20_000,
      recipient: 1,
      taxable,
    });
    const taxed = rowIn(run([money(true)]).plan.rows, 2027);
    const free = rowIn(run([money(false)]).plan.rows, 2027);
    expect(taxed.events.taxableBySpouseNom[1]).toBeCloseTo(20_000 * factor(2027), 6);
    expect(taxed.spouse[1].taxNom).toBeGreaterThan(free.spouse[1].taxNom);
  });

  it('gives money for a spouse who has died to the survivor (EV5)', () => {
    const r = run([
      {
        id: 'ev-1',
        kind: 'inheritance_cash',
        when: { year: 2040 },
        amountToday: 30_000,
        recipient: 0,
      },
    ]);
    const row = rowIn(r.plan.rows, 2040);
    expect(row.spouse[0].alive).toBe(false);
    expect(row.events.moneyInNom).toBeGreaterThan(0);
  });
});

describe('renovation and inherited property (EV3, EV4)', () => {
  const renovate = (when: { year: number }): FutureEventInput => ({
    id: 'ev-1',
    kind: 'renovation',
    assetId: 'cottage-1',
    when,
    costToday: 20_000,
    addsToValueToday: 10_000,
  });

  it('adds its value from its year, not as growth, and pays its cost', () => {
    const r = run([renovate({ year: 2027 })]);
    const cottage = rowIn(r.plan.rows, 2027).ownedAssets['cottage-1']!;
    expect(cottage.improvementNom).toBeCloseTo(10_000 * factor(2027), 6);
    expect(cottage.eventCostNom).toBeCloseTo(20_000 * factor(2027), 6);
    const before = rowIn(plain.plan.rows, 2027).ownedAssets['cottage-1']!;
    expect(cottage.growthNom).toBeGreaterThan(before.growthNom);
    expect(cottage.endNom - before.endNom).toBeCloseTo(
      cottage.improvementNom + (cottage.growthNom - before.growthNom),
      6,
    );
  });

  it('raises a cottage’s tax cost by its cost, so the sale’s gain is smaller', () => {
    const r = run([renovate({ year: 2027 })]);
    const sold = rowIn(r.plan.rows, 2038).ownedAssets['cottage-1']!;
    const soldBefore = rowIn(plain.plan.rows, 2038).ownedAssets['cottage-1']!;
    expect(sold.saleNom).toBeGreaterThan(soldBefore.saleNom);
    expect(sold.gainNom - soldBefore.gainNom).toBeLessThan(sold.saleNom - soldBefore.saleNom);
  });

  it('has no effect on a property not held, and says so', () => {
    const row = rowIn(run([renovate({ year: 2040 })]).plan.rows, 2040);
    expect(row.events.noYearIds).toEqual(['ev-1']);
    expect(row.events.costsPaidNom).toBe(0);
  });

  it('brings an inherited property in at its value, which is also its tax cost', () => {
    const inherited: OwnedAssetInput = {
      id: 'rental-1',
      kind: 'rental',
      name: 'Inherited',
      owner: 1,
      owned: { inherited: { year: 2030 }, valueToday: 300_000 },
      growth: { mode: 'inflation' },
    };
    const r = run([], { ownedAssets: [...base.ownedAssets, inherited] });
    const a = rowIn(r.plan.rows, 2030).ownedAssets['rental-1']!;
    expect(a.inheritedNom).toBeCloseTo(300_000 * factor(2030), 6);
    expect(a.purchaseNom).toBe(0);
    expect(rowIn(r.plan.rows, 2029).ownedAssets['rental-1']!.endNom).toBe(0);
  });
});

describe('paying an event cost (EV6, EV7)', () => {
  it('leaves out a cost savings and HELOC room can’t pay, and the year is short', () => {
    const r = run([
      {
        id: 'ev-1',
        kind: 'extra_cost',
        name: 'Boat',
        when: { year: 2030 },
        amountToday: 5_000_000,
      },
    ]);
    const row = rowIn(r.plan.rows, 2030);
    expect(row.events.leftOutIds).toEqual(['ev-1']);
    expect(row.events.unaffordableNom).toBeGreaterThan(0);
    expect(row.events.costsPaidNom).toBe(0);
    expect(row.shortfallNom).toBeCloseTo(rowIn(plain.plan.rows, 2030).shortfallNom, 6);
    // The Goal 1 tile and the summary agree (isShortYear).
    expect(r.goals.spending.shortYears).toContain(2030);
    expect(r.plan.summary.spendingCovered).toBe(false);
    expect(r.warnings.some((w) => w.code === 'event_left_out')).toBe(true);
  });

  it('draws a cost savings can’t pay on the HELOC’s event part, never the reverse mortgage', () => {
    const r = run([
      {
        id: 'ev-1',
        kind: 'extra_cost',
        name: 'Roof',
        when: { year: 2036 },
        amountToday: 20_000,
        assetId: 'cottage-1',
      },
    ]);
    const row = rowIn(r.plan.rows, 2036);
    expect(row.events.costsPaidNom).toBeCloseTo(20_000 * factor(2036), 6);
    if (row.events.helocDrawnNom > 0) {
      expect(row.ownedAssets['cottage-1']!.eventDrawnNom).toBeCloseTo(row.events.helocDrawnNom, 6);
      expect(row.ownedAssets['home-1']!.eventDrawnNom).toBe(0);
      expect(row.events.helocEventEndNom).toBeGreaterThan(0);
    }
    // The sale repays every part of the HELOC (D14, EV7).
    expect(rowIn(r.plan.rows, 2038).events.helocEventEndNom).toBe(0);
  });

  it('judges several costs in list order, keeping each that can be paid in full', () => {
    const r = run([
      { id: 'ev-1', kind: 'extra_cost', name: 'Small', when: { year: 2030 }, amountToday: 1_000 },
      {
        id: 'ev-2',
        kind: 'extra_cost',
        name: 'Huge',
        when: { year: 2030 },
        amountToday: 5_000_000,
      },
    ]);
    const row = rowIn(r.plan.rows, 2030);
    expect(row.events.leftOutIds).toEqual(['ev-2']);
    expect(row.events.costsPaidNom).toBeCloseTo(1_000 * factor(2030), 6);
  });
  it('counts a year whose HELOC lends the event part’s interest as short (EV8)', () => {
    const r = run([
      {
        id: 'ev-1',
        kind: 'extra_cost',
        name: 'Roof',
        when: { year: 2036 },
        amountToday: 20_000,
        assetId: 'cottage-1',
      },
    ]);
    const drawn = rowIn(r.plan.rows, 2036);
    const next = rowIn(r.plan.rows, 2037);
    // The year the cost is drawn doesn't fail by itself.
    expect(drawn.events.helocDrawnNom).toBeGreaterThan(0);
    expect(drawn.events.interestBorrowedNom).toBe(0);
    expect(next.events.interestBorrowedNom).toBeGreaterThan(0);
    expect(next.events.interestBorrowedNom).toBeLessThanOrEqual(
      next.events.eventInterestNom + 1e-9,
    );
    expect(next.shortfallNom).toBeCloseTo(rowIn(plain.plan.rows, 2037).shortfallNom, 6);
    expect(r.goals.spending.shortYears).toContain(2037);
    expect(r.warnings.some((w) => w.code === 'event_interest_borrowed')).toBe(true);
  });

  it('lets a rental’s owners deduct interest on a HELOC drawn for its renovation (EV7)', () => {
    const rental: OwnedAssetInput = {
      id: 'rental-1',
      kind: 'rental',
      name: 'Rental',
      owner: 1,
      owned: 'now',
      valueToday: 300_000,
      originalCostPaidNom: 200_000,
      growth: { mode: 'inflation' },
      rent: { monthlyToday: 1_500 },
    };
    const assets = { ownedAssets: [...base.ownedAssets, rental] };
    const renovation: FutureEventInput = {
      id: 'ev-1',
      kind: 'renovation',
      assetId: 'rental-1',
      when: { year: 2036 },
      costToday: 100_000,
      addsToValueToday: 0,
    };
    const cost: FutureEventInput = {
      id: 'ev-1',
      kind: 'extra_cost',
      name: 'Same amount',
      when: { year: 2036 },
      amountToday: 100_000,
    };
    const deducted = rowIn(run([renovation], assets).plan.rows, 2037);
    const notDeducted = rowIn(run([cost], assets).plan.rows, 2037);
    expect(deducted.events.helocEventEndNom).toBeGreaterThan(0);
    expect(deducted.spouse[1].taxableIncomeNom).toBeLessThan(
      notDeducted.spouse[1].taxableIncomeNom,
    );
  });
});

describe('random event lists (Stage EV)', () => {
  it('keep every yearly identity (the engine checks each year and throws otherwise)', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
    for (let k = 0; k < 15; k++) {
      const events: FutureEventInput[] = [];
      const n = 1 + Math.floor(rand() * 5);
      for (let i = 0; i < n; i++) {
        const id = `ev-${i + 1}`;
        const year = 2026 + Math.floor(rand() * 26);
        const amount = Math.round(rand() * 120_000);
        const kind = pick([
          'inheritance_cash',
          'extra_cost',
          'extra_money_in',
          'renovation',
        ] as const);
        if (kind === 'inheritance_cash') {
          events.push({
            id,
            kind,
            when: { year },
            amountToday: amount,
            recipient: pick([0, 1] as const),
          });
        } else if (kind === 'extra_cost') {
          events.push({
            id,
            kind,
            name: 'Cost',
            when: { year },
            amountToday: amount,
            ...(rand() < 0.5 && { assetId: 'cottage-1' }),
            ...(rand() < 0.3 && {
              repeat: { everyYears: 1 + Math.floor(rand() * 4), until: { year: year + 8 } },
            }),
          });
        } else if (kind === 'extra_money_in') {
          events.push({
            id,
            kind,
            name: 'Money',
            when: { year },
            amountToday: amount,
            recipient: pick([0, 1] as const),
            taxable: rand() < 0.5,
          });
        } else {
          events.push({
            id,
            kind,
            assetId: pick(['cottage-1', 'home-1']),
            when: { year },
            costToday: amount,
            addsToValueToday: Math.round(amount * rand()),
          });
        }
      }
      expect(() => run(events)).not.toThrow();
    }
  });
});
