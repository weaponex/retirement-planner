// Life insurance on Spending (design: decision EV21; the approved mockup
// docs/designs/mockups/ux/life-insurance.html): each policy's premium and benefit
// together, with a line on what it does in this plan. A policy is still one of
// the plan's `futureEvents`, so the engine and saved plans are as they were.
import { useEffect, useState } from 'react';
import { MAX_FUTURE_EVENTS } from '../../engine/constants';
import { earlyDeath, stressSizes } from '../../engine/stressTests/stressTests';
import type { PlanDraft } from '../../state/draft';
import { money } from '../../state/format';
import { policyMeaning, policiesOf, policyName, type Policy } from '../../state/policies';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import { planConfig } from '../config';
import { Sheet, ToneIcon } from '../EditorSheet';
import { AgeInput } from '../inputs/AgeInput';
import { CurrencyInput } from '../inputs/CurrencyInput';
import { ChoiceRow, FormSection, SelectRow } from '../inputs/FormRows';
import { AlsoIn } from './AlsoIn';

const MONTHS = 12;
const dollars = (v: number | null) => (v === null ? '—' : money(v));

/** Whether the Early death stress test runs with this policy's insured dying first (EV12). */
function testedEarly(e: Policy, draft: PlanDraft): boolean {
  const age = stressSizes(planConfig(draft.ruleOverrides)).earlyDeathAge;
  const early = earlyDeath(draft, age);
  if (!early || !('run' in early)) return false;
  const covers = e.insured === early.run || e.insured === 'joint_first';
  return covers && (e.endAge === undefined || (e.endAge !== null && age < e.endAge));
}

/** "To age 75 (2040)", from the insured's birth year when one person is insured. */
function lasts(e: Policy, draft: PlanDraft): string {
  if (e.endAge === undefined) return 'For life';
  if (e.endAge === null) return 'End age not set yet';
  const born = typeof e.insured === 'number' ? draft.spouses[e.insured]?.birthYear : undefined;
  return `To age ${e.endAge}${born ? ` (${born + e.endAge})` : ''}`;
}

function PolicyFields({ e }: { e: Policy }) {
  const draft = usePlan((s) => s.inputs);
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const names = [useSpouseName(0), useSpouseName(1)];
  const p = `futureEvents.${e.id}`;
  const term = e.endAge !== undefined;
  const meaning = policyMeaning(e, draft);
  return (
    <>
      <FormSection title="The policy">
        {draft.spouses.length > 1 && (
          <SelectRow
            label="Who is insured"
            options={[
              { value: '0', label: names[0]! },
              { value: '1', label: names[1]! },
              { value: 'joint_first', label: 'Both, first death' },
              { value: 'joint_second', label: 'Both, second death' },
            ]}
            value={String(e.insured)}
            onChange={(v) => setInput(`${p}.insured`, v === '0' || v === '1' ? Number(v) : v)}
          />
        )}
        <ChoiceRow
          label="Lasts"
          options={[
            { value: 'term', label: 'To an age' },
            { value: 'life', label: 'For life' },
          ]}
          value={term ? 'term' : 'life'}
          onChange={(v) =>
            v === 'life' ? clearInput(`${p}.endAge`) : !term && setInput(`${p}.endAge`, null)
          }
        />
        {term && <AgeInput path={`${p}.endAge`} label="Ends at age" />}
      </FormSection>
      <FormSection title="What you pay">
        <CurrencyInput
          path={`${p}.premiumYear`}
          label="Premium"
          suffix="/ year"
          hint="As on the policy, not raised by inflation"
        />
        {e.premiumYear !== null && e.premiumYear > 0 && (
          <p className="note policy-monthly">{money(e.premiumYear / MONTHS)} a month</p>
        )}
      </FormSection>
      <FormSection title="What it pays">
        <CurrencyInput
          path={`${p}.amount`}
          label="Benefit"
          hint="As on the policy, not raised by inflation"
        />
        {meaning && <p className="policy-meaning">{meaning.text}</p>}
      </FormSection>
    </>
  );
}

export function LifeInsuranceSection() {
  const draft = usePlan((s) => s.inputs);
  const add = usePlan((s) => s.addFutureEvent);
  const remove = usePlan((s) => s.removeFutureEvent);
  const focus = usePlan((s) => s.focus);
  const [openId, setOpenId] = useState<string | undefined>();
  const policies = policiesOf(draft);
  // A link to a policy (a notice, a difference, an empty field) opens its form.
  useEffect(() => {
    const id = focus ? /^futureEvents\.([^.]+)/.exec(focus)?.[1] : undefined;
    if (id) setOpenId(id);
  }, [focus]);
  const open = policies.find((e) => e.id === openId);
  const full = (draft.futureEvents ?? []).length >= MAX_FUTURE_EVENTS;
  return (
    <section className="card" aria-labelledby="life-insurance-h">
      <div className="fp-head">
        <div>
          <h2 id="life-insurance-h" className="card-title">
            Life insurance
          </h2>
          <p className="card-sub">
            What you pay for a policy, and what it pays when the insured person dies.
          </p>
        </div>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => setOpenId(add('life_insurance'))}
        >
          + Add a policy
        </button>
      </div>
      {full && (
        <p className="note">
          A plan holds up to {MAX_FUTURE_EVENTS} policies and future plans together.
        </p>
      )}
      {policies.map((e) => {
        const meaning = policyMeaning(e, draft);
        const name = policyName(e, draft);
        return (
          <div key={e.id} data-path={`futureEvents.${e.id}`}>
            <div className="policy">
              <ToneIcon tone="ins" />
              <div className="policy-name">
                <b>{name}</b>
                <span className="note">{lasts(e, draft)}</span>
              </div>
              <div className="policy-pay">
                <span className="note">You pay</span>
                <span>
                  <b className="policy-amount">{dollars(e.premiumYear)}</b> a year
                </span>
              </div>
              <div>
                <span className="note">Benefit</span>
                <b className="policy-amount policy-benefit">{dollars(e.amount)}</b>
              </div>
              <button
                type="button"
                className="link"
                aria-label={`Edit ${name}`}
                onClick={() => setOpenId(e.id)}
              >
                Edit
              </button>
            </div>
            {meaning && (
              <p className="note policy-line">
                {meaning.text}
                {!meaning.pays &&
                  testedEarly(e, draft) &&
                  ' The Early death stress test shows what happens if it does pay.'}
              </p>
            )}
          </div>
        );
      })}
      {open && (
        <Sheet
          title={policyName(open, draft)}
          subtitle={`${dollars(open.premiumYear)} a year · pays ${dollars(open.amount)}`}
          tone="ins"
          onClose={() => setOpenId(undefined)}
          onRemove={() => {
            setOpenId(undefined);
            remove(open.id);
          }}
        >
          <PolicyFields e={open} />
          <AlsoIn what={{ eventId: open.id }} />
        </Sheet>
      )}
    </section>
  );
}
