// Computed tips (design: Warnings, Warning contract M1, Tips). Each related
// input is nudged once up and once down by its step in `warnings.nudge_steps`;
// every distinct nudge is one summary run of the user's plan, and every
// warning is read from that run's `warningFacts`. The LIRA warning gets the
// latest conversion age that covers its years; "money runs out" gets a line
// for returns 0.5 point lower, which is not a fix and is never ranked.
import { ASSET_CLASSES } from '../config/keys';
import type { Config } from '../config/load';
import { planObject, planValue } from '../config/read';
import { COVERED_TOLERANCE } from '../constants';
import { ontario } from '../jurisdiction/ontario';
import { runPath } from '../project/runPath';
import { variants } from '../simulate/variants';
import type {
  PlanInputs,
  PlanSummary,
  Result,
  SpouseInput,
  Tip,
  Tips,
  Warning,
  YearRow,
} from '../types';
import { normalizeInputs } from '../units';
import { money } from './definitions';

interface Steps {
  spending_active_pct: number;
  cpp_oas_start_years: number;
  retirement_year: number;
  survivor_pct_points: number;
}

interface Nudge {
  /** The input it moves; matched against each warning's `inputPaths`. */
  path: string;
  change: string;
  /** "delaying Alex's OAS by 1 year" */
  action: string;
  apply: (p: PlanInputs) => PlanInputs;
}

const MAX_TIPS = 3;
const CPP_AGES = { min: 60, max: 70 };
const OAS_AGES = { min: 65, max: 70 };
const SURVIVOR_PCT = { min: 40, max: 100 };
const EARLIEST_LIF_AGE = 55;
const PERCENT = 100;
const ONE_DECIMAL = 10;
const round1 = (x: number) => Math.round(x * ONE_DECIMAL) / ONE_DECIMAL;
/** The smallest effect worth a tip, by unit: a year, a dollar, a tenth of a point. */
const MIN_EFFECT = { years: 1, dollars_today: 1, points: 0.1 } as const;

const nameOf = (p: PlanInputs, o: 0 | 1) => p.spouses[o]?.name?.trim() || `Spouse ${o + 1}`;
const years = (n: number) => `${n} year${n === 1 ? '' : 's'}`;

function scaleSpending(p: PlanInputs, k: number): PlanInputs {
  const s = p.spending;
  return {
    ...p,
    spending: {
      ...s,
      monthlyTotalToday: s.monthlyTotalToday * k,
      categories: Object.fromEntries(
        Object.entries(s.categories).map(([id, c]) => [
          id,
          { ...c, monthlyToday: c.monthlyToday * k },
        ]),
      ),
      ...(s.groupsMonthlyToday && {
        groupsMonthlyToday: Object.fromEntries(
          Object.entries(s.groupsMonthlyToday).map(([id, v]) => [id, v * k]),
        ),
      }),
    },
  };
}

function withSpouse(p: PlanInputs, o: 0 | 1, change: Partial<SpouseInput>): PlanInputs {
  const spouses = p.spouses.map((sp, i) => (i === o ? { ...sp, ...change } : sp));
  return { ...p, spouses: spouses as PlanInputs['spouses'] };
}

/** Every nudge the plan allows, each inside its input's range. */
export function nudges(p: PlanInputs, steps: Steps): Nudge[] {
  const out: Nudge[] = [];
  const pct = steps.spending_active_pct;
  const shown = Math.round(pct * PERCENT);
  out.push(
    {
      path: 'spending.active',
      change: `−${shown}%`,
      action: `spending ${shown}% less in the active years`,
      apply: (x) => scaleSpending(x, 1 - pct),
    },
    {
      path: 'spending.active',
      change: `+${shown}%`,
      action: `spending ${shown}% more in the active years`,
      apply: (x) => scaleSpending(x, 1 + pct),
    },
  );
  const step = steps.cpp_oas_start_years;
  // One nudge set per person in the plan: a one-person plan has no spouse 2 (SS6).
  for (const [o, sp] of p.spouses.map((x, i) => [i as 0 | 1, x] as const)) {
    const name = nameOf(p, o);
    for (const [field, label, range] of [
      ['cppStartAge', 'CPP', CPP_AGES],
      ['oasStartAge', 'OAS', OAS_AGES],
    ] as const) {
      const age = sp[field];
      if (age + step <= range.max) {
        out.push({
          path: `spouses.${o}.${field}`,
          change: `+${years(step)}`,
          action: `delaying ${name}'s ${label} by ${years(step)}`,
          apply: (x) => withSpouse(x, o, { [field]: age + step }),
        });
      }
      if (age - step >= range.min) {
        out.push({
          path: `spouses.${o}.${field}`,
          change: `−${years(step)}`,
          action: `starting ${name}'s ${label} ${years(step)} earlier`,
          apply: (x) => withSpouse(x, o, { [field]: age - step }),
        });
      }
    }
    // A spouse already retired at the plan start has no retirement year to move.
    const r = sp.retirementYear;
    const ry = steps.retirement_year;
    if (r > p.planStartYear) {
      if (r + ry <= sp.birthYear + sp.lifeExpectancyTarget) {
        out.push({
          path: `spouses.${o}.retirementYear`,
          change: `+${years(ry)}`,
          action: `${name} retiring ${years(ry)} later`,
          apply: (x) => withSpouse(x, o, { retirementYear: r + ry }),
        });
      }
      if (r - ry > p.planStartYear) {
        out.push({
          path: `spouses.${o}.retirementYear`,
          change: `−${years(ry)}`,
          action: `${name} retiring ${years(ry)} earlier`,
          apply: (x) => withSpouse(x, o, { retirementYear: r - ry }),
        });
      }
    }
  }
  const sv = p.estate.survivorPct;
  const pts = Math.round(steps.survivor_pct_points * PERCENT);
  // Survivor spending applies only to a couple.
  const couple = p.spouses.length === 2;
  if (couple && sv - pts >= SURVIVOR_PCT.min) {
    out.push({
      path: 'estate.survivorPct',
      change: `−${pts} points`,
      action: `setting survivor spending ${pts} points lower`,
      apply: (x) => ({ ...x, estate: { ...x.estate, survivorPct: sv - pts } }),
    });
  }
  if (couple && sv + pts <= SURVIVOR_PCT.max) {
    out.push({
      path: 'estate.survivorPct',
      change: `+${pts} points`,
      action: `setting survivor spending ${pts} points higher`,
      apply: (x) => ({ ...x, estate: { ...x.estate, survivorPct: sv + pts } }),
    });
  }
  if (p.withdrawal.strategyId === 'fill_brackets') {
    const other = p.withdrawal.bracketLevel === 'oas_threshold' ? 'first_bracket' : 'oas_threshold';
    out.push({
      path: 'withdrawal.bracketLevel',
      change: other === 'first_bracket' ? 'first bracket' : 'OAS threshold',
      action: `filling to ${other === 'first_bracket' ? 'the first tax bracket' : 'the OAS clawback threshold'} instead`,
      apply: (x) => ({ ...x, withdrawal: { ...x.withdrawal, bracketLevel: other } }),
    });
  }
  return out;
}

/** "removes 4 of 6 years", "lowers it by $40,000", "removes it". */
function effectText(w: Warning, effect: number, after: number): string {
  if (after <= 0) return w.unit === 'years' ? `removes all ${years(w.measure)}` : 'removes it';
  if (w.unit === 'years') return `removes ${effect} of ${years(w.measure)}`;
  if (w.unit === 'dollars_today') return `lowers it by ${money(effect)}`;
  return `lowers it by ${round1(effect)} points`;
}

function runSummary(p: PlanInputs, cfg: Config): PlanSummary {
  const plan = normalizeInputs(p, cfg);
  return runPath(plan, cfg, ontario, variants(plan).user, 'summary').summary;
}

function runRows(p: PlanInputs, cfg: Config): YearRow[] {
  const plan = normalizeInputs(p, cfg);
  return runPath(plan, cfg, ontario, variants(plan).user, 'full').rows;
}

/** Runs `f`, or logs a failed rerun and returns undefined (design: tips). */
function attempt<T>(label: string, f: () => T): T | undefined {
  try {
    return f();
  } catch (error) {
    console.warn(`Tip rerun failed and was dropped (${label}):`, error);
    return undefined;
  }
}

/** The tips for the user's plan's warnings (the Worker's second message). */
export function computeTips(inputs: PlanInputs, result: Result, cfg: Config): Tips {
  const byWarning: Tips['byWarning'] = {};
  const notes: Tips['notes'] = {};
  const planWarnings = result.warnings.filter(
    // The GIS warning's measure already comes from a rerun: no tips (GS5).
    (w) => w.basis === 'plan' && w.code !== 'gis_lost_to_oas_deferral',
  );
  if (planWarnings.length === 0) return { revision: result.revision, byWarning, notes };
  const steps = planObject<Steps>(cfg, 'warnings.nudge_steps');
  const covered = result.plan.summary.spendingCovered;

  // One run per nudge that touches a warning.
  const wanted = new Set(planWarnings.flatMap((w) => w.inputPaths));
  const runs: { nudge: Nudge; summary: PlanSummary }[] = [];
  for (const nudge of nudges(inputs, steps)) {
    if (!wanted.has(nudge.path)) continue;
    const summary = attempt(nudge.path + ' ' + nudge.change, () =>
      runSummary(nudge.apply(inputs), cfg),
    );
    // A nudge that leaves a year not covered is not a tip.
    if (summary && (!covered || summary.spendingCovered)) runs.push({ nudge, summary });
  }

  for (const w of planWarnings) {
    const tips: Tip[] = [];
    if (w.code === 'money_locked_in_lira') {
      const tip = liraTip(inputs, w, cfg);
      if (tip) tips.push(tip);
      else
        notes[w.id] = [
          `Under these assumptions, converting it to a LIF as early as ${EARLIEST_LIF_AGE} still leaves these years short.`,
        ];
    }
    const ranked = runs
      .filter((r) => w.inputPaths.includes(r.nudge.path))
      .map((r) => {
        const after = r.summary.warningFacts[w.id] ?? 0;
        return { r, after, effect: w.measure - after };
      })
      .filter((x) => x.effect >= MIN_EFFECT[w.unit])
      .sort((a, b) => b.effect - a.effect);
    for (const { r, after, effect } of ranked) {
      if (tips.length >= MAX_TIPS) break;
      tips.push({
        inputPath: r.nudge.path,
        change: r.nudge.change,
        effect,
        text: `Under these assumptions, ${r.nudge.action} ${effectText(w, effect, after)}.`,
      });
    }
    if (tips.length > 0) byWarning[w.id] = tips;
    if (w.code === 'money_runs_out') {
      const line = returnsLine(inputs, w, cfg);
      if (line) notes[w.id] = [...(notes[w.id] ?? []), line];
    }
  }
  return { revision: result.revision, byWarning, notes };
}

/**
 * The conversion age that covers the most of the warning's years, the latest
 * such age; undefined when no earlier age covers any of them. A LIF's opening
 * year has only the table maximum, so some years may stay short at any age.
 */
function liraTip(inputs: PlanInputs, w: Warning, cfg: Config): Tip | undefined {
  const id = w.id.slice('money_locked_in_lira:'.length);
  const index = inputs.accounts.findIndex((a) => a.id === id);
  const account = inputs.accounts[index];
  if (!account) return undefined;
  const latest = planValue(cfg, 'federal.rrif.latest_conversion_age');
  const current = Math.min(account.conversionAge ?? latest, latest);
  let best: { age: number; covered: number } | undefined;
  for (let age = current - 1; age >= EARLIEST_LIF_AGE; age--) {
    const accounts = [...inputs.accounts];
    accounts[index] = { ...account, conversionAge: age };
    const rows = attempt(`${id} at ${age}`, () => runRows({ ...inputs, accounts }, cfg));
    if (!rows) continue;
    const short = rows.filter(
      (r) => w.years.includes(r.year) && r.shortfallNom > COVERED_TOLERANCE,
    ).length;
    const covered = w.years.length - short;
    if (covered > (best?.covered ?? 0)) best = { age, covered };
    if (covered === w.years.length) break;
  }
  if (!best) return undefined;
  const all = best.covered === w.years.length;
  return {
    inputPath: `accounts.${id}.conversionAge`,
    change: `LIF at ${best.age}`,
    effect: best.covered,
    text: all
      ? `Under these assumptions, converting this LIRA to a LIF at ${best.age} covers these years.`
      : `Under these assumptions, converting this LIRA to a LIF at ${best.age} covers ${best.covered} of these ${years(w.years.length)}.`,
  };
}

/** "With returns 0.5 point lower, …": a sensitivity line, not a tip. */
function returnsLine(inputs: PlanInputs, w: Warning, cfg: Config): string | undefined {
  const margin = planValue(cfg, 'planning.override_margin');
  const returnOverride = Object.fromEntries(
    ASSET_CLASSES.map((cls) => [
      cls,
      (inputs.investing.returnOverride?.[cls] ?? planValue(cfg, `market.${cls}.geometric_return`)) -
        margin,
    ]),
  );
  const summary = attempt('returns lower', () =>
    runSummary({ ...inputs, investing: { ...inputs.investing, returnOverride } }, cfg),
  );
  if (!summary) return undefined;
  const points = round1(margin * PERCENT);
  if (!summary.spendingCovered) {
    return `With returns ${points} point lower, spending is not covered from ${summary.firstShortfallYear}.`;
  }
  const after = summary.warningFacts[w.id] ?? 0;
  return `With returns ${points} point lower, savings fall below the same mark in ${years(after)}.`;
}
