// The Spending tab's sums (design: Spending tab, Total spending): living costs
// in each stage, and the asset costs as entered on the Assets tab, so the whole
// monthly spend shows in one place. Read-only: nothing here changes the plan.
import {
  downsizeTiming,
  purchaseTiming,
  resolveWhen,
  type TimingContext,
  type TimingDraft,
} from '../../engine/units';
import { loanMonthlyRate, monthsLeft } from '../../engine/assets/mortgage';
import { CATEGORY_GROUPS } from '../../state/categories';
import type { PlanDraft } from '../../state/draft';
import { leavesHome } from '../../state/homeSteps';
import { premiumsIn } from '../../state/policies';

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

/**
 * A care stage's id carries its first year: one column for each change in who is in care. So
 * does a rent or cost stage's: a stage splits in the year the rent for a place to live (HC5) or
 * a yearly cost from Future plans (EV23) changes.
 */
export type StageId = PlainStage | `rent-${number}` | `cost-${number}` | `care-${number}`;
type PlainStage = 'working' | 'active' | 'slower' | 'later';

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

/** A Future plans cost that comes every year, a month of it. */
export interface YearlyCost {
  id: string;
  name: string;
  winters: boolean;
  monthly: number;
}

export interface StageTotal {
  id: StageId;
  name: string;
  /** The calendar year the stage starts, when the plan says. */
  startYear: number | null;
  /** Who is at home, for a care stage of a couple ("Sam at home", "nobody at home"). */
  detail?: string;
  /** Living costs, with each group's share in "By category" (none while working). */
  living: number;
  groups: Record<string, number>;
  /** Each asset's costs held at the stage's start, by asset id. */
  assets: Record<string, AssetCost[]>;
  assetTotal: number;
  /** Rent for a place to live, once a home is left and none is held (HC5). */
  housingRent: number;
  /** Costs that come every year from Future plans, such as winters away (EV23). */
  yearlyCosts: YearlyCost[];
  /** Life insurance premiums due at the stage's start (EV21). */
  premiums: number;
  /** Long-term care costs a month (the Care stages only, C6), for everyone in care. */
  care: number;
  total: number;
}

const costSum = (costs: YearlyCost[]) => costs.reduce((t, c) => t + c.monthly, 0);

const num = (v: number | null | undefined) => v ?? 0;

/** A timing's year from the draft: a year, or a spouse's age (EV4); undefined while empty. */
function yearIn(t: TimingDraft, ctx: TimingContext | undefined): number | undefined {
  if ('year' in t) return t.year ?? undefined;
  return ctx && 'age' in t ? resolveWhen(t, ctx) : undefined;
}

/** Whether the asset is held on January 1 of `year`, as entered (a sale at a death counts as held). */
function heldIn(a: Asset, year: number, careYear?: number, ctx?: TimingContext): boolean {
  if (a.owned !== 'now') {
    const bought = yearIn(purchaseTiming(a.owned), ctx);
    if (bought === undefined || bought > year) return false;
  }
  if (a.sale && ('year' in a.sale || 'age' in a.sale)) {
    const sold = yearIn(a.sale, ctx);
    if (sold !== undefined && sold <= year) return false;
  }
  if (a.sale && 'whenCareStarts' in a.sale && careYear !== undefined && careYear <= year) {
    return false;
  }
  return true;
}

/** Whether the home has been rented out by January 1 of `year` (HC2). */
function rentedOutBy(a: Asset, year: number, ctx?: TimingContext): boolean {
  const from = a.rentOut && yearIn(a.rentOut.when, ctx);
  return from !== undefined && from <= year;
}

/** The monthly rent the household pays in `year`: that of the home left last, while none is held. */
function housingRentIn(draft: PlanDraft, year: number, careYear: number | undefined): number {
  const homes = (draft.ownedAssets ?? []).filter((a) => a.kind === 'home');
  if (homes.some((a) => heldIn(a, year, careYear, draft) && !rentedOutBy(a, year, draft))) return 0;
  const left = homes
    .flatMap((a) => {
      const l = leavesHome(a, draft);
      return l && l.year <= year ? [{ a, year: l.year }] : [];
    })
    .sort((x, y) => y.year - x.year)[0];
  const after = left?.a.housingAfter;
  return after && 'rentMonthlyToday' in after ? num(after.rentMonthlyToday) : 0;
}

/**
 * The Future plans costs due in `year` that come every year, as entered (EV23). One that
 * comes once, or every few years, isn't a monthly cost and stays on Future plans.
 */
function yearlyCostsIn(draft: PlanDraft, year: number): YearlyCost[] {
  return (draft.futureEvents ?? []).flatMap((e) => {
    if (e.kind !== 'extra_cost' || e.repeat?.everyYears !== 1 || !e.amountToday) return [];
    const from = yearIn(e.when, draft);
    const until = yearIn(e.repeat.until, draft);
    if (from === undefined || until === undefined || year < from || year > until) return [];
    const name = e.name.trim() || 'Extra cost';
    return [{ id: e.id, name, winters: e.winters === true, monthly: e.amountToday / MONTHS }];
  });
}

/** A yearly cost inside a stage's name; one the user named keeps its capitals. */
const inWords = (c: YearlyCost) => (c.winters ? 'winters away' : c.name);

/** The mortgage or loan payment still running in `year`, and its name. */
function loanPayment(
  a: Asset,
  year: number,
  planStart: number,
  ctx?: TimingContext,
): AssetCost | undefined {
  const label = a.kind === 'vehicle' ? 'Loan payment' : 'Mortgage payment';
  let loan: { balance: number; rate: number; payment: number; from: number } | undefined;
  const downsizeYear = a.downsize ? yearIn(downsizeTiming(a.downsize), ctx) : undefined;
  const boughtYear = a.owned !== 'now' ? yearIn(purchaseTiming(a.owned), ctx) : undefined;
  if (a.downsize && downsizeYear !== undefined && year >= downsizeYear) {
    const m = a.downsize.mortgage;
    if (m) {
      loan = {
        balance: num(m.balanceToday),
        rate: num(m.rate),
        payment: num(m.paymentMonthlyToday),
        from: downsizeYear,
      };
    }
  } else if (a.owned !== 'now' && 'mortgage' in a.owned) {
    const m = a.owned.mortgage;
    if (m && boughtYear !== undefined) {
      loan = {
        balance: num(m.balanceToday),
        rate: num(m.rate),
        payment: num(m.paymentMonthlyToday),
        from: boughtYear,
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
  ctx?: TimingContext,
): AssetCost[] {
  if (!heldIn(a, year, careYear, ctx)) return [];
  const c = a.costs ?? {};
  const out: AssetCost[] = [
    { label: 'Property tax', monthly: num(c.propertyTaxYearToday) / MONTHS },
    { label: 'Insurance', monthly: num(c.insuranceYearToday) / MONTHS },
    { label: 'Upkeep', monthly: num(c.maintenanceYearToday) / MONTHS },
    { label: 'Utilities', monthly: num(c.utilitiesYearToday) / MONTHS },
    {
      label: 'Other rental expenses',
      monthly:
        num(
          rentedOutBy(a, year, ctx)
            ? a.rentOut?.otherExpensesYearToday
            : a.rent?.otherExpensesYearToday,
        ) / MONTHS,
    },
  ];
  const loan = loanPayment(a, year, planStart, ctx);
  if (loan) out.push(loan);
  // A HELOC's interest on what is owed today, paid monthly (D3); later balances are on Results.
  const b = a.borrowing;
  if (b?.kind === 'heloc' && year === planStart && num(b.balanceNom) > 0) {
    out.push({ label: 'HELOC interest', monthly: (num(b.balanceNom) * num(b.rate)) / MONTHS });
  }
  // Money borrowed to invest is owed until a sale (D21), so its interest runs in every stage
  // until then. A downsize is a sale too: it pays the HELOC off, and the smaller home owes nothing.
  const downsizedIn = a.downsize ? yearIn(downsizeTiming(a.downsize), ctx) : undefined;
  const downsized = downsizedIn !== undefined && year >= downsizedIn;
  if (b?.kind === 'heloc' && a.owned === 'now' && num(b.investNom) > 0 && !downsized) {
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

interface CareStage {
  startYear: number;
  /** Who is in care, and who is alive at home, by spouse index. */
  inCare: number[];
  atHome: number[];
  /** The living-costs share (C2). */
  share: number;
  /** The care cost a month, for everyone in care. */
  care: number;
}

/**
 * The Care stages (C6): one for each change in who is in care, from the first
 * care year to the last death. Each has the living-costs share then (C2: the
 * survivor share while one spouse is at home, none when nobody is, the
 * survivor share after a first death) and the care cost a month, which adds
 * up while both are in care. A change in the rent paid or the yearly costs starts a new one too.
 * Years with nobody in care are left out.
 */
function careStages(draft: PlanDraft): CareStage[] {
  const periods = carePeriods(draft);
  const deaths = draft.spouses.map((s) =>
    s.birthYear === null || s.lifeExpectancyTarget === null
      ? undefined
      : s.birthYear + s.lifeExpectancyTarget,
  );
  const starts = periods.flatMap((p) => (p ? [p.from] : []));
  if (starts.length === 0) return [];
  const last = Math.max(...periods.flatMap((p) => (p ? [p.to] : [])));
  const survivor = num(draft.estate.survivorPct) / 100;
  const out: CareStage[] = [];
  let before = '';
  const careYear = careSaleYear(draft);
  for (let year = Math.min(...starts); year <= last; year++) {
    const alive = deaths.flatMap((d, i) => (d !== undefined && year <= d ? [i] : []));
    const inCare = alive.filter((i) => {
      const p = periods[i];
      return p !== undefined && p.from <= year && year <= p.to;
    });
    const atHome = alive.filter((i) => !inCare.includes(i));
    const rent = atHome.length > 0 ? housingRentIn(draft, year, careYear) : 0;
    const costs = yearlyCostsIn(draft, year).map((c) => c.id);
    const key = `${alive.join()}|${inCare.join()}|${rent}|${costs.join()}`;
    if (inCare.length > 0 && key !== before) {
      // Someone is in care, so whoever is at home spends at the survivor share.
      const share = atHome.length === 0 ? 0 : survivor;
      const care = inCare.reduce((t, i) => t + periods[i]!.monthly, 0);
      out.push({ startYear: year, inCare, atHome, share, care });
    }
    before = inCare.length > 0 ? key : '';
  }
  return out;
}

/** A spouse's name, as the screens show it. */
function nameOf(draft: PlanDraft, i: number): string {
  return draft.spouses[i]?.name?.trim() || (draft.spouses.length === 1 ? 'You' : `Spouse ${i + 1}`);
}

/** The year the first spouse retires, or none while a retirement year is missing. */
function firstRetirement(draft: PlanDraft): number | null {
  const years = draft.spouses.map((s) => s.retirementYear);
  if (years.some((y) => y === null)) return null;
  return Math.min(...(years as number[]));
}

/**
 * The years within a stage when the rent for a place to live (HC5) or the yearly
 * costs from Future plans (EV23) change, so its column doesn't hide one that starts
 * or ends part way through, each with what to call the rest of the stage. Only
 * while someone is out of care: the Care stages show the rest.
 */
function changesWithin(
  draft: PlanDraft,
  from: number,
  to: number,
): { year: number; rent: boolean; what: string }[] {
  const careYear = careSaleYear(draft);
  const periods = carePeriods(draft);
  const caredFor = (y: number) => periods.some((p) => p && p.from <= y && y <= p.to);
  const out: { year: number; rent: boolean; what: string }[] = [];
  let rentBefore = housingRentIn(draft, from, careYear);
  let costsBefore = yearlyCostsIn(draft, from);
  for (let year = from + 1; year <= to; year++) {
    if (caredFor(year)) continue;
    const rent = housingRentIn(draft, year, careYear);
    const costs = yearlyCostsIn(draft, year);
    const began = costs.filter((c) => !costsBefore.some((x) => x.id === c.id));
    const ended = costsBefore.filter((c) => !costs.some((x) => x.id === c.id));
    const words = [
      ...(rent !== rentBefore ? [rent > 0 ? 'paying rent' : 'after renting'] : []),
      ...(began.length > 0
        ? [`with ${began.map(inWords).join(' and ')}`]
        : ended.length > 0
          ? [`after ${ended.map(inWords).join(' and ')}`]
          : []),
    ];
    if (words.length > 0) out.push({ year, rent: rent !== rentBefore, what: words.join(', ') });
    rentBefore = rent;
    costsBefore = costs;
  }
  return out;
}

/** The last death's year, or none while a birth year or death age is missing. */
function lastDeath(draft: PlanDraft): number | null {
  const ends = draft.spouses.map((s) =>
    s.birthYear === null || s.lifeExpectancyTarget === null
      ? null
      : s.birthYear + s.lifeExpectancyTarget,
  );
  return ends.some((e) => e === null) ? null : Math.max(...(ends as number[]));
}

/**
 * Every stage's monthly spending: before retirement (only while everyone still
 * works after the start year, A5), then the active, slower and later years
 * (counted from the first retirement). Asset costs are those held at each
 * stage's start, as entered, in today's dollars. A stage splits where the rent
 * for a place to live or a yearly cost from Future plans changes.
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
  const plain: { id: PlainStage; name: string; startYear: number | null }[] = [
    ...(working ? [{ id: 'working' as const, name: 'Before retirement', startYear: start }] : []),
    { id: 'active', name: 'Active years', startYear: retireFrom },
    { id: 'slower', name: 'Slower years', startYear: from(sp.phases[0].fromYear) },
    { id: 'later', name: 'Later years', startYear: from(sp.phases[1].fromYear) },
  ];
  const last = lastDeath(draft);
  const stages = plain.flatMap(
    (
      st,
      k,
    ): {
      id: StageId;
      base?: PlainStage;
      name: string;
      startYear: number | null;
      detail?: string;
    }[] => {
      const next = plain.slice(k + 1).find((x) => x.startYear !== null)?.startYear ?? null;
      const end = next !== null ? next - 1 : last;
      if (st.startYear === null || end === null) return [st];
      return [
        st,
        ...changesWithin(draft, st.startYear, end).map(({ year, rent, what }) => ({
          id: rent ? (`rent-${year}` as const) : (`cost-${year}` as const),
          base: st.id,
          name: `${st.name}, ${what}`,
          startYear: year,
        })),
      ];
    },
  );
  const cares = careStages(draft);
  const couple = draft.spouses.length > 1;
  for (const c of cares) {
    const who = c.inCare.map((i) => nameOf(draft, i)).join(' and ');
    stages.push({
      id: `care-${c.startYear}`,
      name: couple ? `Care, ${who}` : 'Care',
      startYear: c.startYear,
      ...(couple
        ? {
            detail:
              c.atHome.length === 0
                ? 'nobody at home'
                : `${c.atHome.map((i) => nameOf(draft, i)).join(' and ')} at home`,
          }
        : {}),
    });
  }
  const careOf = (id: StageId) => cares.find((c) => id === `care-${c.startYear}`);
  const careYear = careSaleYear(draft);
  /** The retirement stage a calendar year falls in (the care stage's living costs). */
  const phaseAt = (year: number): 'active' | 'slower' | 'later' => {
    const later = from(sp.phases[1].fromYear);
    const slower = from(sp.phases[0].fromYear);
    if (later !== null && year >= later) return 'later';
    if (slower !== null && year >= slower) return 'slower';
    return 'active';
  };
  return stages.map(({ id, base, name, startYear, detail }) => {
    const careAt = careOf(id);
    const groups: Record<string, number> = {};
    let living: number;
    if ((base ?? id) === 'working') {
      living = num(sp.workingMonthlyToday);
    } else {
      const stage = careAt
        ? phaseAt(careAt.startYear)
        : ((base ?? id) as 'active' | 'slower' | 'later');
      const share = careAt ? careAt.share : 1;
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
        assets[a.id] = assetCostsIn(a, year, start, careYear, draft);
      }
    }
    const assetTotal = Object.values(assets)
      .flat()
      .reduce((s, x) => s + x.monthly, 0);
    const care = careAt?.care ?? 0;
    // Nobody pays rent while everyone living is in care.
    const someoneHome = !careAt || careAt.atHome.length > 0;
    const housingRent = year !== null && someoneHome ? housingRentIn(draft, year, careYear) : 0;
    const yearlyCosts = year === null ? [] : yearlyCostsIn(draft, year);
    const premiums = year === null ? 0 : premiumsIn(draft, year) / MONTHS;
    return {
      id,
      name,
      startYear,
      ...(detail === undefined ? {} : { detail }),
      living,
      groups,
      assets,
      assetTotal,
      housingRent,
      yearlyCosts,
      premiums,
      care,
      total: living + assetTotal + housingRent + costSum(yearlyCosts) + premiums + care,
    };
  });
}

/**
 * Spending on everything but the home in the active years, a month in today's
 * dollars (SC19): the Active years total less the Home category group, any rent
 * for a place to live (HC5) and every cost of a home on the Assets tab, its
 * mortgage and HELOC interest included, rented out or not. With one total for
 * living costs, all of it counts. Undefined while the active years have no
 * start year.
 */
export function nonHomeMonthly(draft: PlanDraft): number | undefined {
  const active = stageTotals(draft).find((t) => t.id === 'active');
  if (!active || active.startYear === null) return undefined;
  const homeAssets = (draft.ownedAssets ?? [])
    .filter((a) => a.kind === 'home')
    .reduce((t, a) => t + (active.assets[a.id] ?? []).reduce((u, x) => u + x.monthly, 0), 0);
  // Yearly costs from Future plans can start after the active years do, so they are left out.
  return (
    active.total -
    (active.groups.home ?? 0) -
    homeAssets -
    active.housingRent -
    costSum(active.yearlyCosts)
  );
}

/**
 * What a place to live costs, a month in today's dollars, averaged over every
 * year from the first retirement to the last death (SC20): the Home category
 * group, the costs of a home until it is sold or rented out, and rent paid. The
 * group drops to the survivor share as the plan's spending does, and stops with
 * nobody at home. With one total for living costs, what it holds for the home
 * can't be told apart. Undefined while a year is missing.
 */
export function homeCostMonthly(draft: PlanDraft): number | undefined {
  const active = stageTotals(draft).find((t) => t.id === 'active');
  const start = draft.planStartYear;
  const last = lastDeath(draft);
  const from = active?.startYear ?? null;
  if (from === null || start === null || last === null || last < from) return undefined;
  const sp = draft.spending;
  const first = firstRetirement(draft)!;
  const periods = carePeriods(draft);
  const careYear = careSaleYear(draft);
  const homes = (draft.ownedAssets ?? []).filter((a) => a.kind === 'home');
  const survivor = num(draft.estate.survivorPct) / 100;
  const begun = (year: number, phase: 0 | 1) => {
    const n = sp.phases[phase].fromYear;
    return n !== null && year >= first + n;
  };
  let sum = 0;
  for (let year = from; year <= last; year++) {
    const atHome = draft.spouses.filter((s, i) => {
      const p = periods[i];
      return (
        year <= s.birthYear! + s.lifeExpectancyTarget! && !(p && p.from <= year && year <= p.to)
      );
    }).length;
    const share = atHome === 0 ? 0 : atHome < draft.spouses.length ? survivor : 1;
    if (sp.mode === 'by_category') {
      const stage = begun(year, 1) ? 'later' : begun(year, 0) ? 'slower' : 'active';
      sum += groupMonthly(sp, 'home', stage) * share;
    }
    for (const a of homes) {
      if (rentedOutBy(a, year, draft)) continue;
      for (const x of assetCostsIn(a, year, start, careYear, draft)) sum += x.monthly;
    }
    if (atHome > 0) sum += housingRentIn(draft, year, careYear);
  }
  return sum / (last - from + 1);
}

/**
 * Each stage's header lines (UX6, the Spending mockup): its years ("2027–2041",
 * to the next stage or the last death; "from 2055" for a care stage) and every
 * spouse's age when it starts ("Alex 62 · Sam 59"). Empty while the year is unknown.
 */
export function stageSpans(
  draft: PlanDraft,
  stages: StageTotal[],
): { years: string; ages: string }[] {
  const last = lastDeath(draft);
  const plain = stages.filter((st) => !st.id.startsWith('care-'));
  return stages.map((st) => {
    if (st.startYear === null) return { years: '', ages: '' };
    const ages = draft.spouses
      .map((s, i) =>
        s.birthYear === null ? '' : `${nameOf(draft, i)} ${st.startYear! - s.birthYear}`,
      )
      .filter(Boolean)
      .join(' · ');
    if (st.id.startsWith('care-')) return { years: `from ${st.startYear}`, ages };
    const k = plain.indexOf(st);
    const next = plain.slice(k + 1).find((x) => x.startYear !== null)?.startYear ?? null;
    const end = next !== null ? next - 1 : last;
    const years =
      end === null || end <= st.startYear ? String(st.startYear) : `${st.startYear}–${end}`;
    return { years, ages };
  });
}
