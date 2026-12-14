// The plan store (design file 42; Components and data flow): one source of
// truth for the plan's inputs and its latest results. Every action that
// changes the inputs raises `inputsRevision`; 500 ms after the last change a
// ready plan is sent to the engine Worker; a reply for an older revision is
// dropped.
import { scaleRetirementSpending } from './spendingScale';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Config } from '../engine/config/load';
import { MAX_OWNED_ASSETS } from '../engine/constants';
import type {
  AccountType,
  AssetKind,
  EngineError,
  Owner,
  Result,
  ScenarioOutcome,
  Tips,
} from '../engine/types';
import type { EngineCallbacks, EngineClient } from '../worker/client';
import { changeSummary, type ChangeSummary } from './changeSummary';
import { groupOf } from './categories';
import {
  defaultLifeExpectancy,
  emptyPlan,
  emptySpouse,
  newAccount,
  newOwnedAsset,
  STARTING_ACCOUNT_TYPES,
  startingMix,
} from './defaults';
import { deleteAt, getAt, setAt, type PlanDraft } from './draft';
import { readyToRun, type Missing } from './readiness';
import { BIRTH_YEAR_MIN, latestBirthYear } from './persistence/planSchema';

export const RUN_DELAY_MS = 500;

export type TabId =
  'household' | 'savings' | 'assets' | 'spending' | 'withdrawals' | 'estate' | 'results';
export type View = TabId | 'settings';
export type Status = 'incomplete' | 'updating' | 'up_to_date' | 'error';
export type Household = 'single' | 'couple';

/** Something spouse 2 owns, which stops a switch to one person (S2). */
export interface HouseholdBlock {
  /** The item's input path, for a link: `accounts.<id>`, `dbPensions.<i>` or `ownedAssets.<id>`. */
  path: string;
  /** What it is, as the list shows it. */
  label: string;
}

export type SaveProblem = 'failed' | 'not_kept';

/** The charts whose scale is held for the visit: the income chart and the account bars. */
export type HeldChart = 'income' | 'accounts';

export interface PlanState {
  inputs: PlanDraft;
  inputsRevision: number;
  result?: Result | undefined;
  tips?: Tips | undefined;
  /** What if's runs for the current result (WI1); null when they failed. */
  scenarios?: ScenarioOutcome[] | null | undefined;
  previousResult?: Result | undefined;
  summary?: ChangeSummary | undefined;
  /** Input paths edited since the last result. */
  edits: string[];
  editedAt?: number | undefined;
  /** The last change was a plan load: the next result has no change summary. */
  loaded: boolean;
  missing: Missing[];
  error?: EngineError | undefined;
  view: View;
  /** An input path or rule key to scroll to and focus. */
  focus?: string | undefined;
  /**
   * Stage 7: why the plan isn't safely kept in this browser: a save failed, or the
   * browser won't keep the data. Export is the lasting copy.
   */
  saveProblem?: SaveProblem | undefined;
  /** Stage 7: a newer plan another tab saved, offered to reload. */
  otherTabPlan?: PlanDraft | undefined;
  /**
   * The tops of the income chart's and the account bars' scales, held for the
   * visit so the bars don't jump when amounts fall; empty until a chart is
   * drawn, and again after a plan load.
   */
  chartTops: Partial<Record<HeldChart, number>>;

  setInput(path: string, value: unknown): void;
  clearInput(path: string): void;
  setRule(key: string, value: number): void;
  resetRule(key: string): void;
  /** Removes every rule override. */
  resetAllRules(): void;
  loadPlan(inputs: PlanDraft): void;
  /** Raises a chart's held scale to `top`; never lowers it. */
  holdChartTop(chart: HeldChart, top: number): void;
  chooseMix(mixId: 'conservative' | 'balanced' | 'growth' | 'custom'): void;
  setSpendingMode(mode: 'by_category' | 'one_total'): void;
  addAccount(type: AccountType, owner: Owner): void;
  /** A defined contribution pension, held as a LIRA (AR-S6). */
  addDcPension(owner: Owner): void;
  /** Sets an account's mix to a starting mix, or marks it custom (AR-S3). */
  chooseAccountMix(id: string, mixId: 'conservative' | 'balanced' | 'growth' | 'custom'): void;
  /**
   * Turns on or off "Use this mix for every account" for account `id` (AR2-S1).
   * On: every account takes its mix and follows it. Off: each keeps its mix.
   */
  shareAccountMix(id: string, on: boolean): void;
  /** Sets a group's own monthly amount, clearing its categories; null clears it (AR-P1). */
  setGroupAmount(groupId: string, categoryIds: readonly string[], value: number | null): void;
  /**
   * Sets the spending to `from` with every retirement living cost multiplied by
   * `k` (the Results spending slider, RA3). The slider passes the spending as it
   * was when the drag began, so rounding never builds up.
   */
  scaleSpending(from: PlanDraft['spending'], k: number): void;
  removeAccount(id: string): void;
  addDbPension(owner: Owner): void;
  removeDbPension(index: number): void;
  /** Adds an asset with its kind's defaults; nothing past MAX_OWNED_ASSETS (A3). Returns its id. */
  addOwnedAsset(kind: AssetKind): string | undefined;
  removeOwnedAsset(id: string): void;
  /** The A4 tick: "Asset costs are not included" in Spending. */
  setAssetCostsExcluded(on: boolean): void;
  setView(view: View, focus?: string): void;
  setSaveProblem(problem: SaveProblem | undefined): void;
  offerOtherTab(inputs: PlanDraft): void;
  /** Reloads the other tab's plan, or keeps this one (which then saves over it). */
  answerOtherTab(choice: 'reload' | 'keep'): void;
  /**
   * One person or two (S2). To one person: refused while spouse 2 owns
   * anything, returning what (an empty starting account owns nothing and is
   * removed); otherwise spouse 2 is removed. To two: a new spouse 2 with the
   * new-plan defaults. Returns [] when done.
   */
  setHousehold(to: Household): HouseholdBlock[];
}

export function statusOf(
  s: Pick<PlanState, 'missing' | 'error' | 'result' | 'inputsRevision'>,
): Status {
  if (s.missing.length > 0) return 'incomplete';
  if (s.error && s.error.revision === s.inputsRevision) return 'error';
  if (s.result && s.result.revision === s.inputsRevision) return 'up_to_date';
  return 'updating';
}

export interface StoreOptions {
  cfg: Config;
  /** Connects to the engine; the app passes a Worker client, tests a fake. */
  connect(callbacks: EngineCallbacks): EngineClient;
  now?: () => Date;
  initial?: PlanDraft;
}

export type PlanStore = StoreApi<PlanState>;

type DraftAccount = PlanDraft['accounts'][number];

const SPOUSE_KEYS = /^spouses\.(\d)\.(birthYear|sexAtBirth)$/;

export function createPlanStore(options: StoreOptions): PlanStore {
  const { cfg } = options;
  const now = options.now ?? (() => new Date());
  let timer: ReturnType<typeof setTimeout> | undefined;

  const store = createStore<PlanState>()((set, get) => {
    /** Fills a spouse's empty life expectancy target once birth year and sex are set. */
    function fillLifeExpectancy(inputs: PlanDraft, path: string): PlanDraft {
      const m = SPOUSE_KEYS.exec(path);
      if (!m) return inputs;
      const i = Number(m[1]);
      const s = inputs.spouses[i]!;
      if (s.lifeExpectancyTarget !== null || s.birthYear === null || s.sexAtBirth === null) {
        return inputs;
      }
      // The birth year is saved as it is typed: wait for a full year in range, or
      // the first digit ("1") would fill a target of the plan's start year.
      if (s.birthYear < BIRTH_YEAR_MIN || s.birthYear > latestBirthYear(inputs.planStartYear!)) {
        return inputs;
      }
      const age = inputs.planStartYear! - s.birthYear;
      return setAt(
        inputs,
        `spouses.${i}.lifeExpectancyTarget`,
        defaultLifeExpectancy(s.sexAtBirth, age, cfg),
      );
    }

    function send() {
      timer = undefined;
      const s = get();
      const r = readyToRun(s.inputs, cfg);
      if (!r.ready) {
        set({ missing: r.missing });
        return;
      }
      set({ missing: [] });
      client.run(r.inputs, s.inputsRevision);
    }

    /** Replaces the inputs, raises the revision and schedules a run. */
    function change(inputs: PlanDraft, editPath: string | undefined, loaded = false) {
      const s = get();
      const r = readyToRun(inputs, cfg);
      set({
        inputs,
        inputsRevision: s.inputsRevision + 1,
        edits: editPath ? [...s.edits, editPath] : loaded ? [] : s.edits,
        editedAt: now().getTime(),
        loaded,
        missing: r.ready ? [] : r.missing,
      });
      if (timer) clearTimeout(timer);
      if (r.ready) timer = setTimeout(send, RUN_DELAY_MS);
    }

    /**
     * After account `id`'s mix changed (AR2-S1): when it is the account every
     * mix follows, copies its mix to every account; when another account
     * follows, that account leaves the shared mix and the toggle turns off.
     */
    function syncMixes(inputs: PlanDraft, id: string): PlanDraft {
      const from = inputs.investing.mixFromAccount;
      if (from === undefined) return inputs;
      if (from !== id) return deleteAt(inputs, 'investing.mixFromAccount');
      return copyMix(inputs, id);
    }

    /**
     * `a` with the mix of `src`. A `src` with no mix of its own uses the
     * plan's mix, so `a` drops its own and uses the plan's too (F3).
     */
    function mixOf(a: DraftAccount, src: DraftAccount): DraftAccount {
      const out = { ...a };
      if (src.mixId !== undefined) out.mixId = src.mixId;
      else delete out.mixId;
      if (src.mix !== undefined) out.mix = { ...src.mix };
      else delete out.mix;
      return out;
    }

    /** Gives every account the mix of account `id`. */
    function copyMix(inputs: PlanDraft, id: string): PlanDraft {
      const src = inputs.accounts.find((a) => a.id === id);
      if (!src) return inputs;
      const accounts = inputs.accounts.map((a) => (a.id === id ? a : mixOf(a, src)));
      return { ...inputs, accounts };
    }

    /** A new account follows the shared mix while the toggle is on. */
    function withSharedMix(inputs: PlanDraft, account: DraftAccount): DraftAccount {
      const src = inputs.accounts.find((a) => a.id === inputs.investing.mixFromAccount);
      return src ? mixOf(account, src) : account;
    }

    function nextAccountId(type: AccountType, owner: Owner): string {
      const taken = new Set(get().inputs.accounts.map((a) => a.id));
      let n = 1;
      while (taken.has(`${type}-${owner}-${n}`)) n += 1;
      return `${type}-${owner}-${n}`;
    }

    const initial = options.initial ?? emptyPlan(cfg, now());
    const r0 = readyToRun(initial, cfg);
    return {
      inputs: initial,
      inputsRevision: 0,
      edits: [],
      loaded: true,
      missing: r0.ready ? [] : r0.missing,
      view: 'household',
      chartTops: {},

      setInput(path, value) {
        let inputs = get().inputs;
        // A new birth year keeps the retirement age (AR-H1).
        const birth = /^spouses\.(\d)\.birthYear$/.exec(path);
        if (birth) {
          const sp = inputs.spouses[Number(birth[1])]!;
          if (sp.birthYear !== null && sp.retirementYear !== null && typeof value === 'number') {
            inputs = setAt(
              inputs,
              `spouses.${birth[1]}.retirementYear`,
              sp.retirementYear - sp.birthYear + value,
            );
          }
        }
        // An item's amount replaces its group's own amount (AR-P1).
        const cat = /^spending\.categories\.([a-z_]+)\.monthlyToday$/.exec(path);
        if (cat && inputs.spending.groupsMonthlyToday) {
          const group = groupOf(cat[1]!);
          if (group && group in inputs.spending.groupsMonthlyToday) {
            inputs = deleteAt(inputs, `spending.groupsMonthlyToday.${group}`);
          }
        }
        inputs = fillLifeExpectancy(setAt(inputs, path, value), path);
        // An account's mix may be the one every account follows (AR2-S1).
        const mix = /^accounts\.([^.]+)\.(mix|mixId)(\.|$)/.exec(path);
        if (mix) inputs = syncMixes(inputs, mix[1]!);
        change(inputs, path);
      },
      clearInput(path) {
        change(deleteAt(get().inputs, path), path);
      },
      setRule(key, value) {
        const overrides = { ...(get().inputs.ruleOverrides ?? {}) };
        overrides[key] = { value, defaultTaxYear: cfg.taxYear };
        change({ ...get().inputs, ruleOverrides: overrides }, `ruleOverrides.${key}`);
      },
      resetRule(key) {
        const overrides = { ...(get().inputs.ruleOverrides ?? {}) };
        delete overrides[key];
        change({ ...get().inputs, ruleOverrides: overrides }, `ruleOverrides.${key}`);
      },
      resetAllRules() {
        change({ ...get().inputs, ruleOverrides: {} }, 'ruleOverrides');
      },
      setSaveProblem(problem) {
        set({ saveProblem: problem });
      },
      offerOtherTab(inputs) {
        set({ otherTabPlan: inputs });
      },
      answerOtherTab(choice) {
        const theirs = get().otherTabPlan;
        set({ otherTabPlan: undefined });
        if (choice === 'reload' && theirs) get().loadPlan(theirs);
        // Keeping this version saves it again, over the other tab's: a new copy of
        // the same inputs, which autosave writes; nothing reruns.
        else set({ inputs: { ...get().inputs } });
      },
      loadPlan(inputs) {
        set({
          result: undefined,
          tips: undefined,
          scenarios: undefined,
          previousResult: undefined,
          summary: undefined,
          chartTops: {},
        });
        change(inputs, undefined, true);
      },
      holdChartTop(chart, top) {
        const tops = get().chartTops;
        if (top > (tops[chart] ?? 0)) set({ chartTops: { ...tops, [chart]: top } });
      },
      chooseMix(mixId) {
        let inputs = setAt(get().inputs, 'investing.mixId', mixId);
        if (mixId !== 'custom') inputs = setAt(inputs, 'investing.mix', startingMix(mixId, cfg));
        change(inputs, 'investing.mixId');
      },
      setSpendingMode(mode) {
        let inputs = setAt(get().inputs, 'spending.mode', mode);
        const sp = inputs.spending;
        if (mode === 'one_total' && sp.monthlyTotalToday === null) {
          const sum = Object.values(sp.categories).reduce((a, c) => a + (c.monthlyToday ?? 0), 0);
          inputs = setAt(inputs, 'spending.monthlyTotalToday', sum);
        }
        change(inputs, 'spending.mode');
      },
      addAccount(type, owner) {
        const inputs = get().inputs;
        const account = withSharedMix(
          inputs,
          newAccount(type, owner, nextAccountId(type, owner), cfg),
        );
        change({ ...inputs, accounts: [...inputs.accounts, account] }, 'accounts');
      },
      addDcPension(owner) {
        const inputs = get().inputs;
        const account = withSharedMix(inputs, {
          ...newAccount('lira', owner, nextAccountId('lira', owner), cfg),
          dcPension: true,
          employerContributionToday: 0,
        });
        change({ ...inputs, accounts: [...inputs.accounts, account] }, 'accounts');
      },
      chooseAccountMix(id, mixId) {
        const i = get().inputs.accounts.findIndex((a) => a.id === id);
        if (i < 0) return;
        let inputs = setAt(get().inputs, `accounts.${id}.mixId`, mixId);
        if (mixId !== 'custom')
          inputs = setAt(inputs, `accounts.${id}.mix`, startingMix(mixId, cfg));
        change(syncMixes(inputs, id), `accounts.${id}.mixId`);
      },
      shareAccountMix(id, on) {
        const inputs = get().inputs;
        if (!on) {
          // Every account keeps the mix it has (AR2-S1).
          if (inputs.investing.mixFromAccount === id) {
            change(deleteAt(inputs, 'investing.mixFromAccount'), 'investing.mixFromAccount');
          }
          return;
        }
        if (!inputs.accounts.some((a) => a.id === id)) return;
        change(
          copyMix(setAt(inputs, 'investing.mixFromAccount', id), id),
          'investing.mixFromAccount',
        );
      },
      scaleSpending(from, k) {
        if (!Number.isFinite(k) || k < 0) return;
        const inputs = get().inputs;
        change(
          { ...inputs, spending: scaleRetirementSpending(from, k) },
          'spending.monthlyTotalToday',
        );
      },
      setGroupAmount(groupId, categoryIds, value) {
        let inputs = get().inputs;
        const groups = { ...(inputs.spending.groupsMonthlyToday ?? {}) };
        if (value === null) {
          delete groups[groupId];
        } else {
          groups[groupId] = value;
          for (const id of categoryIds) {
            inputs = setAt(inputs, `spending.categories.${id}`, { monthlyToday: 0 });
          }
        }
        inputs = setAt(inputs, 'spending.groupsMonthlyToday', groups);
        change(inputs, `spending.groupsMonthlyToday.${groupId}`);
      },
      removeAccount(id) {
        let inputs = get().inputs;
        const accounts = inputs.accounts.filter((a) => a.id !== id);
        if (inputs.investing.mixFromAccount === id) {
          inputs = deleteAt(inputs, 'investing.mixFromAccount');
        }
        change({ ...inputs, accounts }, 'accounts');
      },
      addDbPension(owner) {
        const db: PlanDraft['dbPensions'][number] = {
          owner,
          lifetimeAnnualToday: null,
          startAge: 65,
          indexing: 'full',
          survivorPct: 60,
        };
        change({ ...get().inputs, dbPensions: [...get().inputs.dbPensions, db] }, 'dbPensions');
      },
      removeDbPension(index) {
        const dbPensions = get().inputs.dbPensions.filter((_, i) => i !== index);
        change({ ...get().inputs, dbPensions }, 'dbPensions');
      },
      addOwnedAsset(kind) {
        const inputs = get().inputs;
        const assets = inputs.ownedAssets ?? [];
        if (assets.length >= MAX_OWNED_ASSETS) return undefined;
        const used = assets
          .map((a) => a.id)
          .filter((id) => id.startsWith(`${kind}-`))
          .map((id) => Number(id.slice(kind.length + 1)))
          .filter((n) => Number.isFinite(n));
        const id = `${kind}-${Math.max(0, ...used) + 1}`;
        const asset = newOwnedAsset(kind, id);
        // One person owns everything (S2).
        if (inputs.spouses.length === 1) asset.owner = 0;
        change({ ...inputs, ownedAssets: [...assets, asset] }, 'ownedAssets');
        return id;
      },
      removeOwnedAsset(id) {
        const inputs = get().inputs;
        const ownedAssets = (inputs.ownedAssets ?? []).filter((a) => a.id !== id);
        change({ ...inputs, ownedAssets }, 'ownedAssets');
      },
      setAssetCostsExcluded(on) {
        change(
          setAt(get().inputs, 'spending.assetCostsExcluded', on),
          'spending.assetCostsExcluded',
        );
      },
      setView(view, focus) {
        set({ view, focus });
      },
      setHousehold(to) {
        const inputs = get().inputs;
        if (to === 'couple') {
          if (inputs.spouses.length === 2) return [];
          const [one] = inputs.spouses;
          const me = { ...one } as PlanDraft['spouses'][0];
          // Survivor income is only for one person (SS7).
          delete me.survivorIncome;
          const accounts = [
            ...inputs.accounts,
            ...STARTING_ACCOUNT_TYPES.map((t) => newAccount(t, 1, `${t}-1-1`, cfg)),
          ];
          change({ ...inputs, spouses: [me, emptySpouse('Spouse 2')], accounts }, 'spouses');
          return [];
        }
        if (inputs.spouses.length === 1) return [];
        const blocks = householdBlocks(inputs);
        if (blocks.length > 0) return blocks;
        const [first] = inputs.spouses;
        // The new-plan name "Spouse 1" becomes empty, shown as "You".
        const one = first.name === 'Spouse 1' ? { ...first, name: '' } : first;
        const accounts = inputs.accounts.filter((a) => a.owner === 0);
        let next: PlanDraft = { ...inputs, spouses: [one], accounts };
        if (accounts.every((a) => a.id !== inputs.investing.mixFromAccount)) {
          next = deleteAt(next, 'investing.mixFromAccount');
        }
        change(next, 'spouses');
        return [];
      },
    };
  });

  const callbacks: EngineCallbacks = {
    onResult(result) {
      const s = store.getState();
      if (result.revision !== s.inputsRevision) return;
      const summary =
        s.result && !s.loaded ? changeSummary(s.result, result, s.edits, s.inputs) : undefined;
      store.setState({
        previousResult: s.result,
        result,
        summary,
        tips: undefined,
        scenarios: undefined,
        edits: [],
        error: undefined,
      });
    },
    onTips(tips) {
      if (tips.revision === store.getState().inputsRevision) store.setState({ tips });
    },
    onScenarios(scenarios, revision) {
      if (revision === store.getState().inputsRevision) store.setState({ scenarios });
    },
    onError(error) {
      if (error.revision === store.getState().inputsRevision) store.setState({ error });
    },
  };
  const client: EngineClient = options.connect(callbacks);
  // A plan that is ready from the start (a loaded plan) runs at once.
  const first = readyToRun(store.getState().inputs, cfg);
  if (first.ready) client.run(first.inputs, 0);
  return store;
}

/** An account with nothing entered: what a new plan starts with. */
function emptyAccount(a: DraftAccount): boolean {
  const zero = (v: number | null | undefined) => v === null || v === undefined || v === 0;
  return (
    zero(a.balanceToday) &&
    zero(a.annualContributionToday) &&
    zero(a.employerContributionToday) &&
    zero(a.tfsaRoomToday) &&
    a.positions === undefined
  );
}

/** What spouse 2 owns, or owns jointly, that stops a switch to one person (S2). */
export function householdBlocks(inputs: PlanDraft): HouseholdBlock[] {
  const name = inputs.spouses[1]?.name?.trim() || 'Spouse 2';
  const blocks: HouseholdBlock[] = [];
  const TYPES: Record<string, string> = {
    rrsp: 'RRSP',
    lira: 'LIRA',
    tfsa: 'TFSA',
    nonreg: 'non-registered account',
  };
  for (const a of inputs.accounts) {
    if (a.owner !== 1 || emptyAccount(a)) continue;
    const what = a.dcPension ? 'DC pension' : TYPES[a.type];
    blocks.push({ path: `accounts.${a.id}`, label: `${name}'s ${what}` });
  }
  inputs.dbPensions.forEach((d, i) => {
    if (d.owner === 1) blocks.push({ path: `dbPensions.${i}`, label: `${name}'s DB pension` });
  });
  for (const a of inputs.ownedAssets ?? []) {
    const label = a.name?.trim() || a.kind;
    if (a.owner === 1)
      blocks.push({ path: `ownedAssets.${a.id}`, label: `${label}, owned by ${name}` });
    else if (a.owner === 'joint')
      blocks.push({ path: `ownedAssets.${a.id}`, label: `${label}, owned jointly` });
    else if (a.sale && 'atFirstDeath' in a.sale) {
      blocks.push({ path: `ownedAssets.${a.id}`, label: `${label}, sold at the first death` });
    }
  }
  return blocks;
}

/** The value at an input path, for the screens. */
export function inputAt<T = unknown>(state: PlanState, path: string): T {
  return getAt(state.inputs, path) as T;
}
