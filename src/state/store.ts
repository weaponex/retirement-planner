// The plan store (design file 42; Components and data flow): one source of
// truth for the plan's inputs and its latest results. Every action that
// changes the inputs raises the revision; 500 ms after the last change a
// ready plan is sent to the engine Worker; a reply for an older revision is
// dropped. From Stage SC a plan holds 1 to 3 saved scenarios: `inputs` is the
// open one's draft, so the screens read and write it as before; the others
// run one at a time on a second Worker (design: Saved scenarios, parts 3 and 4).
import { scaleRetirementSpending } from './spendingScale';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Config } from '../engine/config/load';
import { dropInvalidOverrides, type DroppedOverride } from '../engine/config/overrides';
import { MAX_FUTURE_EVENTS, MAX_OWNED_ASSETS } from '../engine/constants';
import type {
  AccountType,
  AssetKind,
  EngineError,
  FutureEventKind,
  Owner,
  Result,
  StressTestOutcome,
  Tips,
} from '../engine/types';
import type { EngineCallbacks, EngineClient } from '../worker/client';
import { changeSummary, type ChangeSummary } from './changeSummary';
import { groupOf } from './categories';
import {
  emptyPlan,
  emptySpouse,
  highestIdNumber,
  newAccount,
  newFutureEvent,
  newOwnedAsset,
  STARTING_ACCOUNT_TYPES,
  startingMix,
  withDbPensionIds,
} from './defaults';
import { deleteAt, getAt, setAt, type PlanDraft } from './draft';
import { createOthersQueue, type OtherScenario } from './othersQueue';
import { readyToRun, type Missing } from './readiness';
import {
  defaultScenarioName,
  fillLifeExpectancy,
  isPlanFile,
  keepRetirementAge,
  MAX_SCENARIOS,
  nextScenarioId,
  noScenarioYet,
  singleScenario,
  syncShared,
  validName,
  withLoneDefaultUnnamed,
  type PlanFile,
  type ScenarioEntry,
  type ScenarioId,
} from './scenarios';

export const RUN_DELAY_MS = 500;

export type TabId =
  'household' | 'savings' | 'assets' | 'future' | 'spending' | 'withdrawals' | 'estate' | 'results';
export type View = TabId | 'settings';
export type Status = 'incomplete' | 'updating' | 'up_to_date' | 'error';
export type Household = 'single' | 'couple';

/** Something spouse 2 owns, which stops a switch to one person (S2). */
export interface HouseholdBlock {
  /** The item's input path, for a link: `accounts.<id>`, `dbPensions.<id>` or `ownedAssets.<id>`. */
  path: string;
  /** What it is, as the list shows it. */
  label: string;
  /** The scenario it is in (SC3); the list keys on this and the path. */
  scenarioId?: string;
}

/**
 * Why the plan isn't safely kept: a save failed, the browser won't keep the
 * data, or the plan failed the file check and wasn't saved (`invalid`, SC7).
 */
export interface SaveProblem {
  kind: 'failed' | 'not_kept' | 'invalid';
  message?: string;
}

/** What start-up recovered from an unreadable save (design: Saved scenarios, part 1). */
export interface Recovered {
  /** The scenarios left out, by name. */
  leftOut: string[];
  /** Why nothing could be kept, when nothing was. */
  message?: string;
  /** The key the unreadable save was copied to, for "Export the copy". */
  backupKey?: string;
  /** Both backup keys were taken, so this save wasn't copied. */
  notCopied?: boolean;
}

/** The charts whose scale is held for the visit: the income chart and the account bars. */
export type HeldChart = 'income' | 'accounts';

export interface PlanState {
  /** The open scenario's draft. */
  inputs: PlanDraft;
  /** The open scenario's `changedAt`; the screens read it as before Stage SC. */
  inputsRevision: number;
  /** Every scenario; the open one's `inputs` are kept equal to `inputs`. */
  scenarios: ScenarioEntry[];
  openScenarioId: ScenarioId;
  /** The plan-wide revision counter: every change takes the next number. */
  revision: number;
  /** Each scenario's last change; a reply counts only when its revision matches. */
  changedAt: Record<string, number>;
  /** What the comparison shows for every scenario but the open one. */
  others: Record<string, OtherScenario>;
  /** When the plan was last exported (SC15). */
  lastExportedAt?: string | undefined;
  /** The plan changed since its last export (SC15). */
  changedSinceExport: boolean;
  /** Start-up recovered part or none of an unreadable save. */
  recovered?: Recovered | undefined;
  /** Changed rule values the loaded plan had that the app can't use, so they were dropped. */
  droppedRules?: DroppedOverride[] | undefined;
  result?: Result | undefined;
  tips?: Tips | undefined;
  /** What if's runs for the current result (WI1); null when they failed. */
  stressTests?: StressTestOutcome[] | null | undefined;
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
  otherTabPlan?: PlanFile | undefined;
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
  /**
   * Replaces the whole plan, every scenario. A lone draft becomes one scenario.
   * `keepExportDate` (start-up, another tab's Reload) keeps the file's export date.
   */
  loadPlan(plan: PlanDraft | PlanFile, opts?: { keepExportDate?: boolean }): void;
  /** Copies the open scenario as "Scenario <n>" and opens it; undefined at 3. */
  /**
   * Copies scenario `from` (the open one by default) as a new scenario and opens
   * the copy, unless `open` is false. A plan with no scenario yet names its
   * scenario "Scenario 1" first.
   */
  newScenario(from?: string, opts?: { open?: boolean }): ScenarioId | undefined;
  openScenario(id: string): void;
  /** Renames a scenario; returns why the name can't be used, or undefined when done. */
  renameScenario(id: string, name: string): string | undefined;
  /** Deletes a scenario; deleting the last one keeps its inputs as the plan, with no scenario (SC17). */
  deleteScenario(id: string): void;
  /** The plan was exported now: clears `changedSinceExport`. */
  markExported(now: Date): void;
  dismissRecovered(): void;
  dismissDroppedRules(): void;
  /** Raises a chart's held scale to `top`; never lowers it. */
  holdChartTop(chart: HeldChart, top: number): void;
  chooseMix(mixId: 'conservative' | 'balanced' | 'growth' | 'custom'): void;
  setSpendingMode(mode: 'by_category' | 'one_total'): void;
  addAccount(type: AccountType, owner: Owner): void;
  /** A defined contribution pension, held as a LIRA (AR-S6). */
  /** Returns the new account's id. */
  addDcPension(owner: Owner): string;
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
  /** Returns its id. */
  addDbPension(owner: Owner): string;
  removeDbPension(id: string): void;
  /**
   * Adds an asset with its kind's defaults; nothing past MAX_OWNED_ASSETS (A3).
   * `later` adds one bought or inherited later, entered on Future plans (Stage EV). Returns its id.
   */
  addOwnedAsset(kind: AssetKind, later?: 'bought' | 'inherited'): string | undefined;
  /** Removes an asset, its renovations, and the tie of any extra cost to it (Stage EV). */
  removeOwnedAsset(id: string): void;
  /** Adds a Future plans event; nothing past MAX_FUTURE_EVENTS. Returns its id (Stage EV). */
  addFutureEvent(kind: FutureEventKind, assetId?: string, winters?: boolean): string | undefined;
  removeFutureEvent(id: string): void;
  /**
   * Copies an event, or a property bought or inherited later with its sale or
   * downsize, to other scenarios, keeping its id (EV16). Returns the scenarios
   * it was not copied to, with why.
   */
  copyToScenarios(
    what: { eventId: string } | { assetId: string },
    scenarioIds: readonly string[],
  ): { scenarioId: string; why: string }[];
  /** The A4 tick: "Asset costs are not included" in Spending. */
  setAssetCostsExcluded(on: boolean): void;
  setView(view: View, focus?: string): void;
  setSaveProblem(problem: SaveProblem | undefined): void;
  offerOtherTab(plan: PlanFile): void;
  /** Reloads the other tab's plan, or keeps this one (which then saves over it). */
  answerOtherTab(choice: 'reload' | 'keep'): void;
  /**
   * One person or two (S2). To one person: refused while spouse 2 owns
   * anything, returning what (an empty starting account owns nothing and is
   * removed); otherwise spouse 2 is removed. To two: a new spouse 2 with the
   * new-plan defaults. Every scenario follows (SC3), and a block in any
   * scenario refuses the switch. Returns [] when done.
   */
  setHousehold(to: Household): HouseholdBlock[];
  /** An empty plan for one person or two, with their names, open on Household (UX4). */
  startPlan(opts: { people: 1 | 2; names: string[] }): void;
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
  initial?: PlanDraft | PlanFile;
  recovered?: Recovered;
}

/**
 * A plan's scenarios without the changed rule values the app can't use (an
 * unknown rule, or a value its checks refuse), and what was dropped. The rule
 * changes are shared, so the open scenario's list stands for all (SC3).
 */
function withUsableRules(
  file: PlanFile,
  cfg: Config,
): { scenarios: PlanFile['scenarios']; dropped: DroppedOverride[] | undefined } {
  const overrides = file.scenarios[0]?.inputs.ruleOverrides ?? {};
  const { kept, dropped } = dropInvalidOverrides(overrides, cfg);
  if (dropped.length === 0) return { scenarios: file.scenarios, dropped: undefined };
  return {
    scenarios: file.scenarios.map((e) => ({ ...e, inputs: { ...e.inputs, ruleOverrides: kept } })),
    dropped,
  };
}

export type PlanStore = StoreApi<PlanState>;

type DraftAccount = PlanDraft['accounts'][number];

const SPOUSE_KEYS = /^spouses\.(\d)\.(birthYear|sexAtBirth)$/;

/** True when the saved plan changed after its last export (SC15). */
function changedSince(meta: PlanFile['meta']): boolean {
  if (!meta.lastExportedAt) return true;
  return !!meta.savedAt && meta.savedAt > meta.lastExportedAt;
}

export function createPlanStore(options: StoreOptions): PlanStore {
  const { cfg } = options;
  const now = options.now ?? (() => new Date());
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Client #1 runs the open scenario; client #2 the others, once there are 2 or more (SC9). */
  let client: EngineClient = { run() {}, dispose() {} };
  let client2: EngineClient | undefined;
  const queue = createOthersQueue();
  /** The revision of a scenario just reopened: its next result keeps the cached stress tests. */
  let reopenedRevision: number | undefined;
  let pumping = false;
  /** The store's pump, for the client callbacks below it. */
  let pumpRef: () => void = () => {};
  let pumpAgain = false;

  const store = createStore<PlanState>()((set, get) => {
    function send() {
      timer = undefined;
      const s = get();
      const r = readyToRun(s.inputs, cfg);
      if (!r.ready) {
        set({ missing: r.missing });
        queue.openGate();
        pump();
        return;
      }
      set({ missing: [] });
      client.run(r.inputs, s.inputsRevision, s.openScenarioId);
    }

    /** Stops client #2 if it is running `id`. */
    function stopOther(id: string) {
      if (queue.running() !== id) return;
      client2?.stop?.();
      queue.remove(id);
    }

    /**
     * Replaces the open scenario's inputs, gives it the next revision, brings the
     * other scenarios' shared fields into line (SC3) and schedules a run.
     */
    function change(inputs: PlanDraft, editPath: string | undefined, loaded = false) {
      const s = get();
      const revision = s.revision + 1;
      const changedAt = { ...s.changedAt, [s.openScenarioId]: revision };
      const scenarios = s.scenarios.map((e) => {
        if (e.id === s.openScenarioId) return { ...e, inputs };
        const synced = syncShared(s.inputs, inputs, e.inputs, cfg);
        if (synced === e.inputs) return e;
        // A shared edit makes that scenario stale: a run of it would be thrown away.
        changedAt[e.id] = revision;
        stopOther(e.id);
        return { ...e, inputs: synced };
      });
      const r = readyToRun(inputs, cfg);
      reopenedRevision = undefined;
      set({
        inputs,
        scenarios,
        revision,
        changedAt,
        inputsRevision: revision,
        edits: editPath ? [...s.edits, editPath] : loaded ? [] : s.edits,
        editedAt: now().getTime(),
        loaded,
        missing: r.ready ? [] : r.missing,
        changedSinceExport: true,
      });
      // After an edit the others wait for the open scenario's first message,
      // unless none will come (SC9).
      if (loaded || !r.ready) queue.openGate();
      else queue.edited();
      if (timer) clearTimeout(timer);
      if (r.ready) timer = setTimeout(send, RUN_DELAY_MS);
      pump();
    }

    /** Opens scenario `id` (design: Saved scenarios, Commit 3, `openScenario`). */
    function open(id: string) {
      const s = get();
      if (id === s.openScenarioId) return;
      const entry = s.scenarios.find((e) => e.id === id);
      if (!entry) return;
      client.stop?.();
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
      const others: Record<string, OtherScenario> = { ...s.others };
      others[s.openScenarioId] = {
        result: s.result,
        stressTests: s.stressTests,
        error: s.error,
        missing: s.missing.length > 0 ? s.missing : undefined,
      };
      const cached = others[id] ?? {};
      delete others[id];
      const revision = s.changedAt[id] ?? 0;
      const r = readyToRun(entry.inputs, cfg);
      const current = cached.result?.revision === revision;
      reopenedRevision = revision;
      set({
        inputs: entry.inputs,
        openScenarioId: entry.id,
        others,
        inputsRevision: revision,
        result: cached.result,
        stressTests: current ? cached.stressTests : undefined,
        error: cached.error,
        tips: undefined,
        edits: [],
        summary: undefined,
        previousResult: undefined,
        chartTops: {},
        loaded: true,
        missing: r.ready ? [] : r.missing,
        changedSinceExport: true,
      });
      stopOther(id);
      if (r.ready) client.run(r.inputs, revision, entry.id);
      else queue.openGate();
      pump();
    }

    /** Connects client #2 at the second scenario and disposes of it at the return to one. */
    function syncClient2() {
      const many = get().scenarios.length >= 2;
      if (many && !client2) client2 = options.connect(otherCallbacks);
      else if (!many && client2) {
        client2.dispose();
        client2 = undefined;
        const running = queue.running();
        if (running) queue.remove(running);
      }
    }

    pumpRef = () => pump();

    /** Sends client #2 the next stale scenario, or records one that isn't ready. */
    function pump() {
      if (pumping) {
        pumpAgain = true;
        return;
      }
      pumping = true;
      try {
        do {
          pumpAgain = false;
          syncClient2();
          if (!client2) break;
          const s = get();
          const step = queue.next(s.scenarios, s.openScenarioId, s.changedAt, s.others, cfg);
          if (!step) break;
          if ('missing' in step) {
            set({ others: { ...get().others, [step.id]: { missing: step.missing } } });
            pumpAgain = true;
          } else {
            client2.run(step.inputs, step.revision, step.id, { tips: false });
          }
        } while (pumpAgain);
      } finally {
        pumping = false;
      }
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

    /** One above the highest `n` used for `<prefix>-<n>` in every draft passed: ids are never reused (SC6). */
    function nextId(prefix: string, drafts: readonly PlanDraft[] = allDrafts()): string {
      const ids = drafts.flatMap((d) => [
        ...d.accounts.map((a) => a.id),
        ...d.dbPensions.flatMap((p) => (typeof p.id === 'string' ? [p.id] : [])),
        ...(d.ownedAssets ?? []).map((a) => a.id),
        ...(d.futureEvents ?? []).map((e) => e.id),
      ]);
      return `${prefix}-${highestIdNumber(prefix, ids) + 1}`;
    }

    /** Every scenario's draft, the open one's current. */
    function allDrafts(): PlanDraft[] {
      const s = get();
      return s.scenarios.map((e) => (e.id === s.openScenarioId ? s.inputs : e.inputs));
    }

    function nextAccountId(type: AccountType, owner: Owner): string {
      return nextId(`${type}-${owner}`);
    }

    const given = options.initial ?? emptyPlan(cfg, now());
    const file = withLoneDefaultUnnamed(isPlanFile(given) ? given : singleScenario(given));
    const usable = withUsableRules(file, cfg);
    const scenarios0 = usable.scenarios.map((e) => ({ ...e, inputs: withDbPensionIds(e.inputs) }));
    const open0 = scenarios0.find((e) => e.id === file.openScenarioId) ?? scenarios0[0]!;
    const initial = open0.inputs;
    const r0 = readyToRun(initial, cfg);
    return {
      inputs: initial,
      inputsRevision: 0,
      scenarios: scenarios0,
      openScenarioId: open0.id,
      revision: 0,
      changedAt: Object.fromEntries(scenarios0.map((e) => [e.id, 0])),
      others: {},
      ...(file.meta.lastExportedAt !== undefined && { lastExportedAt: file.meta.lastExportedAt }),
      changedSinceExport: changedSince(file.meta),
      ...(options.recovered && { recovered: options.recovered }),
      droppedRules: usable.dropped,
      edits: [],
      loaded: true,
      missing: r0.ready ? [] : r0.missing,
      view: 'household',
      chartTops: {},

      setInput(path, value) {
        let inputs = get().inputs;
        // A new birth year keeps the retirement age (AR-H1).
        const birth = /^spouses\.(\d)\.birthYear$/.exec(path);
        if (birth) inputs = keepRetirementAge(inputs, Number(birth[1]), value);
        // An item's amount replaces its group's own amount (AR-P1).
        const cat = /^spending\.categories\.([a-z_]+)\.monthlyToday$/.exec(path);
        if (cat && inputs.spending.groupsMonthlyToday) {
          const group = groupOf(cat[1]!);
          if (group && group in inputs.spending.groupsMonthlyToday) {
            inputs = deleteAt(inputs, `spending.groupsMonthlyToday.${group}`);
          }
        }
        inputs = setAt(inputs, path, value);
        const who = SPOUSE_KEYS.exec(path);
        if (who) inputs = fillLifeExpectancy(inputs, Number(who[1]), cfg);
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
      offerOtherTab(plan) {
        set({ otherTabPlan: plan });
      },
      answerOtherTab(choice) {
        const theirs = get().otherTabPlan;
        set({ otherTabPlan: undefined });
        if (choice === 'reload' && theirs) get().loadPlan(theirs, { keepExportDate: true });
        // Keeping this version saves it again, over the other tab's: a new copy of
        // the same inputs, which autosave writes; nothing reruns.
        else set({ inputs: { ...get().inputs } });
      },
      loadPlan(plan, opts = {}) {
        const file = withLoneDefaultUnnamed(isPlanFile(plan) ? plan : singleScenario(plan));
        const usable = withUsableRules(file, cfg);
        const scenarios = usable.scenarios.map((e) => ({
          ...e,
          inputs: withDbPensionIds(e.inputs),
        }));
        const openEntry = scenarios.find((e) => e.id === file.openScenarioId) ?? scenarios[0]!;
        const running = queue.running();
        if (running) {
          client2?.stop?.();
          queue.remove(running);
        }
        const s = get();
        // change() below gives the open scenario this number too.
        const revision = s.revision + 1;
        const exported = opts.keepExportDate ? file.meta.lastExportedAt : undefined;
        set({
          scenarios,
          openScenarioId: openEntry.id,
          inputs: openEntry.inputs,
          changedAt: Object.fromEntries(scenarios.map((e) => [e.id, revision])),
          others: {},
          lastExportedAt: exported,
          result: undefined,
          tips: undefined,
          stressTests: undefined,
          error: undefined,
          previousResult: undefined,
          summary: undefined,
          chartTops: {},
          droppedRules: usable.dropped,
        });
        change(openEntry.inputs, undefined, true);
        if (opts.keepExportDate) set({ changedSinceExport: changedSince(file.meta) });
      },
      newScenario(from, opts = {}) {
        if (noScenarioYet(get().scenarios)) {
          set({ scenarios: get().scenarios.map((e) => ({ ...e, name: 'Scenario 1' })) });
        }
        const s = get();
        const id = nextScenarioId(s.scenarios);
        if (!id || s.scenarios.length >= MAX_SCENARIOS) return undefined;
        const source = from ?? s.openScenarioId;
        const entry = s.scenarios.find((e) => e.id === source);
        if (!entry) return undefined;
        const revision = s.revision + 1;
        const copy: ScenarioEntry = {
          id,
          name: defaultScenarioName(s.scenarios),
          inputs: structuredClone(source === s.openScenarioId ? s.inputs : entry.inputs),
        };
        set({
          scenarios: [
            ...s.scenarios.map((e) => (e.id === s.openScenarioId ? { ...e, inputs: s.inputs } : e)),
            copy,
          ],
          revision,
          changedAt: { ...s.changedAt, [id]: revision },
          changedSinceExport: true,
        });
        // Clone in Manage Scenarios leaves the copy closed (SC17); client #2 works it out.
        if (opts.open === false) pump();
        else open(id);
        return id;
      },
      openScenario(id) {
        open(id);
      },
      renameScenario(id, name) {
        const s = get();
        const others = s.scenarios.filter((e) => e.id !== id).map((e) => e.name);
        const v = validName(name, others);
        if (!v.ok) return v.reason;
        set({
          scenarios: s.scenarios.map((e) => (e.id === id ? { ...e, name: v.name } : e)),
          changedSinceExport: true,
        });
        return undefined;
      },
      deleteScenario(id) {
        const s = get();
        if (!s.scenarios.some((e) => e.id === id)) return;
        // Deleting the last scenario keeps its inputs as the plan, with no scenario (SC17).
        if (s.scenarios.length === 1) {
          set({
            scenarios: s.scenarios.map((e) => ({ ...e, name: '' })),
            changedSinceExport: true,
          });
          return;
        }
        stopOther(id);
        if (id === s.openScenarioId) open(s.scenarios.find((e) => e.id !== id)!.id);
        const after = get();
        const others = { ...after.others };
        delete others[id];
        const changedAt = { ...after.changedAt };
        delete changedAt[id];
        queue.remove(id);
        set({
          scenarios: after.scenarios.filter((e) => e.id !== id),
          others,
          changedAt,
          changedSinceExport: true,
        });
        pump();
      },
      markExported(when) {
        set({ lastExportedAt: when.toISOString(), changedSinceExport: false });
      },
      dismissRecovered() {
        set({ recovered: undefined });
      },
      dismissDroppedRules() {
        set({ droppedRules: undefined });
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
        return account.id;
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
        const id = nextId(`db-${owner}`);
        const db: PlanDraft['dbPensions'][number] = {
          id,
          owner,
          lifetimeAnnualToday: null,
          startAge: 65,
          indexing: 'full',
          survivorPct: 60,
        };
        change({ ...get().inputs, dbPensions: [...get().inputs.dbPensions, db] }, 'dbPensions');
        return id;
      },
      removeDbPension(id) {
        const dbPensions = get().inputs.dbPensions.filter((d) => d.id !== id);
        change({ ...get().inputs, dbPensions }, 'dbPensions');
      },
      addOwnedAsset(kind, later) {
        const inputs = get().inputs;
        const assets = inputs.ownedAssets ?? [];
        if (assets.length >= MAX_OWNED_ASSETS) return undefined;
        const id = nextId(kind);
        const asset = newOwnedAsset(kind, id);
        const year = inputs.planStartYear === null ? null : inputs.planStartYear + 1;
        if (later === 'bought') {
          asset.owned = { purchaseYear: year, priceToday: null };
          delete asset.valueToday;
          delete asset.originalCostPaidNom;
        } else if (later === 'inherited') {
          asset.owned = { inherited: { year }, valueToday: null };
          delete asset.valueToday;
          delete asset.originalCostPaidNom;
        }
        // One person owns everything (S2).
        if (inputs.spouses.length === 1) asset.owner = 0;
        change({ ...inputs, ownedAssets: [...assets, asset] }, 'ownedAssets');
        return id;
      },
      removeOwnedAsset(id) {
        const inputs = get().inputs;
        const ownedAssets = (inputs.ownedAssets ?? []).filter((a) => a.id !== id);
        // Its renovations go with it; an extra cost tied to it loses the tie (Stage EV).
        const futureEvents = (inputs.futureEvents ?? [])
          .filter((e) => !(e.kind === 'renovation' && e.assetId === id))
          .map((e) => {
            if (e.kind !== 'extra_cost' || e.assetId !== id) return e;
            const { assetId: _tie, ...rest } = e;
            void _tie;
            return rest;
          });
        change(
          { ...inputs, ownedAssets, ...(inputs.futureEvents && { futureEvents }) },
          'ownedAssets',
        );
      },
      addFutureEvent(kind, assetId, winters) {
        const inputs = get().inputs;
        const events = inputs.futureEvents ?? [];
        if (events.length >= MAX_FUTURE_EVENTS) return undefined;
        const id = nextId('ev');
        const year = inputs.planStartYear === null ? null : inputs.planStartYear + 1;
        const firstHeld = (inputs.ownedAssets ?? [])[0]?.id;
        const event = newFutureEvent(kind, id, { year, assetId: assetId ?? firstHeld, winters });
        if (inputs.spouses.length === 1 && 'recipient' in event) event.recipient = 0;
        change({ ...inputs, futureEvents: [...events, event] }, 'futureEvents');
        return id;
      },
      removeFutureEvent(id) {
        const inputs = get().inputs;
        const futureEvents = (inputs.futureEvents ?? []).filter((e) => e.id !== id);
        change({ ...inputs, futureEvents }, 'futureEvents');
      },
      copyToScenarios(what, scenarioIds) {
        const s = get();
        const from = s.inputs;
        const refused: { scenarioId: string; why: string }[] = [];
        let scenarios = s.scenarios;
        const revision = s.revision + 1;
        const changedAt = { ...s.changedAt };
        for (const sid of scenarioIds) {
          const target = scenarios.find((e) => e.id === sid);
          if (!target || sid === s.openScenarioId) continue;
          const t = target.inputs;
          let next: PlanDraft | undefined;
          if ('eventId' in what) {
            const e = (from.futureEvents ?? []).find((x) => x.id === what.eventId);
            if (!e) continue;
            const list = t.futureEvents ?? [];
            const has = list.some((x) => x.id === e.id);
            if (!has && list.length >= MAX_FUTURE_EVENTS) {
              refused.push({ scenarioId: sid, why: 'No room' });
              continue;
            }
            const needs = 'assetId' in e && e.kind === 'renovation' ? e.assetId : undefined;
            if (needs && !(t.ownedAssets ?? []).some((a) => a.id === needs)) {
              refused.push({ scenarioId: sid, why: "Doesn't have the property" });
              continue;
            }
            next = {
              ...t,
              futureEvents: has ? list.map((x) => (x.id === e.id ? e : x)) : [...list, e],
            };
          } else {
            const a = (from.ownedAssets ?? []).find((x) => x.id === what.assetId);
            if (!a) continue;
            const list = t.ownedAssets ?? [];
            const has = list.some((x) => x.id === a.id);
            if (!has && list.length >= MAX_OWNED_ASSETS) {
              refused.push({ scenarioId: sid, why: 'No room' });
              continue;
            }
            next = {
              ...t,
              ownedAssets: has ? list.map((x) => (x.id === a.id ? a : x)) : [...list, a],
            };
          }
          scenarios = scenarios.map((e) => (e.id === sid ? { ...e, inputs: next! } : e));
          changedAt[sid] = revision;
          stopOther(sid);
        }
        set({ scenarios, revision, changedAt, changedSinceExport: true });
        queue.openGate();
        return refused;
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
      startPlan({ people, names }) {
        get().loadPlan(emptyPlan(cfg, now()));
        if (people === 1) get().setHousehold('single');
        names.slice(0, people).forEach((n, i) => {
          if (n.trim()) get().setInput(`spouses.${i}.name`, n.trim());
        });
        set({ view: 'household', focus: undefined });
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
            ...STARTING_ACCOUNT_TYPES.map((t) => newAccount(t, 1, nextId(`${t}-1`), cfg)),
          ];
          change({ ...inputs, spouses: [me, emptySpouse('Spouse 2')], accounts }, 'spouses');
          return [];
        }
        if (inputs.spouses.length === 1) return [];
        // A block in any scenario refuses the switch (SC3); the open one's come first.
        const st = get();
        const order = [
          ...st.scenarios.filter((e) => e.id === st.openScenarioId),
          ...st.scenarios.filter((e) => e.id !== st.openScenarioId),
        ];
        const blocks = order.flatMap((e) =>
          householdBlocks(e.id === st.openScenarioId ? inputs : e.inputs).map((b) => ({
            ...b,
            scenarioId: e.id,
            label: e.id === st.openScenarioId ? b.label : `${b.label}, in ${e.name}`,
          })),
        );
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

  /** Client #1's reply counts only for the open scenario at its current revision. */
  const isOpen = (revision: number, scenarioId: string | undefined) => {
    const st = store.getState();
    return (
      (scenarioId ?? st.openScenarioId) === st.openScenarioId && revision === st.inputsRevision
    );
  };
  const callbacks: EngineCallbacks = {
    onResult(result, scenarioId) {
      if (!isOpen(result.revision, scenarioId)) return;
      const s = store.getState();
      if (reopenedRevision === result.revision) {
        // A reopened scenario: keep its cached stress tests; no change summary.
        reopenedRevision = undefined;
        store.setState({
          previousResult: undefined,
          result,
          summary: undefined,
          tips: undefined,
          edits: [],
          error: undefined,
        });
      } else {
        const summary =
          s.result && !s.loaded ? changeSummary(s.result, result, s.edits, s.inputs) : undefined;
        store.setState({
          previousResult: s.result,
          result,
          summary,
          tips: undefined,
          stressTests: undefined,
          edits: [],
          error: undefined,
        });
      }
      queue.openGate();
      pumpRef();
    },
    onTips(tips, scenarioId) {
      if (isOpen(tips.revision, scenarioId)) store.setState({ tips });
    },
    onStressTests(stressTests, revision, scenarioId) {
      if (isOpen(revision, scenarioId)) store.setState({ stressTests });
    },
    onError(error, scenarioId) {
      if (!isOpen(error.revision, scenarioId)) return;
      store.setState({ error });
      queue.openGate();
      pumpRef();
    },
  };
  /** Client #2's reply counts only for a scenario that still exists, at its `changedAt`. */
  const current = (revision: number, scenarioId: string | undefined) => {
    const st = store.getState();
    return (
      scenarioId !== undefined &&
      scenarioId !== st.openScenarioId &&
      st.scenarios.some((e) => e.id === scenarioId) &&
      st.changedAt[scenarioId] === revision
    );
  };
  const setOther = (id: string, other: OtherScenario) =>
    store.setState({ others: { ...store.getState().others, [id]: other } });
  const otherCallbacks: EngineCallbacks = {
    onResult(result, scenarioId) {
      if (current(result.revision, scenarioId)) setOther(scenarioId!, { result });
    },
    onTips() {},
    onStressTests(stressTests, revision, scenarioId) {
      if (current(revision, scenarioId)) {
        setOther(scenarioId!, { ...store.getState().others[scenarioId!], stressTests });
      }
      if (scenarioId !== undefined) queue.done(scenarioId, revision);
      pumpRef();
    },
    onError(error, scenarioId) {
      if (current(error.revision, scenarioId)) setOther(scenarioId!, { error });
      if (scenarioId !== undefined) queue.done(scenarioId, error.revision);
      pumpRef();
    },
  };
  client = options.connect(callbacks);
  // A plan that is ready from the start (a loaded plan) runs at once.
  const s0 = store.getState();
  const first = readyToRun(s0.inputs, cfg);
  if (first.ready) client.run(first.inputs, 0, s0.openScenarioId);
  pumpRef();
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

/** The kinds' names, for messages. */
const EVENT_NAMES: Record<FutureEventKind, string> = {
  renovation: 'Renovation',
  inheritance_cash: 'Inheritance',
  life_insurance: 'Life insurance',
  extra_cost: 'Extra cost',
  extra_money_in: 'Money in',
};

/** Whether a property's purchase, inheritance, sale or downsize is timed by spouse 2's age. */
function timingNamesSpouse2(a: NonNullable<PlanDraft['ownedAssets']>[number]): boolean {
  const timings: unknown[] = [
    a.sale,
    a.downsize?.when,
    a.rentOut?.when,
    a.owned !== 'now' && 'purchaseWhen' in a.owned ? a.owned.purchaseWhen : undefined,
    a.owned !== 'now' && 'inherited' in a.owned ? a.owned.inherited : undefined,
  ];
  return timings.some((t) => !!t && typeof t === 'object' && 'spouse' in t && t.spouse === 1);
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
  for (const d of inputs.dbPensions) {
    if (d.owner === 1) blocks.push({ path: `dbPensions.${d.id}`, label: `${name}'s DB pension` });
  }
  for (const a of inputs.ownedAssets ?? []) {
    const label = a.name?.trim() || a.kind;
    if (a.owner === 1)
      blocks.push({ path: `ownedAssets.${a.id}`, label: `${label}, owned by ${name}` });
    else if (a.owner === 'joint')
      blocks.push({ path: `ownedAssets.${a.id}`, label: `${label}, owned jointly` });
    else if (a.sale && 'atFirstDeath' in a.sale) {
      blocks.push({ path: `ownedAssets.${a.id}`, label: `${label}, sold at the first death` });
    } else if (timingNamesSpouse2(a)) {
      blocks.push({ path: `ownedAssets.${a.id}`, label: `${label}, timed by ${name}'s age` });
    }
  }
  // Future plans that name spouse 2: a recipient, an insured, an age (Stage EV).
  for (const e of inputs.futureEvents ?? []) {
    const label = 'name' in e && e.name ? e.name : EVENT_NAMES[e.kind];
    const names =
      ('recipient' in e && e.recipient === 1) ||
      (e.kind === 'life_insurance' && e.insured !== 0) ||
      ('when' in e && 'spouse' in e.when && e.when.spouse === 1) ||
      ('repeat' in e && e.repeat && 'spouse' in e.repeat.until && e.repeat.until.spouse === 1);
    if (names) blocks.push({ path: `futureEvents.${e.id}`, label: `${label}, names ${name}` });
  }
  return blocks;
}

/** The value at an input path, for the screens. */
export function inputAt<T = unknown>(state: PlanState, path: string): T {
  return getAt(state.inputs, path) as T;
}
