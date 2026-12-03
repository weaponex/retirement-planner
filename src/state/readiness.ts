// Whether a draft plan can run (design file 42, Readiness): it must pass the
// plan schema and its mix must sum to 100. While it fails, the store sends
// nothing to the Worker and the Results tab lists what is missing.
import type { Config } from '../engine/config/load';
import { planValue } from '../engine/config/read';
import { MONTHS_PER_YEAR } from '../engine/constants';
import type { PlanInputs } from '../engine/types';
import { deleteAt, getAt, setAt, type PlanDraft } from './draft';
import { fieldLabel } from './labels';
import { birthYearIssue, planSchema } from './persistence/planSchema';

export interface Missing {
  /** The input path to focus. */
  path: string;
  message: string;
}

export type Readiness = { ready: true; inputs: PlanInputs } | { ready: false; missing: Missing[] };

/** Optional fields left empty, which mean "not used" rather than "missing". */
const EMPTY_MEANS_NONE = ['arrivedInCanadaYear', 'grossPayToday'] as const;

/** Fields that only matter in some plans get a neutral value when they are empty and unused. */
function fillUnused(draft: PlanDraft, cfg?: Config): PlanDraft {
  let d = draft;
  draft.spouses.forEach((s, i) => {
    const working = s.retirementYear !== null && s.retirementYear > draft.planStartYear!;
    const spouse = { ...d.spouses[i] } as Record<string, unknown>;
    let changed = false;
    for (const k of EMPTY_MEANS_NONE) {
      // Gross pay is missing, not unused, while the spouse still works.
      if (k === 'grossPayToday' && working) continue;
      if (k in spouse && spouse[k] === null) {
        delete spouse[k];
        changed = true;
      }
    }
    // An empty CPP estimate uses the default: the average at 65 (AR-H2).
    if (cfg && 'cppAtStartToday' in spouse && spouse.cppAtStartToday === null) {
      delete spouse.cppAtStartToday;
      // The loader keeps monthly amounts as yearly ones.
      spouse.cppAt65Today = planValue(cfg, 'federal.cpp.average_at_65') / MONTHS_PER_YEAR;
      changed = true;
    }
    if (changed) {
      const spouses = [...d.spouses] as PlanDraft['spouses'];
      spouses[i] = spouse as PlanDraft['spouses'][number];
      d = { ...d, spouses };
    }
  });
  const groups = draft.spending.groupsMonthlyToday;
  if (groups && Object.values(groups).some((v) => v === null)) {
    d = setAt(
      d,
      'spending.groupsMonthlyToday',
      Object.fromEntries(Object.entries(groups).filter(([, v]) => v !== null)),
    );
  }
  if (draft.spending.mode === 'by_category' && draft.spending.monthlyTotalToday === null) {
    d = setAt(d, 'spending.monthlyTotalToday', 0);
  }
  // Living costs while working are used only before the first retirement, so only
  // when both spouses still work after the start year (a missing year counts as working).
  const bothWork = draft.spouses.every(
    (s) => s.retirementYear === null || s.retirementYear > draft.planStartYear!,
  );
  if (!bothWork && draft.spending.workingMonthlyToday === null) {
    d = deleteAt(d, 'spending.workingMonthlyToday');
  }
  const assets = (draft.ownedAssets ?? []).map(withoutUnusedFields);
  if (draft.ownedAssets) d = { ...d, ownedAssets: assets };
  return d;
}

type AssetDraft = PlanDraft['ownedAssets'][number];

const allEmpty = (o: object | undefined) =>
  o !== undefined && Object.values(o).every((v) => v === null || v === undefined);

/** A copy of `o` without `key`. */
function without<T extends object, K extends keyof T>(o: T, key: K): Omit<T, K> {
  const copy = { ...o };
  delete copy[key];
  return copy;
}

/** An asset's "empty means not used" fields removed (design: Assets data contracts). */
function withoutUnusedFields(asset: AssetDraft): AssetDraft {
  const a = { ...asset } as Record<string, unknown> & AssetDraft;
  if (a.costs) {
    const costs = Object.fromEntries(Object.entries(a.costs).filter(([, v]) => v !== null));
    if (Object.keys(costs).length === 0) delete a.costs;
    else a.costs = costs;
  }
  if (a.rent && a.rent.otherExpensesYearToday === null) {
    a.rent = without(a.rent, 'otherExpensesYearToday');
  }
  for (const k of ['mortgage', 'sale', 'downsize', 'replacement'] as const) {
    if (k === 'replacement' && a.kind === 'vehicle') continue;
    if (allEmpty(a[k] as object | undefined)) delete a[k];
  }
  if (a.downsize?.mortgage && allEmpty(a.downsize.mortgage)) {
    a.downsize = without(a.downsize, 'mortgage');
  }
  if (a.owned !== 'now' && a.owned.mortgage && allEmpty(a.owned.mortgage)) {
    a.owned = without(a.owned, 'mortgage');
  }
  if (a.growth.mode === 'inflation' && a.growth.rate !== undefined) {
    a.growth = { mode: 'inflation' };
  }
  if (a.owned !== 'now') {
    if (a.valueToday === null) delete a.valueToday;
    if (a.originalCostPaidNom === null) delete a.originalCostPaidNom;
  }
  return a;
}

/** Turns a zod issue path into an input path: account indexes become account ids. */
function inputPath(draft: PlanDraft, path: (string | number)[]): string {
  for (const list of ['accounts', 'ownedAssets']) {
    if (path[0] === list && typeof path[1] === 'number') {
      const item = (draft as unknown as Record<string, { id?: string }[]>)[list]?.[path[1]];
      if (typeof item?.id === 'string') return [list, item.id, ...path.slice(2)].join('.');
    }
  }
  return path.join('.');
}

export function readyToRun(draft: PlanDraft, cfg?: Config): Readiness {
  const filled = fillUnused(draft, cfg);
  const parsed = planSchema.safeParse(filled);
  if (parsed.success) return { ready: true, inputs: parsed.data as PlanInputs };
  const seen = new Set<string>();
  const missing: Missing[] = [];
  // The plan-level checks run only once every field passes, so a birth year
  // that is too late is reported here straight away (A25).
  filled.spouses.forEach((s, i) => {
    const start = filled.planStartYear;
    if (typeof s.birthYear !== 'number' || typeof start !== 'number') return;
    const issue = birthYearIssue(s.birthYear, start);
    if (!issue) return;
    const path = `spouses.${i}.birthYear`;
    seen.add(path);
    missing.push({ path, message: `${fieldLabel(path, filled)}: ${issue}` });
  });
  for (const issue of parsed.error.issues) {
    const path = inputPath(filled, issue.path);
    if (seen.has(path)) continue;
    seen.add(path);
    const label = fieldLabel(path, filled);
    const empty = getAt(filled, path) === null;
    missing.push({
      path,
      message: empty ? `${label}: not entered yet` : `${label}: ${issue.message}`,
    });
  }
  return { ready: false, missing };
}
