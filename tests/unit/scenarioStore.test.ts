// Saved scenarios in the store (design: Saved scenarios, parts 2 to 5; SC3,
// SC6, SC9, SC10, SC15).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import type { PlanInputs, Result, StressTestOutcome } from '../../src/engine/types';
import { setAt } from '../../src/state/draft';
import { createPlanStore, RUN_DELAY_MS } from '../../src/state/store';
import type { EngineCallbacks } from '../../src/worker/client';
import { completePlan } from './helpers/draftPlan';

const cfg = loadConfig();
const TODAY = new Date(2026, 10, 24);

interface Run {
  inputs: PlanInputs;
  revision: number;
  scenarioId: string;
  tips: boolean;
}

/** A store whose two clients record their runs; replies are sent by hand. */
function setup(initial = completePlan()) {
  const clients: { runs: Run[]; stops: number; disposed: boolean; cb: EngineCallbacks }[] = [];
  const store = createPlanStore({
    cfg,
    now: () => TODAY,
    initial,
    connect(cb) {
      const c = { runs: [] as Run[], stops: 0, disposed: false, cb };
      clients.push(c);
      return {
        run: (inputs, revision, scenarioId = 's1', opts) =>
          c.runs.push({ inputs, revision, scenarioId, tips: opts?.tips !== false }),
        stop: () => void (c.stops += 1),
        dispose: () => void (c.disposed = true),
      };
    },
  });
  const st = () => store.getState();
  const one = () => clients[0]!;
  const two = () => clients[1];
  /** Client #1 answers its latest run with a result, then stress tests. */
  const answerOpen = (stress: StressTestOutcome[] | null = []) => {
    const r = one().runs.at(-1)!;
    one().cb.onResult(fakeResult(r.revision), r.scenarioId);
    one().cb.onStressTests(stress, r.revision, r.scenarioId);
  };
  /** Client #2 answers its latest run. */
  const answerOther = (stress: StressTestOutcome[] | null = []) => {
    const r = two()!.runs.at(-1)!;
    two()!.cb.onResult(fakeResult(r.revision), r.scenarioId);
    two()!.cb.onStressTests(stress, r.revision, r.scenarioId);
  };
  return { store, st, clients, one, two, answerOpen, answerOther };
}

const fakeResult = (revision: number) =>
  ({
    revision,
    goals: { spending: { met: true }, legacy: { afterTaxLegacyToday: 1 } },
    plan: { summary: { lifetimeTaxToday: 1, clawbackYears: 0 } },
    warnings: [],
  }) as unknown as Result;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('new, open, rename and delete', () => {
  it('names new scenarios "Scenario 2", then "Scenario 3", opens each and refuses a fourth', () => {
    const { st } = setup();
    expect(st().scenarios.map((s) => s.name)).toEqual(['Scenario 1']);
    expect(st().newScenario()).toBe('s2');
    expect(st().openScenarioId).toBe('s2');
    expect(st().newScenario()).toBe('s3');
    expect(st().scenarios.map((s) => s.name)).toEqual(['Scenario 1', 'Scenario 2', 'Scenario 3']);
    expect(st().newScenario()).toBeUndefined();
    expect(st().scenarios).toHaveLength(3);
  });

  it('renames with the name rules, and refuses deleting the last one', () => {
    const { st } = setup();
    st().newScenario();
    expect(st().renameScenario('s2', '  Sell the cottage  ')).toBeUndefined();
    expect(st().scenarios[1]!.name).toBe('Sell the cottage');
    expect(st().renameScenario('s1', 'sell THE cottage')).toMatch(/Another scenario/);
    expect(st().renameScenario('s1', '')).toMatch(/Enter a name/);
    expect(st().renameScenario('s1', 'x'.repeat(41))).toMatch(/40/);
    st().deleteScenario('s2');
    expect(st().scenarios.map((s) => s.id)).toEqual(['s1']);
    expect(st().openScenarioId).toBe('s1');
    st().deleteScenario('s1');
    expect(st().scenarios).toHaveLength(1);
  });

  it('keeps each scenario’s own inputs when switching', () => {
    const { st } = setup();
    st().newScenario();
    st().setInput('estate.legacyGoalToday', 123_000);
    st().openScenario('s1');
    expect(st().inputs.estate.legacyGoalToday).not.toBe(123_000);
    st().openScenario('s2');
    expect(st().inputs.estate.legacyGoalToday).toBe(123_000);
  });
});

describe('the second client (SC9)', () => {
  it('connects at the second scenario and is disposed at the return to one', () => {
    const { st, clients } = setup();
    expect(clients).toHaveLength(1);
    st().newScenario();
    expect(clients).toHaveLength(2);
    st().deleteScenario('s1');
    expect(clients[1]!.disposed).toBe(true);
  });

  it('fills the stress tests of a scenario left before its third message', () => {
    const { st, one, two } = setup();
    st().newScenario(); // opens s2; s1's result is still to come
    const r = one().runs.at(-1)!;
    expect(r.scenarioId).toBe('s2');
    one().cb.onResult(fakeResult(r.revision), 's2');
    // s1 had no result: client #2 runs it, without tips.
    expect(two()!.runs.at(-1)).toMatchObject({ scenarioId: 's1', tips: false });
    two()!.cb.onResult(fakeResult(0), 's1');
    expect(st().others.s1!.result).toBeDefined();
    expect(st().others.s1!.stressTests).toBeUndefined();
    two()!.cb.onStressTests([], 0, 's1');
    expect(st().others.s1!.stressTests).toEqual([]);
  });

  it('an edit to the open scenario sends nothing to client #2 and stops none of its runs', () => {
    const { st, one, two, answerOpen } = setup();
    answerOpen();
    st().newScenario();
    st().newScenario(); // s3 open; s2 still to run
    answerOpen();
    const sent = two()!.runs.length;
    const stops = two()!.stops;
    st().setInput('estate.legacyGoalToday', 5);
    vi.advanceTimersByTime(RUN_DELAY_MS);
    expect(two()!.runs).toHaveLength(sent);
    expect(two()!.stops).toBe(stops);
    expect(one().runs.at(-1)!.scenarioId).toBe('s3');
  });

  it('runs the other scenarios in list order after a shared edit, once the open one’s first message arrives', () => {
    const { st, one, two, answerOpen, answerOther } = setup();
    answerOpen();
    st().newScenario();
    answerOpen();
    st().newScenario();
    answerOpen();
    st().openScenario('s1');
    answerOpen();
    while (
      two()!.runs.length > 0 &&
      st().scenarios.some((s) => s.id !== 's1' && !st().others[s.id]?.stressTests)
    ) {
      answerOther();
    }
    const before = two()!.runs.length;
    st().setRule('federal.tfsa.annual_limit', 8000);
    // The gate is closed until the open scenario's first message.
    expect(two()!.runs).toHaveLength(before);
    vi.advanceTimersByTime(RUN_DELAY_MS);
    const r = one().runs.at(-1)!;
    one().cb.onResult(fakeResult(r.revision), 's1');
    expect(two()!.runs.at(-1)!.scenarioId).toBe('s2');
    answerOther();
    expect(two()!.runs.at(-1)!.scenarioId).toBe('s3');
  });

  it('drops a reply for a deleted scenario, or for an older change', () => {
    const { st, two, answerOpen } = setup();
    answerOpen();
    st().newScenario();
    st().newScenario(); // s3 open
    const r = two()!.runs.at(-1)!;
    st().deleteScenario(r.scenarioId);
    two()!.cb.onResult(fakeResult(r.revision), r.scenarioId);
    expect(st().others[r.scenarioId]).toBeUndefined();
    const left = st().scenarios.find((s) => s.id !== 's3')!.id;
    two()!.cb.onResult(fakeResult(-5), left);
    expect(st().others[left]?.result?.revision).not.toBe(-5);
  });
});

describe('opening a scenario (SC10)', () => {
  it('shows a current cached result at once, keeps its stress tests, and sets no previous result or summary', () => {
    const { st, one, answerOpen } = setup();
    answerOpen([{ id: 'plan' } as StressTestOutcome]);
    st().newScenario();
    answerOpen();
    st().openScenario('s1');
    expect(st().result?.revision).toBe(st().inputsRevision);
    expect(st().stressTests).toEqual([{ id: 'plan' }]);
    // Client #1 reruns it for its tips; the cached stress tests stay.
    const r = one().runs.at(-1)!;
    expect(r).toMatchObject({ scenarioId: 's1', tips: true });
    one().cb.onResult(fakeResult(r.revision), 's1');
    expect(st().stressTests).toEqual([{ id: 'plan' }]);
    expect(st().previousResult).toBeUndefined();
    expect(st().summary).toBeUndefined();
  });

  it('never shows a late reply from the scenario just left on the new one', () => {
    const { st, one } = setup();
    const r1 = one().runs.at(-1)!;
    st().newScenario();
    one().cb.onResult(fakeResult(r1.revision), 's1');
    one().cb.onError(
      { revision: r1.revision, appVersion: 'x', kind: 'unexpected', message: 'late' },
      's1',
    );
    expect(st().result).toBeUndefined();
    expect(st().error).toBeUndefined();
    expect(one().stops).toBeGreaterThan(0);
  });
});

describe('shared fields (SC3)', () => {
  it('a shared edit (name, birth year, Settings) reaches every scenario', () => {
    const { st } = setup();
    st().newScenario();
    st().setInput('spouses.0.name', 'Robin');
    st().setRule('federal.tfsa.annual_limit', 8000);
    for (const s of st().scenarios) {
      expect(s.inputs.spouses[0]!.name).toBe('Robin');
      expect(Object.keys(s.inputs.ruleOverrides ?? {})).toEqual(['federal.tfsa.annual_limit']);
    }
  });

  it('a birth year +1 moves every scenario’s retirement year +1; a month change moves none', () => {
    const { st } = setup();
    st().newScenario();
    st().setInput('spouses.0.retirementYear', st().inputs.spouses[0]!.retirementYear! + 3);
    const before = st().scenarios.map((s) => s.inputs.spouses[0]!.retirementYear!);
    st().setInput('spouses.0.birthYear', st().inputs.spouses[0]!.birthYear! + 1);
    expect(st().scenarios.map((s) => s.inputs.spouses[0]!.retirementYear)).toEqual(
      before.map((y) => y + 1),
    );
    st().setInput('spouses.0.birthMonth', 7);
    expect(st().scenarios.map((s) => s.inputs.spouses[0]!.retirementYear)).toEqual(
      before.map((y) => y + 1),
    );
  });

  it('refuses one person when another scenario has a spouse-2 item, naming that scenario', () => {
    const { st } = setup();
    st().newScenario();
    st().renameScenario('s2', 'Keep the cottage');
    st().addOwnedAsset('cottage');
    st().setInput('ownedAssets.cottage-1.owner', 1);
    st().openScenario('s1');
    const blocks = st().setHousehold('single');
    expect(blocks.map((b) => b.label)).toContain('Cottage, owned by Sam, in Keep the cottage');
    expect(blocks.find((b) => b.label.endsWith('Keep the cottage'))!.scenarioId).toBe('s2');
    expect(st().inputs.spouses).toHaveLength(2);
  });

  it('switching to one person and back carries to every scenario', () => {
    const { st } = setup(
      setAt(
        completePlan(),
        'accounts',
        completePlan().accounts.filter((a) => a.owner === 0 || a.balanceToday === 0),
      ),
    );
    st().newScenario();
    expect(st().setHousehold('single')).toEqual([]);
    expect(st().scenarios.every((s) => s.inputs.spouses.length === 1)).toBe(true);
    st().setHousehold('couple');
    const [a, b] = st().scenarios;
    expect(a!.inputs.spouses).toHaveLength(2);
    expect(b!.inputs.spouses[1]).toEqual(a!.inputs.spouses[1]);
    expect(b!.inputs.accounts.filter((x) => x.owner === 1).map((x) => x.id)).toEqual(
      a!.inputs.accounts.filter((x) => x.owner === 1).map((x) => x.id),
    );
  });

  it('never reuses an id across scenarios (SC6)', () => {
    const { st } = setup();
    st().newScenario();
    st().addDbPension(0);
    st().openScenario('s1');
    st().addDbPension(0);
    expect(st().inputs.dbPensions.map((d) => d.id)).toEqual(['db-0-2']);
  });
});

describe('export tracking (SC15)', () => {
  it('new, open, rename and delete set changedSinceExport; markExported clears it', () => {
    const { st } = setup();
    st().markExported(TODAY);
    expect(st().changedSinceExport).toBe(false);
    for (const act of [
      () => st().newScenario(),
      () => st().openScenario('s1'),
      () => st().renameScenario('s2', 'B'),
      () => st().deleteScenario('s2'),
    ]) {
      st().markExported(TODAY);
      act();
      expect(st().changedSinceExport).toBe(true);
    }
  });

  it('Import starts with no export date, while another tab’s Reload keeps it', () => {
    const { st } = setup();
    const file = {
      schemaVersion: 2 as const,
      scenarios: [{ id: 's1' as const, name: 'A', inputs: completePlan() }],
      openScenarioId: 's1' as const,
      meta: { savedAt: '2026-11-01T00:00:00Z', lastExportedAt: '2026-11-02T00:00:00Z' },
    };
    st().loadPlan(file);
    expect(st().lastExportedAt).toBeUndefined();
    st().loadPlan(file, { keepExportDate: true });
    expect(st().lastExportedAt).toBe('2026-11-02T00:00:00Z');
    expect(st().changedSinceExport).toBe(false);
  });
});
