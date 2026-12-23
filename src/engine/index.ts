// The engine's public entry points (design file 40). `runPlan` builds the
// Worker's first message, `runTips` its second. Inputs arrive in today's
// dollars; overrides are applied, the config is rebased to the plan start, and
// the inputs are converted once, in that order (design: Config contract).
import { applyRuleOverrides } from './config/overrides';
import { configDefaults, configStatus, loadConfig, rebaseConfig, type Config } from './config/load';
import { workingBudget, type WorkingBudget } from './budget';
import { EngineIntegrityError } from './invariants';
import { ontario } from './jurisdiction/ontario';
import {
  compare,
  compared,
  estateSummary,
  goals,
  lastYearIndex,
  yearOneSaleTax,
} from './results/compare';
import {
  earlyDeath,
  runStressTests as stressTestsOf,
  stressSizes,
} from './stressTests/stressTests';
import { simulate } from './simulate/simulate';
import { variants } from './simulate/variants';
import type { EngineError, PlanInputs, Result, StressTestOutcome, Tips } from './types';
import { downsizeLimits as limitsOf, makeDeflator, normalizeInputs, toDisplay } from './units';
import type { Finding } from './warnings/definitions';
import { gisDeferralFindings } from './warnings/gisDeferral';
import { evaluate } from './warnings/evaluate';
import { computeTips } from './warnings/tips';

export { applyRuleOverrides, configDefaults, configStatus, loadConfig, normalizeInputs, toDisplay };
export type {
  EngineError,
  PlanInputs,
  PlanSummary,
  Result,
  StressTestOutcome,
  Tips,
  YearRow,
} from './types';
export type { WorkingBudget } from './budget';

export interface RunOptions {
  revision: number;
  appVersion: string;
  /** For the out-of-date check; the Worker passes the current date. */
  today: Date;
}

let bundled: Config | undefined;
/** The bundled defaults, validated once per Worker. */
function defaults(): Config {
  bundled ??= loadConfig();
  return bundled;
}

/** The plan's config, as every run uses it: the defaults, its overrides, rebased to its start year. */
function planConfig(inputs: PlanInputs): Config {
  return rebaseConfig(
    applyRuleOverrides(defaults(), inputs.ruleOverrides ?? {}),
    inputs.planStartYear,
  );
}

/** The first year's budget while both spouses work (A26); undefined once either has retired. */
export function firstYearBudget(inputs: PlanInputs): WorkingBudget | undefined {
  const cfg = planConfig(inputs);
  return workingBudget(normalizeInputs(inputs, cfg), cfg);
}

/** The most each downsize can cost, in today's dollars, by property id (PU4). */
export function downsizeLimits(inputs: PlanInputs): ReturnType<typeof limitsOf> {
  return limitsOf(inputs, planConfig(inputs));
}

/** What a notice calls each future plan, and each property's purchase and downsize, by id. */
function futureNames(inputs: PlanInputs): Record<string, string> {
  const nameOf = (id: string) => {
    const a = inputs.ownedAssets.find((x) => x.id === id);
    return a?.name?.trim() || a?.kind || 'a property';
  };
  const out: Record<string, string> = {};
  for (const a of inputs.ownedAssets) {
    out[`${a.id}.owned`] = `the purchase of ${nameOf(a.id)}`;
    out[`${a.id}.downsize`] = `the downsize of ${nameOf(a.id)}`;
  }
  for (const e of inputs.futureEvents ?? []) {
    if (e.kind === 'renovation') out[e.id] = `the renovation of ${nameOf(e.assetId)}`;
    else if (e.kind === 'inheritance_cash') out[e.id] = 'the inheritance';
    else if (e.kind === 'extra_cost') out[e.id] = e.name?.trim() || 'an extra cost';
    else if (e.kind === 'extra_money_in') out[e.id] = e.name?.trim() || 'other money in';
  }
  return out;
}

export function runPlan(inputs: PlanInputs, options: RunOptions): Result {
  const cfg = planConfig(inputs);
  const plan = normalizeInputs(inputs, cfg);
  const deflator = makeDeflator(cfg);
  const sim = simulate(plan, cfg, ontario);
  const last = lastYearIndex(plan, sim.plan.rows);

  const registeredLast = sim.strategies.find((s) => s.strategyId === 'registered_last')!;
  const strategies = sim.strategies.map((s) => ({
    ...s,
    vsRegisteredLast: compare(
      compared(s.summary, last, deflator),
      compared(registeredLast.summary, last, deflator),
    ),
  }));

  // The placement comparison leaves out each side's year-one sale tax
  // (year index 0, where today's and future dollars are equal).
  const v = variants(plan);
  const userSale = yearOneSaleTax(plan, cfg, ontario, deflator, v.user);
  const baselineSale = yearOneSaleTax(plan, cfg, ontario, deflator, v.baseline);
  const userSide = compared(sim.plan.summary, last, deflator);
  const baselineSide = compared(sim.baseline, last, deflator);
  const vsBaseline = compare(
    { ...userSide, lifetimeTaxToday: userSide.lifetimeTaxToday - userSale.taxNom },
    { ...baselineSide, lifetimeTaxToday: baselineSide.lifetimeTaxToday - baselineSale.taxNom },
  );

  return {
    revision: options.revision,
    appVersion: options.appVersion,
    configStatus: configStatus(defaults(), inputs.ruleOverrides ?? {}, options.today),
    plan: { variantId: sim.plan.variantId, summary: sim.plan.summary, rows: sim.plan.rows },
    goals: goals(sim.plan.rows, sim.plan.summary, plan, deflator),
    strategies,
    placement: { baseline: sim.baseline, vsBaseline },
    yearOneSale: { ...userSale, taxToday: userSale.taxNom / deflator(0) },
    estate: estateSummary(sim.plan.rows, plan, deflator),
    warnings: evaluate(
      sim.plan.rows,
      sim.plan.summary.spendingCovered,
      plan,
      inputs.investing,
      [0, 1].map((o) => inputs.spouses[o]?.name?.trim() || `Spouse ${o + 1}`) as [string, string],
      cfg,
      [
        ...gisDeferralFindings(sim.plan.rows, plan, cfg, ontario),
        ...earlyDeathFindings(inputs, cfg),
      ],
      futureNames(inputs),
    ),
  };
}

/** The Early death stress test applies but is skipped (EV12): a notice. */
function earlyDeathFindings(inputs: PlanInputs, cfg: Config): Finding[] {
  const age = stressSizes(cfg).earlyDeathAge;
  const e = earlyDeath(inputs, age);
  if (!e || !('skip' in e)) return [];
  return [
    {
      code: 'early_death_skipped',
      about: e.spouse,
      years: [],
      measure: 0,
      facts: { reason: e.skip, age },
    },
  ];
}

/** What if (the Worker's third message): the plan and the five stress tests (WI1, WI2). */
export function runStressTests(inputs: PlanInputs): StressTestOutcome[] {
  const inflationYear = defaults().entries.get('market.inflation')!.taxYear;
  return stressTestsOf(inputs, planConfig, ontario, inflationYear);
}

/** The warning tips (the Worker's second message): nudged reruns of the user's plan. */
export function runTips(inputs: PlanInputs, result: Result): Tips {
  return computeTips(inputs, result, planConfig(inputs));
}

/** What the error screen shows for a failed run. */
export function engineError(error: unknown, revision: number, appVersion: string): EngineError {
  if (error instanceof EngineIntegrityError) {
    return {
      revision,
      appVersion,
      kind: 'integrity',
      year: error.year,
      variantId: error.variantId,
      check: error.check,
      message: error.message,
    };
  }
  return {
    revision,
    appVersion,
    kind: 'unexpected',
    message: error instanceof Error ? error.message : String(error),
  };
}
