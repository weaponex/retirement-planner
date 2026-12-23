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
      `On these numbers you're covered every year, but it gets thin: savings drop below ${f.facts.yearsOfSpending} years of spending, ${when}.`,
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
      `On these numbers, ${f.facts.name}'s income is within ${money(Number(f.facts.nearToday))} of where OAS clawback kicks in, or past it, ${when}.`,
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
      `On these numbers, the withdrawals you have to take come to over ${money(Number(f.facts.aboveToday))} more than you'd spend, ${when}. The extra goes into savings.`,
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
      `On these numbers, there's still ${money(f.measure)} in RRSPs, RRIFs and LIFs at the second death in ${f.years[0]}, and it all gets taxed in one shot on the final return.`,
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
      `On these numbers, you'd leave ${money(f.measure)} less than your ${money(Number(f.facts.goalToday))} goal, after tax.`,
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
      `On these numbers, you come up short before CPP and OAS have started for both of you, ${when}.`,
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
      `On these numbers, ${f.facts.name}'s average tax rate goes from ${f.facts.before}% to ${f.facts.after}% in ${f.years[0]}, their first year alone.`,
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
      `On these numbers, you come up short while ${money(Number(f.facts.lockedToday))} is sitting in ${f.facts.name}'s LIRA. It's locked until it becomes a LIF at ${f.facts.conversionAge}, ${when}.`,
    inputPaths: (f) => [`accounts.${String(f.about)}.conversionAge`],
  },
  borrows_against_property: {
    code: 'borrows_against_property',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => 'Borrows against property',
    text: (f, when) =>
      f.measure > 0
        ? `On these numbers, the plan leans on your property to cover spending, ${when}. You'd still owe ${money(f.measure)} at the end, and that's already taken off your legacy.`
        : `On these numbers, the plan leans on your property to cover spending, ${when}, and pays it back before the end.`,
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
      `${f.facts.list}: more than half a point above the planning guideline, so these results could be on the rosy side.`,
    inputPaths: () => ['investing.returnOverride'],
  },
  gis_lost_to_oas_deferral: {
    code: 'gis_lost_to_oas_deferral',
    basis: 'plan',
    unit: 'dollars_today',
    title: (f) => `GIS lost while OAS is deferred · ${f.facts.name}`,
    text: (f) =>
      `${f.facts.name} would get GIS once OAS starts. GIS isn't paid while OAS is deferred, and deferring doesn't raise it. On these numbers, starting OAS at 65 pays about ${money(Math.round(f.measure / ROUND_TO) * ROUND_TO)} more in OAS, GIS and GAINS over the plan.`,
    inputPaths: (f) => spouseInputs(f.about as 0 | 1, ['oasStartAge']),
  },
  // Future plans (Stage EV, data contracts): `about` is the event's id.
  event_left_out: {
    code: 'event_left_out',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => "A future plan can't be paid",
    text: (f, when) =>
      `On these numbers, savings and HELOC room won't stretch to ${f.facts.event}. It's ${money(f.measure)} short, ${when}, so the plan leaves it out.`,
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
      `On these numbers you've got no home from ${f.years[0]}: the current one is sold and there isn't enough to buy the next. No rent is counted, so add it on Spending if you'd be paying some.`,
    inputPaths: () => ['spending.monthlyTotalToday'],
  },
  // Stage HC: a home sold or rented out, and nothing says where the household lives next (HC5).
  no_home: {
    code: 'no_home',
    basis: 'plan',
    unit: 'years',
    title: () => 'No home, and no rent counted',
    text: (f) =>
      `On these numbers, you've got no home from ${f.years[0]} and no rent is counted. That makes your results look rosier than they'd be with housing costs.`,
    inputPaths: (f) => [`ownedAssets.${String(f.about)}.housingAfter`],
  },
  event_interest_borrowed: {
    code: 'event_interest_borrowed',
    basis: 'plan',
    unit: 'dollars_today',
    title: () => 'Borrowing to pay interest',
    text: (f, when) =>
      `On these numbers, you'd be borrowing ${money(f.measure)} on the HELOC just to pay the interest on your future plans, ${when}.`,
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
      `On these numbers, ${f.facts.event} doesn't happen in the plan: its year is outside the plan, or its property isn't held then.`,
    inputPaths: (f) => [`futureEvents.${String(f.about)}`],
  },
  term_ends_before_death: {
    code: 'term_ends_before_death',
    basis: 'plan',
    unit: 'years',
    title: () => 'This policy ends before the planned death',
    text: () =>
      "On these numbers, this policy runs out before the insured dies, so you'd pay the premiums and get nothing back.",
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
