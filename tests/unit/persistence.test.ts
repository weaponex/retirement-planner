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
import { setAt, type PlanDraft } from '../../src/state/draft';
import { withDbPensionIds } from '../../src/state/defaults';
import { importPlan } from '../../src/state/persistence/exportImport';
import {
  AUTOSAVE_DELAY_MS,
  askToKeep,
  BACKUP_KEY,
  draftFile,
  LEGACY_KEY,
  readSaved,
  recoverPlan,
  readSavedText,
  savedText,
  startAutosave,
  STORAGE_KEY,
  V2_KEY,
  V3_KEY,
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

/** The saved plan's open scenario, as start-up reads it. */
const savedInputs = (storage: Storage | undefined) => {
  const f = readSaved(storage).file;
  return f?.scenarios.find((x) => x.id === f.openScenarioId)?.inputs;
};
const asFile = (inputs: PlanDraft) => draftFile(inputs, TODAY, '9.9');

const withOverride = () =>
  setAt(completePlan(), 'ruleOverrides', {
    'federal.tfsa.annual_limit': { value: 7500, defaultTaxYear: 2026 },
  });

describe('the saved plan', () => {
  it('round-trips the inputs, rule overrides included', () => {
    const storage = memoryStorage();
    const plan = withOverride();
    expect(writeSaved(storage, asFile(plan))).toBeDefined();
    expect(savedInputs(storage)).toEqual(plan);
    const saved = JSON.parse(storage.getItem(STORAGE_KEY)!);
    expect(saved).toMatchObject({ schemaVersion: 4, meta: { appVersion: '9.9' } });
    expect(saved.meta.savedAt).toBe(TODAY.toISOString());
  });

  it('is empty when missing; unreadable text or a newer version is not read', () => {
    expect(readSaved(memoryStorage())).toEqual({});
    expect(readSaved(undefined)).toEqual({});
    expect(readSavedText('{not json')).toBeUndefined();
    const newer = JSON.parse(savedText(asFile(completePlan())));
    newer.schemaVersion = 5;
    expect(readSavedText(JSON.stringify(newer))).toBeUndefined();
  });

  it('reports a failed save (storage full, or none)', () => {
    expect(writeSaved(memoryStorage(true), asFile(completePlan()))).toBeUndefined();
    expect(writeSaved(undefined, asFile(completePlan()))).toBeUndefined();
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
    expect(savedInputs(storage)?.spouses.map((x) => x.name)).toEqual(['Robin', 'Jo']);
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
    expect(savedInputs(storage)?.spouses[0]!.name).toBe('Robin');

    const t = store();
    startAutosave(t, { storage: memoryStorage(true), appVersion: '9.9' });
    t.getState().setInput('spouses.0.name', 'Robin');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(t.getState().saveProblem).toEqual({ kind: 'failed' });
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
    const text = savedText(asFile(theirs));
    events.dispatchEvent(storageEvent('other.key', text));
    expect(s.getState().otherTabPlan).toBeUndefined();
    events.dispatchEvent(storageEvent(STORAGE_KEY, text));
    expect(s.getState().otherTabPlan?.scenarios[0]!.inputs.spouses[0]!.name).toBe('Jo');

    // Keep: this version saves again, over theirs, without a rerun.
    const revision = s.getState().inputsRevision;
    s.getState().answerOtherTab('keep');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(savedInputs(storage)?.spouses[0]!.name).toBe('Robin');
    expect(s.getState().inputsRevision).toBe(revision);

    // Reload: theirs replaces this plan.
    s.getState().offerOtherTab(asFile(theirs));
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

describe('a version 3 save (Stage HC, HC8)', () => {
  it('opens before an older one, is saved as version 4, and stays in place', () => {
    const storage = memoryStorage();
    const text = JSON.stringify({ ...asFile(completePlan()), schemaVersion: 3 });
    storage.setItem(V3_KEY, text);
    storage.setItem(
      V2_KEY,
      JSON.stringify({ ...asFile(samplePlan(cfg, TODAY)), schemaVersion: 2 }),
    );
    const { file } = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(file?.schemaVersion).toBe(4);
    expect(file?.scenarios[0]!.inputs).toEqual(asFile(completePlan()).scenarios[0]!.inputs);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).schemaVersion).toBe(4);
    expect(storage.getItem(V3_KEY)).toBe(text);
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
    const r0 = importPlan(text, file);
    expect(r0.ok).toBe(true);
    if (!r0.ok) return;
    const r = { inputs: r0.file.scenarios[0]!.inputs };
    // Every field survives the load, as written; the load only adds DB pension ids (SC6).
    const written = JSON.parse(text).inputs as PlanDraft;
    expect(r.inputs).toEqual(withDbPensionIds(written));
    expect(r.inputs.dbPensions.every((d) => typeof d.id === 'string')).toBe(true);
    // The engine ignores the ids: results are identical with and without them.
    const a = readyToRun(written, cfg);
    const b = readyToRun(r.inputs, cfg);
    if (a.ready && b.ready) {
      const run = (i: typeof a.inputs) =>
        runPlan(i, { revision: 1, appVersion: 't', today: TODAY });
      expect(run(b.inputs).plan.rows).toEqual(run(a.inputs).plan.rows);
    }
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
    newer.schemaVersion = 5;
    const r = importPlan(JSON.stringify(newer), 'later.json');
    expect(r).toEqual({
      ok: false,
      message: expect.stringMatching(/later\.json .*plan version 5.*reads plan version 4/),
    });
  });
});

describe('the frozen v2 plan file (G-SC7)', () => {
  it('loads with its 3 scenarios, each ready to run', () => {
    const r = importPlan(readFileSync(join(FROZEN, 'v2.json'), 'utf8'), 'v2.json');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.file.scenarios.map((x) => x.name)).toEqual([
      'Keep the cottage',
      'Sell the cottage',
      'Retire 3 years later',
    ]);
    expect(r.file.openScenarioId).toBe('s2');
    for (const x of r.file.scenarios) expect(readyToRun(x.inputs, cfg).ready).toBe(true);
  });
});

describe('the saved plan, version 2 (SC7)', () => {
  const v1Text = (inputs: PlanDraft) =>
    JSON.stringify({ schemaVersion: 1, inputs, meta: { savedAt: TODAY.toISOString() } });

  it('reads the v2 key once, writes v4 and leaves v2 untouched (EV19)', () => {
    const storage = memoryStorage();
    const v2 = { ...asFile(completePlan()), schemaVersion: 2 };
    const text = JSON.stringify(v2);
    storage.setItem(V2_KEY, text);
    storage.setItem(LEGACY_KEY, v1Text({ ...completePlan(), planStartYear: 2020 }));
    const r = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(r.file?.schemaVersion).toBe(4);
    expect(r.file?.scenarios[0]!.inputs.planStartYear).toBe(completePlan().planStartYear);
    expect(storage.getItem(V2_KEY)).toBe(text);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).schemaVersion).toBe(4);
  });

  it('reads the v1 key when there is no later save (EV19)', () => {
    const storage = memoryStorage();
    storage.setItem(LEGACY_KEY, v1Text(completePlan()));
    expect(readSaved(storage, { appVersion: '9.9', now: TODAY }).file?.schemaVersion).toBe(4);
  });

  it('reads the v1 key once, converts it, writes v4 and leaves v1 untouched', () => {
    const storage = memoryStorage();
    const text = v1Text(completePlan());
    storage.setItem(LEGACY_KEY, text);
    const r = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(r.file?.scenarios.map((x) => x.name)).toEqual(['']);
    expect(storage.getItem(LEGACY_KEY)).toBe(text);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).schemaVersion).toBe(4);
    // A version 1 plan opens with identical results.
    const a = readyToRun(completePlan(), cfg);
    const b = readyToRun(r.file!.scenarios[0]!.inputs, cfg);
    expect(a.ready && b.ready).toBe(true);
    if (a.ready && b.ready) {
      const run = (i: typeof a.inputs) =>
        runPlan(i, { revision: 1, appVersion: 't', today: TODAY });
      expect(run(b.inputs).plan.rows).toEqual(run(a.inputs).plan.rows);
    }
  });

  it('works out changedSinceExport after a reload', () => {
    const later = {
      ...asFile(completePlan()),
      meta: { savedAt: '2026-12-02', lastExportedAt: '2026-12-01' },
    };
    const s = createPlanStore({ cfg, initial: later, connect: () => ({ run() {}, dispose() {} }) });
    expect(s.getState().changedSinceExport).toBe(true);
    const same = { ...later, meta: { savedAt: '2026-12-01', lastExportedAt: '2026-12-01' } };
    const t = createPlanStore({ cfg, initial: same, connect: () => ({ run() {}, dispose() {} }) });
    expect(t.getState().changedSinceExport).toBe(false);
  });

  it('saves a plan with one scenario out of range, and reopens it showing what is missing', () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    const s = createPlanStore({
      cfg,
      now: () => TODAY,
      initial: completePlan(),
      connect: () => ({ run() {}, dispose() {} }),
    });
    const stop = startAutosave(s, { storage, appVersion: '9.9', now: () => TODAY });
    s.getState().newScenario();
    s.getState().setInput('spouses.0.retirementYear', 1900);
    stop();
    vi.useRealTimers();
    const back = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(back.file?.scenarios).toHaveLength(2);
    const t = createPlanStore({
      cfg,
      initial: back.file!,
      connect: () => ({ run() {}, dispose() {} }),
    });
    expect(t.getState().missing.length).toBeGreaterThan(0);
  });

  it('autosaves on a rename and a switch', () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    const s = createPlanStore({
      cfg,
      now: () => TODAY,
      initial: completePlan(),
      connect: () => ({ run() {}, dispose() {} }),
    });
    startAutosave(s, { storage, appVersion: '9.9', now: () => TODAY });
    s.getState().newScenario();
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    s.getState().renameScenario('s2', 'Sell');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(readSaved(storage).file?.scenarios[1]!.name).toBe('Sell');
    s.getState().openScenario('s1');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(readSaved(storage).file?.openScenarioId).toBe('s1');
    vi.useRealTimers();
  });

  it('skips a save that fails the check, and a passing save clears the problem', () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    const s = createPlanStore({
      cfg,
      now: () => TODAY,
      initial: completePlan(),
      connect: () => ({ run() {}, dispose() {} }),
    });
    startAutosave(s, { storage, appVersion: '9.9', now: () => TODAY });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    s.getState().newScenario();
    // Break the file check by hand: a name the rules refuse.
    s.setState({ scenarios: s.getState().scenarios.map((x) => ({ ...x, name: '' })) });
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(s.getState().saveProblem?.kind).toBe('invalid');
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    s.getState().renameScenario('s1', 'A');
    s.getState().renameScenario('s2', 'B');
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(s.getState().saveProblem).toBeUndefined();
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    vi.useRealTimers();
  });
});

describe('recovering an unreadable save (author, 2026-12-16)', () => {
  const two = () => {
    const f = asFile(completePlan());
    return {
      ...f,
      scenarios: [
        { ...f.scenarios[0]!, name: 'Keep' },
        { id: 's2' as const, name: 'Sell', inputs: completePlan() },
      ],
    };
  };

  it('copies it to the backup key, never over an older copy; a second goes to .backup.2', () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, '{broken');
    const r = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(r.file).toBeUndefined();
    expect(r.recovered).toMatchObject({ message: 'its text is damaged', backupKey: BACKUP_KEY });
    expect(storage.getItem(BACKUP_KEY)).toBe('{broken');
    storage.setItem(STORAGE_KEY, '{broken 2');
    readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(storage.getItem(BACKUP_KEY)).toBe('{broken');
    expect(storage.getItem(`${BACKUP_KEY}.2`)).toBe('{broken 2');
    storage.setItem(STORAGE_KEY, '{broken 3');
    expect(readSaved(storage, { appVersion: '9.9', now: TODAY }).recovered?.notCopied).toBe(true);
  });

  it('opens the readable scenarios and names the one left out', () => {
    const storage = memoryStorage();
    const bad = two();
    (bad.scenarios[1]!.inputs as unknown as { accounts: string }).accounts = 'x';
    storage.setItem(STORAGE_KEY, JSON.stringify(bad));
    const r = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(r.file?.scenarios.map((x) => x.name)).toEqual(['Keep']);
    expect(r.recovered?.leftOut).toEqual(['Sell']);
  });

  it('keeps the scenarios whose shared fields match the open one', () => {
    const storage = memoryStorage();
    const bad = { ...two(), openScenarioId: 's2' as const };
    bad.scenarios[0]!.inputs = setAt(bad.scenarios[0]!.inputs, 'spouses.0.name', 'Other');
    storage.setItem(STORAGE_KEY, JSON.stringify(bad));
    const r = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(r.file?.scenarios.map((x) => x.name)).toEqual(['Sell']);
    expect(r.file?.openScenarioId).toBe('s2');
    expect(r.recovered?.leftOut).toEqual(['Keep']);
  });

  it('repairs names by the rule', () => {
    const bad = two();
    bad.scenarios[0]!.name = '  ';
    bad.scenarios[1]!.name = 'x'.repeat(50);
    const r = recoverPlan(bad);
    expect(r.file?.scenarios.map((x) => x.name)).toEqual(['Scenario 1', 'x'.repeat(40)]);
    const dup = two();
    dup.scenarios[1]!.name = 'KEEP';
    expect(recoverPlan(dup).file?.scenarios.map((x) => x.name)).toEqual(['Keep', 'KEEP (2)']);
  });

  it('starts empty, with the backup kept, for a newer version', () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({ ...two(), schemaVersion: 5 }));
    const r = readSaved(storage, { appVersion: '9.9', now: TODAY });
    expect(r.file).toBeUndefined();
    expect(r.recovered?.message).toBe('a newer version of the app saved it');
    expect(storage.getItem(BACKUP_KEY)).not.toBeNull();
  });
});
