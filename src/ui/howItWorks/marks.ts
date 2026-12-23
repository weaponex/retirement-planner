// "In your plan" (HW8): what each "How this works" entry touches in the open
// scenario, one function per entry. They read inputs and rule values only,
// never results, so a mark is never out of date. A mark says what is in the
// plan, not whether a result is good.
import { planValue } from '../../engine/config/read';
import { earlyDeath, STRESS_TEST_IDS, stressSizes } from '../../engine/stressTests/stressTests';
import { downsizeTiming, purchaseTiming, resolveWhen } from '../../engine/units';
import type { PlanDraft } from '../../state/draft';
import { money, percent } from '../../state/format';
import { fieldLabel } from '../../state/labels';
import { planConfig } from '../config';
import { STRATEGIES } from '../content/explanations';
import type { EntryId } from '../content/howItWorks';
import { expectedReturn, householdMix } from '../portfolio';

/** An age from which CPP estimates no longer assume later work. */
const CPP_ESTIMATE_AGE = 65;

type Marks = Record<EntryId, (d: PlanDraft) => string | null>;

const single = (d: PlanDraft) => d.spouses.length === 1;
const nameOf = (d: PlanDraft, i: number) =>
  d.spouses[i]?.name?.trim() || (single(d) ? 'You' : `Spouse ${i + 1}`);
const whose = (name: string) => (name === 'You' ? 'Your' : `${name}’s`);
const join = (list: string[]) =>
  list.length < 2 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const assetName = (d: PlanDraft, id: string) => {
  const a = d.ownedAssets.find((x) => x.id === id);
  return a?.name?.trim() || a?.kind || 'a property';
};

const REAL_ESTATE: Record<string, [one: string, many: string]> = {
  home: ['a home', 'homes'],
  cottage: ['a cottage', 'cottages'],
  rental: ['a rental', 'rentals'],
};

/** Every purchase, downsize, renovation and extra cost with a year, earliest first. */
function futureCosts(d: PlanDraft): { year: number; what: string }[] {
  const out: { year: number | undefined; what: string }[] = [];
  for (const a of d.ownedAssets) {
    if (a.owned !== 'now' && !('inherited' in a.owned)) {
      out.push({
        year: resolveWhen(purchaseTiming(a.owned), d),
        what: `buying ${assetName(d, a.id)}`,
      });
    }
    if (a.downsize)
      out.push({ year: resolveWhen(downsizeTiming(a.downsize), d), what: 'a downsize' });
  }
  for (const e of d.futureEvents ?? []) {
    if (e.kind === 'renovation') {
      out.push({ year: resolveWhen(e.when, d), what: `renovating ${assetName(d, e.assetId)}` });
    } else if (e.kind === 'extra_cost') {
      out.push({ year: resolveWhen(e.when, d), what: fieldLabel(`futureEvents.${e.id}`, d) });
    }
  }
  return out
    .filter((x): x is { year: number; what: string } => x.year !== undefined)
    .sort((a, b) => a.year - b.year);
}

const MARKS: Marks = {
  steady_returns: (d) => {
    const mix = householdMix(d.accounts, d.investing.mix);
    const prices = `Prices: up ${percent(planValue(planConfig(d.ruleOverrides), 'market.inflation'), 1)} a year.`;
    if (!mix) return prices;
    const { gross } = expectedReturn({ ...d.investing, mix }, d.ruleOverrides);
    return `Your returns: ${percent(gross, 1)} a year before fees. ${prices}`;
  },
  set_deaths: () => null,
  spending_steps: (d) => {
    const inCare = d.spouses.flatMap((s, i) => (s.care ? [nameOf(d, i)] : []));
    if (inCare.length === 0) return 'No care costs are entered.';
    return `Care costs are entered for ${join(inCare.map((n) => (n === 'You' ? 'you' : n)))}.`;
  },
  cpp_entered: (d) => {
    const early = d.spouses.flatMap((s, i) => {
      if (s.retirementYear === null || s.birthYear === null) return [];
      const age = s.retirementYear - s.birthYear;
      const name = nameOf(d, i);
      return age < CPP_ESTIMATE_AGE
        ? [`${name} ${name === 'You' ? 'stop' : 'stops'} work at ${age}`]
        : [];
    });
    const blank = d.spouses.flatMap((s, i) =>
      (s.cppAtStartToday ?? s.cppAt65Today ?? null) === null ? [whose(nameOf(d, i))] : [],
    );
    const parts = [
      ...(early.length > 0 ? [`${join(early)}.`] : []),
      ...(blank.length > 0 ? [`${join(blank)} CPP is blank, so the plan uses the average.`] : []),
    ];
    return parts.length > 0 ? parts.join(' ') : null;
  },
  one_order: (d) => `Your order is “${STRATEGIES[d.withdrawal.strategyId].title}”.`,
  tax_at_death: () => null,
  taxed_when_sold: (d) => {
    const total = d.accounts.reduce(
      (s, a) => s + (a.type === 'nonreg' ? (a.balanceToday ?? 0) : 0),
      0,
    );
    return total > 0 ? `You have ${money(total)} in non-registered accounts.` : null;
  },
  working_years: (d) => {
    const years = d.spouses.map((s) => s.retirementYear);
    if (d.planStartYear === null || years.some((y) => y === null)) return null;
    const first = Math.min(...(years as number[]));
    if (first <= d.planStartYear) return null;
    return `You ${single(d) ? '' : 'both '}work until ${first}.`;
  },
  borrowing_covers: (d) => {
    const loans = d.ownedAssets.flatMap((a) =>
      a.borrowing
        ? [
            `${a.borrowing.kind === 'heloc' ? 'a HELOC' : 'a reverse mortgage'} on ${assetName(d, a.id)}`,
          ]
        : [],
    );
    return loans.length > 0 ? capital(`${join(loans)}.`) : null;
  },
  invest_loan_kept: (d) => {
    const owed = d.ownedAssets.reduce((s, a) => s + (a.borrowing?.investNom ?? 0), 0);
    return owed > 0 ? `You owe ${money(owed)} that was borrowed to invest.` : null;
  },
  all_or_nothing: (d) => {
    const [first, ...rest] = futureCosts(d);
    if (!first) return null;
    const more = rest.length > 0 ? `, and ${rest.length} more after it` : '';
    return capital(`${first.what} in ${first.year}${more}.`);
  },
  property_tax: (d) => {
    const kinds = Object.entries(REAL_ESTATE).flatMap(([kind, [one, many]]) => {
      const n = d.ownedAssets.filter((a) => a.kind === kind).length;
      return n === 0 ? [] : [n === 1 ? one : `${n} ${many}`];
    });
    return kinds.length > 0 ? capital(`${join(kinds)}.`) : null;
  },
  harsh_tests: (d) => {
    const early = earlyDeath(d, stressSizes(planConfig(d.ruleOverrides)).earlyDeathAge);
    // The Early death test is a further one, run only for some policies (EV12).
    const n = STRESS_TEST_IDS.length + (early !== undefined && 'run' in early ? 1 : 0);
    return `${n} tests run.`;
  },
  insurance_pays: (d) => {
    const policies = (d.futureEvents ?? []).flatMap((e) =>
      e.kind === 'life_insurance' ? [e] : [],
    );
    if (policies.length === 0) return null;
    for (const p of policies) {
      if (p.insured !== 0 && p.insured !== 1) continue;
      const target = d.spouses[p.insured]?.lifeExpectancyTarget ?? null;
      const end = p.endAge ?? null;
      if (end !== null && target !== null && end <= target) {
        const name = whose(nameOf(d, p.insured));
        return `${name} policy ends at ${end}, before the age set for ${name === 'Your' ? 'your' : name} death.`;
      }
    }
    return policies.length === 1
      ? 'A life insurance policy.'
      : `${policies.length} life insurance policies.`;
  },
};

/** Marks that are always on, so they don't single out an entry in the box at the top. */
export const ALWAYS: ReadonlySet<EntryId> = new Set([
  'steady_returns',
  'spending_steps',
  'one_order',
  'harsh_tests',
]);

/** What an entry touches in this plan, or null. */
export const markFor = (id: EntryId, d: PlanDraft): string | null => MARKS[id](d);
