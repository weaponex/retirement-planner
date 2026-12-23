// Household (design: Screens, Household tab; Input forms, IF5; mockup
// ux/forms.html): one set of labels with a column for each person, in the order
// a person thinks of it: who, work, government benefits, how long. A phone shows
// one person at a time. For one person, the survivor income already being paid (S1).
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
import { ChoiceRow, FormSection, Nested, SelectRow } from '../inputs/FormRows';
import { SegmentedChoice } from '../inputs/SegmentedChoice';
import { CurrencyInput, parseMoney } from '../inputs/CurrencyInput';
import { Field, TextInput } from '../inputs/Field';
import { PercentInput } from '../inputs/PercentInput';
import { useSelectOnTab } from '../inputs/useSelectOnTab';
import { useSpouseName } from '../common';
import { CHOICE_NAMES } from '../results/differenceFormat';
import { LifeExpectancyPicker, RetirementAgePicker } from '../inputs/AgePicker';
import { useOnePersonWide, usePhone } from '../phone';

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
function CppEstimate({
  i,
  info,
  usesOwnLabels,
}: {
  i: 0 | 1;
  info?: ReactNode;
  usesOwnLabels: boolean;
}) {
  const p = `spouses.${i}`;
  const s = usePlan((st) => st.inputs.spouses[i]!);
  const first = usePlan((st) => st.inputs.spouses[usesOwnLabels ? i : 0]!.cppStartAge);
  const setInput = usePlan((st) => st.setInput);
  const clearInput = usePlan((st) => st.clearInput);
  const cfg = usePlanConfig();
  const [editing, setEditing] = useState<string | null>(null);
  const selectOnTab = useSelectOnTab(editing !== null);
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
      under={
        [
          // The labels are the first person's, so a different start age is said here.
          s.cppStartAge !== first && `At age ${s.cppStartAge}.`,
          own === null && `Blank uses the average CPP (${money(average)} a month at 65).`,
        ]
          .filter(Boolean)
          .join(' ') || undefined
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
            {...selectOnTab}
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
    <CurrencyInput
      path={`spouses.${i}.grossPayToday`}
      label="Gross yearly pay while working"
      under={
        pay &&
        `Take-home ${money(pay.afterTax)} a year · marginal rate ${percent(pay.marginalRate, 1)}`
      }
    />
  );
}

/** Born in Canada, or the year of arrival: OAS counts the years here (B9). */
function BornInCanada({ i }: { i: 0 | 1 }) {
  const p = `spouses.${i}.arrivedInCanadaYear`;
  const year = usePlan((st) => st.inputs.spouses[i]!.arrivedInCanadaYear ?? null);
  const setInput = usePlan((st) => st.setInput);
  const [abroad, setAbroad] = useState(false);
  const no = year !== null || abroad;
  return (
    <div>
      <ChoiceRow
        label="Born in Canada"
        path={no ? undefined : p}
        options={[
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ]}
        value={no ? 'no' : 'yes'}
        onChange={(v) => {
          setAbroad(v === 'no');
          if (v === 'yes' && year !== null) setInput(p, null);
        }}
      />
      {no && (
        <Nested label="Arrival">
          <AgeInput
            path={p}
            label="Year you arrived in Canada"
            under={year === null ? 'Counted as born in Canada until a year is entered.' : undefined}
            min={1930}
            max={2100}
          />
        </Nested>
      )}
    </div>
  );
}

/** A section's title; the second column repeats it for screen readers only. */
function GroupTitle({ children, bare }: { children: string; bare: boolean }) {
  return (
    <div className="hh-title">
      <h3 className={bare ? 'sr-only' : undefined}>{children}</h3>
    </div>
  );
}

/**
 * One person's column. `bare` is the second column beside the first: it keeps
 * its labels for screen readers and shows only the inputs. Both columns have
 * the same rows in the same order, so every row lines up.
 */
function Person({ i, bare }: { i: 0 | 1; bare: boolean }) {
  const p = `spouses.${i}`;
  const single = usePlan((st) => st.inputs.spouses.length === 1);
  const s = usePlan((st) => st.inputs.spouses[i]!);
  const phone = usePhone();
  const name = useSpouseName(i);
  const setInput = usePlan((st) => st.setInput);
  const cfg = bundledConfig();
  const fullYears = planValue(cfg, 'federal.oas.residence.full_years');
  const fromAge = planValue(cfg, 'federal.oas.residence.from_age');
  return (
    <section
      className={bare ? 'hh-person bare' : 'hh-person'}
      aria-label={single ? 'You' : `Spouse ${i + 1}`}
    >
      <div className="hh-name">
        <h2>{single ? 'You' : name}</h2>
      </div>
      <GroupTitle bare={bare}>About you</GroupTitle>
      <TextInput path={`${p}.name`} label="Name" />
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
              data-focus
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
      <ChoiceRow
        label="Sex at birth"
        path={`${p}.sexAtBirth`}
        options={[
          { value: 'F', label: 'Female' },
          { value: 'M', label: 'Male' },
        ]}
        value={s.sexAtBirth}
        onChange={(v) => setInput(`${p}.sexAtBirth`, v)}
      />
      <GroupTitle bare={bare}>Work and retirement</GroupTitle>
      <GrossPay i={i} />
      <RetirementAgePicker i={i} />
      <GroupTitle bare={bare}>Government benefits</GroupTitle>
      <CppEstimate
        i={i}
        usesOwnLabels={single || phone}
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
      <BornInCanada i={i} />
      <GroupTitle bare={bare}>How long the plan runs</GroupTitle>
      <LifeExpectancyPicker
        i={i}
        info="The default is the age someone of the same sex and birth year has a 25% chance of reaching, filled in once both are set. A lower age raises the risk of outliving the plan."
      />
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
  const inputs = usePlan((st) => st.inputs);
  const saved = usePlan((st) => st.scenarios);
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
                    const theirs = saved.find((e) => e.id === b.scenarioId)?.inputs ?? inputs;
                    setView(tabFor(b.path, theirs), b.path);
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
    <section className="card hh" aria-label="Paid to you as a survivor">
      <FormSection title="Paid to you as a survivor" side="Blank if none">
        <CurrencyInput
          path={`${p}.cppMonthlyToday`}
          label="CPP survivor benefit, monthly"
          hint="As on the latest statement"
          info="Rises with inflation. Once your own CPP starts, the two together are capped at the CPP maximum."
        />
        <CurrencyInput
          path={`${p}.dbAnnualToday`}
          label="Workplace pension survivor share, yearly"
        />
        <SelectRow
          label="Pension indexing"
          options={[
            { value: 'full', label: CHOICE_NAMES.indexing.full },
            { value: 'fixed', label: CHOICE_NAMES.indexing.fixed },
            { value: 'none', label: CHOICE_NAMES.indexing.none },
          ]}
          value={indexing}
          onChange={(v) => setInput(`${p}.dbIndexing`, v)}
        />
        {indexing === 'fixed' && (
          <Nested label="Pension indexing rate">
            <PercentInput path={`${p}.dbIndexRate`} label="Yearly increase" stored="fraction" />
          </Nested>
        )}
      </FormSection>
    </section>
  );
}

export function HouseholdTab() {
  const single = usePlan((st) => st.inputs.spouses.length === 1);
  const narrow = useOnePersonWide();
  const [open, setOpen] = useState<0 | 1>(0);
  const names = [useSpouseName(0), useSpouseName(1)];
  // A link to the other spouse's field shows them.
  const focus = usePlan((st) => st.focus);
  useEffect(() => {
    const m = focus ? /^spouses.([01])./.exec(focus) : null;
    if (m) setOpen(Number(m[1]) as 0 | 1);
  }, [focus]);
  // A phone or a small tablet has room for one person at a time.
  const one = single || narrow;
  return (
    <div className="content">
      {narrow && !single && (
        <SegmentedChoice
          legend="Whose details"
          hideLegend
          options={[
            { value: '0', label: names[0]! },
            { value: '1', label: names[1]! },
          ]}
          value={String(open)}
          onChange={(v) => setOpen(Number(v) as 0 | 1)}
        />
      )}
      <div className={one ? 'card hh hh-people one' : 'card hh hh-people'}>
        {one ? (
          <Person key={single ? 0 : open} i={single ? 0 : open} bare={false} />
        ) : (
          <>
            <Person i={0} bare={false} />
            <Person i={1} bare />
          </>
        )}
      </div>
      {single && <SurvivorIncome />}
      <HouseholdSwitch />
    </div>
  );
}
