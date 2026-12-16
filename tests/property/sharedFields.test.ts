// G-SC2: random edits across scenarios; after each one the shared fields are
// equal in every scenario. Also checks that `syncShared`, `Field`'s notice and
// the file check answer through one list (`isSharedPath`).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { planFileProblem } from '../../src/state/persistence/planFileSchema';
import { isSharedPath, SHARED_PATHS, sharedOf, toPlanFile } from '../../src/state/scenarios';
import { createPlanStore } from '../../src/state/store';
import { completePlan, TODAY } from '../unit/helpers/draftPlan';

const cfg = loadConfig();

type Act =
  | { do: 'new' }
  | { do: 'open'; pick: number }
  | { do: 'delete'; pick: number }
  | { do: 'set'; path: string; value: unknown }
  | { do: 'rule'; value: number }
  | { do: 'household'; to: 'single' | 'couple' };

const act: fc.Arbitrary<Act> = fc.oneof(
  fc.constant<Act>({ do: 'new' }),
  fc.nat(5).map<Act>((pick) => ({ do: 'open', pick })),
  fc.nat(5).map<Act>((pick) => ({ do: 'delete', pick })),
  fc.record({
    do: fc.constant('set' as const),
    path: fc.constantFrom(
      'spouses.0.name',
      'spouses.1.name',
      'spouses.0.birthYear',
      'spouses.1.birthYear',
      'spouses.0.birthMonth',
      'spouses.0.sexAtBirth',
      'spouses.1.arrivedInCanadaYear',
      'spouses.0.retirementYear',
      'estate.legacyGoalToday',
    ),
    value: fc.oneof(fc.integer({ min: 1940, max: 2000 }), fc.constantFrom('Robin', 'Jo', 'F', 'M')),
  }),
  fc.integer({ min: 5000, max: 9000 }).map<Act>((value) => ({ do: 'rule', value })),
  fc.constantFrom<Act>({ do: 'household', to: 'single' }, { do: 'household', to: 'couple' }),
);

describe('shared fields across scenarios (G-SC2)', () => {
  it('are equal in every scenario after any sequence of edits', () => {
    fc.assert(
      fc.property(fc.array(act, { maxLength: 25 }), (acts) => {
        const store = createPlanStore({
          cfg,
          now: () => TODAY,
          initial: completePlan(),
          connect: () => ({ run() {}, stop() {}, dispose() {} }),
        });
        const st = () => store.getState();
        for (const a of acts) {
          const ids = st().scenarios.map((s) => s.id);
          if (a.do === 'new') st().newScenario();
          else if (a.do === 'open') st().openScenario(ids[a.pick % ids.length]!);
          else if (a.do === 'delete') st().deleteScenario(ids[a.pick % ids.length]!);
          else if (a.do === 'set') st().setInput(a.path, a.value);
          else if (a.do === 'rule') st().setRule('federal.tfsa.annual_limit', a.value);
          else st().setHousehold(a.to);
          const drafts = st().scenarios.map((s) =>
            s.id === st().openScenarioId ? st().inputs : s.inputs,
          );
          const first = JSON.stringify(sharedOf(drafts[0]!));
          for (const d of drafts) expect(JSON.stringify(sharedOf(d))).toBe(first);
          // The file autosave would write always passes the check.
          expect(
            planFileProblem(toPlanFile(st(), { appVersion: 't', now: TODAY })),
          ).toBeUndefined();
        }
      }),
      { numRuns: 60 },
    );
  });

  it('isSharedPath answers for every shared path and only those', () => {
    for (const p of SHARED_PATHS) expect(isSharedPath(p)).toBe(true);
    expect(isSharedPath('ruleOverrides.federal.tfsa.annual_limit')).toBe(true);
    expect(isSharedPath('spouses.0.retirementYear')).toBe(false);
    expect(isSharedPath('spouses.0.lifeExpectancyTarget')).toBe(false);
    expect(isSharedPath('estate.legacyGoalToday')).toBe(false);
  });
});
