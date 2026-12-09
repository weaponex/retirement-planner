// One-person plans (Stage S, S4, SS8): a one-person plan is the survivor's years
// of a couple plan. A couple whose spouse 2 owns nothing and dies in the plan's
// first year is run; from the state after that year, the same years are run
// again as one person, with the spending the survivor percentage leaves and the
// CPP survivor benefit the couple plan worked out entered as survivor income.
// Every survivor year must match: the person's row, the accounts and the estate.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cppFullYear } from '../../src/engine/benefits/cpp';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { secondDeath } from '../../src/engine/project/death';
import { initialState } from '../../src/engine/project/initialState';
import { lastYear } from '../../src/engine/solver/startOfYear';
import { solveYear } from '../../src/engine/solver/yearSolve';
import { makeDeflator } from '../../src/engine/units';
import type {
  NormalizedInputs,
  PlanInputs,
  PlanState,
  StrategyId,
  Variant,
  YearContext,
  YearRow,
} from '../../src/engine/types';
import { couplePlan, normalized, onePersonPlan, planConfig } from '../unit/helpers/couplePlan';

const cfg = planConfig();
const deflator = makeDeflator(cfg);
const ctxFor = (yearIndex: number): YearContext => ({
  yearIndex,
  deflator,
  cfg,
  jurisdiction: ontario,
});

/** Runs the years from `state` to the plan's end, as runPath does. */
function runFrom(state: PlanState, inputs: NormalizedInputs, variant: Variant): YearRow[] {
  const rows: YearRow[] = [];
  const end = lastYear(inputs);
  let s = state;
  while (s.year <= end) {
    const ctx = ctxFor(s.yearIndex);
    const solved = solveYear(s, inputs, ctx, variant);
    rows.push(
      s.year === end
        ? { ...solved.row, estate: secondDeath(solved.endState, solved.taxed, inputs, ctx) }
        : solved.row,
    );
    s = solved.nextState;
  }
  return rows;
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1;

describe('a one-person plan is the survivor’s years of a couple plan (S4)', () => {
  it('matches every survivor year within $1', () => {
    fc.assert(
      fc.property(
        fc.record({
          monthly: fc.integer({ min: 1_000, max: 12_000 }),
          survivorPct: fc.integer({ min: 40, max: 100 }),
          deceasedCpp: fc.integer({ min: 0, max: 1_400 }),
          rrsp: fc.integer({ min: 0, max: 900_000 }),
          strategyId: fc.constantFrom<StrategyId>('registered_last', 'fill_brackets', 'early_rrsp'),
        }),
        ({ monthly, survivorPct, deceasedCpp, rrsp, strategyId }) => {
          const base = couplePlan();
          const alex = base.spouses[0];
          const sam = base.spouses[1];
          // Spouse 2 owns nothing and dies at the end of the first year; the survivor
          // is 65 or older throughout, so the survivor benefit is one percentage.
          const couple: PlanInputs = {
            ...base,
            spouses: [
              alex,
              {
                ...sam,
                cppAt65Today: deceasedCpp,
                lifeExpectancyTarget: base.planStartYear - sam.birthYear,
              },
            ],
            accounts: base.accounts
              .filter((a) => a.owner === 0)
              .map((a) => (a.type === 'rrsp' ? { ...a, balanceToday: rrsp } : a)),
            dbPensions: [],
            spending: { ...base.spending, monthlyTotalToday: monthly },
            estate: { ...base.estate, survivorPct },
          };
          const variant: Variant = { id: 'v', strategyId, presetId: 'bonds_sheltered_first' };
          const coupleInputs = normalized(couple);
          const first = solveYear(
            initialState(coupleInputs, ctxFor(0), variant),
            coupleInputs,
            ctxFor(0),
            variant,
          );
          const coupleRows = runFrom(first.nextState, coupleInputs, variant);

          // The survivor benefit in plan-start dollars: the couple plan's own formula.
          // 60% of the deceased's pension at 65, less the lesser of 40% of that and
          // 40% of the survivor's own pension at 65, which is paid in every survivor
          // year (CPP s. 58(2)(c)).
          const deceased = coupleInputs.spouses[1];
          const pct65 = cfg.entries.get('federal.cpp.survivor.pct_65_plus')!.value as number;
          const offset = cfg.entries.get('federal.cpp.survivor.own_pension_offset')!
            .value as number;
          const share = pct65 * cppFullYear(deceased.cppAt65Nom, 65, ctxFor(0));
          const ownAt65 = cppFullYear(coupleInputs.spouses[0].cppAt65Nom, 65, ctxFor(0));
          const survivorCppYear = share - Math.min(offset * share, offset * ownAt65);
          const alone = onePersonPlan(
            { cppMonthlyToday: survivorCppYear / 12 },
            {
              ...couple,
              spending: { ...couple.spending, monthlyTotalToday: (monthly * survivorPct) / 100 },
            },
          );
          const aloneInputs = normalized(alone);
          // The same state after the first year, as one person: no first death, and
          // spouse 2's empty non-registered account is gone.
          const aloneState: PlanState = {
            ...first.nextState,
            accounts: first.nextState.accounts.filter((a) => a.owner === 0),
          };
          delete aloneState.firstDeathYear;
          const aloneRows = runFrom(aloneState, aloneInputs, variant);

          expect(aloneRows.length).toBe(coupleRows.length);
          aloneRows.forEach((row, i) => {
            const c = coupleRows[i]!;
            const a = row.spouse[0];
            const b = c.spouse[0];
            for (const k of ['cppNom', 'oasNom', 'dbNom', 'taxNom', 'taxableIncomeNom'] as const) {
              expect(close(a[k], b[k]), `${row.year} ${k}: ${a[k]} vs ${b[k]}`).toBe(true);
            }
            expect(close(row.shortfallNom, c.shortfallNom), `${row.year} shortfall`).toBe(true);
            for (const [id, acc] of Object.entries(row.accounts)) {
              expect(close(acc.endNom, c.accounts[id]!.endNom), `${row.year} ${id}`).toBe(true);
            }
            expect(
              close(row.estate.afterTaxLegacyNom, c.estate.afterTaxLegacyNom),
              `${row.year} legacy`,
            ).toBe(true);
          });
        },
      ),
      { numRuns: 40 },
    );
  });

  it('never splits and never applies a survivor percentage', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 40, max: 100 }),
        fc.integer({ min: 1_000, max: 12_000 }),
        (survivorPct, monthly) => {
          const base = couplePlan();
          const plan = onePersonPlan(undefined, {
            ...base,
            spending: { ...base.spending, monthlyTotalToday: monthly },
            estate: { ...base.estate, survivorPct },
          });
          const inputs = normalized(plan);
          const variant: Variant = {
            id: 'v',
            strategyId: 'registered_last',
            presetId: 'bonds_sheltered_first',
          };
          const rows = runFrom(initialState(inputs, ctxFor(0), variant), inputs, variant);
          const same = runFrom(
            initialState(
              normalized({ ...plan, estate: { ...plan.estate, survivorPct: 100 } }),
              ctxFor(0),
              variant,
            ),
            normalized({ ...plan, estate: { ...plan.estate, survivorPct: 100 } }),
            variant,
          );
          rows.forEach((row, i) => {
            expect(row.spouse[0].splitShare).toBe(0);
            expect(row.spouse[1].alive).toBe(false);
            expect(row.spendNeedNom).toBe(same[i]!.spendNeedNom);
          });
        },
      ),
      { numRuns: 20 },
    );
  });
});
