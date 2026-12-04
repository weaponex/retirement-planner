// Borrowing against property (Stage D, D12): in a plan that never falls short,
// adding a HELOC or reverse mortgage that owes nothing changes no row; and no
// draw ever takes what is owed above the limit.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import type { OwnedAssetInput, PlanInputs, PropertyLoanInput } from '../../src/engine/types';
import { randomPlan } from './helpers/randomPlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });

const loan: fc.Arbitrary<PropertyLoanInput> = fc.oneof(
  fc.record({
    kind: fc.constant('heloc' as const),
    limitPct: fc.double({ min: 0.05, max: 0.8, noNaN: true }),
    rate: fc.double({ min: 0, max: 0.12, noNaN: true }),
  }),
  fc.record({
    kind: fc.constant('reverse_mortgage' as const),
    limitPct: fc.double({ min: 0.05, max: 0.55, noNaN: true }),
    rate: fc.double({ min: 0, max: 0.12, noNaN: true }),
    fromAge: fc.integer({ min: 55, max: 90 }),
  }),
);

const canBorrow = (a: OwnedAssetInput) =>
  a.kind === 'home' || a.kind === 'cottage' || a.kind === 'rental';

/** The plan with the loan on its first real-estate asset, or undefined without one. */
function withLoan(p: PlanInputs, l: PropertyLoanInput): PlanInputs | undefined {
  const i = p.ownedAssets.findIndex(canBorrow);
  if (i < 0) return undefined;
  const ownedAssets = p.ownedAssets.map((a, k) => (k === i ? { ...a, borrowing: l } : a));
  return { ...p, ownedAssets };
}

/** Each property runs two whole plans 25 times. */
const TIMEOUT = 60_000;

describe('borrowing against property (D12)', { timeout: TIMEOUT }, () => {
  it('a loan that owes nothing changes nothing in a plan that never falls short', () => {
    fc.assert(
      fc.property(randomPlan, loan, (p, l) => {
        const q = withLoan(p, l);
        if (!q) return;
        const before = run(p);
        if (!before.plan.summary.spendingCovered) return;
        const after = run(q);
        const strip = (r: typeof before) => r.plan.rows.map((row) => ({ ...row, ownedAssets: {} }));
        // Asset records gain the loan's limit, so compare everything else.
        expect(strip(after)).toEqual(strip(before));
        expect(after.plan.summary.afterTaxLegacyNom).toBeCloseTo(
          before.plan.summary.afterTaxLegacyNom,
          6,
        );
      }),
      { numRuns: 25 },
    );
  });

  it('no draw takes what is owed above the limit', () => {
    fc.assert(
      fc.property(randomPlan, loan, (p, l) => {
        const q = withLoan(p, l);
        if (!q) return;
        const r = run(q);
        for (const row of r.plan.rows) {
          for (const a of Object.values(row.ownedAssets)) {
            if (a.loanDrawnNom <= 0) continue;
            const added = a.loanInterestNom - a.loanInterestPaidNom;
            expect(a.loanEndNom).toBeLessThanOrEqual(a.loanLimitNom + added + 0.01);
          }
        }
      }),
      { numRuns: 25 },
    );
  });
});
