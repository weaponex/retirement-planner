// Autosave in the browser (design: Persistence, file 43; stage 7; Saved
// scenarios, part 1; EV19 and HC8). The whole plan, every scenario but never
// results, is saved under `rp.plan.v4` one second after the last change, and
// loaded on startup. With no v4 save, a version 3 save (`rp.plan.v3`) is read
// once and written to v4, or else a version 2 (`rp.plan.v2`) or version 1
// (`rp.plan.v1`) one; the older saves are never written or removed, so an app
// from before Stage HC still opens the plan as it was before the upgrade. A plan that fails the file
// check is never saved, and an unreadable save is copied to a backup key before
// anything else is written; the app then recovers what it can. When another tab
// saves the plan, this tab offers to reload it or keep its own version. When
// the browser won't keep the data, or a save fails, the app says so and points
// to Export, the lasting copy.
import { withDbPensionIds } from '../defaults';
import type { PlanDraft } from '../draft';
import {
  sharedDifferences,
  singleScenario,
  toPlanFile,
  MAX_SCENARIO_NAME,
  type PlanFile,
  type ScenarioEntry,
} from '../scenarios';
import type { PlanStore, Recovered } from '../store';
import { EXPORT_SCHEMA_VERSION, importPlan, withIds } from './exportImport';
import { planFileProblem } from './planFileSchema';
import { draftSchema } from './planSchema';

export const STORAGE_KEY = 'rp.plan.v4';
/** The version 3 save (EV19), read once when there is no v4 save (HC8). */
export const V3_KEY = 'rp.plan.v3';
/** The version 2 save (SC7), read when there is no later one. */
export const V2_KEY = 'rp.plan.v2';
export const LEGACY_KEY = 'rp.plan.v1';
export const BACKUP_KEY = 'rp.plan.v4.backup';
export const BACKUP_KEY_2 = 'rp.plan.v4.backup.2';
export const AUTOSAVE_DELAY_MS = 1000;

/** What `importPlan` calls the saved plan in a message. */
const SAVED_NAME = 'The saved plan';

/** The storage the app uses, or undefined where the browser refuses it (some private windows). */
export function browserStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** The text saved for a plan file. */
export function savedText(file: PlanFile): string {
  return JSON.stringify(file);
}

/** A saved plan, read like an import; undefined when none, or not a plan this app reads. */
export function readSavedText(text: string | null | undefined): PlanFile | undefined {
  if (!text) return undefined;
  const r = importPlan(text, SAVED_NAME);
  return r.ok ? r.file : undefined;
}

function getItem(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function setItem(storage: Storage | undefined, key: string, text: string): boolean {
  try {
    storage?.setItem(key, text);
    return storage !== undefined;
  } catch {
    return false;
  }
}

/**
 * Recovers what it can from a saved plan that failed the file check (author,
 * 2026-12-16): every scenario whose draft is in shape and shares the saved open
 * scenario's shared fields, with names made valid. `leftOut` names the rest.
 */
export function recoverPlan(data: unknown): { file?: PlanFile; leftOut: string[] } {
  const d = data as {
    schemaVersion?: unknown;
    scenarios?: unknown;
    openScenarioId?: unknown;
    meta?: unknown;
  };
  const version = d?.schemaVersion;
  if (
    !d ||
    typeof d !== 'object' ||
    (version !== 2 && version !== 3 && version !== 4) ||
    !Array.isArray(d.scenarios)
  ) {
    return { leftOut: [] };
  }
  const raw = d.scenarios.slice(0, 3) as { id?: unknown; name?: unknown; inputs?: unknown }[];
  const nameOf = (x: { name?: unknown }, i: number) =>
    typeof x?.name === 'string' && x.name.trim() ? x.name : `Scenario ${i + 1}`;
  const readable = raw.map((x) => draftSchema.safeParse(x?.inputs).success);
  const openIndex = raw.findIndex((x) => x?.id === d.openScenarioId);
  const anchor = openIndex >= 0 && readable[openIndex] ? openIndex : readable.indexOf(true);
  const leftOut: string[] = [];
  const kept: ScenarioEntry[] = [];
  const ids = ['s1', 's2', 's3'] as const;
  raw.forEach((x, i) => {
    const ok =
      anchor >= 0 &&
      readable[i] &&
      sharedDifferences(raw[anchor]!.inputs as PlanDraft, x.inputs as PlanDraft).length === 0;
    if (!ok) {
      leftOut.push(nameOf(x, i));
      return;
    }
    let name = typeof x.name === 'string' ? x.name.trim().slice(0, MAX_SCENARIO_NAME) : '';
    if (!name && raw.length > 1) name = `Scenario ${i + 1}`;
    while (kept.some((k) => k.name.toLowerCase() === name.toLowerCase())) {
      name = `${name.slice(0, MAX_SCENARIO_NAME - 4)} (2)`;
    }
    const id =
      ids.includes(x.id as (typeof ids)[number]) && !kept.some((k) => k.id === x.id)
        ? (x.id as (typeof ids)[number])
        : ids.find((c) => !kept.some((k) => k.id === c))!;
    kept.push({ id, name, inputs: withDbPensionIds(x.inputs as PlanDraft) });
  });
  if (kept.length === 0) return { leftOut };
  const openId = (kept.find((k) => k.id === raw[anchor]?.id) ?? kept[0]!).id;
  const meta = d.meta && typeof d.meta === 'object' ? (d.meta as PlanFile['meta']) : {};
  return { file: { schemaVersion: 4, scenarios: kept, openScenarioId: openId, meta }, leftOut };
}

/** The saved plan at start-up, and what was recovered when it couldn't be read whole. */
export function readSaved(
  storage: Storage | undefined,
  opts: { appVersion: string; now: Date } = { appVersion: '', now: new Date() },
): { file?: PlanFile; recovered?: Recovered } {
  const text = getItem(storage, STORAGE_KEY);
  if (text === null) {
    // No version 4 save: read the latest older one, once, and write it at once (EV19, HC8).
    const old =
      readSavedText(getItem(storage, V3_KEY)) ??
      readSavedText(getItem(storage, V2_KEY)) ??
      readSavedText(getItem(storage, LEGACY_KEY));
    if (!old) return {};
    const file: PlanFile = {
      ...old,
      meta: { savedAt: opts.now.toISOString(), appVersion: opts.appVersion },
    };
    setItem(storage, STORAGE_KEY, savedText(file));
    return { file };
  }
  const file = readSavedText(text);
  if (file) return { file };
  // Unreadable: copy it first, never over an older copy.
  let backupKey: string | undefined;
  if (getItem(storage, BACKUP_KEY) === null) backupKey = BACKUP_KEY;
  else if (getItem(storage, BACKUP_KEY_2) === null) backupKey = BACKUP_KEY_2;
  if (backupKey && !setItem(storage, backupKey, text)) backupKey = undefined;
  const where = {
    ...(backupKey ? { backupKey } : { backupKey: BACKUP_KEY, notCopied: true }),
  };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { recovered: { leftOut: [], message: 'its text is damaged', ...where } };
  }
  const version = (data as { schemaVersion?: unknown })?.schemaVersion;
  if (typeof version === 'number' && version > EXPORT_SCHEMA_VERSION) {
    return { recovered: { leftOut: [], message: 'a newer version of the app saved it', ...where } };
  }
  const r = recoverPlan(data);
  if (!r.file) {
    return {
      recovered: { leftOut: r.leftOut, message: 'none of its scenarios could be read', ...where },
    };
  }
  return { file: withIds(r.file), recovered: { leftOut: r.leftOut, ...where } };
}

/** Saves the plan file; the text written, or undefined when the browser refuses. */
export function writeSaved(storage: Storage | undefined, file: PlanFile): string | undefined {
  if (!storage) return undefined;
  const text = savedText(file);
  return setItem(storage, STORAGE_KEY, text) ? text : undefined;
}

/** A lone draft as a saved plan file (tests and the sample). */
export function draftFile(inputs: PlanDraft, now: Date, appVersion = ''): PlanFile {
  return singleScenario(inputs, { savedAt: now.toISOString(), appVersion });
}

export interface AutosaveOptions {
  storage: Storage | undefined;
  appVersion: string;
  now?: () => Date;
  delayMs?: number;
  /** Where the browser's `storage` events come from (another tab saving); the window in the app. */
  events?: Pick<Window, 'addEventListener' | 'removeEventListener'> | undefined;
}

/**
 * Saves the store's inputs a moment after each change, and listens for
 * another tab's save. Returns a function that stops both (and saves a pending
 * change at once).
 */
export function startAutosave(store: PlanStore, options: AutosaveOptions): () => void {
  const { storage, appVersion } = options;
  const now = options.now ?? (() => new Date());
  const delay = options.delayMs ?? AUTOSAVE_DELAY_MS;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastWritten: string | undefined;

  const save = () => {
    timer = undefined;
    const state = store.getState();
    const file = toPlanFile(state, { appVersion, now: now() });
    // Never save a plan that fails the file check (SC7): it would not load again.
    const problem = planFileProblem(file);
    if (problem !== undefined) {
      console.warn('The plan was not saved:', problem);
      state.setSaveProblem({ kind: 'invalid', message: problem });
      return;
    }
    if (state.saveProblem?.kind === 'invalid') state.setSaveProblem(undefined);
    const text = writeSaved(storage, file);
    if (text === undefined) store.getState().setSaveProblem({ kind: 'failed' });
    else lastWritten = text;
  };
  const unsubscribe = store.subscribe((s, prev) => {
    if (
      s.inputs === prev.inputs &&
      s.scenarios === prev.scenarios &&
      s.openScenarioId === prev.openScenarioId &&
      s.lastExportedAt === prev.lastExportedAt
    ) {
      return;
    }
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, delay);
  });
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || e.newValue === lastWritten) return;
    const theirs = readSavedText(e.newValue);
    if (theirs) store.getState().offerOtherTab(theirs);
  };
  options.events?.addEventListener('storage', onStorage);
  return () => {
    unsubscribe();
    options.events?.removeEventListener('storage', onStorage);
    if (timer) {
      clearTimeout(timer);
      save();
    }
  };
}

/**
 * Asks the browser to keep the plan's storage (persistent storage). Resolves
 * true when it is kept or the browser can't say; false when it refuses.
 */
export async function askToKeep(
  manager: Pick<StorageManager, 'persist' | 'persisted'> | undefined,
): Promise<boolean> {
  if (!manager?.persist) return true;
  try {
    if (await manager.persisted?.()) return true;
    return await manager.persist();
  } catch {
    return true;
  }
}
