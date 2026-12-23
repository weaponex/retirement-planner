// The complete, authoritative list of config keys (design: Config contract,
// which describes the key groups). `npm run config:check` fails unless
// config/SOURCES.md lists exactly these keys, so a new key is added to both.

// Persisted ids (design: Config contract). These match FP Canada's published classes.
export const ASSET_CLASSES = [
  'cad_equity',
  'us_equity',
  'intl_equity',
  'em_equity',
  'bonds',
  'cash',
] as const;
export type AssetClass = (typeof ASSET_CLASSES)[number];

/** Shape of a key's `value`. */
export type ValueKind =
  | 'number' // a single number
  | 'brackets' // [{ from, rate, indexed? }]: a row's indexed overrides the entry flag
  | 'ageTable' // { "71": 0.0528, ... }
  | 'phaseIn' // [{ from, rate, cap }]: previous row's cap + rate x (income - from), up to this cap
  | 'list' // [number, ...]
  | 'object'; // structured planning value, validated by its own schema

export type ConfigFile = 'federal' | 'ontario' | 'market' | 'planning' | 'warnings';

export interface KeySpec {
  key: string;
  file: ConfigFile;
  kind: ValueKind;
  /** true for the author's planning choices; false for sourced rule values. */
  authorDecision: boolean;
}

const rule = (file: ConfigFile, kind: ValueKind, keys: string[]): KeySpec[] =>
  keys.map((key) => ({ key, file, kind, authorDecision: false }));

const author = (file: ConfigFile, kind: ValueKind, keys: string[]): KeySpec[] =>
  keys.map((key) => ({ key, file, kind, authorDecision: true }));

const perClass = (suffixes: string[]): string[] =>
  ASSET_CLASSES.flatMap((c) => suffixes.map((s) => `market.${c}.${s}`));

export const KEY_SPECS: readonly KeySpec[] = [
  // Federal
  ...rule('federal', 'brackets', ['federal.tax.brackets']),
  ...rule('federal', 'number', [
    'federal.credits.basic',
    'federal.credits.basic_min',
    'federal.credits.age.amount',
    'federal.credits.age.min_age',
    'federal.credits.age.reduction_threshold',
    'federal.credits.age.reduction_rate',
    'federal.credits.employment.amount',
    'federal.credits.pension.amount',
    'federal.credits.pension.min_age_rrif',
    'federal.capital_gains.inclusion_rate',
    'federal.dividend.eligible.gross_up',
    'federal.dividend.eligible.credit_rate',
    'federal.oas.base_at_65',
    'federal.oas.residence.min_years',
    'federal.oas.residence.full_years',
    'federal.oas.deferral.per_month',
    'federal.oas.deferral.max_months',
    'federal.oas.increase_age',
    'federal.oas.increase_rate',
    'federal.oas.recovery.threshold',
    'federal.oas.recovery.rate',
    'federal.gis.max.single',
    'federal.gis.max.both_oas',
    'federal.gis.max.spouse_no_oas',
    'federal.gis.topup_cutoff.single',
    'federal.gis.topup_cutoff.both_oas',
    'federal.gis.topup_cutoff.spouse_no_oas',
    'federal.gis.reduction_rate',
    'federal.gis.topup.reduction_rate',
    'federal.gis.topup.exemption.single',
    'federal.gis.topup.exemption.couple',
    'federal.gis.employment_exemption.first',
    'federal.gis.employment_exemption.next_rate',
    'federal.gis.employment_exemption.next_cap',
    'federal.cpp.start.earliest',
    'federal.cpp.start.latest',
    'federal.cpp.adjust.early_per_month',
    'federal.cpp.adjust.late_per_month',
    'federal.cpp.max_at_65',
    'federal.cpp.survivor.pct_65_plus',
    'federal.cpp.survivor.flat_under_65',
    'federal.cpp.survivor.pct_under_65',
    'federal.cpp.survivor.own_pension_offset',
    'federal.cpp.survivor.max_combined',
    'federal.rrif.latest_conversion_age',
    'federal.rrif.min_factor_base_age',
    'federal.tfsa.annual_limit',
    'federal.split.max_share',
    'federal.split.min_age_rrif',
    'federal.payroll.cpp.ympe',
    'federal.payroll.cpp.basic_exemption',
    'federal.payroll.cpp.rate',
    'federal.payroll.cpp.base_rate',
    'federal.payroll.cpp2.ceiling',
    'federal.payroll.cpp2.rate',
    'federal.payroll.ei.max_insurable',
    'federal.payroll.ei.rate',
    'federal.cpp.average_at_65',
    'federal.oas.residence.from_age',
    'federal.medical.threshold',
    'federal.medical.income_rate',
  ]),
  ...rule('federal', 'ageTable', ['federal.rrif.min_factor']),

  // Ontario
  ...rule('ontario', 'brackets', ['ontario.tax.brackets']),
  ...rule('ontario', 'number', [
    'ontario.credits.basic',
    'ontario.credits.age.amount',
    'ontario.credits.age.reduction_threshold',
    'ontario.credits.age.reduction_rate',
    'ontario.credits.pension.amount',
    'ontario.dividend.eligible.credit_rate',
    'ontario.tax_reduction.basic',
    'ontario.probate.threshold',
    'ontario.probate.rate',
    'ontario.lif.unlock_share',
    'ontario.medical.threshold',
    'ontario.medical.income_rate',
    'ontario.ltc.basic_copayment',
    'ontario.ohip.min_days_present',
    'ontario.gains.max',
    'ontario.gains.cutoff.single',
    'ontario.gains.cutoff.couple',
  ]),
  ...rule('ontario', 'list', ['ontario.surtax.thresholds', 'ontario.surtax.rates']),
  // Health premium phases in: see the design's Tax scope for the full rule.
  ...rule('ontario', 'phaseIn', ['ontario.health_premium.schedule']),
  // The LIF minimum and the LIRA conversion deadline are the federal RRIF rules
  // (federal.rrif.min_factor, federal.rrif.latest_conversion_age); see the design's Accounts.
  ...rule('ontario', 'ageTable', ['ontario.lif.max_factor']),

  // Market assumptions. Returns are fixed (no volatility or correlation).
  // Each class has FP Canada's compound return and one cash yield; its income
  // type is set by the design: Canadian stocks eligible dividends; U.S.,
  // international and emerging-market stocks foreign dividends; bonds and cash
  // interest. Fees are not market values: see planning.fee_levels.
  ...rule('market', 'number', perClass(['geometric_return', 'yield'])),
  ...rule('market', 'number', ['market.inflation', 'market.foreign_withholding_rate']),

  // Planning: FP Canada life expectancy is sourced; the rest are author decisions.
  // Life expectancy is a table by current age (age with a 25% chance of survival).
  ...rule('planning', 'ageTable', [
    'planning.life_expectancy.female',
    'planning.life_expectancy.male',
  ]),
  ...author('planning', 'object', [
    'planning.shapes',
    'planning.presets',
    'planning.mixes',
    'planning.fee_levels',
    'planning.spending_phases',
  ]),
  ...author('planning', 'number', ['planning.survivor_spending', 'planning.override_margin']),
  // Stage R: the random runs' volatility and correlations (author decisions, R2, R9), and
  // the CIA's CPM2014 pensioner mortality with its improvement scale B (R3), sourced.
  ...author('planning', 'object', ['planning.random.volatility', 'planning.random.correlation']),
  // What if's stress test (WI9): each stress test's size, editable in Settings.
  ...author('planning', 'number', [
    'planning.stress.lower_return',
    'planning.stress.market_fall',
    'planning.stress.inflation',
    'planning.stress.extra_years',
    'planning.stress.spending_increase',
    // Stage EV (EV12): the Early death stress test's age.
    'planning.stress.early_death_age',
  ]),
  ...rule('planning', 'ageTable', [
    'planning.mortality.cpm2014.male',
    'planning.mortality.cpm2014.female',
  ]),
  ...rule('planning', 'object', ['planning.mortality.cpm_b']),

  // Warnings
  ...author('warnings', 'object', ['warnings.triggers', 'warnings.nudge_steps']),
];

export const ALL_KEYS: readonly string[] = KEY_SPECS.map((s) => s.key);
