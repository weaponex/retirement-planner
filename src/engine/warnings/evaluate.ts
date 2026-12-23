// Evaluates the warnings (design: Warnings, Warning contract M1). A scan reads
// the year rows one at a time, so `runPath` can fill every summary's
// `warningFacts` without keeping its rows; `evaluate` scans the user's plan
// again and turns each finding into a `Warning` with its text.
import { ASSET_CLASSES, type AssetClass } from '../config/keys';
import type { Config } from '../config/load';
import { amount, planObject, planValue } from '../config/read';
import { optimisticLimit } from '../invest/returns';
import { ontario } from '../jurisdiction/ontario';
import { inCare } from '../project/care';
import { COVERED_TOLERANCE, isShortYear } from '../constants';
import { deathYear, lastYear } from '../solver/startOfYear';
import type {
  InvestingInputs,
  NormalizedInputs,
  Owner,
  Warning,
  WarningCode,
  YearContext,
  YearRow,
} from '../types';
import { estateFactor } from '../results/compare';
import { makeDeflator } from '../units';
import { DEFINITIONS, ORDER, type Finding } from './definitions';

interface Triggers {
  money_runs_out: { years_of_spending: number };
  oas_clawback: { near_today: number };
  rrif_forced_income: { above_need_today: number };
  large_registered_at_second_death: { above_today: number };
  survivor_tax_jump: { rate_points: number };
}

const OWNERS: Owner[] = [0, 1];
const PERCENT = 100;
/** Rates are shown to one decimal of a percent. */
const ONE_DECIMAL = 10;
const asPct = (rate: number) => Math.round(rate * PERCENT * ONE_DECIMAL) / ONE_DECIMAL;
/** An override this close to its limit is at the limit, not above it. */
const LIMIT_TOLERANCE = 1e-12;

/** The warning's id: its code, plus the spouse or account it is about. */
export function warningId(f: Pick<Finding, 'code' | 'about'>): string {
  return f.about === 'household' ? f.code : `${f.code}:${f.about}`;
}

/** The year an account's owner reaches its conversion age: a LIRA is locked until then. */
function unlockYear(inputs: NormalizedInputs, owner: Owner, conversionAge: number): number {
  return inputs.spouses[owner].birthYear + conversionAge;
}

/** The first year both spouses' CPP and OAS have started (or the spouse has died). */
function benefitsStartYear(inputs: NormalizedInputs): number {
  return Math.max(
    ...OWNERS.map((o) => {
      const s = inputs.spouses[o];
      const start = s.birthYear + Math.max(s.cppStartAge, s.oasStartAge);
      return Math.min(start, deathYear(inputs, o) + 1);
    }),
  );
}

/**
 * Reads the rows of one run in order and collects what each plan warning
 * needs. `finish` returns the findings once the run's spending result and
 * legacy are known.
 */
export class WarningScan {
  private readonly t: Triggers;
  private readonly deflator: (i: number) => number;
  private readonly end: number;
  private readonly bridgeEnd: number;
  private readonly lockedAccounts: { id: string; owner: Owner; until: number; age: number }[];
  private index = 0;
  private low: number[] = [];
  private clawback: [number[], number[]] = [[], []];
  private forced: number[] = [];
  private bridge: number[] = [];
  private locked = new Map<string, { years: number[]; lockedNom: number; f: number }>();
  /** Years with a draw on a HELOC or reverse mortgage, and the assets drawn on (Stage D). */
  private borrowed: number[] = [];
  private borrowedOn = new Set<string>();
  /** Future plans (Stage EV): each left-out event's years and today's total; interest borrowed; no year. */
  private leftOut = new Map<string, { years: number[]; today: number }>();
  private interestYears: number[] = [];
  private interestToday = 0;
  private interestOn = new Set<string>();
  private noYear = new Set<string>();
  private readonly homes: Set<string>;
  /** Homes rented out by now (HC2), the home left last, and the first year with none and no answer. */
  private readonly rentedOut = new Set<string>();
  private homeLeft: string | undefined;
  private noHome: { year: number; about: string; leftOut: boolean } | undefined;
  private lastCouple: YearRow | undefined;
  private firstAlone: YearRow | undefined;
  private lastRow: YearRow | undefined;

  constructor(
    private readonly inputs: NormalizedInputs,
    private readonly cfg: Config,
  ) {
    this.t = planObject<Triggers>(cfg, 'warnings.triggers');
    this.deflator = makeDeflator(cfg);
    this.end = lastYear(inputs);
    this.homes = new Set(inputs.ownedAssets.filter((a) => a.kind === 'home').map((a) => a.id));
    this.bridgeEnd = benefitsStartYear(inputs);
    const latest = planValue(cfg, 'federal.rrif.latest_conversion_age');
    this.lockedAccounts = inputs.accounts
      .filter((a) => a.type === 'lira')
      .map((a) => {
        const age = Math.min(a.conversionAge ?? latest, latest);
        return { id: a.id, owner: a.owner, until: unlockYear(inputs, a.owner, age), age };
      });
  }

  /**
   * No home held, someone living at home, and no answer about where they live (HC5): the home was
   * sold and the next one left out (PU5), or it was sold or rented out with nothing after it.
   */
  private watchHome(row: YearRow): void {
    const leftOut = row.events.leftOutAssetIds.some((id) => this.homes.has(id));
    for (const e of this.inputs.assetEvents) {
      // A home isn't rented out when the next one can't be paid for (HC4).
      if (e.kind !== 'rent_out' || e.year !== row.year || leftOut) continue;
      if ((row.ownedAssets[e.assetId]?.startNom ?? 0) === 0) continue;
      this.rentedOut.add(e.assetId);
      this.homeLeft = e.assetId;
    }
    for (const [id, a] of Object.entries(row.ownedAssets)) {
      if (this.homes.has(id) && !this.rentedOut.has(id) && a.saleNom > 0) this.homeLeft = id;
    }
    const about = this.homeLeft;
    if (this.noHome || about === undefined) return;
    const held = [...this.homes].some(
      (id) => !this.rentedOut.has(id) && (row.ownedAssets[id]?.endNom ?? 0) > 0,
    );
    const atHome = OWNERS.some((o) => row.spouse[o].alive && !inCare(this.inputs, o, row.year));
    const answered = this.inputs.ownedAssets.find((a) => a.id === about)?.housingAnswered;
    if (!held && atHome && !answered) this.noHome = { year: row.year, about, leftOut };
  }

  add(row: YearRow): void {
    const yearIndex = this.index++;
    const f = this.deflator(yearIndex);
    // While every living spouse works, savings are not drawn for living costs (A28), so a
    // shortfall then is not a bridge-year or LIRA problem.
    const works = (o: Owner) => row.year < this.inputs.spouses[o].retirementYear;
    const allWorking = OWNERS.filter((o) => row.spouse[o].alive).every(works);
    const short = isShortYear(row) && !allWorking;
    const ctx: YearContext = {
      yearIndex,
      deflator: this.deflator,
      cfg: this.cfg,
      jurisdiction: ontario,
    };

    // Money runs out (near miss): checked against coverage in `finish`. Not while every
    // living spouse works: savings are not drawn for living costs then (A28).
    if (row.year < this.end && !allWorking) {
      const balances = Object.values(row.balancesEndNom).reduce((s, b) => s + b, 0);
      if (balances < this.t.money_runs_out.years_of_spending * row.spendNeedNom) {
        this.low.push(row.year);
      }
    }

    // OAS clawback: within the margin of the threshold, or above it, in a year with OAS.
    const threshold = amount(ctx, 'federal.oas.recovery.threshold');
    const near = this.t.oas_clawback.near_today * f;
    for (const o of OWNERS) {
      const sp = row.spouse[o];
      if (sp.alive && sp.oasNom > 0 && sp.taxableIncomeNom >= threshold - near) {
        this.clawback[o].push(row.year);
      }
    }

    // Forced extra income: no one works, required draws, and a surplus above the trigger.
    const working = OWNERS.some((o) => row.spouse[o].alive && works(o));
    const forcedNom = row.spouse[0].forcedDrawsNom + row.spouse[1].forcedDrawsNom;
    if (
      !working &&
      forcedNom > 0 &&
      row.surplusNom > this.t.rrif_forced_income.above_need_today * f
    ) {
      this.forced.push(row.year);
    }

    // Bridge years: a shortfall before both spouses' CPP and OAS have started.
    if (short && row.year < this.bridgeEnd) this.bridge.push(row.year);

    // Money locked in a LIRA: short while its owner is below its conversion age.
    if (short) {
      for (const a of this.lockedAccounts) {
        const acct = row.accounts[a.id];
        if (!acct || acct.startNom <= COVERED_TOLERANCE) continue;
        if (!row.spouse[a.owner].alive || row.year >= a.until) continue;
        const seen = this.locked.get(a.id) ?? { years: [], lockedNom: 0, f };
        if (seen.years.length === 0) {
          seen.lockedNom = acct.startNom;
          seen.f = f;
        }
        seen.years.push(row.year);
        this.locked.set(a.id, seen);
      }
    }

    // Borrowing against property (D11): each year with a draw.
    if (row.borrowedNom > COVERED_TOLERANCE) {
      this.borrowed.push(row.year);
      for (const [id, a] of Object.entries(row.ownedAssets)) {
        if (a.loanDrawnNom > COVERED_TOLERANCE) this.borrowedOn.add(id);
      }
    }

    // Future plans (Stage EV): left-out costs, interest the HELOC lent on event parts, and
    // events with no effect.
    for (const id of [...row.events.leftOutAssetIds, ...row.events.leftOutIds]) {
      const seen = this.leftOut.get(id) ?? { years: [], today: 0 };
      seen.years.push(row.year);
      seen.today += (row.events.leftOutNom[id] ?? 0) / f;
      this.leftOut.set(id, seen);
    }
    this.watchHome(row);
    if (row.events.interestBorrowedNom > COVERED_TOLERANCE) {
      this.interestYears.push(row.year);
      this.interestToday += row.events.interestBorrowedNom / f;
      for (const [id, a] of Object.entries(row.ownedAssets)) {
        if (a.eventInterestNom > COVERED_TOLERANCE) this.interestOn.add(id);
      }
    }
    for (const id of row.events.noYearIds) this.noYear.add(id);

    // Survivor tax jump: the last year as a couple and the first year alone.
    const alive = row.spouse.filter((s) => s.alive).length;
    if (alive === 2) this.lastCouple = row;
    else if (alive === 1 && this.firstAlone === undefined) this.firstAlone = row;

    this.lastRow = row;
  }

  /** What was left out: a future cost, or a property's purchase or downsize (PU1, PU3). */
  private leftOutFacts(id: string, year: number): Finding['facts'] {
    if (!this.inputs.ownedAssets.some((a) => a.id === id)) return { event: id };
    const sold = this.inputs.assetEvents.some(
      (e) => e.assetId === id && e.year === year && e.kind === 'sale',
    );
    const property = sold ? 'downsize' : 'owned';
    return { event: `${id}.${property}`, property };
  }

  /** The findings for this run, given whether every year was covered. */
  finish(spendingCovered: boolean): Finding[] {
    const out: Finding[] = [];
    const yearsFinding = (
      code: WarningCode,
      about: Finding['about'],
      years: number[],
      facts: Finding['facts'] = {},
    ) => {
      if (years.length > 0) out.push({ code, about, years, measure: years.length, facts });
    };

    if (spendingCovered) {
      yearsFinding('money_runs_out', 'household', this.low, {
        yearsOfSpending: this.t.money_runs_out.years_of_spending,
      });
    }
    for (const o of OWNERS) {
      yearsFinding('oas_clawback', o, this.clawback[o], {
        nearToday: this.t.oas_clawback.near_today,
      });
    }
    yearsFinding('rrif_forced_income', 'household', this.forced, {
      aboveToday: this.t.rrif_forced_income.above_need_today,
    });

    const last = this.lastRow;
    if (last) {
      const f = estateFactor(this.deflator, this.index - 1);
      const registeredToday = last.estate.deemedRegisteredNom / f;
      if (registeredToday > this.t.large_registered_at_second_death.above_today) {
        out.push({
          code: 'large_registered_at_second_death',
          about: 'household',
          years: [last.year],
          measure: registeredToday,
          facts: {},
        });
      }
      const goalToday = this.inputs.estate.legacyGoalNom;
      const legacyToday = last.estate.afterTaxLegacyNom / f;
      if (goalToday > 0 && legacyToday < goalToday) {
        out.push({
          code: 'legacy_missed',
          about: 'household',
          years: [last.year],
          measure: goalToday - legacyToday,
          facts: { goalToday },
        });
      }
    }

    yearsFinding('bridge_years', 'household', this.bridge);

    const before = this.lastCouple;
    const after = this.firstAlone;
    if (before && after) {
      const o = after.spouse[0].alive ? 0 : 1;
      const rate = (sp: YearRow['spouse'][number]) =>
        sp.taxableIncomeNom > 0 ? sp.taxNom / sp.taxableIncomeNom : 0;
      const rise = rate(after.spouse[o]) - rate(before.spouse[o]);
      if (rise > this.t.survivor_tax_jump.rate_points) {
        out.push({
          code: 'survivor_tax_jump',
          about: o,
          years: [after.year],
          measure: rise * PERCENT,
          facts: {
            before: asPct(rate(before.spouse[o])),
            after: asPct(rate(after.spouse[o])),
          },
        });
      }
    }

    for (const a of this.lockedAccounts) {
      const seen = this.locked.get(a.id);
      if (!seen) continue;
      yearsFinding('money_locked_in_lira', a.id, seen.years, {
        owner: a.owner,
        lockedToday: seen.lockedNom / seen.f,
        conversionAge: a.age,
      });
    }

    // Borrowing against property: what is owed at the end, in today's dollars (D11).
    if (this.borrowed.length > 0 && last) {
      const f = estateFactor(this.deflator, this.index - 1);
      out.push({
        code: 'borrows_against_property',
        about: 'household',
        years: this.borrowed,
        measure: last.estate.propertyLoansNom / f,
        facts: { assets: [...this.borrowedOn].join(',') },
      });
    }

    // Future plans (Stage EV, data contracts).
    for (const [id, seen] of this.leftOut) {
      out.push({
        code: 'event_left_out',
        about: id,
        years: seen.years,
        measure: seen.today,
        facts: this.leftOutFacts(id, seen.years[0]!),
      });
    }
    if (this.noHome) {
      out.push({
        code: this.noHome.leftOut ? 'no_home_after_sale' : 'no_home',
        about: this.noHome.leftOut ? 'household' : this.noHome.about,
        years: [this.noHome.year],
        measure: 0,
        facts: {},
      });
    }
    if (this.interestYears.length > 0) {
      out.push({
        code: 'event_interest_borrowed',
        about: 'household',
        years: this.interestYears,
        measure: this.interestToday,
        facts: { assets: [...this.interestOn].join(',') },
      });
    }
    for (const id of this.noYear) {
      out.push({ code: 'event_no_year', about: id, years: [], measure: 0, facts: { event: id } });
    }
    // A term policy whose end age comes before the insured's planned death pays nothing (EV12).
    const paid = new Set(
      this.inputs.cashEvents.filter((e) => e.kind === 'payout').map((e) => e.eventId),
    );
    const policies = new Set(
      this.inputs.cashEvents.filter((e) => e.kind === 'premium').map((e) => e.eventId),
    );
    for (const id of policies) {
      if (paid.has(id)) continue;
      out.push({ code: 'term_ends_before_death', about: id, years: [], measure: 0, facts: {} });
    }
    return out;
  }
}

/** Each plan warning that fires, by id: its measure (`PlanSummary.warningFacts`). */
export function factsOf(findings: Finding[]): Record<string, number> {
  return Object.fromEntries(findings.map((f) => [warningId(f), f.measure]));
}

const CLASS_NAMES: Record<AssetClass, string> = {
  cad_equity: 'Canadian stocks',
  us_equity: 'U.S. stocks',
  intl_equity: 'international stocks',
  em_equity: 'emerging-markets stocks',
  bonds: 'bonds',
  cash: 'cash and GICs',
};

const pct = (r: number) => `${asPct(r)}%`;

/** The inputs warning: return overrides above FP Canada's figure + the margin. */
function optimistic(investing: InvestingInputs, cfg: Config): Finding | undefined {
  const over = ASSET_CLASSES.filter((cls) => {
    const o = investing.returnOverride?.[cls];
    return o !== undefined && o > optimisticLimit(cfg, cls) + LIMIT_TOLERANCE;
  });
  if (over.length === 0) return undefined;
  const list = over
    .map(
      (cls) =>
        `${CLASS_NAMES[cls]} ${pct(investing.returnOverride![cls]!)} (guideline ${pct(planValue(cfg, `market.${cls}.geometric_return`))})`,
    )
    .join(', ');
  const first = over[0]!;
  return {
    code: 'optimistic_returns',
    about: 'household',
    years: [],
    measure: (investing.returnOverride![first]! - optimisticLimit(cfg, first)) * PERCENT,
    facts: { list: list.charAt(0).toUpperCase() + list.slice(1) },
  };
}

/** "in 2041", or "first in 2041 (age 72), for 6 years". */
export function collapse(years: number[], age?: (year: number) => number): string {
  if (years.length === 0) return '';
  const first = years[0]!;
  const at = age ? ` (age ${age(first)})` : '';
  if (years.length === 1) return `in ${first}${at}`;
  return `first in ${first}${at}, for ${years.length} years`;
}

/**
 * The user's plan's warnings, in the design's order: the plan warnings from
 * its rows, then the inputs warning.
 */
export function evaluate(
  rows: YearRow[],
  spendingCovered: boolean,
  inputs: NormalizedInputs,
  investing: InvestingInputs,
  names: [string, string],
  cfg: Config,
  /** Findings worked out from reruns (the GIS and OAS deferral warning, GS5). */
  rerunFindings: Finding[] = [],
  /** What to call each future plan and property, by id. */
  futureNames: Record<string, string> = {},
): Warning[] {
  const scan = new WarningScan(inputs, cfg);
  for (const r of rows) scan.add(r);
  const findings = [...scan.finish(spendingCovered), ...rerunFindings];
  const opt = optimistic(investing, cfg);
  if (opt) findings.push(opt);
  findings.sort((a, b) => ORDER.indexOf(a.code) - ORDER.indexOf(b.code));

  return findings.map((f): Warning => {
    const def = DEFINITIONS[f.code];
    const spouse: Owner | undefined =
      f.about === 0 || f.about === 1
        ? f.about
        : typeof f.facts.owner === 'number'
          ? (f.facts.owner as Owner)
          : undefined;
    const facts = { ...f.facts };
    if (spouse !== undefined) facts.name = names[spouse];
    if (typeof facts.event === 'string') facts.event = futureNames[facts.event] ?? facts.event;
    const withName: Finding = { ...f, facts };
    const age =
      spouse === undefined ? undefined : (year: number) => year - inputs.spouses[spouse].birthYear;
    const when = collapse(f.years, age);
    return {
      id: warningId(f),
      code: f.code,
      basis: def.basis,
      scope: spouse ?? 'household',
      years: f.years,
      when,
      measure: f.measure,
      unit: def.unit,
      title: def.title(withName),
      text: def.text(withName, when),
      // A one-person plan's empty second slot has no inputs to link to (Stage S).
      inputPaths: def
        .inputPaths(withName)
        .filter(
          (p) => !OWNERS.some((o) => !inputs.spouses[o].present && p.startsWith(`spouses.${o}.`)),
        ),
    };
  });
}
