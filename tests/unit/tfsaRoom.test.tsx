// The first year's TFSA saving beyond the unused room goes to non-registered
// savings; the account editor says so (author, 2026-12-04).
import { describe, expect, it } from 'vitest';
import { tfsaOverflow } from '../../src/ui/tabs/SavingsTab';
import type { PlanDraft } from '../../src/state/draft';
import { singlePlan } from './helpers/draftPlan';

function plan(room: number, saving: number, retirementYear = 2056): PlanDraft {
  const d = singlePlan();
  return {
    ...d,
    spouses: [{ ...d.spouses[0]!, retirementYear }] as PlanDraft['spouses'],
    accounts: [
      {
        id: 'tfsa-0-1',
        owner: 0,
        type: 'tfsa',
        balanceToday: 14_000,
        annualContributionToday: saving,
        tfsaRoomToday: room,
      },
    ] as PlanDraft['accounts'],
  };
}

describe('TFSA room in the first year', () => {
  it('flags saving beyond the unused room while working', () => {
    expect(tfsaOverflow(plan(0, 5_000), 0)).toEqual({ room: 0, saving: 5_000, count: 1 });
    expect(tfsaOverflow(plan(2_000, 5_000), 0)?.room).toBe(2_000);
  });

  it('is quiet when the saving fits, or once retired', () => {
    expect(tfsaOverflow(plan(5_000, 5_000), 0)).toBeUndefined();
    expect(tfsaOverflow(plan(0, 0), 0)).toBeUndefined();
    expect(tfsaOverflow(plan(0, 5_000, 2026), 0)).toBeUndefined();
  });
});
