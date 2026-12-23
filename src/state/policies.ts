// Life insurance as entered (EV9, EV10, EV21): each policy, its name, the premiums due in a
// year, and in words what it does in this plan. The rules are the engine's own (`policyTerm`).
import { policyTerm, type PolicyLives } from '../engine/units';
import type { PlanDraft } from './draft';
import { money } from './format';

export type Policy = Extract<
  NonNullable<PlanDraft['futureEvents']>[number],
  { kind: 'life_insurance' }
>;

export function policiesOf(draft: PlanDraft): Policy[] {
  return (draft.futureEvents ?? []).flatMap((e) => (e.kind === 'life_insurance' ? [e] : []));
}

const nameOf = (draft: PlanDraft, i: number) => draft.spouses[i]?.name?.trim() || `Spouse ${i + 1}`;

/** "Alex’s policy", "Your policy" for one person, or "Policy on both of you". */
export function policyName(e: Policy, draft: PlanDraft): string {
  if (typeof e.insured !== 'number') return 'Policy on both of you';
  return draft.spouses.length === 1 ? 'Your policy' : `${nameOf(draft, e.insured)}’s policy`;
}

/** Everyone's birth and planned death, or undefined while one is missing. */
function lives(draft: PlanDraft): PolicyLives[] | undefined {
  const out: PolicyLives[] = [];
  for (const s of draft.spouses) {
    if (s.birthYear === null || s.lifeExpectancyTarget === null) return undefined;
    out.push({
      birthYear: s.birthYear,
      birthMonth: s.birthMonth ?? 1,
      lifeExpectancyTarget: s.lifeExpectancyTarget,
    });
  }
  return out;
}

/** The premiums due in `year`, a year's worth, as on the policies. */
export function premiumsIn(draft: PlanDraft, year: number): number {
  const all = lives(draft);
  if (!all) return 0;
  return policiesOf(draft).reduce(
    (sum, e) =>
      e.endAge === null || year > policyTerm(e, all).lastPremiumYear
        ? sum
        : sum + (e.premiumYear ?? 0),
    0,
  );
}

/** What the policy does in this plan, in a sentence or two; nothing while a figure is missing. */
export function policyMeaning(
  e: Policy,
  draft: PlanDraft,
): { pays: boolean; text: string } | undefined {
  const all = lives(draft);
  if (!all || !e.amount || e.endAge === null) return undefined;
  const t = policyTerm(e, all);
  const benefit = `${money(e.amount)}, tax-free`;
  const one = draft.spouses.length === 1;
  const other = typeof e.insured === 'number' ? ((1 - e.insured) as 0 | 1) : undefined;
  const heir = one ? 'your named beneficiary' : 'a named beneficiary';
  // Who would be paid if it were claimed early, and who is paid in this plan.
  const early =
    e.insured === 'joint_second' || one
      ? `${heir} receives`
      : other === undefined
        ? 'the other receives'
        : `${nameOf(draft, other)} receives`;
  const inPlan =
    t.recipient === 'beneficiary' ? `${heir} receives` : `${nameOf(draft, t.recipient)} receives`;
  const age =
    typeof e.insured === 'number' ? draft.spouses[e.insured]!.lifeExpectancyTarget! : undefined;
  const who = typeof e.insured === 'number' ? nameOf(draft, e.insured) : '';
  const death = e.insured === 'joint_first' ? 'first' : 'second';
  if (t.pays) {
    const when =
      age === undefined
        ? `the ${death} death is in ${t.payoutYear}`
        : `${one ? 'you die' : `${who} dies`} at ${age}, in ${t.payoutYear}`;
    return { pays: true, text: `In this plan ${when}, and ${inPlan} ${benefit}.` };
  }
  if (age === undefined) {
    return {
      pays: false,
      text: `If the ${death} death is before ${t.endYear}, ${early} ${benefit}. In this plan it’s in ${t.payoutYear}, so the policy ends without paying.`,
    };
  }
  return {
    pays: false,
    text: `If ${one ? 'you die' : `${who} dies`} before ${e.endAge}, ${early} ${benefit}. In this plan ${one ? 'you live' : `${who} lives`} to ${age}, so the policy ends without paying.`,
  };
}
