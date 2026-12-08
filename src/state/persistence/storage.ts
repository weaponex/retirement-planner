// Autosave in the browser (design: Persistence, file 43; stage 7). The plan's
// inputs, never its results, are saved under `rp.plan.v1` one second after the
// last edit, in the export file's envelope, and loaded on startup. When another
// tab saves the plan, this tab offers to reload it or keep its own version.
// When the browser won't keep the data, or a save fails, the app says so and
// points to Export, the lasting copy.
import type { PlanDraft } from '../draft';
import type { PlanStore } from '../store';
import { EXPORT_SCHEMA_VERSION, importPlan } from './exportImport';

export const STORAGE_KEY = 'rp.plan.v1';
export const AUTOSAVE_DELAY_MS = 1000;

/** What `importPlan` calls the saved plan in a message (never shown: a bad save is skipped). */
const SAVED_NAME = 'The saved plan';

/** The storage the app uses, or undefined where the browser refuses it (some private windows). */
export function browserStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** The text saved for a plan: the export envelope, with the time it was saved. */
export function savedText(inputs: PlanDraft, appVersion: string, now: Date): string {
  return JSON.stringify({
    schemaVersion: EXPORT_SCHEMA_VERSION,
    inputs,
    meta: { savedAt: now.toISOString(), appVersion },
  });
}

/** A saved plan's inputs, read like an import; undefined when none, or not a plan this app reads. */
export function readSavedText(text: string | null | undefined): PlanDraft | undefined {
  if (!text) return undefined;
  const r = importPlan(text, SAVED_NAME);
  return r.ok ? r.inputs : undefined;
}

export function readSaved(storage: Storage | undefined): PlanDraft | undefined {
  try {
    return readSavedText(storage?.getItem(STORAGE_KEY));
  } catch {
    return undefined;
  }
}

/** Saves the plan; false when the browser refuses (storage full, or no storage). */
export function writeSaved(
  storage: Storage | undefined,
  inputs: PlanDraft,
  appVersion: string,
  now: Date,
): string | undefined {
  if (!storage) return undefined;
  const text = savedText(inputs, appVersion, now);
  try {
    storage.setItem(STORAGE_KEY, text);
    return text;
  } catch {
    return undefined;
  }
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
    const text = writeSaved(storage, store.getState().inputs, appVersion, now());
    if (text === undefined) store.getState().setSaveProblem('failed');
    else lastWritten = text;
  };
  const unsubscribe = store.subscribe((s, prev) => {
    if (s.inputs === prev.inputs) return;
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
