// Saved scenarios (design: Saved scenarios, SC1 to SC16): the types, the
// shared fields and the pure helpers. A plan holds 1 to 3 scenarios; each is a
// whole plan draft. A few fields describe the people, not a choice, and are
// shared by every scenario (SC3): `SHARED_PATHS` is the one list of them, and
// `syncShared` keeps them equal after every change. Imports nothing from
// `store.ts` or `planFileSchema.ts`.
import type { Config } from '../engine/config/load';
import { defaultLifeExpectancy } from './defaults';
import { deleteAt, getAt, setAt, type PlanDraft } from './draft';
import { BIRTH_YEAR_MIN, latestBirthYear } from './persistence/planSchema';

export const MAX_SCENARIOS = 3;
export const MAX_SCENARIO_NAME = 40;
export const SCENARIO_IDS = ['s1', 's2', 's3'] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export interface ScenarioEntry {
  id: ScenarioId;
  name: string;
  inputs: PlanDraft;
}

export interface PlanFileMeta {
  savedAt?: string;
  appVersion?: string;
  disclaimer?: string;
  lastExportedAt?: string;
}

/** The saved plan and the export file: version 3 since Stage EV (EV19; version 2, SC7). */
export interface PlanFile {
  schemaVersion: 3;
  scenarios: ScenarioEntry[];
  openScenarioId: ScenarioId;
  meta: PlanFileMeta;
}

/** Each spouse's shared fields (SC3). */
export const SHARED_SPOUSE_FIELDS = [
  'name',
  'sexAtBirth',
  'birthYear',
  'birthMonth',
  'arrivedInCanadaYear',
  'yearsInCanadaAt65',
] as const;

/**
 * The shared fields, as dotted paths (SC3): `spouses.length`; each spouse's
 * fields above; `planStartYear`; and `ruleOverrides` and everything under it.
 */
export const SHARED_PATHS: readonly string[] = [
  'spouses.length',
  ...[0, 1].flatMap((i) => SHARED_SPOUSE_FIELDS.map((f) => `spouses.${i}.${f}`)),
  'planStartYear',
  'ruleOverrides',
];

/** True for a shared field's path, or any path under `ruleOverrides`. */
export function isSharedPath(path: string): boolean {
  return (
    path === 'ruleOverrides' || path.startsWith('ruleOverrides.') || SHARED_PATHS.includes(path)
  );
}

/** Stored fields the differences list skips: no label on screen or no effect on results (SC8). */
export const NOT_COMPARED: readonly string[] = [
  'investing.presetId',
  'investing.mixFromAccount',
  'spending.assetCostsExcluded',
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The shared fields of a draft, by path; what must be equal in every scenario (G-SC2). */
export function sharedOf(draft: PlanDraft): Record<string, unknown> {
  const out: Record<string, unknown> = { 'spouses.length': draft.spouses.length };
  draft.spouses.forEach((_, i) => {
    for (const f of SHARED_SPOUSE_FIELDS)
      out[`spouses.${i}.${f}`] = getAt(draft, `spouses.${i}.${f}`);
  });
  out.planStartYear = draft.planStartYear;
  out.ruleOverrides = draft.ruleOverrides ?? {};
  return out;
}

/** The shared paths whose values differ between two drafts. */
export function sharedDifferences(a: PlanDraft, b: PlanDraft): string[] {
  const x = sharedOf(a);
  const y = sharedOf(b);
  const paths = new Set([...Object.keys(x), ...Object.keys(y)]);
  return [...paths].filter((p) => !same(x[p], y[p]));
}

/**
 * A new birth year keeps the retirement age (AR-H1): moved from the store so
 * every scenario applies it. Nothing changes when the old birth year or the
 * retirement year is empty.
 */
export function keepRetirementAge(
  inputs: PlanDraft,
  spouse: number,
  newBirthYear: unknown,
): PlanDraft {
  const sp = inputs.spouses[spouse];
  if (!sp || sp.birthYear === null || sp.retirementYear === null) return inputs;
  if (typeof newBirthYear !== 'number') return inputs;
  return setAt(
    inputs,
    `spouses.${spouse}.retirementYear`,
    sp.retirementYear - sp.birthYear + newBirthYear,
  );
}

/** Fills a spouse's empty life expectancy target once birth year and sex are set. */
export function fillLifeExpectancy(inputs: PlanDraft, spouse: number, cfg: Config): PlanDraft {
  const s = inputs.spouses[spouse];
  if (!s) return inputs;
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
    `spouses.${spouse}.lifeExpectancyTarget`,
    defaultLifeExpectancy(s.sexAtBirth, age, cfg),
  );
}

/**
 * Brings `other` into line with the open scenario after a change from `before`
 * to `after` (design: Saved scenarios, part 2). After it, every shared path is
 * equal in `after` and the result. `other` is never changed; it is returned as
 * it is when nothing shared differs.
 */
export function syncShared(
  before: PlanDraft,
  after: PlanDraft,
  other: PlanDraft,
  cfg: Config,
): PlanDraft {
  if (sharedDifferences(after, other).length === 0) return other;
  let o = other;
  // One person or two (S2).
  if (after.spouses.length === 2 && o.spouses.length === 1) {
    const me = { ...o.spouses[0]! } as PlanDraft['spouses'][number];
    // Survivor income is only for one person (SS7).
    delete me.survivorIncome;
    const ids = new Set(o.accounts.map((a) => a.id));
    const added = after.accounts.filter((a) => a.owner === 1 && !ids.has(a.id));
    o = {
      ...o,
      spouses: [me, structuredClone(after.spouses[1]!)],
      accounts: [...o.accounts, ...structuredClone(added)],
    };
  } else if (after.spouses.length === 1 && o.spouses.length === 2) {
    const accounts = o.accounts.filter((a) => a.owner === 0);
    o = { ...o, spouses: [o.spouses[0]!], accounts };
    if (accounts.every((a) => a.id !== o.investing.mixFromAccount)) {
      o = deleteAt(o, 'investing.mixFromAccount');
    }
  }
  after.spouses.forEach((_, i) => {
    let refill = false;
    for (const f of SHARED_SPOUSE_FIELDS) {
      const path = `spouses.${i}.${f}`;
      const value = getAt(after, path);
      if (same(value, getAt(o, path))) continue;
      if (f === 'birthYear') o = keepRetirementAge(o, i, value);
      if (f === 'birthYear' || f === 'sexAtBirth') refill = true;
      o = value === undefined ? deleteAt(o, path) : setAt(o, path, value);
    }
    if (refill) o = fillLifeExpectancy(o, i, cfg);
  });
  if (!same(after.planStartYear, o.planStartYear)) o = { ...o, planStartYear: after.planStartYear };
  if (!same(after.ruleOverrides ?? {}, o.ruleOverrides ?? {})) {
    o = { ...o, ruleOverrides: structuredClone(after.ruleOverrides ?? {}) };
  }
  void before;
  return o;
}

/** The lowest scenario id not in use, or undefined at 3. */
export function nextScenarioId(scenarios: readonly { id: string }[]): ScenarioId | undefined {
  return SCENARIO_IDS.find((id) => scenarios.every((s) => s.id !== id));
}

/**
 * A scenario's name, trimmed: 1 to 40 characters and unique ignoring case
 * among `others`. Returns the trimmed name, or why it can't be used.
 */
export function validName(
  name: string,
  others: readonly string[],
): { ok: true; name: string } | { ok: false; reason: string } {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, reason: 'Enter a name.' };
  if (trimmed.length > MAX_SCENARIO_NAME) {
    return { ok: false, reason: `Use at most ${MAX_SCENARIO_NAME} characters.` };
  }
  if (others.some((o) => o.trim().toLowerCase() === trimmed.toLowerCase())) {
    return { ok: false, reason: 'Another scenario has this name.' };
  }
  return { ok: true, name: trimmed };
}

/** "Scenario <n>", with the lowest n from 2 not in use. */
export function defaultScenarioName(scenarios: readonly { name: string }[]): string {
  const taken = new Set(scenarios.map((s) => s.name.trim().toLowerCase()));
  let n = 2;
  while (taken.has(`scenario ${n}`)) n += 1;
  return `Scenario ${n}`;
}

/**
 * A plan with no scenario yet (a version 1 plan, a lone draft, a new plan or
 * the sample): one scenario with an empty name. The header offers "Create
 * scenario", which names it (SC17).
 */
export function singleScenario(inputs: PlanDraft, meta: PlanFileMeta = {}): PlanFile {
  return {
    schemaVersion: 3,
    scenarios: [{ id: 's1', name: '', inputs }],
    openScenarioId: 's1',
    meta,
  };
}

/** True when the plan has no named scenario yet: one scenario, with an empty name (SC17). */
export function noScenarioYet(scenarios: readonly { name: string }[]): boolean {
  return scenarios.length === 1 && scenarios[0]!.name === '';
}

/**
 * The file as the store keeps it. A lone scenario named "Scenario 1" was the
 * unnamed default before SC17, so it becomes unnamed again.
 */
export function withLoneDefaultUnnamed(file: PlanFile): PlanFile {
  const only = file.scenarios.length === 1 ? file.scenarios[0]! : undefined;
  if (!only || only.name !== 'Scenario 1') return file;
  return { ...file, scenarios: [{ ...only, name: '' }] };
}

/** True for a plan file (version 3) rather than a lone draft. */
export function isPlanFile(plan: PlanDraft | PlanFile): plan is PlanFile {
  return (plan as PlanFile).schemaVersion === 3 && Array.isArray((plan as PlanFile).scenarios);
}

/** The store state `toPlanFile` reads. */
export interface PlanFileSource {
  inputs: PlanDraft;
  scenarios: readonly ScenarioEntry[];
  openScenarioId: ScenarioId;
  lastExportedAt?: string | undefined;
}

/** The plan file for the store's state, with the open scenario's current inputs; for autosave and Export. */
export function toPlanFile(
  state: PlanFileSource,
  meta: { appVersion: string; disclaimer?: string; now: Date },
): PlanFile {
  return {
    schemaVersion: 3,
    scenarios: state.scenarios.map((s) =>
      s.id === state.openScenarioId ? { ...s, inputs: state.inputs } : s,
    ),
    openScenarioId: state.openScenarioId,
    meta: {
      savedAt: meta.now.toISOString(),
      appVersion: meta.appVersion,
      ...(meta.disclaimer !== undefined && { disclaimer: meta.disclaimer }),
      ...(state.lastExportedAt !== undefined && { lastExportedAt: state.lastExportedAt }),
    },
  };
}
