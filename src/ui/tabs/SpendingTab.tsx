// Spending (design: Screens, Spending tab; UX18): monthly after-tax spending by
// category or as one total, and the stages from before retirement to the later
// years; the total of every stage's spending, living costs and asset costs
// together; care at the end of life (Stage C); and life insurance (EV21).
import { useState } from 'react';
import { CHOICE_NAMES } from '../results/differenceFormat';
import { CATEGORY_GROUPS } from '../../state/categories';
import type { PlanDraft } from '../../state/draft';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { RuleValue, Strip, useSpouseName } from '../common';
import { AgeInput } from '../inputs/AgeInput';
import { CurrencyInput, parseMoney } from '../inputs/CurrencyInput';
import { InfoNote } from '../inputs/Field';
import { PhaseAgePicker } from '../inputs/PhaseAgePicker';
import { ruleValue } from '../rules';
import { SegmentedChoice } from '../inputs/SegmentedChoice';
import {
  activeMonthly,
  laterAboveSlower,
  phaseMonthly,
  stageTotals,
  stageSpans,
} from './spendingTotals';
import { FullScreenEditor, usePhone } from '../phone';
import { LifeInsuranceSection } from './LifeInsurance';

const MONTHS = 12;
type Spending = PlanDraft['spending'];

function MoneyBox({
  value,
  label,
  onChange,
  id,
}: {
  value: number | null | undefined;
  label: string;
  onChange(v: number | null): void;
  id?: string | undefined;
}) {
  return (
    <input
      id={id}
      className="num"
      inputMode="decimal"
      aria-label={id ? undefined : label}
      placeholder="0"
      value={value === null || value === undefined || value === 0 ? '' : value}
      onChange={(e) => onChange(parseMoney(e.target.value))}
    />
  );
}

/** Whether a category holds an amount, in any stage (a hidden-at-$0 line shows then, EV13). */
function holdsAmount(c: Spending['categories'][string] | undefined): boolean {
  return (
    (c?.monthlyToday ?? 0) > 0 || (c?.laterOverrideToday ?? []).some((v) => v !== null && v > 0)
  );
}

function CategoryRow({ id, name }: { id: string; name: string }) {
  const c = usePlan((s) => s.inputs.spending.categories[id]);
  const phases = usePlan((s) => s.inputs.spending.phases);
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const p = `spending.categories.${id}`;
  const later = c?.laterOverrideToday;
  const base = c?.monthlyToday ?? 0;
  const usual = (i: 0 | 1) => base * ((phases[i].keepPct ?? 100) / 100);
  const inputId = `cat-${id}`;
  return (
    <div className="category" data-path={`${p}.monthlyToday`}>
      <div className="category-main">
        <label htmlFor={inputId}>{name}</label>
        <span className="with-unit">
          <span className="unit">$</span>
          <MoneyBox
            id={inputId}
            label={name}
            value={c?.monthlyToday}
            onChange={(v) => setInput(`${p}.monthlyToday`, v ?? 0)}
          />
          <span className="unit">/mo</span>
        </span>
      </div>
      {later ? (
        <div className="later-box">
          {(['Slower years', 'Later years'] as const).map((label, i) => (
            <label key={label}>
              {label} $
              <MoneyBox
                label={`${name}, ${label.toLowerCase()}, per month`}
                value={later[i]}
                onChange={(v) => {
                  const next: [number | null, number | null] = [later[0] ?? null, later[1] ?? null];
                  next[i] = v;
                  setInput(`${p}.laterOverrideToday`, next);
                }}
              />
            </label>
          ))}
          <button
            type="button"
            className="link"
            onClick={() => clearInput(`${p}.laterOverrideToday`)}
          >
            Use the usual change
          </button>
        </div>
      ) : (
        <p className="note">
          {base > 0 ? `Slower ${money(usual(0))} · Later ${money(usual(1))}` : 'Not used'} ·{' '}
          <button
            type="button"
            className="link"
            onClick={() =>
              setInput(`${p}.laterOverrideToday`, [Math.round(usual(0)), Math.round(usual(1))])
            }
          >
            Different later?
          </button>
        </p>
      )}
    </div>
  );
}

/** One amount for a whole group (AR-P1): it clears the items; an item clears it. */
function GroupAmount({
  id,
  name,
  categoryIds,
}: {
  id: string;
  name: string;
  categoryIds: string[];
}) {
  const value = usePlan((s) => s.inputs.spending.groupsMonthlyToday?.[id]);
  const setGroupAmount = usePlan((s) => s.setGroupAmount);
  const inputId = `grp-${id}`;
  return (
    <div className="category group-amount" data-path={`spending.groupsMonthlyToday.${id}`}>
      <div className="category-main">
        <label htmlFor={inputId}>{name}, one amount for the group</label>
        <span className="with-unit">
          <span className="unit">$</span>
          <MoneyBox
            id={inputId}
            label={name}
            value={value}
            onChange={(v) => setGroupAmount(id, categoryIds, v === null || v === 0 ? null : v)}
          />
          <span className="unit">/mo</span>
        </span>
      </div>
      <p className="note">
        <InfoNote about="group amounts" text="One amount or items">
          Enter one amount for the whole group, or fill in the items below. Entering one clears the
          other.
        </InfoNote>
      </p>
    </div>
  );
}

function Groups({ sp }: { sp: Spending }) {
  const [open, setOpen] = useState<string | null>(null);
  const phone = usePhone();
  if (phone) return <PhoneGroups sp={sp} open={open} setOpen={setOpen} />;
  return (
    <div className="groups">
      {CATEGORY_GROUPS.map((g) => {
        const isOpen = open === g.id;
        const amounts = g.categories.map((c) => sp.categories[c.id]?.monthlyToday ?? 0);
        const used = amounts.filter((a) => a > 0).length;
        const own = sp.groupsMonthlyToday?.[g.id] ?? null;
        const total = own ?? amounts.reduce((a, b) => a + b, 0);
        const differ = g.categories.filter((c) => sp.categories[c.id]?.laterOverrideToday);
        return (
          <div key={g.id} className="group">
            <button
              type="button"
              className={isOpen ? 'group-head open' : 'group-head'}
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : g.id)}
            >
              <span style={{ fontWeight: 600 }}>{g.name}</span>
              {differ.length > 0 && (
                <span className="pill">
                  {differ.length === 1
                    ? `${differ[0]!.name} differs later`
                    : `${differ.length} differ later`}
                </span>
              )}
              <span className="spacer" />
              <span className="note">
                {own !== null ? 'One amount' : `${used} of ${g.categories.length} used`}
              </span>
              <span className="num" style={{ fontWeight: 600, minWidth: 90, textAlign: 'right' }}>
                {money(total)}/mo
              </span>
              <span
                className="link"
                style={{ textDecoration: 'none', minWidth: 40, textAlign: 'right' }}
              >
                {isOpen ? 'Done' : 'Edit'}
              </span>
            </button>
            {isOpen && (
              <div className="group-body">
                <GroupAmount id={g.id} name={g.name} categoryIds={g.categories.map((c) => c.id)} />
                {g.categories
                  .filter((c) => !c.hiddenAtZero || holdsAmount(sp.categories[c.id]))
                  .map((c) => (
                    <div key={c.id}>
                      <CategoryRow id={c.id} name={c.name} />
                      {c.notice && <p className="note">{c.notice}</p>}
                    </div>
                  ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** What a category group's row shows: its total, how many items are used and which differ later. */
function groupFacts(sp: Spending, g: (typeof CATEGORY_GROUPS)[number]) {
  const amounts = g.categories.map((c) => sp.categories[c.id]?.monthlyToday ?? 0);
  const used = amounts.filter((a) => a > 0).length;
  const own = sp.groupsMonthlyToday?.[g.id] ?? null;
  const total = own ?? amounts.reduce((a, b) => a + b, 0);
  const differ = g.categories.filter((c) => sp.categories[c.id]?.laterOverrideToday);
  return {
    total,
    usedText: own !== null ? 'One amount' : `${used} of ${g.categories.length} used`,
    differText:
      differ.length === 0
        ? undefined
        : differ.length === 1
          ? `${differ[0]!.name} differs later`
          : `${differ.length} differ later`,
  };
}

/** The category groups on a phone (PH4, PH5): two-line rows; a group opens full screen. */
function PhoneGroups({
  sp,
  open,
  setOpen,
}: {
  sp: Spending;
  open: string | null;
  setOpen(id: string | null): void;
}) {
  const group = CATEGORY_GROUPS.find((g) => g.id === open);
  return (
    <div className="phone-list">
      {CATEGORY_GROUPS.map((g) => {
        const f = groupFacts(sp, g);
        return (
          <button
            key={g.id}
            type="button"
            className="phone-row phone-row-button"
            aria-label={`Edit ${g.name}, ${money(f.total)} a month`}
            onClick={() => setOpen(g.id)}
          >
            <span className="phone-row-main">
              <span className="phone-row-name">{g.name}</span>
              <span className="phone-row-sub">
                {f.usedText}
                {f.differText && <span className="pill">{f.differText}</span>}
              </span>
            </span>
            <span className="phone-row-value">{money(f.total)}/mo</span>
            <span className="phone-row-open" aria-hidden="true">
              ›
            </span>
          </button>
        );
      })}
      {group && (
        <FullScreenEditor title={group.name} backLabel="Spending" onClose={() => setOpen(null)}>
          <p className="phone-row-name">
            {money(groupFacts(sp, group).total)}/mo <span className="note">after tax</span>
          </p>
          <GroupAmount
            id={group.id}
            name={group.name}
            categoryIds={group.categories.map((c) => c.id)}
          />
          {group.categories
            .filter((c) => !c.hiddenAtZero || holdsAmount(sp.categories[c.id]))
            .map((c) => (
              <CategoryRow key={c.id} id={c.id} name={c.name} />
            ))}
        </FullScreenEditor>
      )}
    </div>
  );
}

function PhaseCard({ i, sp }: { i: 0 | 1; sp: Spending }) {
  const setInput = usePlan((s) => s.setInput);
  const label = i === 0 ? 'Slower years' : 'Later years';
  const phase = sp.phases[i];
  const keep = phase.keepPct ?? 100;
  const monthly = phaseMonthly(sp, i);
  return (
    <div className="phase-card" data-path={`spending.phases.${i}.fromYear`}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      <span className="amount num">
        {money(monthly)}
        <small> /mo</small>
      </span>
      <PhaseAgePicker i={i} label={label} />
      <label className="note" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {keep === 100 ? 'Same as active years' : `${keep}% of active years`}
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={keep}
          aria-label={`${label} share of active years`}
          onChange={(e) => setInput(`spending.phases.${i}.keepPct`, Number(e.target.value))}
        />
        <span className="range-scale">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </span>
      </label>
    </div>
  );
}

export function SpendingTab() {
  const sp = usePlan((s) => s.inputs.spending);
  const setSpendingMode = usePlan((s) => s.setSpendingMode);
  const active = activeMonthly(sp);
  return (
    <div className="content">
      <section className="card" data-path="spending.active">
        <div className="row" style={{ alignItems: 'flex-end', gap: 16 }}>
          <div style={{ flex: '999 1 320px' }}>
            <h2 className="card-title">Monthly spending, after tax</h2>
            <p className="card-sub">
              What you’d spend in a typical month early in retirement, in today’s dollars. Later
              stages are worked out from this.
            </p>
          </div>
          <SegmentedChoice
            legend="How to enter spending"
            hideLegend
            options={[
              { value: 'by_category', label: CHOICE_NAMES.spendingMode.by_category },
              { value: 'one_total', label: CHOICE_NAMES.spendingMode.one_total },
            ]}
            value={sp.mode}
            onChange={setSpendingMode}
          />
        </div>

        {sp.mode === 'by_category' && <Groups sp={sp} />}

        <div className="phase-cards">
          <WorkingCard />
          <div className="phase-card active">
            <span style={{ fontWeight: 600 }}>Active years</span>
            {sp.mode === 'one_total' ? (
              <>
                <CurrencyInput
                  path="spending.monthlyTotalToday"
                  label="Monthly spending in the active years"
                  suffix="/mo"
                />
                <span className="note">Not sure? Switch to “By category” and we’ll add it up.</span>
              </>
            ) : (
              <>
                <span className="amount num">
                  {money(active)}
                  <small> /mo</small>
                </span>
                <span className="note">Sum of the categories above.</span>
              </>
            )}
          </div>
          <PhaseCard i={0} sp={sp} />
          <PhaseCard i={1} sp={sp} />
        </div>
        <p className="note">
          <InfoNote about="slower and later years" text="How the later stages work">
            Slide left to spend less than in the active years. Categories you set differently for
            later years keep your amounts.
          </InfoNote>
        </p>
        {laterAboveSlower(sp) && (
          <p className="strip" role="note">
            Later-years spending is above slower-years spending. That is allowed, for example for
            care costs.
          </p>
        )}
        <Strip editKey="market.inflation">
          Spending grows with inflation of <RuleValue ruleKey="market.inflation" /> a year
        </Strip>
      </section>
      <TotalSpending />
      <CareSection />
      <LifeInsuranceSection />
    </div>
  );
}

/**
 * Before retirement (A5): living costs while working, the first stage, shown
 * while everyone still works after the start year (a retirement year not yet
 * entered counts as still working).
 */
function WorkingCard() {
  const spouses = usePlan((s) => s.inputs.spouses);
  const start = usePlan((s) => s.inputs.planStartYear);
  const bothWork =
    start !== null &&
    spouses.every((sp) => sp.retirementYear === null || sp.retirementYear > start);
  if (!bothWork) return null;
  // Whoever retires first; with no year entered yet, the plain wording.
  const known = spouses
    .map((sp, k) => ({
      y: sp.retirementYear,
      name: sp.name?.trim() || (spouses.length === 1 ? 'you' : `Spouse ${k + 1}`),
    }))
    .filter((x): x is { y: number; name: string } => x.y !== null)
    .sort((a, b) => a.y - b.y);
  const until =
    spouses.length === 1
      ? 'Until you retire.'
      : known.length === spouses.length
        ? `Until ${known[0]!.name} retires.`
        : 'Until the first of you retires.';
  return (
    <div className="phase-card" data-path="spending.workingMonthlyToday">
      <span style={{ fontWeight: 600 }}>Before retirement</span>
      <CurrencyInput
        path="spending.workingMonthlyToday"
        label="Living costs while working (monthly)"
        suffix="/mo"
      />
      <span className="note">{until}</span>
    </div>
  );
}

/** Care years allowed (C1); the plan schema checks the same range. */
const CARE_YEARS_MAX = 15;

/** One spouse's care row (C1, C5): on or off, years before the death age, and the monthly cost. */
function CareRow({ i }: { i: 0 | 1 }) {
  const name = useSpouseName(i);
  const spouse = usePlan((s) => s.inputs.spouses[i]);
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  const setInput = usePlan((s) => s.setInput);
  const clearInput = usePlan((s) => s.clearInput);
  const path = `spouses.${i}.care`;
  const care = spouse?.care;
  const copay = Number(ruleValue('ontario.ltc.basic_copayment', overrides));
  const death =
    spouse?.birthYear !== null &&
    spouse?.birthYear !== undefined &&
    spouse.lifeExpectancyTarget !== null
      ? spouse.birthYear + spouse.lifeExpectancyTarget
      : null;
  const years = care?.years ?? null;
  return (
    <div className="care-row" data-path={path}>
      <label className="check">
        <input
          type="checkbox"
          checked={care !== undefined}
          onChange={(e) =>
            e.target.checked
              ? setInput(path, { years: null, monthlyToday: Math.round(copay * 100) / 100 })
              : clearInput(path)
          }
        />
        Plan for care, {name}
      </label>
      {care !== undefined && (
        <>
          <div className="fields-3">
            <AgeInput
              path={`${path}.years`}
              label="Years of care before the death age"
              min={1}
              max={CARE_YEARS_MAX}
            />
            <CurrencyInput path={`${path}.monthlyToday`} label="Monthly cost" suffix="/mo" />
          </div>
          {death !== null && years !== null && years > 0 && (
            <p className="note">
              {years === 1 ? `Care in ${death}` : `Care from ${death - years + 1} to ${death}`},{' '}
              {money((care.monthlyToday ?? 0) * MONTHS)} a year in today’s dollars.
            </p>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Care at the end of life (design: Spending tab; C1, C2, C5): a care period
 * before each death, and what it does to the usual spending.
 */
function CareSection() {
  const couple = usePlan((s) => s.inputs.spouses.length === 2);
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  const copay = Number(ruleValue('ontario.ltc.basic_copayment', overrides));
  return (
    <section className="card" data-path="spending.care">
      <h2 className="card-title">Care at the end of life</h2>
      <p className="card-sub">
        Years of long-term care before the death age, at a monthly cost in today’s dollars.
        {couple
          ? ' While one of you is in care, your usual spending drops to the survivor share on the Estate tab. Once nobody’s left at home it stops, and only asset costs carry on.'
          : ' While in care, usual spending stops and only asset costs carry on.'}{' '}
        The cost counts as a medical expense for the tax credit.
      </p>
      <CareRow i={0} />
      {couple && <CareRow i={1} />}
      <p className="note">
        <InfoNote about="the care cost" text="About the cost">
          The cost starts at Ontario’s long-term care co-payment for a basic room ({money(copay)} a
          month). Private rooms, retirement homes and care at home usually cost more.
        </InfoNote>
      </p>
    </section>
  );
}

/** "$1,234" or a dash for nothing. */
const cell = (v: number | undefined) => (v === undefined || v < 0.5 ? '—' : money(v));

/**
 * Total spending (design: Spending tab): every stage's living costs and the
 * asset costs entered on the Assets tab, added up. Read-only: a tile for each
 * stage's total, with the table behind "Show the breakdown" (UX18).
 */
function TotalSpending() {
  const [open, setOpen] = useState(false);
  const draft = usePlan((s) => s.inputs);
  const setView = usePlan((s) => s.setView);
  const stages = stageTotals(draft);
  const assets = (draft.ownedAssets ?? []).filter((a) =>
    stages.some((st) => (st.assets[a.id]?.length ?? 0) > 0),
  );
  const yearly = [
    ...new Map(stages.flatMap((st) => st.yearlyCosts).map((c) => [c.id, c])).values(),
  ];
  const byCategory = draft.spending.mode === 'by_category';
  const spans = stageSpans(draft, stages);
  const head = (name: string) => (
    <th scope="row" className="spend-sub">
      {name}
    </th>
  );
  return (
    <section className="card" aria-labelledby="total-spending-h">
      <div>
        <h2 id="total-spending-h" className="card-title">
          Total spending
        </h2>
        <p className="card-sub">
          Living costs, life insurance, yearly costs from Future plans, and the costs of your home
          and other assets, a month in today’s dollars.
        </p>
      </div>
      <StageTiles />
      <p>
        <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide the breakdown' : 'Show the breakdown'}{' '}
          <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
      </p>
      {open && (
        <>
          <div className="scroll-x">
            <table className="table spend-total" aria-label="Monthly spending in each stage">
              <thead>
                <tr>
                  <td />
                  {stages.map((st, k) => (
                    <th key={st.id} scope="col" className="num">
                      {st.name}
                      {spans[k]!.years && <div className="note">{spans[k]!.years}</div>}
                      {(st.detail ?? spans[k]!.ages) && (
                        <div className="note">{st.detail ?? spans[k]!.ages}</div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="spend-head">
                  <th scope="row">Living costs</th>
                  {stages.map((st) => (
                    <td key={st.id} className="num">
                      {cell(st.living)}
                    </td>
                  ))}
                </tr>
                {byCategory &&
                  CATEGORY_GROUPS.map((g) => (
                    <tr key={g.id}>
                      {head(g.name)}
                      {stages.map((st) => (
                        <td key={st.id} className="num">
                          {cell(st.groups[g.id])}
                        </td>
                      ))}
                    </tr>
                  ))}
                {assets.map((a) => {
                  const labels = [
                    ...new Set(stages.flatMap((st) => (st.assets[a.id] ?? []).map((x) => x.label))),
                  ];
                  return [
                    <tr key={a.id} className="spend-head">
                      <th scope="row">
                        {a.name || a.id}{' '}
                        <button
                          type="button"
                          className="link"
                          aria-label={`Edit ${a.name || a.id} on the Assets tab`}
                          onClick={() => setView('assets', `ownedAssets.${a.id}`)}
                        >
                          Edit on Assets
                        </button>
                      </th>
                      {stages.map((st) => (
                        <td key={st.id} className="num">
                          {cell((st.assets[a.id] ?? []).reduce((t, x) => t + x.monthly, 0))}
                        </td>
                      ))}
                    </tr>,
                    ...labels.map((label) => (
                      <tr key={`${a.id}-${label}`}>
                        {head(label)}
                        {stages.map((st) => (
                          <td key={st.id} className="num">
                            {cell(st.assets[a.id]?.find((x) => x.label === label)?.monthly)}
                          </td>
                        ))}
                      </tr>
                    )),
                  ];
                })}
                {stages.some((st) => st.housingRent > 0) && (
                  <tr className="spend-head">
                    <th scope="row">Rent, once you leave your home</th>
                    {stages.map((st) => (
                      <td key={st.id} className="num">
                        {cell(st.housingRent)}
                      </td>
                    ))}
                  </tr>
                )}
                {yearly.map((c) => (
                  <tr key={c.id} className="spend-head">
                    <th scope="row">
                      {c.name}{' '}
                      <button
                        type="button"
                        className="link"
                        aria-label={`Edit ${c.name} on Future plans`}
                        onClick={() => setView('future', `futureEvents.${c.id}`)}
                      >
                        Edit on Future plans
                      </button>
                    </th>
                    {stages.map((st) => (
                      <td key={st.id} className="num">
                        {cell(st.yearlyCosts.find((x) => x.id === c.id)?.monthly)}
                      </td>
                    ))}
                  </tr>
                ))}
                {stages.some((st) => st.premiums > 0) && (
                  <tr className="spend-head">
                    <th scope="row">Life insurance premiums</th>
                    {stages.map((st) => (
                      <td key={st.id} className="num">
                        {cell(st.premiums)}
                      </td>
                    ))}
                  </tr>
                )}
                {stages.some((st) => st.care > 0) && (
                  <tr className="spend-head">
                    <th scope="row">Long-term care</th>
                    {stages.map((st) => (
                      <td key={st.id} className="num">
                        {cell(st.care)}
                      </td>
                    ))}
                  </tr>
                )}
                <tr className="spend-total-row">
                  <th scope="row">Total a month</th>
                  {stages.map((st) => (
                    <td key={st.id} className="num">
                      {money(st.total)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Total a year</th>
                  {stages.map((st) => (
                    <td key={st.id} className="num">
                      {money(st.total * MONTHS)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          {assets.length > 0 && (
            <p className="note">
              Asset costs come from the Assets tab, for what is held when each stage starts.{' '}
              <InfoNote about="asset costs">
                A mortgage payment stops when the mortgage is paid off and doesn’t rise with
                inflation, so it is worth a little less each year. HELOC interest is on what is owed
                today. Each year’s exact amounts are in the Retirement income breakdown.
              </InfoNote>
            </p>
          )}
          <AssetCostsLine />
          {stages.some((st) => st.id.startsWith('care-')) && (
            <p className="note">
              <InfoNote about="the Care column" text="About the Care column">
                {draft.spouses.length > 1
                  ? 'A Care column starts each time who is in care changes. It has living costs at the survivor share while one of you is at home (none when nobody is), what is still held then, and the care cost of everyone in care, so the cost doubles while you are both in care.'
                  : 'Care has no living costs, only what is still held then and the care cost.'}
              </InfoNote>
            </p>
          )}
        </>
      )}
    </section>
  );
}

/** Which spending categories each asset cost overlaps (design: Assets tab, Spending; A4). */
const COST_CATEGORIES: Record<string, string[]> = {
  propertyTaxYearToday: ['Property tax'],
  insuranceYearToday: ['Home and auto insurance'],
  mortgage: ['Mortgage and rent'],
  vehicleLoan: ['Auto payment or lease'],
  utilitiesYearToday: ['Hydro', 'Gas and fuel'],
};

/**
 * The overlap line under the table (UX10, the Spending mockup): assets that
 * carry costs the Spending amounts may already include, with the switch.
 */
function AssetCostsLine() {
  const [open, setOpen] = useState(false);
  const assets = usePlan((s) => s.inputs.ownedAssets ?? []);
  const excluded = usePlan((s) => s.inputs.spending.assetCostsExcluded === true);
  const setExcluded = usePlan((s) => s.setAssetCostsExcluded);
  const lines = assets.flatMap((a) => {
    const cats = new Set<string>();
    for (const [k, v] of Object.entries(a.costs ?? {})) {
      if (typeof v === 'number' && v > 0) COST_CATEGORIES[k]?.forEach((c) => cats.add(c));
    }
    const newLoan =
      (a.owned !== 'now' && 'mortgage' in a.owned && a.owned.mortgage) || a.downsize?.mortgage
        ? true
        : false;
    const loanCats =
      a.kind === 'vehicle' ? COST_CATEGORIES.vehicleLoan! : COST_CATEGORIES.mortgage!;
    if (a.mortgage || newLoan) loanCats.forEach((c) => cats.add(c));
    return cats.size > 0 ? [{ name: a.name || a.id, cats: [...cats] }] : [];
  });
  if (lines.length === 0) return null;
  return (
    <div aria-label="Asset costs" role="group">
      {excluded ? (
        <p className="note">
          Your assets’ costs are added to each year’s spending from the Assets tab.{' '}
          <button type="button" className="link" onClick={() => setExcluded(false)}>
            Show which categories
          </button>
        </p>
      ) : !open ? (
        <p className="note">
          <button type="button" className="link" onClick={() => setOpen(true)}>
            Counted in your categories too? Don’t add them twice ›
          </button>
        </p>
      ) : (
        <div className="strip" role="note" style={{ flexDirection: 'column', alignItems: 'start' }}>
          <p>
            <b>Already counted:</b> these assets’ costs come from the Assets tab and are added to
            each year’s spending. If your amounts above also include them, lower these categories so
            they aren’t counted twice:
          </p>
          <ul>
            {lines.map((l) => (
              <li key={l.name}>
                <b>{l.name}</b>: {l.cats.join(', ')}
              </li>
            ))}
          </ul>
          <button type="button" className="link" onClick={() => setExcluded(true)}>
            My amounts above already leave these out. Hide this.
          </button>
        </div>
      )}
    </div>
  );
}

/** One tile per stage, with its total a month and its years (the Spending mockup). */
function StageTiles() {
  const draft = usePlan((s) => s.inputs);
  const stages = stageTotals(draft).filter((st) => !st.id.startsWith('care-'));
  const spans = stageSpans(draft, stages);
  return (
    <div className="stage-tiles" role="group" aria-label="Spending in each stage">
      {stages.map((st, k) => (
        <div key={st.id} className={st.id === 'working' ? 'stage-tile plain' : 'stage-tile'}>
          <span className="stage-tile-name">{st.name}</span>
          <span className="stage-tile-amount num">
            {money(st.total)}
            <small> /mo</small>
          </span>
          <span className="note">{spans[k]!.years || 'Years not set yet'}</span>
        </div>
      ))}
    </div>
  );
}
