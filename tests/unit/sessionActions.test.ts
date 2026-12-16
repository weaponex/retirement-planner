// Session pressure tests: random sequences of what a user can do in a session
// (edit fields, clear them, add and remove accounts, pensions and assets,
// switch mixes and spending modes, override and reset rules, load a plan,
// move between tabs), with engine replies that arrive late, out of order or as
// errors. After every step the store must stay consistent, and every plan it
// sends must be one the engine can run.
import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { MAX_OWNED_ASSETS } from '../../src/engine/constants';
import { engineError, runPlan } from '../../src/engine/index';
import type { PlanInputs, Result } from '../../src/engine/types';
import { emptyPlan } from '../../src/state/defaults';
import { getAt } from '../../src/state/draft';
import { exportPlan, importPlan } from '../../src/state/persistence/exportImport';
import { toPlanFile } from '../../src/state/scenarios';
import { readyToRun } from '../../src/state/readiness';
import { createPlanStore, RUN_DELAY_MS, statusOf, type PlanState } from '../../src/state/store';
import type { EngineCallbacks } from '../../src/worker/client';
import { completePlan, TODAY } from './helpers/draftPlan';

const cfg = loadConfig();
const RUNS = Number(process.env.SESSION_RUNS ?? 30);

type Action =
  | { do: 'set'; path: string; value: unknown }
  | { do: 'clear'; path: string }
  | { do: 'addAccount'; type: 'rrsp' | 'lira' | 'tfsa' | 'nonreg'; owner: 0 | 1 }
  | { do: 'addDc'; owner: 0 | 1 }
  | { do: 'removeAccount'; pick: number }
  | { do: 'accountMix'; pick: number; mixId: 'conservative' | 'balanced' | 'growth' | 'custom' }
  | { do: 'shareMix'; pick: number; on: boolean }
  | { do: 'addDb'; owner: 0 | 1 }
  | { do: 'removeDb'; pick: number }
  | { do: 'addAsset'; kind: 'home' | 'cottage' | 'rental' | 'vehicle' | 'other' }
  | { do: 'removeAsset'; pick: number }
  | { do: 'mix'; mixId: 'conservative' | 'balanced' | 'growth' | 'custom' }
  | { do: 'spendingMode'; mode: 'by_category' | 'one_total' }
  | { do: 'group'; value: number | null }
  | { do: 'assetCosts'; on: boolean }
  | { do: 'rule'; key: string; value: number }
  | { do: 'resetRule'; key: string }
  | { do: 'resetRules' }
  | { do: 'load'; which: 'complete' | 'empty' | 'roundTrip' }
  | { do: 'view'; view: PlanState['view'] }
  | { do: 'wait'; ms: number }
  | { do: 'reply'; kind: 'result' | 'stale' | 'error' | 'staleError' };

/** Fields a user types into, with values from sensible to absurd. */
const FIELDS: [string, fc.Arbitrary<unknown>][] = [
  ['spouses.0.birthYear', fc.oneof(fc.integer({ min: 1, max: 2100 }), fc.constant(null))],
  ['spouses.1.birthYear', fc.integer({ min: 1930, max: 2006 })],
  ['spouses.0.retirementYear', fc.oneof(fc.integer({ min: 1990, max: 2080 }), fc.constant(null))],
  ['spouses.1.retirementYear', fc.integer({ min: 2000, max: 2070 })],
  ['spouses.0.lifeExpectancyTarget', fc.integer({ min: 0, max: 130 })],
  ['spouses.1.lifeExpectancyTarget', fc.integer({ min: 60, max: 105 })],
  ['spouses.0.sexAtBirth', fc.constantFrom('F', 'M', null)],
  ['spouses.0.cppAt65Today', fc.oneof(fc.integer({ min: -100, max: 5000 }), fc.constant(null))],
  ['spouses.0.cppStartAge', fc.integer({ min: 55, max: 75 })],
  ['spouses.1.oasStartAge', fc.integer({ min: 60, max: 75 })],
  ['spouses.0.grossPayToday', fc.oneof(fc.integer({ min: 0, max: 500_000 }), fc.constant(null))],
  ['spouses.1.yearsInCanadaAt65', fc.integer({ min: 0, max: 47 })],
  [
    'spending.monthlyTotalToday',
    fc.oneof(fc.integer({ min: -10, max: 100_000 }), fc.constant(null)),
  ],
  ['spending.workingMonthlyToday', fc.integer({ min: 0, max: 20_000 })],
  ['spending.phases.0.fromYear', fc.integer({ min: 0, max: 70 })],
  ['spending.phases.1.keepPct', fc.integer({ min: -5, max: 120 })],
  ['spending.categories.groceries.monthlyToday', fc.integer({ min: 0, max: 3_000 })],
  ['estate.survivorPct', fc.integer({ min: 0, max: 110 })],
  ['estate.legacyGoalToday', fc.integer({ min: 0, max: 5_000_000 })],
  ['investing.mix.bonds', fc.integer({ min: 0, max: 100 })],
  ['investing.shapeId', fc.constantFrom('steady', 'gradual_shift', 'safety_first_regrow')],
  [
    'investing.presetId',
    fc.constantFrom('bonds_sheltered_first', 'growth_tax_free_first', 'own_mix'),
  ],
  ['investing.feeLevel', fc.constantFrom('index_etf', 'robo', 'advisor')],
  ['withdrawal.strategyId', fc.constantFrom('registered_last', 'fill_brackets', 'early_rrsp')],
  ['investing.returnOverride.bonds', fc.double({ min: -0.5, max: 0.5, noNaN: true })],
  ['withdrawal.bracketLevel', fc.constantFrom('first_bracket', 'oas_threshold')],
];

/** Optional fields the screens can empty (a tick box off, an estimate removed). */
const CLEARABLE = [
  'spouses.0.cppAt65Today',
  'spouses.1.grossPayToday',
  'spending.workingMonthlyToday',
  'investing.returnOverride.bonds',
];

const RULES = ['market.inflation', 'federal.oas.recovery.rate'];

const owner = fc.constantFrom<0 | 1>(0, 1);
const mixId = fc.constantFrom(...(['conservative', 'balanced', 'growth', 'custom'] as const));

const action: fc.Arbitrary<Action> = fc.oneof(
  {
    weight: 8,
    arbitrary: fc
      .constantFrom(...FIELDS)
      .chain(([path, v]) => v.map((value) => ({ do: 'set' as const, path, value }))),
  },
  {
    weight: 1,
    arbitrary: fc.constantFrom(...CLEARABLE).map((path) => ({ do: 'clear' as const, path })),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      do: fc.constant('addAccount' as const),
      type: fc.constantFrom(...(['rrsp', 'lira', 'tfsa', 'nonreg'] as const)),
      owner,
    }),
  },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('addDc' as const), owner }) },
  {
    weight: 1,
    arbitrary: fc.record({ do: fc.constant('removeAccount' as const), pick: fc.nat(9) }),
  },
  {
    weight: 1,
    arbitrary: fc.record({ do: fc.constant('accountMix' as const), pick: fc.nat(9), mixId }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      do: fc.constant('shareMix' as const),
      pick: fc.nat(9),
      on: fc.boolean(),
    }),
  },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('addDb' as const), owner }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('removeDb' as const), pick: fc.nat(3) }) },
  {
    weight: 2,
    arbitrary: fc.record({
      do: fc.constant('addAsset' as const),
      kind: fc.constantFrom(...(['home', 'cottage', 'rental', 'vehicle', 'other'] as const)),
    }),
  },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('removeAsset' as const), pick: fc.nat(7) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('mix' as const), mixId }) },
  {
    weight: 1,
    arbitrary: fc.record({
      do: fc.constant('spendingMode' as const),
      mode: fc.constantFrom(...(['by_category', 'one_total'] as const)),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      do: fc.constant('group' as const),
      value: fc.oneof(fc.integer({ min: 0, max: 5000 }), fc.constant(null)),
    }),
  },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('assetCosts' as const), on: fc.boolean() }) },
  {
    weight: 1,
    arbitrary: fc.record({
      do: fc.constant('rule' as const),
      key: fc.constantFrom(...RULES),
      value: fc.double({ min: 0, max: 0.1, noNaN: true }),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({ do: fc.constant('resetRule' as const), key: fc.constantFrom(...RULES) }),
  },
  { weight: 1, arbitrary: fc.constant({ do: 'resetRules' as const }) },
  {
    weight: 1,
    arbitrary: fc.record({
      do: fc.constant('load' as const),
      which: fc.constantFrom(...(['complete', 'empty', 'roundTrip'] as const)),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      do: fc.constant('view' as const),
      view: fc.constantFrom(
        ...([
          'household',
          'savings',
          'assets',
          'spending',
          'withdrawals',
          'estate',
          'results',
          'settings',
        ] as const),
      ),
    }),
  },
  {
    weight: 3,
    arbitrary: fc.record({
      do: fc.constant('wait' as const),
      ms: fc.constantFrom(0, 100, RUN_DELAY_MS - 1, RUN_DELAY_MS, 2_000),
    }),
  },
  {
    weight: 3,
    arbitrary: fc.record({
      do: fc.constant('reply' as const),
      kind: fc.constantFrom(...(['result', 'stale', 'error', 'staleError'] as const)),
    }),
  },
);

/** A store whose "Worker" queues runs, so the test decides when and how each reply arrives. */
function session(start: 'complete' | 'empty') {
  const runs: { inputs: PlanInputs; revision: number }[] = [];
  let cb!: EngineCallbacks;
  const store = createPlanStore({
    cfg,
    now: () => TODAY,
    initial: start === 'complete' ? completePlan() : emptyPlan(cfg, TODAY),
    connect(callbacks) {
      cb = callbacks;
      return { run: (inputs, revision) => runs.push({ inputs, revision }), dispose() {} };
    },
  });
  return { store, runs, cb: () => cb };
}

const results = new Map<string, Result>();
/** The engine's result for a sent plan; the same plan is run once. */
function resultFor(inputs: PlanInputs, revision: number): Result {
  const key = JSON.stringify(inputs);
  let r = results.get(key);
  if (!r) {
    r = runPlan(inputs, { revision: 0, appVersion: 'test', today: TODAY });
    results.set(key, r);
  }
  return { ...r, revision };
}

function apply(s: ReturnType<typeof session>, a: Action) {
  const st = s.store.getState();
  const accounts = st.inputs.accounts;
  const pickAccount = (n: number) => accounts[n % Math.max(1, accounts.length)]?.id ?? 'none';
  switch (a.do) {
    case 'set':
      return st.setInput(a.path, a.value);
    case 'clear':
      return st.clearInput(a.path);
    case 'addAccount':
      return st.addAccount(a.type, a.owner);
    case 'addDc':
      return st.addDcPension(a.owner);
    case 'removeAccount':
      return st.removeAccount(pickAccount(a.pick));
    case 'accountMix':
      return st.chooseAccountMix(pickAccount(a.pick), a.mixId);
    case 'shareMix':
      return st.shareAccountMix(pickAccount(a.pick), a.on);
    case 'addDb':
      return st.addDbPension(a.owner);
    case 'removeDb':
      return st.removeDbPension(
        st.inputs.dbPensions[a.pick % Math.max(1, st.inputs.dbPensions.length)]?.id ?? 'none',
      );
    case 'addAsset':
      return st.addOwnedAsset(a.kind);
    case 'removeAsset': {
      const assets = st.inputs.ownedAssets ?? [];
      return st.removeOwnedAsset(assets[a.pick % Math.max(1, assets.length)]?.id ?? 'none');
    }
    case 'mix':
      return st.chooseMix(a.mixId);
    case 'spendingMode':
      return st.setSpendingMode(a.mode);
    case 'group':
      return st.setGroupAmount('housing', ['rent_mortgage'], a.value);
    case 'assetCosts':
      return st.setAssetCostsExcluded(a.on);
    case 'rule':
      return st.setRule(a.key, a.value);
    case 'resetRule':
      return st.resetRule(a.key);
    case 'resetRules':
      return st.resetAllRules();
    case 'load': {
      if (a.which === 'complete') return st.loadPlan(completePlan());
      if (a.which === 'empty') return st.loadPlan(emptyPlan(cfg, TODAY));
      const file = exportPlan(toPlanFile(st, { appVersion: 'test', now: TODAY }), {
        appVersion: 'test',
        disclaimer: 'd',
        now: TODAY,
      });
      const back = importPlan(file.text, file.name);
      expect(back.ok).toBe(true);
      if (back.ok) {
        expect(back.file.scenarios[0]!.inputs).toEqual(JSON.parse(JSON.stringify(st.inputs)));
        st.loadPlan(back.file);
      }
      return;
    }
    case 'view':
      return st.setView(a.view);
    case 'wait':
      return vi.advanceTimersByTime(a.ms);
    case 'reply': {
      const last = s.runs.at(-1);
      if (!last) return;
      const older = s.runs.at(-2);
      if (a.kind === 'result') return s.cb().onResult(resultFor(last.inputs, last.revision));
      if (a.kind === 'stale' && older) {
        return s.cb().onResult(resultFor(older.inputs, older.revision));
      }
      if (a.kind === 'error') {
        return s.cb().onError(engineError(new Error('boom'), last.revision, 'test'));
      }
      if (a.kind === 'staleError' && older) {
        return s.cb().onError(engineError(new Error('boom'), older.revision, 'test'));
      }
    }
  }
}

/** What must hold after every step. */
function check(s: ReturnType<typeof session>, before: PlanState, a: Action) {
  const st = s.store.getState();
  const label = JSON.stringify(a);
  // The revision never goes back, and rises with every change to the inputs.
  expect(st.inputsRevision, label).toBeGreaterThanOrEqual(before.inputsRevision);
  if (st.inputs !== before.inputs) expect(st.inputsRevision, label).toBe(before.inputsRevision + 1);
  if (a.do === 'view' || a.do === 'wait' || a.do === 'reply') {
    expect(st.inputs, label).toBe(before.inputs);
  }
  // Missing is exactly what readiness says.
  const r = readyToRun(st.inputs, cfg);
  expect(st.missing.length === 0, label).toBe(r.ready);
  // The status follows the rules.
  expect(statusOf(st), label).toBe(
    !r.ready
      ? 'incomplete'
      : st.error?.revision === st.inputsRevision
        ? 'error'
        : st.result?.revision === st.inputsRevision
          ? 'up_to_date'
          : 'updating',
  );
  // A shown result is never newer than the inputs.
  if (st.result) expect(st.result.revision, label).toBeLessThanOrEqual(st.inputsRevision);
  // Ids stay unique; assets stay within the limit.
  const ids = st.inputs.accounts.map((x) => x.id);
  expect(new Set(ids).size, label).toBe(ids.length);
  const assets = st.inputs.ownedAssets ?? [];
  expect(assets.length, label).toBeLessThanOrEqual(MAX_OWNED_ASSETS);
  expect(new Set(assets.map((x) => x.id)).size, label).toBe(assets.length);
  for (const x of assets) expect(x.id.startsWith(`${x.kind}-`), label).toBe(true);
  // A shared mix names an account that exists, and every account has its mix.
  const from = st.inputs.investing.mixFromAccount;
  const src = from === undefined ? undefined : st.inputs.accounts.find((x) => x.id === from);
  if (from !== undefined) expect(src, label).toBeDefined();
  if (src !== undefined) {
    // An account without its own mix uses the plan's.
    const mixOf = (x: (typeof st.inputs.accounts)[number]) => x.mix ?? st.inputs.investing.mix;
    for (const x of st.inputs.accounts) {
      expect(mixOf(x), `${label} ${x.id}`).toEqual(mixOf(src));
    }
  }
  // Every value set is read back as set.
  if (a.do === 'set') expect(getAt(st.inputs, a.path), label).toEqual(a.value);
}

const steps = fc.array(action, { minLength: 1, maxLength: 40 });

describe(
  'random user sessions (session pressure tests)',
  { timeout: 60_000 + RUNS * 2_000 },
  () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it.each(['complete', 'empty'] as const)(
      'keeps the store consistent through any sequence of actions, from a %s plan',
      (start) => {
        fc.assert(
          fc.property(steps, (actions) => {
            const s = session(start);
            for (const a of actions) {
              const before = s.store.getState();
              apply(s, a);
              check(s, before, a);
            }
            // Every plan sent passes the schema, carries the revision it was sent
            // for, and the engine runs it.
            vi.advanceTimersByTime(RUN_DELAY_MS);
            let last = -1;
            for (const run of s.runs) {
              expect(run.revision).toBeGreaterThan(last);
              last = run.revision;
              expect(readyToRun(run.inputs as never, cfg).ready).toBe(true);
              expect(() => resultFor(run.inputs, run.revision)).not.toThrow();
            }
            // The last ready plan is sent once the edits stop.
            const st = s.store.getState();
            if (readyToRun(st.inputs, cfg).ready) {
              expect(s.runs.at(-1)?.revision).toBe(st.inputsRevision);
            }
          }),
          { numRuns: RUNS },
        );
      },
    );

    it('sends nothing until edits pause, then only the newest plan', () => {
      fc.assert(
        fc.property(
          fc.array(fc.integer({ min: 0, max: RUN_DELAY_MS - 1 }), { minLength: 1, maxLength: 20 }),
          (gaps) => {
            const s = session('complete');
            const sent = s.runs.length;
            gaps.forEach((gap, i) => {
              s.store.getState().setInput('spending.monthlyTotalToday', 4000 + i);
              vi.advanceTimersByTime(gap);
            });
            expect(s.runs).toHaveLength(sent);
            vi.advanceTimersByTime(RUN_DELAY_MS);
            expect(s.runs).toHaveLength(sent + 1);
            expect(s.runs.at(-1)!.inputs.spending.monthlyTotalToday).toBe(4000 + gaps.length - 1);
          },
        ),
        { numRuns: RUNS },
      );
    });

    it('shows the newest result whatever order the replies arrive in', () => {
      fc.assert(
        fc.property(fc.integer({ min: 2, max: 6 }), fc.infiniteStream(fc.nat()), (n, order) => {
          const s = session('complete');
          for (let i = 0; i < n; i++) {
            s.store.getState().setInput('spending.monthlyTotalToday', 4000 + i * 100);
            vi.advanceTimersByTime(RUN_DELAY_MS);
          }
          const replies = [...s.runs];
          const it = order[Symbol.iterator]();
          while (replies.length) {
            const k = it.next().value! % replies.length;
            const run = replies.splice(k, 1)[0]!;
            s.cb().onResult(resultFor(run.inputs, run.revision));
          }
          const st = s.store.getState();
          expect(st.result?.revision).toBe(st.inputsRevision);
          expect(statusOf(st)).toBe('up_to_date');
        }),
        { numRuns: RUNS },
      );
    });
  },
);
