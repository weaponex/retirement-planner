// Saving in the browser and the frozen plan files (design: Persistence; file
// 43; stage 7): the round trip with rule overrides, the newer-version refusal,
// autosave a second after the last edit, another tab's save, the browser's
// answer on keeping the data, and the frozen v1 files that every later version
// must still load.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { runPlan } from '../../src/engine/index';
import { setAt } from '../../src/state/draft';
import { importPlan } from '../../src/state/persistence/exportImport';
import {
  AUTOSAVE_DELAY_MS,
  askToKeep,
  readSaved,
  readSavedText,
  savedText,
  startAutosave,
  STORAGE_KEY,
  writeSaved,
} from '../../src/state/persistence/storage';
import { readyToRun } from '../../src/state/readiness';
import { samplePlan } from '../../src/state/samplePlan';
import { createPlanStore } from '../../src/state/store';
import { completePlan, TODAY } from './helpers/draftPlan';

const cfg = loadConfig();
const FROZEN = join(import.meta.dirname, '..', 'fixtures', 'saved-plans');

/** An in-memory Storage; `full` makes every write throw, as a full quota does. */
function memoryStorage(full = false): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => {
      if (full) throw new DOMException('full', 'QuotaExceededError');
      m.set(k, v);
    },
  };
}

/** A storage event as another tab's save makes it (no StorageEvent in Node). */
const storageEvent = (key: string, newValue: string | null) =>
  Object.assign(new Event('storage'), { key, newValue });

const withOverride = () =>
  setAt(completePlan(), 'ruleOverrides', {
    'federal.tfsa.annual_limit': { value: 7500, defaultTaxYear: 2026 },
  });

describe('the saved plan', () => {
  it('round-trips the inputs, rule overrides included', () => {
    const storage = memoryStorage();
    const plan = withOverride();
    expect(writeSaved(storage, plan, '9.9', TODAY)).toBeDefined();
    expect(readSaved(storage)).toEqual(plan);
    const saved = JSON.parse(storage.getItem(STORAGE_KEY)!);
    expect(saved).toMatchObject({ schemaVersion: 1, meta: { appVersion: '9.9' } });
    expect(saved.meta.savedAt).toBe(TODAY.toISOString());
  });

  it('is skipped when missing, unreadable or from a newer version', () => {
    expect(readSaved(memoryStorage())).toBeUndefined();
    expect(readSaved(undefined)).toBeUndefined();
    expect(readSavedText('{not json')).toBeUndefined();
    const newer = JSON.parse(savedText(completePlan(), '9.9', TODAY));
    newer.schemaVersion = 2;
    expect(readSavedText(JSON.stringify(newer))).toBeUndefined();
  });

  it('reports a failed save (storage full, or none)', () => {
    expect(writeSaved(memoryStorage(true), completePlan(), '9.9', TODAY)).toBeUndefined();
    expect(writeSaved(undefined, completePlan(), '9.9', TODAY)).toBeUndefined();
  });
});

describe('autosave', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const store = (initial = completePlan()) =>
    createPlanStore({
      cfg,
      now: () => TODAY,
      initial,
      connect: () => ({ run() {}, dispose() {} }),
    });

  it('saves a second after the last edit, once', () => {
    const storage = memoryStorage();
    const spy = vi.spyOn(storage, 'setItem');
    const s = store();
    const stop = startAutosave(s, { storage, appVersion: '9.9', now: () => TODAY });
    s.getState().setInput('spouses.0.name', 'Robin');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS / 2);
    s.getState().setInput('spouses.1.name', 'Jo');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS - 1);
    expect(spy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(spy).toHaveBeenCalledOnce();
    expect(readSaved(storage)?.spouses.map((x) => x.name)).toEqual(['Robin', 'Jo']);
    // A view change is not an edit.
    s.getState().setView('results');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(spy).toHaveBeenCalledOnce();
    stop();
  });

  it('saves a pending edit when stopped, and says when a save fails', () => {
    const storage = memoryStorage();
    const s = store();
    const stop = startAutosave(s, { storage, appVersion: '9.9', now: () => TODAY });
    s.getState().setInput('spouses.0.name', 'Robin');
    stop();
    expect(readSaved(storage)?.spouses[0]!.name).toBe('Robin');

    const t = store();
    startAutosave(t, { storage: memoryStorage(true), appVersion: '9.9' });
    t.getState().setInput('spouses.0.name', 'Robin');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(t.getState().saveProblem).toBe('failed');
  });

  it('offers another tab’s save, ignores its own, and keeps or reloads', () => {
    const storage = memoryStorage();
    const events = new EventTarget();
    const s = store();
    startAutosave(s, { storage, appVersion: '9.9', now: () => TODAY, events: events as Window });
    s.getState().setInput('spouses.0.name', 'Robin');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    const own = storage.getItem(STORAGE_KEY);
    events.dispatchEvent(storageEvent(STORAGE_KEY, own));
    expect(s.getState().otherTabPlan).toBeUndefined();

    const theirs = setAt(completePlan(), 'spouses.0.name', 'Jo');
    const text = savedText(theirs, '9.9', TODAY);
    events.dispatchEvent(storageEvent('other.key', text));
    expect(s.getState().otherTabPlan).toBeUndefined();
    events.dispatchEvent(storageEvent(STORAGE_KEY, text));
    expect(s.getState().otherTabPlan?.spouses[0]!.name).toBe('Jo');

    // Keep: this version saves again, over theirs, without a rerun.
    const revision = s.getState().inputsRevision;
    s.getState().answerOtherTab('keep');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(readSaved(storage)?.spouses[0]!.name).toBe('Robin');
    expect(s.getState().inputsRevision).toBe(revision);

    // Reload: theirs replaces this plan.
    s.getState().offerOtherTab(theirs);
    s.getState().answerOtherTab('reload');
    expect(s.getState().inputs.spouses[0]!.name).toBe('Jo');
    expect(s.getState().otherTabPlan).toBeUndefined();
  });
});

describe('askToKeep', () => {
  it('is true when kept or unknown, false when the browser refuses', async () => {
    expect(await askToKeep(undefined)).toBe(true);
    expect(await askToKeep({ persisted: async () => true, persist: async () => false })).toBe(true);
    expect(await askToKeep({ persisted: async () => false, persist: async () => true })).toBe(true);
    expect(await askToKeep({ persisted: async () => false, persist: async () => false })).toBe(
      false,
    );
    const broken = {
      persisted: async () => false,
      persist: async (): Promise<boolean> => {
        throw new Error('no');
      },
    };
    expect(await askToKeep(broken)).toBe(true);
  });
});

describe('the sample plan (design file 44)', () => {
  it('is ready to run and covered, for a couple with a home and a mortgage', () => {
    const r = readyToRun(samplePlan(cfg, TODAY), cfg);
    expect(r.ready).toBe(true);
    if (!r.ready) return;
    expect(r.inputs.spouses.map((s) => s.name)).toEqual(['Alex', 'Sam']);
    expect(r.inputs.spouses[1]!.retirementYear - r.inputs.spouses[0].retirementYear).toBe(2);
    expect(r.inputs.dbPensions[0]!).toMatchObject({ bridgeEndAge: 65 });
    expect(r.inputs.accounts.some((a) => a.type === 'lira' && a.balanceToday > 0)).toBe(true);
    expect(r.inputs.ownedAssets[0]).toMatchObject({ kind: 'home', mortgage: { rate: 0.048 } });
    expect(r.inputs.spending.categories.auto_payment!.laterOverrideToday).toEqual([0, 0]);
    const result = runPlan(r.inputs, { revision: 1, appVersion: 't', today: TODAY });
    expect(result.plan.summary.spendingCovered).toBe(true);
  });
});

describe('the frozen v1 plan files (tests/fixtures/saved-plans)', () => {
  it.each(['v1.json', 'v1-single.json'])('%s loads, is ready and runs', (file) => {
    const text = readFileSync(join(FROZEN, file), 'utf8');
    const r = importPlan(text, file);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    // Every field survives the load, as written.
    expect(r.inputs).toEqual(JSON.parse(text).inputs);
    const ready = readyToRun(r.inputs, cfg);
    expect(ready.ready ? [] : ready.missing).toEqual([]);
    if (!ready.ready) return;
    expect(() =>
      runPlan(ready.inputs, { revision: 1, appVersion: 't', today: TODAY }),
    ).not.toThrow();
  });

  it('v1.json fills every optional field a couple can have', () => {
    const plan = JSON.parse(readFileSync(join(FROZEN, 'v1.json'), 'utf8')).inputs;
    const text = JSON.stringify(plan);
    for (const field of [
      'care',
      'cppAtStartToday',
      'arrivedInCanadaYear',
      'positions',
      'originalCostToday',
      'dcPension',
      'employerContributionToday',
      'lifUnlock50',
      'bridgeAnnualToday',
      'indexRate',
      'renewals',
      'investNom',
      'investOwner',
      'reverse_mortgage',
      'whenCareStarts',
      'downsize',
      'purchaseYear',
      'otherExpensesYearToday',
      'groupsMonthlyToday',
      'laterOverrideToday',
      'assetCostsExcluded',
      'workingMonthlyToday',
      'returnOverride',
      'customFee',
      'ruleOverrides',
    ]) {
      expect(text, field).toContain(`"${field}"`);
    }
    expect(Object.keys(plan.ruleOverrides)).toHaveLength(1);
  });

  it('refuses a newer plan version, naming both versions', () => {
    const newer = JSON.parse(readFileSync(join(FROZEN, 'v1.json'), 'utf8'));
    newer.schemaVersion = 2;
    const r = importPlan(JSON.stringify(newer), 'later.json');
    expect(r).toEqual({
      ok: false,
      message: expect.stringMatching(/later\.json .*plan version 2.*reads plan version 1/),
    });
  });
});
