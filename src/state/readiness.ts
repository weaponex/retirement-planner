// Whether a draft plan can run (design file 42, Readiness): it must pass the
// plan schema and its mix must sum to 100. While it fails, the store sends
// nothing to the Worker and the Results tab lists what is missing.
import type { Config } from '../engine/config/load';
import { planValue } from '../engine/config/read';
import { MONTHS_PER_YEAR } from '../engine/constants';
import type { PlanInputs } from '../engine/types';
import { deleteAt, getAt, ID_LISTS, setAt, type PlanDraft } from './draft';
import { fieldLabel } from './labels';
import { birthYearIssue, planSchema } from './persistence/planSchema';
import { downsizeLimits, firstYearBudget } from '../engine/index';
import { money } from './format';

export interface Missing {
  /** The input path to focus. */
  path: string;
  /** The field's name and the problem, for lists away from the field (Results). */
  message: string;
  /** The problem alone, in plain words, shown in red under the field (RA5). */
  short: string;
}

const PERCENT = 100;

/** A number as the field shows it: a share as a percent, money with a dollar sign. */
function shown(n: number, path: string, fraction: boolean): string {
  if (fraction) return `${Math.round(n * PERCENT * PERCENT) / PERCENT}%`;
  if (/Pct$/.test(path)) return `${n}%`;
  if (/Today(\.|$)/.test(path)) return money(n);
  return String(n);
}

interface SchemaIssue {
  code: string;
  message: string;
  minimum?: unknown;
  maximum?: unknown;
  type?: string;
  expected?: string;
  received?: string;
}

/**
 * A schema problem in plain words, in the field's own units (RA5): ages as ages,
 * shares as percents, money in dollars. The plan's own checks already read as
 * sentences and are kept.
 */
export function plainIssue(issue: SchemaIssue, path: string): string {
  const field = path.split('.').at(-1) ?? '';
  if (issue.code === 'invalid_type' && issue.expected === 'integer') return 'Use a whole number';
  if (issue.code === 'invalid_type') return 'Enter a number';
  if (issue.code === 'too_small' || issue.code === 'too_big') {
    const low = issue.code === 'too_small';
    const bound = Number(low ? issue.minimum : issue.maximum);
    if (issue.type === 'string') return `Use at most ${bound} characters`;
    if (issue.type === 'array') return low ? 'Add at least one' : `At most ${bound}`;
    if (field === 'retirementYear') {
      return low ? 'Use a later retirement age' : 'Use an earlier retirement age';
    }
    if (/Age$|^lifeExpectancyTarget$/.test(field)) {
      return `Use an age of ${bound} or ${low ? 'more' : 'less'}`;
    }
    if (/Year$/.test(field)) return `Use ${bound} or ${low ? 'later' : 'earlier'}`;
    // A share kept as a fraction (0.05 for 5%) has bounds within ±1 and is not
    // a whole-number field.
    const fraction = !/Pct$/.test(field) && Math.abs(bound) <= 1 && !/Today$/.test(field);
    if (low && bound === 0) return 'Use 0 or more';
    return `Use ${shown(bound, path, fraction)} or ${low ? 'more' : 'less'}`;
  }
  return issue.message.charAt(0).toUpperCase() + issue.message.slice(1);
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
    // Empty survivor income amounts mean none (S1); a rate is used only when fixed.
    if (spouse.survivorIncome && typeof spouse.survivorIncome === 'object') {
      const si = Object.fromEntries(
        Object.entries(spouse.survivorIncome as Record<string, unknown>).filter(
          ([k, v]) =>
            v !== null &&
            v !== undefined &&
            !(
              k === 'dbIndexRate' &&
              (spouse.survivorIncome as { dbIndexing?: string }).dbIndexing !== 'fixed'
            ),
        ),
      );
      // Keep an entered-but-empty fixed rate so it shows as missing.
      const raw = spouse.survivorIncome as { dbIndexing?: string; dbIndexRate?: number | null };
      if (raw.dbIndexing === 'fixed' && raw.dbIndexRate === null && 'dbAnnualToday' in si) {
        si.dbIndexRate = null;
      }
      if (!('dbAnnualToday' in si)) {
        delete si.dbIndexing;
        delete si.dbIndexRate;
      }
      if (Object.keys(si).length === 0) delete spouse.survivorIncome;
      else spouse.survivorIncome = si;
      changed = true;
    }
    if (changed) {
      const spouses = [...d.spouses] as PlanDraft['spouses'];
      spouses[i] = spouse as PlanDraft['spouses'][number];
      d = { ...d, spouses };
    }
  });
  // An empty employer contribution means none (A27).
  if (d.accounts.some((a) => a.employerContributionToday === null)) {
    d = {
      ...d,
      accounts: d.accounts.map((a) => {
        if (a.employerContributionToday !== null) return a;
        const copy = { ...a };
        delete copy.employerContributionToday;
        return copy;
      }),
    };
  }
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
  for (const k of ['mortgage', 'sale', 'downsize', 'rentOut', 'replacement'] as const) {
    if (k === 'replacement' && a.kind === 'vehicle') continue;
    if (allEmpty(a[k] as object | undefined)) delete a[k];
  }
  if (a.downsize?.mortgage && allEmpty(a.downsize.mortgage)) {
    a.downsize = without(a.downsize, 'mortgage');
  }
  if (
    a.owned !== 'now' &&
    'mortgage' in a.owned &&
    a.owned.mortgage &&
    allEmpty(a.owned.mortgage)
  ) {
    a.owned = without(a.owned, 'mortgage') as typeof a.owned;
  }
  if (a.growth.mode === 'inflation' && a.growth.rate !== undefined) {
    a.growth = { mode: 'inflation' };
  }
  if (a.owned !== 'now') {
    if (a.valueToday === null) delete a.valueToday;
    if (a.originalCostPaidNom === null) delete a.originalCostPaidNom;
  }
  // Stage HC: leftovers of a step that was changed or switched off are not used.
  if (a.rentOut?.otherExpensesYearToday === null) {
    a.rentOut = without(a.rentOut, 'otherExpensesYearToday');
  }
  if (a.laterSellingCostPct === null || !(a.downsize && a.sale)) delete a.laterSellingCostPct;
  if (!(a.sale || a.rentOut)) delete a.housingAfter;
  // An empty selling or buying cost means none (A30).
  if (a.sellingCostPct === null) delete a.sellingCostPct;
  if (a.buyingCostPct === null) delete a.buyingCostPct;
  // Stage D: nothing owed today means $0 (D18); a HELOC has no opening age (D5).
  if (a.borrowing) {
    let b = a.borrowing;
    if (b.balanceNom === null) b = without(b, 'balanceNom');
    // Nothing borrowed to invest means none (D20); its owner then doesn't matter.
    if (b.investNom === null || b.investNom === undefined || b.investNom === 0) {
      if ('investNom' in b) b = without(b, 'investNom');
      if ('investOwner' in b) b = without(b, 'investOwner');
    }
    if (b.kind === 'heloc' && b.fromAge === null) b = without(b, 'fromAge');
    a.borrowing = b;
  }
  return a;
}

/** Turns a zod issue path into an input path: list indexes become item ids. */
function inputPath(draft: PlanDraft, path: (string | number)[]): string {
  for (const list of ID_LISTS) {
    if (path[0] === list && typeof path[1] === 'number') {
      const item = (draft as unknown as Record<string, { id?: string }[]>)[list]?.[path[1]];
      if (typeof item?.id === 'string') return [list, item.id, ...path.slice(2)].join('.');
    }
  }
  return path.join('.');
}

/** Within a dollar a year: rounding in the amounts typed. */
const BUDGET_TOLERANCE = 1;

/** The downsize limit is named to the nearest $1,000 below. */
const LIMIT_STEP = 1_000;

/**
 * While both spouses work, living costs, asset costs and contributions must fit
 * in the year's income (A26). Shown on "Living costs while working" and on Results.
 */
function overBudget(inputs: PlanInputs): Missing | undefined {
  const b = firstYearBudget(inputs);
  if (!b || b.leftToday >= -BUDGET_TOLERANCE) return undefined;
  return {
    path: 'spending.workingMonthlyToday',
    short: `More than your income while working, by ${money(-b.leftToday)} a year`,
    message:
      `${fieldLabel('spending.workingMonthlyToday', inputs as unknown as PlanDraft)}: ` +
      `costs ${inputs.spouses.length === 1 ? 'while you work' : 'while you both work'} are ` +
      `${money(-b.leftToday)} a year more than your income. Lower them by that much`,
  };
}

/** A downsize can't cost more than the home would be worth that year (PU4). */
function overDownsizeLimit(inputs: PlanInputs): Missing[] {
  const limits = downsizeLimits(inputs);
  return inputs.ownedAssets.flatMap((a) => {
    const limit = limits[a.id];
    if (!limit || !a.downsize) return [];
    if (a.downsize.toPriceToday <= limit.mostToday + BUDGET_TOLERANCE) return [];
    const path = `ownedAssets.${a.id}.downsize.toPriceToday`;
    // Rounded down, so the amount named is always accepted.
    const step = limit.mostToday >= LIMIT_STEP ? LIMIT_STEP : 1;
    const most = money(Math.floor(limit.mostToday / step) * step);
    const short = `Use ${most} or less: what the home would be worth in ${limit.year}, in today’s dollars`;
    return [
      {
        path,
        short,
        message: `${fieldLabel(path, inputs as unknown as PlanDraft)}: ${short}`,
      },
    ];
  });
}

export function readyToRun(draft: PlanDraft, cfg?: Config): Readiness {
  const filled = fillUnused(draft, cfg);
  const parsed = planSchema.safeParse(filled);
  if (parsed.success) {
    const inputs = parsed.data as PlanInputs;
    const over = overBudget(inputs);
    const missing = [...(over ? [over] : []), ...overDownsizeLimit(inputs)];
    return missing.length > 0 ? { ready: false, missing } : { ready: true, inputs };
  }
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
    missing.push({ path, short: issue, message: `${fieldLabel(path, filled)}: ${issue}` });
  });
  for (const issue of parsed.error.issues) {
    const path = inputPath(filled, issue.path);
    if (seen.has(path)) continue;
    seen.add(path);
    const label = fieldLabel(path, filled);
    const empty = getAt(filled, path) === null;
    const short = empty ? 'Not entered yet' : plainIssue(issue as SchemaIssue, path);
    missing.push({
      path,
      short,
      message: empty ? `${label}: not entered yet` : `${label}: ${short}`,
    });
  }
  return { ready: false, missing };
}
