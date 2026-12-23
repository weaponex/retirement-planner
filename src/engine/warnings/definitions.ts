// The warnings (design: Warnings, Warning contract M1; Stage EV adds three). Each definition
// holds what its warning is about, its unit, its title and text (conditional
// wording) and the inputs it links to. The checks themselves run over the
// year rows in `evaluate.ts`; the numeric triggers come from
// `warnings.triggers` in the config.
import type { WarningCode, WarningUnit } from '../types';

/** What one warning found: its years and the figures its text needs. */
export interface Finding {
  code: WarningCode;
  /** 'household', a spouse index, or an account id for a per-account warning. */
  about: 'household' | 0 | 1 | string;
  /** Calendar years it fires in, ascending; [] for an inputs warning. */
  years: number[];
  /** The number tips move, in the definition's unit; larger is worse. */
  measure: number;
  /** Figures for the text: names, dollar amounts (today's), ages. */
  facts: Record<string, string | number>;
}

export interface Definition {
  code: WarningCode;
  basis: 'plan' | 'inputs';
  unit: WarningUnit;
  title: (f: Finding) => string;
  /** `when` is the collapsed years ("first in 2041, for 6 years"). */
  text: (f: Finding, when: string) => string;
  /** The related inputs; the screen links to the first. */
  inputPaths: (f: Finding) => string[];
}

const money = (n: number) =>
  new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(Math.round(n));

/** The GIS warning's amount is shown to the nearest thousand dollars. */
const ROUND_TO = 1000;

const spouseInputs = (o: 0 | 1, fields: string[]) => fields.map((f) => `spouses.${o}.${f}`);
const bothSpouses = (fields: string[]) => [...spouseInputs(0, fields), ...spouseInputs(1, fields)];

export const DEFINITIONS: Record<WarningCode, Definition> = {
  money_runs_out: {
    code: 'money_runs_out',
    basis: 'plan',
    unit: 'years',
    title: () => 'Savings run low',
    text: (f, when) =>
      `Under these assumptions, savings fall below ${f.facts.yearsOfSpending} years of spending, ${when}, though every year is covered.`,
    inputPaths: () => [
      'spending.active',
      ...bothSpouses(['retirementYear', 'cppStartAge', 'oasStartAge']),
      'estate.survivorPct',
    ],
  },
  oas_clawback: {
    code: 'oas_clawback',
    basis: 'plan',
    unit: 'years',
    title: (f) => `OAS clawback · ${f.facts.name}`,
    text: (f, when) =>
      `Under these assumptions, ${f.facts.name}'s income is within ${money(Number(f.facts.nearToday))} of the OAS clawback threshold, or above it, ${when}.`,
    inputPaths: (f) => [
      ...spouseInputs(f.about as 0 | 1, ['oasStartAge', 'cppStartAge', 'retirementYear']),
      'withdrawal.bracketLevel',
      'spending.active',
    ],
  },
  rrif_forced_income: {
    code: 'rrif_forced_income',
    basis: 'plan',
    unit: 'years',
    title: () => 'Withdrawals force extra income',
    text: (f, when) =>
      `Under these assumptions, required withdrawals bring in more than ${money(Number(f.facts.aboveToday))} above what is spent, ${when}. The extra is saved.`,
    inputPaths: () => [
      'withdrawal.bracketLevel',
      ...bothSpouses(['cppStartAge', 'oasStartAge']),
      'spending.active',
      'estate.survivorPct',
    ],
  },
  large_registered_at_second_death: {
    code: 'large_registered_at_second_death',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => 'Large registered balance at the second death',
    text: (f) =>
      `Under these assumptions, ${money(f.measure)} is still in RRSPs, RRIFs and LIFs at the second death in ${f.years[0]}, and all of it is taxed on the final return.`,
    inputPaths: () => [
      'withdrawal.bracketLevel',
      ...bothSpouses(['cppStartAge', 'oasStartAge', 'retirementYear']),
      'spending.active',
    ],
  },
  legacy_missed: {
    code: 'legacy_missed',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => 'Legacy goal missed',
    text: (f) =>
      `Under these assumptions, the after-tax legacy is ${money(f.measure)} below the goal of ${money(Number(f.facts.goalToday))}.`,
    inputPaths: () => [
      'spending.active',
      'estate.survivorPct',
      ...bothSpouses(['retirementYear', 'cppStartAge', 'oasStartAge']),
      'estate.legacyGoalToday',
    ],
  },
  bridge_years: {
    code: 'bridge_years',
    basis: 'plan',
    unit: 'years',
    title: () => 'Short before CPP and OAS start',
    text: (f, when) =>
      `Under these assumptions, spending is not covered before both spouses' CPP and OAS have started, ${when}.`,
    inputPaths: () => [
      ...bothSpouses(['retirementYear', 'cppStartAge', 'oasStartAge']),
      'spending.active',
    ],
  },
  survivor_tax_jump: {
    code: 'survivor_tax_jump',
    basis: 'plan',
    unit: 'points',
    title: (f) => `Survivor's tax rises · ${f.facts.name}`,
    text: (f) =>
      `Under these assumptions, ${f.facts.name}'s average tax rate rises from ${f.facts.before}% to ${f.facts.after}% in ${f.years[0]}, the first year alone.`,
    inputPaths: () => [
      'estate.survivorPct',
      'withdrawal.bracketLevel',
      ...bothSpouses(['cppStartAge', 'oasStartAge']),
    ],
  },
  money_locked_in_lira: {
    code: 'money_locked_in_lira',
    basis: 'plan',
    unit: 'years',
    title: (f) => `Money locked in a LIRA · ${f.facts.name}`,
    text: (f, when) =>
      `Under these assumptions, spending is short while ${f.facts.name}'s LIRA still holds ${money(Number(f.facts.lockedToday))}, which can't be drawn before it becomes a LIF at ${f.facts.conversionAge}, ${when}.`,
    inputPaths: (f) => [`accounts.${String(f.about)}.conversionAge`],
  },
  borrows_against_property: {
    code: 'borrows_against_property',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => 'Borrows against property',
    text: (f, when) =>
      f.measure > 0
        ? `Under these assumptions, the plan borrows against property to cover spending, ${when}. ${money(f.measure)} is still owed at the end, which the after-tax legacy already takes off.`
        : `Under these assumptions, the plan borrows against property to cover spending, ${when}, and repays it before the end.`,
    inputPaths: (f) => [
      'spending.active',
      ...bothSpouses(['retirementYear', 'cppStartAge', 'oasStartAge']),
      ...String(f.facts.assets ?? '')
        .split(',')
        .filter((id) => id !== '')
        .map((id) => `ownedAssets.${id}.borrowing`),
    ],
  },
  optimistic_returns: {
    code: 'optimistic_returns',
    basis: 'inputs',
    unit: 'points',
    title: () => 'Optimistic returns',
    text: (f) =>
      `${f.facts.list}: more than half a point above the planning guideline. Results under these returns may be better than the guideline suggests.`,
    inputPaths: () => ['investing.returnOverride'],
  },
  gis_lost_to_oas_deferral: {
    code: 'gis_lost_to_oas_deferral',
    basis: 'plan',
    unit: 'dollars_today',
    title: (f) => `GIS lost while OAS is deferred · ${f.facts.name}`,
    text: (f) =>
      `${f.facts.name} would get GIS once OAS starts. GIS isn't paid while OAS is deferred, and deferring doesn't raise it. Under these assumptions, starting OAS at 65 pays about ${money(Math.round(f.measure / ROUND_TO) * ROUND_TO)} more in OAS, GIS and GAINS over the plan.`,
    inputPaths: (f) => spouseInputs(f.about as 0 | 1, ['oasStartAge']),
  },
  // Future plans (Stage EV, data contracts): `about` is the event's id.
  event_left_out: {
    code: 'event_left_out',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => "A future plan can't be paid",
    text: (f, when) =>
      `Under these assumptions, savings and HELOC room can't pay ${f.facts.event}: ${money(f.measure)} short, ${when}, so it is left out of the plan.`,
    inputPaths: (f) =>
      f.facts.property
        ? [`ownedAssets.${String(f.about)}.${f.facts.property}`]
        : [`futureEvents.${String(f.about)}`],
  },
  // Stage PU (PU5): the home is sold, and the next one can't be paid.
  no_home_after_sale: {
    code: 'no_home_after_sale',
    basis: 'plan',
    unit: 'years',
    title: () => 'No home after the sale',
    text: (f) =>
      `Under these assumptions, the plan has no home from ${f.years[0]}: the current one is sold and the new one can't be paid in full. It counts no rent; rent can be entered as a living cost on Spending.`,
    inputPaths: () => ['spending.monthlyTotalToday'],
  },
  // Stage HC: a home sold or rented out, and nothing says where the household lives next (HC5).
  no_home: {
    code: 'no_home',
    basis: 'plan',
    unit: 'years',
    title: () => 'No home, and no rent counted',
    text: (f) =>
      `Under these assumptions, the plan has no home from ${f.years[0]} and counts no rent, so results look better than they would with housing costs.`,
    inputPaths: (f) => [`ownedAssets.${String(f.about)}.housingAfter`],
  },
  event_interest_borrowed: {
    code: 'event_interest_borrowed',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => 'Borrowing to pay interest',
    text: (f, when) =>
      `Under these assumptions, the HELOC lends ${money(f.measure)} to pay interest on money borrowed for future plans, ${when}.`,
    inputPaths: (f) =>
      String(f.facts.assets ?? '')
        .split(',')
        .filter((id) => id !== '')
        .map((id) => `ownedAssets.${id}.borrowing`),
  },
  event_no_year: {
    code: 'event_no_year',
    basis: 'plan',
    unit: 'years',
    title: () => "A future plan doesn't happen",
    text: (f) =>
      `Under these assumptions, ${f.facts.event} doesn't happen in the plan: its year is outside the plan, or its property isn't held then.`,
    inputPaths: (f) => [`futureEvents.${String(f.about)}`],
  },
  term_ends_before_death: {
    code: 'term_ends_before_death',
    basis: 'plan',
    unit: 'years',
    title: () => 'This policy ends before the planned death',
    text: () =>
      "Under these assumptions, this life insurance policy ends before the insured's planned death, so in this plan it costs premiums and pays nothing.",
    inputPaths: (f) => [`futureEvents.${String(f.about)}.endAge`],
  },
  // Stage EV (EV12): the Early death stress test applies but can't run.
  early_death_skipped: {
    code: 'early_death_skipped',
    basis: 'plan',
    unit: 'years',
    title: () => 'Early death not run',
    text: (f) =>
      `The Early death stress test is skipped because ${String(f.facts.name)} is ${
        f.facts.reason === 'at_or_below_current_age'
          ? `already ${String(f.facts.age)} or older`
          : `planned to die at or before ${String(f.facts.age)}`
      }.`,
    inputPaths: () => ['spouses.0.lifeExpectancyTarget'],
  },
};

/** The order warnings are listed in (design: the eleven warnings). */
export const ORDER: WarningCode[] = [
  'money_runs_out',
  'oas_clawback',
  'rrif_forced_income',
  'large_registered_at_second_death',
  'legacy_missed',
  'bridge_years',
  'survivor_tax_jump',
  'money_locked_in_lira',
  'borrows_against_property',
  'optimistic_returns',
  'event_left_out',
  'no_home_after_sale',
  'no_home',
  'event_interest_borrowed',
  'event_no_year',
  'term_ends_before_death',
  'early_death_skipped',
  'gis_lost_to_oas_deferral',
];

export { money };
