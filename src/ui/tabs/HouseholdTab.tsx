// Household (design: Screens, Household tab; mockup Main): "Just me" or "The
// two of us" (S2), one card per person, fields in pairs, and for one person
// the survivor income already being paid (S1).
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cppAtStartFrom65 } from '../../engine/benefits/residence';
import { rebaseConfig } from '../../engine/config/load';
import { planValue } from '../../engine/config/read';
import { MONTHS_PER_YEAR } from '../../engine/constants';
import { payFromGross } from '../../engine/tax/payroll';
import { money, percent } from '../../state/format';
import { usePlan } from '../../state/react';
import type { HouseholdBlock } from '../../state/store';
import { tabFor } from '../../state/labels';
import { bundledConfig, planConfig } from '../config';
import { AgeInput } from '../inputs/AgeInput';
import { CurrencyInput, parseMoney } from '../inputs/CurrencyInput';
import { Field, TextInput } from '../inputs/Field';
import { PercentInput } from '../inputs/PercentInput';
import { useSpouseName } from '../common';
import { LifeExpectancyPicker, RetirementAgePicker } from '../inputs/AgePicker';
import { usePhone } from '../phone';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Where My Service Canada estimates are explained and can be adjusted. */
export const CPP_HELP =
  'https://www.canada.ca/en/services/benefits/publicpensions/cpp/retirement-income-calculator.html';

const commas = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 2 });

/** The config the plan runs with, in plan-start dollars. */
function usePlanConfig() {
  const overrides = usePlan((st) => st.inputs.ruleOverrides);
  const start = usePlan((st) => st.inputs.planStartYear);
  return useMemo(
    () => rebaseConfig(planConfig(overrides), start ?? bundledConfig().taxYear),
    [overrides, start],
  );
}

/**
 * The CPP estimate at the age CPP starts (AR-H2). Empty shows the default: the
 * average CPP at 65 moved to the start age.
 */
function CppEstimate({ i, info }: { i: 0 | 1; info?: ReactNode }) {
  const p = `spouses.${i}`;
  const s = usePlan((st) => st.inputs.spouses[i]!);
  const setInput = usePlan((st) => st.setInput);
  const clearInput = usePlan((st) => st.clearInput);
  const cfg = usePlanConfig();
  const [editing, setEditing] = useState<string | null>(null);
  // The loader keeps monthly amounts as yearly ones.
  const average = planValue(cfg, 'federal.cpp.average_at_65') / MONTHS_PER_YEAR;
  const fromAt65 = s.cppAt65Today ?? null;
  const own =
    s.cppAtStartToday ??
    (fromAt65 === null ? null : cppAtStartFrom65(fromAt65, s.cppStartAge!, cfg));
  const value = own ?? cppAtStartFrom65(average, s.cppStartAge!, cfg);
  const shown = editing ?? commas.format(Math.round(value));
  return (
    <Field
      label={`CPP at ${s.cppStartAge} (monthly estimate)`}
      path={`${p}.cppAtStartToday`}
      hint={
        own === null ? `Blank uses the average CPP (${money(average)} a month at 65).` : undefined
      }
      info={info}
    >
      {(id, describedBy) => (
        <span className="with-unit">
          <span className="unit">$</span>
          <input
            id={id}
            aria-describedby={describedBy}
            inputMode="decimal"
            value={shown}
            onFocus={() => setEditing(own === null ? '' : String(Math.round(own)))}
            onBlur={() => setEditing(null)}
            onChange={(e) => {
              setEditing(e.target.value);
              const n = parseMoney(e.target.value);
              if (fromAt65 !== null) clearInput(`${p}.cppAt65Today`);
              setInput(`${p}.cppAtStartToday`, n);
            }}
          />
          <span className="unit">/ month</span>
        </span>
      )}
    </Field>
  );
}

/** Gross pay, with the marginal rate and take-home pay worked out from it (AR-H5). */
function GrossPay({ i }: { i: 0 | 1 }) {
  const gross = usePlan((st) => st.inputs.spouses[i]!.grossPayToday ?? null);
  const cfg = usePlanConfig();
  const pay = gross === null ? undefined : payFromGross(gross, cfg);
  return (
    <>
      <CurrencyInput path={`spouses.${i}.grossPayToday`} label="Gross yearly pay while working" />
      {pay && (
        <p className="note">
          Take-home {money(pay.afterTax)} a year · marginal rate {percent(pay.marginalRate, 1)}
        </p>
      )}
    </>
  );
}

/**
 * On a phone a couple's spouse cards take turns (PH7): the one not open folds
 * to its name and a summary line, with Open to swap.
 */
function FoldedSpouse({ i, onOpen }: { i: 0 | 1; onOpen(): void }) {
  const s = usePlan((st) => st.inputs.spouses[i]!);
  const start = usePlan((st) => st.inputs.planStartYear);
  const name = useSpouseName(i);
  const age = s.birthYear !== null && start !== null ? start - s.birthYear : undefined;
  const parts = [
    age !== undefined ? `${age} now` : undefined,
    s.retirementYear && s.birthYear ? `retires at ${s.retirementYear - s.birthYear}` : undefined,
    s.lifeExpectancyTarget ? `target age ${s.lifeExpectancyTarget}` : undefined,
  ].filter(Boolean);
  return (
    <section className="card spouse-card folded-spouse" aria-label={`Spouse ${i + 1}`}>
      <div className="folded-spouse-head">
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>
            Spouse {i + 1} · {name}
          </h2>
          <p className="note">{parts.join(' · ') || 'Not filled in yet'}</p>
        </div>
        <button type="button" className="link" onClick={onOpen} aria-label={`Open spouse ${i + 1}`}>
          Open
        </button>
      </div>
    </section>
  );
}

function SpouseCard({ i }: { i: 0 | 1 }) {
  const p = `spouses.${i}`;
  const single = usePlan((st) => st.inputs.spouses.length === 1);
  const s = usePlan((st) => st.inputs.spouses[i]!);
  const start = usePlan((st) => st.inputs.planStartYear);
  const setInput = usePlan((st) => st.setInput);
  const cfg = bundledConfig();
  const fullYears = planValue(cfg, 'federal.oas.residence.full_years');
  const fromAge = planValue(cfg, 'federal.oas.residence.from_age');
  const age = s.birthYear !== null && start !== null ? start - s.birthYear : undefined;
  const who = s.sexAtBirth === 'F' ? 'a woman' : s.sexAtBirth === 'M' ? 'a man' : 'a person';
  return (
    <section className="card spouse-card" aria-label={single ? 'You' : `Spouse ${i + 1}`}>
      <h2 style={{ fontSize: 16, fontWeight: 600 }}>{single ? 'You' : `Spouse ${i + 1}`}</h2>
      <TextInput path={`${p}.name`} label="Name" />
      <div className="grid-2">
        <Field label="Born" path={`${p}.birthYear`}>
          {(id, describedBy) => (
            <span className="born">
              <select
                aria-label="Birth month"
                value={s.birthMonth ?? ''}
                onChange={(e) =>
                  setInput(`${p}.birthMonth`, e.target.value ? Number(e.target.value) : null)
                }
              >
                <option value="">Month</option>
                {MONTHS.map((m, k) => (
                  <option key={m} value={k + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                id={id}
                aria-describedby={describedBy}
                aria-label="Birth year"
                inputMode="numeric"
                placeholder="Year"
                value={s.birthYear ?? ''}
                onChange={(e) =>
                  setInput(
                    `${p}.birthYear`,
                    e.target.value.trim() === '' ? null : Number(e.target.value) || null,
                  )
                }
              />
            </span>
          )}
        </Field>
        <Field label="Sex at birth" path={`${p}.sexAtBirth`}>
          {(id, describedBy) => (
            <select
              id={id}
              aria-describedby={describedBy}
              value={s.sexAtBirth ?? ''}
              onChange={(e) => setInput(`${p}.sexAtBirth`, e.target.value || null)}
            >
              <option value="">Choose</option>
              <option value="F">Female</option>
              <option value="M">Male</option>
            </select>
          )}
        </Field>
        <RetirementAgePicker i={i} />
        <LifeExpectancyPicker
          i={i}
          info={
            (age !== undefined
              ? `The default is the age ${who} of ${age} has a 25% chance of reaching.`
              : 'Filled in once the birth year and sex are set.') +
            ' A lower age raises the risk of outliving the plan.'
          }
        />
      </div>
      <div className="grid-2">
        <CppEstimate
          i={i}
          info={
            <>
              My Service Canada shows the estimate at each start age; it assumes contributions
              continue to 65.{' '}
              <a href={CPP_HELP} target="_blank" rel="noopener noreferrer">
                How to adjust it
              </a>
              . The start age is set on the Retirement income tab. OAS counts years in Canada after
              age {fromAge}; {fullYears} years give the full pension.
            </>
          }
        />
        <AgeInput
          path={`${p}.arrivedInCanadaYear`}
          label="Year you arrived in Canada"
          hint="Leave empty if born in Canada."
          min={1930}
          max={2100}
        />
      </div>
      <GrossPay i={i} />
    </section>
  );
}

/**
 * "Add a spouse" or "Remove Spouse 2", at the bottom of Household (UX9), with
 * what stops the switch to one person (S2). Removing asks first; it applies to
 * every scenario (SC3).
 */
function HouseholdSwitch() {
  const single = usePlan((st) => st.inputs.spouses.length === 1);
  const second = useSpouseName(1);
  const setHousehold = usePlan((st) => st.setHousehold);
  const setView = usePlan((st) => st.setView);
  const openScenario = usePlan((st) => st.openScenario);
  const many = usePlan((st) => st.scenarios.length >= 2);
  const [blocks, setBlocks] = useState<HouseholdBlock[]>([]);
  const [confirm, setConfirm] = useState(false);
  const remove = () => {
    setConfirm(false);
    setBlocks(setHousehold('single'));
  };
  return (
    <section className="household-switch" aria-label="Who the plan is for">
      {single ? (
        <p className="note">
          <button type="button" className="link" onClick={() => setBlocks(setHousehold('couple'))}>
            Add a spouse
          </button>{' '}
          · if you’re planning as a couple
        </p>
      ) : (
        <p className="note">
          <button type="button" className="link" onClick={() => setConfirm(true)}>
            Remove {second}
          </button>{' '}
          · if you’re planning on your own
        </p>
      )}
      {blocks.length > 0 && !single && (
        <div className="household-blocks" role="alert">
          <p>
            A plan for one person can’t have anything owned by spouse 2 or owned jointly. Change or
            remove these first:
          </p>
          <ul className="missing">
            {blocks.map((b) => (
              <li key={`${b.scenarioId ?? ''}:${b.path}`}>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    // A block in another scenario opens that scenario first (SC3).
                    if (b.scenarioId) openScenario(b.scenarioId);
                    setView(tabFor(b.path), b.path);
                  }}
                >
                  {b.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {confirm &&
        createPortal(
          <div className="dialog-backdrop">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="remove-spouse-title"
              className="dialog"
            >
              <h2 id="remove-spouse-title">Plan for one person?</h2>
              <p>
                {second}’s details leave the plan{many ? ', in every scenario' : ''}. The plan is
                then taxed as one person, with no survivor.
              </p>
              <div className="row">
                <button type="button" className="btn-primary" onClick={remove}>
                  Remove {second}
                </button>
                <button type="button" className="btn" onClick={() => setConfirm(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}

/** Survivor pensions already being paid to one person (S1, S3). */
function SurvivorIncome() {
  const p = 'spouses.0.survivorIncome';
  const indexing = usePlan((st) => st.inputs.spouses[0]?.survivorIncome?.dbIndexing ?? 'full');
  const setInput = usePlan((st) => st.setInput);
  return (
    <section className="card spouse-card" aria-label="Paid to you as a survivor">
      <h2 style={{ fontSize: 16, fontWeight: 600 }}>Paid to you as a survivor</h2>
      <p className="note">As on the latest statement; blank if none.</p>
      <div className="grid-2">
        <CurrencyInput
          path={`${p}.cppMonthlyToday`}
          label="CPP survivor benefit, monthly"
          info="Rises with inflation. Once your own CPP starts, the two together are capped at the CPP maximum."
        />
        <CurrencyInput
          path={`${p}.dbAnnualToday`}
          label="Workplace pension survivor share, yearly"
        />
        <div className="field">
          <label htmlFor="survivor-db-index">Pension indexing</label>
          <select
            id="survivor-db-index"
            value={indexing}
            onChange={(e) => setInput(`${p}.dbIndexing`, e.target.value)}
          >
            <option value="full">Full, with inflation</option>
            <option value="fixed">A fixed % a year</option>
            <option value="none">None</option>
          </select>
        </div>
        {indexing === 'fixed' && (
          <PercentInput path={`${p}.dbIndexRate`} label="Yearly increase" stored="fraction" />
        )}
      </div>
    </section>
  );
}

export function HouseholdTab() {
  const single = usePlan((st) => st.inputs.spouses.length === 1);
  const phone = usePhone();
  const [open, setOpen] = useState<0 | 1>(0);
  // A link to the other spouse's field opens their card.
  const focus = usePlan((st) => st.focus);
  useEffect(() => {
    const m = focus ? /^spouses.([01])./.exec(focus) : null;
    if (m) setOpen(Number(m[1]) as 0 | 1);
  }, [focus]);
  const card = (i: 0 | 1) =>
    phone && !single && open !== i ? (
      <FoldedSpouse i={i} onOpen={() => setOpen(i)} />
    ) : (
      <SpouseCard i={i} />
    );
  return (
    <div className="content">
      <div className="spouse-cards">
        {card(0)}
        {single ? <SurvivorIncome /> : card(1)}
      </div>
      <HouseholdSwitch />
    </div>
  );
}
