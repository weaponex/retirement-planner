// The Spending tab's sums (design: Spending tab, Total spending): living costs
// in each stage, and the asset costs as entered on the Assets tab, so the whole
// monthly spend shows in one place. Read-only: nothing here changes the plan.
import { loanMonthlyRate, monthsLeft } from '../../engine/assets/mortgage';
import { CATEGORY_GROUPS } from '../../state/categories';
import type { PlanDraft } from '../../state/draft';

const MONTHS = 12;
type Spending = PlanDraft['spending'];
type Asset = PlanDraft['ownedAssets'][number];

/** The groups' own monthly amounts (AR-P1). */
function groupSum(sp: Spending): number {
  return Object.values(sp.groupsMonthlyToday ?? {}).reduce<number>((s, v) => s + (v ?? 0), 0);
}

/** Active-years monthly spending: the category and group sum, or the one total. */
export function activeMonthly(sp: Spending): number {
  if (sp.mode === 'one_total') return sp.monthlyTotalToday ?? 0;
  return Object.values(sp.categories).reduce((s, c) => s + (c.monthlyToday ?? 0), 0) + groupSum(sp);
}

/** A phase's monthly spending (phase 0 slower, 1 later), with each category's override if set. */
export function phaseMonthly(sp: Spending, phase: 0 | 1): number {
  const keep = (sp.phases[phase].keepPct ?? 100) / 100;
  if (sp.mode === 'one_total') return (sp.monthlyTotalToday ?? 0) * keep;
  return Object.values(sp.categories).reduce(
    (s, c) => {
      const o = c.laterOverrideToday?.[phase];
      return s + (o === null || o === undefined ? (c.monthlyToday ?? 0) * keep : o);
    },
    groupSum(sp) * keep,
  );
}

/** True when later-years spending is above slower-years spending (O28): allowed, with a note. */
export function laterAboveSlower(sp: Spending): boolean {
  return phaseMonthly(sp, 1) > phaseMonthly(sp, 0) + 0.5;
}

export type StageId = 'working' | 'active' | 'slower' | 'later' | 'care';

/** A retirement phase: active (none), slower (0) or later (1). */
const PHASE: Record<'active' | 'slower' | 'later', 0 | 1 | undefined> = {
  active: undefined,
  slower: 0,
  later: 1,
};

/** One group's monthly amount in a retirement stage: its own amount or its categories. */
function groupMonthly(sp: Spending, groupId: string, stage: 'active' | 'slower' | 'later'): number {
  const phase = PHASE[stage];
  const keep = phase === undefined ? 1 : (sp.phases[phase].keepPct ?? 100) / 100;
  const own = sp.groupsMonthlyToday?.[groupId];
  if (own !== null && own !== undefined) return own * keep;
  const group = CATEGORY_GROUPS.find((g) => g.id === groupId)!;
  return group.categories.reduce((s, { id }) => {
    const c = sp.categories[id];
    const o = phase === undefined ? undefined : c?.laterOverrideToday?.[phase];
    return s + (o === null || o === undefined ? (c?.monthlyToday ?? 0) * keep : o);
  }, 0);
}

export interface AssetCost {
  label: string;
  monthly: number;
}

export interface StageTotal {
  id: StageId;
  name: string;
  /** The calendar year the stage starts, when the plan says. */
  startYear: number | null;
  /** Living costs, with each group's share in "By category" (none while working). */
  living: number;
  groups: Record<string, number>;
  /** Each asset's costs held at the stage's start, by asset id. */
  assets: Record<string, AssetCost[]>;
  assetTotal: number;
  /** Long-term care costs a month (the Care stage only, C6). */
  care: number;
  total: number;
}

const num = (v: number | null | undefined) => v ?? 0;

/** Whether the asset is held on January 1 of `year`, as entered (a sale at a death counts as held). */
function heldIn(a: Asset, year: number, careYear?: number): boolean {
  if (a.owned !== 'now' && (a.owned.purchaseYear === null || a.owned.purchaseYear > year)) {
    return false;
  }
  if (a.sale && 'year' in a.sale && a.sale.year !== null && a.sale.year <= year) return false;
  if (a.sale && 'whenCareStarts' in a.sale && careYear !== undefined && careYear <= year) {
    return false;
  }
  return true;
}

/** The mortgage or loan payment still running in `year`, and its name. */
function loanPayment(a: Asset, year: number, planStart: number): AssetCost | undefined {
  const label = a.kind === 'vehicle' ? 'Loan payment' : 'Mortgage payment';
  let loan: { balance: number; rate: number; payment: number; from: number } | undefined;
  if (a.downsize?.year !== null && a.downsize?.year !== undefined && year >= a.downsize.year) {
    const m = a.downsize.mortgage;
    if (m) {
      loan = {
        balance: num(m.balanceToday),
        rate: num(m.rate),
        payment: num(m.paymentMonthlyToday),
        from: a.downsize.year,
      };
    }
  } else if (a.owned !== 'now') {
    const m = a.owned.mortgage;
    if (m && a.owned.purchaseYear !== null) {
      loan = {
        balance: num(m.balanceToday),
        rate: num(m.rate),
        payment: num(m.paymentMonthlyToday),
        from: a.owned.purchaseYear,
      };
    }
  } else if (a.mortgage) {
    loan = {
      balance: num(a.mortgage.balanceNom),
      rate: num(a.mortgage.rate),
      payment: num(a.mortgage.paymentMonthlyNom),
      from: planStart,
    };
  }
  if (!loan || loan.payment <= 0 || loan.balance <= 0) return undefined;
  const months = monthsLeft(loan.balance, loanMonthlyRate(loan.rate, a.kind), loan.payment);
  if (year >= loan.from + months / MONTHS) return undefined;
  return { label, monthly: loan.payment };
}

/** An asset's monthly costs in `year`, as entered; none when it is not held then. */
export function assetCostsIn(
  a: Asset,
  year: number,
  planStart: number,
  careYear?: number,
): AssetCost[] {
  if (!heldIn(a, year, careYear)) return [];
  const c = a.costs ?? {};
  const out: AssetCost[] = [
    { label: 'Property tax', monthly: num(c.propertyTaxYearToday) / MONTHS },
    { label: 'Insurance', monthly: num(c.insuranceYearToday) / MONTHS },
    { label: 'Upkeep', monthly: num(c.maintenanceYearToday) / MONTHS },
    { label: 'Utilities', monthly: num(c.utilitiesYearToday) / MONTHS },
    { label: 'Other rental expenses', monthly: num(a.rent?.otherExpensesYearToday) / MONTHS },
  ];
  const loan = loanPayment(a, year, planStart);
  if (loan) out.push(loan);
  // A HELOC's interest on what is owed today, paid monthly (D3); later balances are on Results.
  const b = a.borrowing;
  if (b?.kind === 'heloc' && year === planStart && num(b.balanceNom) > 0) {
    out.push({ label: 'HELOC interest', monthly: (num(b.balanceNom) * num(b.rate)) / MONTHS });
  }
  // Money borrowed to invest is owed until a sale (D21), so its interest runs in every stage.
  if (b?.kind === 'heloc' && a.owned === 'now' && num(b.investNom) > 0) {
    out.push({
      label: 'HELOC interest, invested (deducted)',
      monthly: (num(b.investNom) * num(b.rate)) / MONTHS,
    });
  }
  if (a.replacement && num(a.replacement.everyYears) > 0) {
    out.push({
      label: 'Replacement, set aside',
      monthly: num(a.replacement.priceToday) / num(a.replacement.everyYears) / MONTHS,
    });
  }
  return out.filter((x) => x.monthly > 0);
}

interface CarePeriod {
  from: number;
  to: number;
  monthly: number;
}

/** Each spouse's care period (C1), when its years and death age are entered. */
function carePeriods(draft: PlanDraft): (CarePeriod | undefined)[] {
  return draft.spouses.map((s) => {
    const c = s.care;
    if (!c || c.years === null || s.birthYear === null || s.lifeExpectancyTarget === null) {
      return undefined;
    }
    const to = s.birthYear + s.lifeExpectancyTarget;
    return { from: to - c.years + 1, to, monthly: num(c.monthlyToday) };
  });
}

/** The first year every living person is in care (C3), as the engine's `nobodyHomeYear`. */
export function careSaleYear(draft: PlanDraft): number | undefined {
  const periods = carePeriods(draft);
  const deaths = draft.spouses.map((s) =>
    s.birthYear === null || s.lifeExpectancyTarget === null
      ? undefined
      : s.birthYear + s.lifeExpectancyTarget,
  );
  const start = draft.planStartYear;
  if (start === null || deaths.some((d) => d === undefined)) return undefined;
  const last = Math.max(...(deaths as number[]));
  for (let y = start; y <= last; y++) {
    const alive = deaths.flatMap((d, i) => (y <= d! ? [i] : []));
    if (alive.length > 0 && alive.every((i) => (periods[i]?.from ?? Infinity) <= y)) return y;
  }
  return undefined;
}

/**
 * The Care stage (C6): the first care period's start, the living-costs share
 * then (C2: the survivor share while one spouse is at home, none when nobody
 * is, the survivor share after a first death) and the care cost a month.
 */
function careStage(
  draft: PlanDraft,
): { startYear: number; share: number; care: number } | undefined {
  const periods = carePeriods(draft);
  const starts = periods.flatMap((p) => (p ? [p.from] : []));
  if (starts.length === 0) return undefined;
  const year = Math.min(...starts);
  const alive = draft.spouses.flatMap((s, i) =>
    s.birthYear !== null &&
    s.lifeExpectancyTarget !== null &&
    year <= s.birthYear + s.lifeExpectancyTarget
      ? [i]
      : [],
  );
  const inCare = (i: number) => {
    const p = periods[i];
    return p !== undefined && p.from <= year && year <= p.to;
  };
  const atHome = alive.filter((i) => !inCare(i));
  const survivor = num(draft.estate.survivorPct) / 100;
  const share =
    atHome.length === 0
      ? 0
      : alive.length < draft.spouses.length || atHome.length < alive.length
        ? survivor
        : 1;
  const care = alive.filter(inCare).reduce((t, i) => t + periods[i]!.monthly, 0);
  return { startYear: year, share, care };
}

/** The year the first spouse retires, or none while a retirement year is missing. */
function firstRetirement(draft: PlanDraft): number | null {
  const years = draft.spouses.map((s) => s.retirementYear);
  if (years.some((y) => y === null)) return null;
  return Math.min(...(years as number[]));
}

/**
 * Every stage's monthly spending: before retirement (only while everyone still
 * works after the start year, A5), then the active, slower and later years
 * (counted from the first retirement). Asset costs are those held at each
 * stage's start, as entered, in today's dollars.
 */
export function stageTotals(draft: PlanDraft): StageTotal[] {
  const sp = draft.spending;
  const start = draft.planStartYear;
  const first = firstRetirement(draft);
  const working =
    start !== null &&
    draft.spouses.every((s) => s.retirementYear === null || s.retirementYear > start);
  const retireFrom = first === null ? null : start === null ? first : Math.max(first, start);
  const from = (n: number | null) => (first === null || n === null ? null : first + n);
  const stages: { id: StageId; name: string; startYear: number | null }[] = [
    ...(working ? [{ id: 'working' as const, name: 'Before retirement', startYear: start }] : []),
    { id: 'active', name: 'Active years', startYear: retireFrom },
    { id: 'slower', name: 'Slower years', startYear: from(sp.phases[0].fromYear) },
    { id: 'later', name: 'Later years', startYear: from(sp.phases[1].fromYear) },
  ];
  const careAt = careStage(draft);
  if (careAt) stages.push({ id: 'care', name: 'Care', startYear: careAt.startYear });
  const careYear = careSaleYear(draft);
  /** The retirement stage a calendar year falls in (the care stage's living costs). */
  const phaseAt = (year: number): 'active' | 'slower' | 'later' => {
    const later = from(sp.phases[1].fromYear);
    const slower = from(sp.phases[0].fromYear);
    if (later !== null && year >= later) return 'later';
    if (slower !== null && year >= slower) return 'slower';
    return 'active';
  };
  return stages.map(({ id, name, startYear }) => {
    const groups: Record<string, number> = {};
    let living: number;
    if (id === 'working') {
      living = num(sp.workingMonthlyToday);
    } else {
      const stage = id === 'care' ? phaseAt(startYear!) : id;
      const share = id === 'care' ? careAt!.share : 1;
      living = (stage === 'active' ? activeMonthly(sp) : phaseMonthly(sp, PHASE[stage]!)) * share;
      if (sp.mode === 'by_category') {
        for (const g of CATEGORY_GROUPS) groups[g.id] = groupMonthly(sp, g.id, stage) * share;
      }
    }
    const assets: Record<string, AssetCost[]> = {};
    // Without a year (a retirement year not entered), costs are as held today.
    const year = startYear ?? start;
    if (year !== null && start !== null) {
      for (const a of draft.ownedAssets ?? []) {
        assets[a.id] = assetCostsIn(a, year, start, careYear);
      }
    }
    const assetTotal = Object.values(assets)
      .flat()
      .reduce((s, x) => s + x.monthly, 0);
    const care = id === 'care' ? careAt!.care : 0;
    return {
      id,
      name,
      startYear,
      living,
      groups,
      assets,
      assetTotal,
      care,
      total: living + assetTotal + care,
    };
  });
}
