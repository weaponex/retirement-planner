// Timing (Stage EV, EV4, EV5): a year, a spouse's age, the first death or the
// start of care, resolved to one calendar year for the engine and the screens.
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import type { OwnedAssetInput, PlanInputs } from '../../src/engine/types';
import {
  downsizeTiming,
  normalizeInputs,
  purchaseTiming,
  resolveWhen,
  type TimingContext,
} from '../../src/engine/units';
import { readyToRun } from '../../src/state/readiness';
import { completePlan } from './helpers/draftPlan';

const cfg = loadConfig();

/** Alex born 1961, dies 2053; Sam born 1963, dies 2058; plan starts 2026. */
function plan(): PlanInputs {
  const r = readyToRun(completePlan(), cfg);
  if (!r.ready) throw new Error('the test plan is not ready');
  return r.inputs;
}

const home = (extra: Partial<OwnedAssetInput>): OwnedAssetInput => ({
  id: 'home-1',
  kind: 'home',
  name: 'Home',
  owner: 'joint',
  owned: 'now',
  valueToday: 800_000,
  growth: { mode: 'inflation' },
  ...extra,
});

describe('resolveWhen (EV4)', () => {
  const ctx = plan();

  it('reads a year as itself and an age from the spouse birth year', () => {
    expect(resolveWhen({ year: 2031 }, ctx)).toBe(2031);
    expect(resolveWhen({ age: 70, spouse: 0 }, ctx)).toBe(2031);
    expect(resolveWhen({ age: 70, spouse: 1 }, ctx)).toBe(2033);
  });

  it('resolves an age past that spouse death to its calendar year (EV5)', () => {
    expect(resolveWhen({ age: 95, spouse: 0 }, ctx)).toBe(2056);
  });

  it('puts the first death on January 1 of the year after it', () => {
    expect(resolveWhen({ atFirstDeath: true }, ctx)).toBe(2054);
  });

  it('gives no year for care that never starts', () => {
    expect(resolveWhen({ whenCareStarts: true }, ctx)).toBeUndefined();
  });

  it('gives no year while a draft field is still empty', () => {
    const draft: TimingContext = {
      planStartYear: 2026,
      spouses: [{ birthYear: null, lifeExpectancyTarget: 90 }],
    };
    expect(resolveWhen({ age: 70, spouse: 0 }, draft)).toBeUndefined();
    expect(resolveWhen({ year: null }, draft)).toBeUndefined();
    expect(resolveWhen({ atFirstDeath: true }, draft)).toBeUndefined();
  });

  it('reads purchase and downsize timings through one adapter', () => {
    expect(purchaseTiming({ purchaseYear: 2030 })).toEqual({ year: 2030 });
    expect(purchaseTiming({ purchaseWhen: { age: 70, spouse: 0 } })).toEqual({
      age: 70,
      spouse: 0,
    });
    expect(downsizeTiming({ year: 2035 })).toEqual({ year: 2035 });
    expect(downsizeTiming({ when: { age: 72, spouse: 1 } })).toEqual({ age: 72, spouse: 1 });
  });
});

describe('the age forms in the engine (EV4)', () => {
  const eventsOf = (asset: OwnedAssetInput) =>
    normalizeInputs({ ...plan(), ownedAssets: [asset] }, cfg).assetEvents;

  it('gives an age-timed sale the same events as its year', () => {
    expect(eventsOf(home({ sale: { age: 75, spouse: 0 } }))).toEqual(
      eventsOf(home({ sale: { year: 2036 } })),
    );
  });

  it('gives an age-timed downsize the same events as its year', () => {
    expect(
      eventsOf(home({ downsize: { when: { age: 75, spouse: 0 }, toPriceToday: 500_000 } })),
    ).toEqual(eventsOf(home({ downsize: { year: 2036, toPriceToday: 500_000 } })));
  });

  it('gives an age-timed purchase the same events as its year', () => {
    const { valueToday: _v, ...later } = home({});
    void _v;
    const bought = (owned: OwnedAssetInput['owned']): OwnedAssetInput => ({ ...later, owned });
    expect(eventsOf(bought({ purchaseWhen: { age: 68, spouse: 1 }, priceToday: 400_000 }))).toEqual(
      eventsOf(bought({ purchaseYear: 2031, priceToday: 400_000 })),
    );
  });
});
