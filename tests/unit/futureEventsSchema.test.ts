// The Future plans schema and its rules (Stage EV, EV1 commit; design: Future
// plans data contracts): the list, its cap and ids, the timing forms, and what
// a plan for one person can't have.
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { MAX_FUTURE_EVENTS } from '../../src/engine/constants';
import type { FutureEventInput, OwnedAssetInput, PlanInputs } from '../../src/engine/types';
import { draftSchema, planSchema } from '../../src/state/persistence/planSchema';
import { readyToRun } from '../../src/state/readiness';
import { completePlan } from './helpers/draftPlan';

const cfg = loadConfig();

const home: OwnedAssetInput = {
  id: 'home-1',
  kind: 'home',
  name: 'Home',
  owner: 'joint',
  owned: 'now',
  valueToday: 800_000,
  growth: { mode: 'inflation' },
};

function plan(extra: Partial<PlanInputs> = {}): PlanInputs {
  const r = readyToRun(completePlan(), cfg);
  if (!r.ready) throw new Error('the test plan is not ready');
  return { ...r.inputs, ownedAssets: [home], ...extra };
}

const renovation: FutureEventInput = {
  id: 'ev-1',
  kind: 'renovation',
  assetId: 'home-1',
  when: { year: 2029 },
  costToday: 60_000,
  addsToValueToday: 30_000,
};
const inheritance: FutureEventInput = {
  id: 'ev-2',
  kind: 'inheritance_cash',
  when: { age: 70, spouse: 1 },
  amountToday: 200_000,
  recipient: 1,
};
const policy: FutureEventInput = {
  id: 'ev-3',
  kind: 'life_insurance',
  insured: 'joint_first',
  amount: 250_000,
  premiumYear: 720,
  endAge: 75,
};
const moneyIn: FutureEventInput = {
  id: 'ev-4',
  kind: 'extra_money_in',
  name: 'Consulting',
  when: { year: 2027 },
  amountToday: 20_000,
  recipient: 0,
  taxable: true,
  repeat: { everyYears: 1, until: { age: 70, spouse: 0 } },
};

/** The first message for the plan, or undefined when it passes. */
const problem = (p: unknown) => {
  const r = planSchema.safeParse(p);
  return r.success ? undefined : r.error.issues[0]!.message;
};

describe('futureEvents (Stage EV)', () => {
  it('accepts every kind', () => {
    expect(problem(plan({ futureEvents: [renovation, inheritance, policy, moneyIn] }))).toBe(
      undefined,
    );
  });

  it('is optional, so a plan from before Stage EV still passes', () => {
    expect(problem(plan())).toBeUndefined();
  });

  it(`allows at most ${MAX_FUTURE_EVENTS}`, () => {
    const many = Array.from({ length: MAX_FUTURE_EVENTS + 1 }, (_, i) => ({
      ...inheritance,
      id: `ev-${i + 1}`,
    }));
    expect(problem(plan({ futureEvents: many }))).toMatch(/At most 20/);
  });

  it('refuses a repeated or badly formed id', () => {
    expect(problem(plan({ futureEvents: [renovation, { ...inheritance, id: 'ev-1' }] }))).toBe(
      'Duplicate id',
    );
    expect(problem(plan({ futureEvents: [{ ...renovation, id: 'x' }] }))).toBe('Duplicate id');
  });

  it('refuses a renovation on a property that is not in the plan', () => {
    expect(problem(plan({ futureEvents: [{ ...renovation, assetId: 'home-9' }] }))).toBe(
      'Choose a property in the plan',
    );
  });

  it('refuses a repeat that ends before it starts', () => {
    const backwards = { ...moneyIn, repeat: { everyYears: 1, until: { year: 2026 } } };
    expect(problem(plan({ futureEvents: [backwards] }))).toMatch(/must end in or after/);
  });

  it('refuses a field the kind does not have', () => {
    expect(
      problem(plan({ futureEvents: [{ ...renovation, recipient: 0 } as never] })),
    ).toBeDefined();
  });
});

describe('the timing forms on a property (EV4)', () => {
  it('accepts a sale, downsize and purchase by age', () => {
    expect(problem(plan({ ownedAssets: [{ ...home, sale: { age: 75, spouse: 0 } }] }))).toBe(
      undefined,
    );
    expect(
      problem(
        plan({
          ownedAssets: [
            { ...home, downsize: { when: { age: 75, spouse: 0 }, toPriceToday: 500_000 } },
          ],
        }),
      ),
    ).toBeUndefined();
    const { valueToday: _v, ...later } = home;
    void _v;
    expect(
      problem(
        plan({
          ownedAssets: [
            { ...later, owned: { purchaseWhen: { age: 68, spouse: 1 }, priceToday: 400_000 } },
          ],
        }),
      ),
    ).toBeUndefined();
  });

  it('refuses a downsize with both a year and an age, or neither', () => {
    const both = { year: 2036, when: { age: 75, spouse: 0 as const }, toPriceToday: 1 };
    expect(problem(plan({ ownedAssets: [{ ...home, downsize: both }] }))).toMatch(/not both/);
    expect(problem(plan({ ownedAssets: [{ ...home, downsize: { toPriceToday: 1 } }] }))).toMatch(
      /not both/,
    );
  });

  it('keeps an age-timed sale inside the plan years', () => {
    expect(problem(plan({ ownedAssets: [{ ...home, sale: { age: 110, spouse: 0 } }] }))).toMatch(
      /plan's years/,
    );
  });
});

describe('a plan for one person (Stage S, EV4)', () => {
  const one = (extra: Partial<PlanInputs>) => {
    const p = plan(extra);
    return {
      ...p,
      spouses: [p.spouses[0]],
      ownedAssets: p.ownedAssets.map((a) => ({ ...a, owner: 0 as const })),
    };
  };

  it('refuses events that name spouse 2', () => {
    expect(problem(one({ futureEvents: [inheritance] }))).toBe(
      'A plan for one person has no spouse 2',
    );
    expect(problem(one({ futureEvents: [policy] }))).toBe(
      'In a plan for one person, the policy is on you',
    );
  });

  it('refuses a property timed by spouse 2 age', () => {
    expect(
      problem(one({ ownedAssets: [{ ...home, owner: 0, sale: { age: 80, spouse: 1 } }] })),
    ).toBe('A plan for one person has no spouse 2');
  });
});

describe('the draft shape (SC7)', () => {
  it('reads a draft with future events', () => {
    expect(draftSchema.safeParse({ ...completePlan(), futureEvents: [renovation] }).success).toBe(
      true,
    );
  });
});
