// Results (design: Screens, Results tab; mockups Results, States): the goals,
// warnings and four charts, one at a time, each with a legend, a caption and a
// table view, the last three tabs the stress tests (WI8, WI11).
import { Adjusters } from '../results/Adjusters';
import { CompareScenarios } from '../results/CompareScenarios';
import { shortYearCause, shortYearText } from '../results/shortYear';
import { useMemo, useState } from 'react';
import type { Result } from '../../engine/types';
import { money } from '../../state/format';
import { fieldLabel, tabFor } from '../../state/labels';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import {
  usedGroups,
  balanceRows,
  balanceTotal,
  drawdownRows,
  estateSteps,
  chartMarkers,
  firstDeathYear,
  hasPay,
  incomeRows,
  moneyIn,
  moneyOut,
  taxRows,
  TAX_NOT_ON_PAY,
  type BalanceRow,
  type IncomeRow,
  type TaxRow,
} from '../charts/data';
import {
  BALANCE_COLOURS,
  AREA_INSET,
  BalancesChart,
  EstateWaterfall,
  SPOUSE_COLOURS,
  TaxChart,
} from '../charts/charts';
import { ChartTable } from '../charts/ChartTable';
import { IncomeView, inLinesFor, OUT_LINES, planLines } from '../charts/IncomeView';
import { useIncomeTop } from '../charts/heldScale';
import { YearSlider } from '../charts/YearSlider';
import { STRATEGIES } from '../content/explanations';
import { HOW, LINKS } from '../content/howItWorks';
import { WhyLink } from '../howItWorks/WhyLink';
import { useOpenHow } from '../howItWorks/context';
import { useStatus, useToday } from '../hooks';
import { AuditDownload } from '../results/AuditDownload';
import { DollarsChoice, type Dollars } from '../results/DollarsChoice';
import { Goals, Verdict } from '../results/Goals';
import { IntegrityError } from '../results/IntegrityError';
import { type TestId, WhatIfPanel } from '../results/WhatIf';
import { StatusLine, UpdatingState } from '../results/UpdatingState';
import { InfoNote } from '../inputs/Field';
import { WarningsList } from '../results/WarningsList';

type ChartId = 'balances' | 'income' | 'tax' | 'estate' | TestId;
const CHARTS: { id: ChartId; label: string }[] = [
  { id: 'balances', label: 'Balances' },
  { id: 'income', label: 'Income by source' },
  { id: 'tax', label: 'Tax by spouse' },
  { id: 'estate', label: 'Estate' },
  // One tab per stress test (WI11).
  { id: 'stagflation', label: 'Stagflation' },
  { id: 'bad_timing', label: 'Bad timing' },
  { id: 'lifestyle_creep', label: 'Lifestyle creep' },
  // Only when it runs (Stage EV, EV12).
  { id: 'early_death', label: 'Early death' },
];

/** The tab an input path is on. */
function MissingList() {
  const missing = usePlan((s) => s.missing);
  const inputs = usePlan((s) => s.inputs);
  const setView = usePlan((s) => s.setView);
  return (
    <section className="card">
      <h2 className="card-title">A few details are missing</h2>
      <ul className="missing">
        {missing.map((m) => (
          <li key={m.path}>
            <button
              type="button"
              className="link"
              onClick={() => setView(tabFor(m.path, inputs), m.path)}
            >
              {m.message}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="legend">
      {items.map(([name, colour]) => (
        <span key={name}>
          <span className="swatch" style={{ background: colour }} />
          {name}
        </span>
      ))}
    </div>
  );
}

/** Why and when the first short year is short (RA14): "…money runs out at Sam’s age 92, in 2052, before the second death." */
function useShortfallBanner(result: Result): string | undefined {
  const spouses = usePlan((s) => s.inputs.spouses);
  const names = [useSpouseName(0), useSpouseName(1)];
  const year = result.goals.spending.firstShortfallYear;
  const row = result.plan.rows.find((r) => r.year === year);
  if (year === undefined || !row) return undefined;
  const cause = shortYearCause(
    row,
    spouses.map((s) => s.retirementYear),
  );
  const alive = ([0, 1] as const).filter((i) => row.spouse[i].alive);
  const i = spouses.length === 1 ? 0 : alive.length === 1 ? alive[0]! : 1;
  const age = year - (spouses[i]?.birthYear ?? year);
  const whose = names[i] === 'You' ? 'your' : `${names[i]}’s`;
  const early =
    cause === 'savings' && spouses.length > 1 && year < result.plan.rows.at(-1)!.year
      ? ', before the second death'
      : '';
  return shortYearText(cause, `${whose} age ${age}, in ${year}${early}`);
}

function Charts({
  result,
  chart,
  setChart,
  dollars,
  setDollars,
}: {
  result: Result;
  chart: ChartId;
  setChart: (c: ChartId) => void;
  dollars: Dollars;
  setDollars: (d: Dollars) => void;
}) {
  const strategyId = usePlan((s) => s.inputs.withdrawal.strategyId);
  const stressTests = usePlan((s) => s.stressTests);
  const spouses = usePlan((s) => s.inputs.spouses);
  const both: [string, string] = [useSpouseName(0), useSpouseName(1)];
  const single = spouses.length === 1;
  const names: [string] | [string, string] = single ? [both[0]] : both;
  const toToday = useToday();
  const [table, setTable] = useState(false);
  const [year, setYear] = useState<number | undefined>();
  // The Estate chart in today's dollars or the estate's own (RA10).
  const k = dollars === 'future' ? result.estate.toFuture : 1;
  const death = firstDeathYear(result.plan.rows);
  const incomeTop = useIncomeTop(result);
  const inputs = usePlan((s) => s.inputs);
  const accounts = inputs.accounts;
  const pensionIds = useMemo(
    () => new Set(accounts.filter((a) => a.dcPension).map((a) => a.id)),
    [accounts],
  );
  // Owed for investments at the last death (D20, HW6).
  const investLoanOwed = Object.values(result.plan.rows.at(-1)?.ownedAssets ?? {}).some(
    (a) => a.loanInvestEndNom > 0.5,
  );
  const data = useMemo(() => {
    const strategy =
      result.strategies.find((s) => s.strategyId === strategyId) ?? result.strategies[0]!;
    return {
      balances: balanceRows(result.plan.rows, toToday, pensionIds),
      income: incomeRows(strategy.rows, toToday),
      tax: taxRows(result.plan.rows, toToday),
      estate: estateSteps(result.estate, k),
      drawdown: drawdownRows(result.plan.rows, toToday, pensionIds),
    };
  }, [result, strategyId, toToday, pensionIds, k]);
  const total = balanceTotal;
  const groups = usedGroups(data.balances);
  const incomeTax = data.tax.reduce((s, r) => s + r.spouse0 + r.spouse1, 0);
  const first = data.balances[0]?.year ?? 0;
  const last = data.balances.at(-1)?.year ?? first;
  const shown = year !== undefined && year >= first && year <= last ? year : first;
  const balanceAt = data.balances.find((r) => r.year === shown);
  const incomeAt = data.income.find((r) => r.year === shown);
  const lastSurvivor = single || result.plan.rows.at(-1)?.spouse[0].alive ? both[0] : both[1];
  const ages = spouses.map((s) => (s.birthYear !== null ? shown - s.birthYear : '?')).join(' / ');
  const paid = hasPay(result.plan.rows);
  // The table view: the breakdown's lines, one column each (A18).
  const incomeColumns = [
    { label: 'Year', value: (r: IncomeRow) => r.year },
    ...inLinesFor(result).map((l) => ({
      label: l.label,
      value: (r: IncomeRow) => money(r[l.key]),
    })),
    { label: 'Total in', value: (r: IncomeRow) => money(moneyIn(r)) },
    ...planLines(OUT_LINES, data.income).map((l) => ({
      label: l.key === 'tax' && paid ? `Tax, ${TAX_NOT_ON_PAY}` : l.label,
      value: (r: IncomeRow) => money(r[l.key]),
    })),
    { label: 'Total out', value: (r: IncomeRow) => money(moneyOut(r)) },
    { label: 'Not covered', value: (r: IncomeRow) => money(r.shortfall) },
  ];
  return (
    <section className="card" aria-label="Charts" data-path="results.estateChart">
      <div className="row" style={{ gap: 12 }}>
        <h2 className="card-title">Charts</h2>
        <span className="note">
          {chart === 'estate' && dollars === 'future'
            ? `${result.estate.year} dollars`
            : 'Today’s dollars'}{' '}
          · “{STRATEGIES[strategyId].title}”
        </span>
        <span className="spacer" />
        <div className="chart-tabs" role="tablist" aria-label="Chart">
          {CHARTS.filter(
            (c) => c.id !== 'early_death' || stressTests?.some((o) => o.id === 'early_death'),
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={chart === c.id}
              data-focus={chart === c.id ? '' : undefined}
              onClick={() => setChart(c.id)}
            >
              {single && c.id === 'tax' ? 'Tax' : c.label}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {chart === 'balances' &&
          (table ? (
            <ChartTable
              caption="Balances at the end of each year"
              rows={data.balances}
              columns={[
                { label: 'Year', value: (r) => r.year },
                ...groups.map((g) => ({
                  label: g.name,
                  value: (r: BalanceRow) => money(r[g.id]),
                })),
              ]}
            />
          ) : (
            <>
              <BalancesChart rows={data.balances} groups={groups} deathYear={death} year={shown} />
              <YearSlider
                id="balances-year"
                first={first}
                last={last}
                value={shown}
                onChange={setYear}
                {...AREA_INSET}
              />
              {balanceAt && (
                <p className="year-readout" aria-live="polite">
                  <b>{shown}</b> ·{' '}
                  {groups.map((g) => `${g.name} ${money(balanceAt[g.id])} · `).join('')}
                  Total <b>{money(total(balanceAt))}</b>
                </p>
              )}
              <Legend items={groups.map((g) => [g.name, BALANCE_COLOURS[g.id]])} />
              <p className="note">
                Total {money(total(data.balances[0]))} at the end of {data.balances[0]?.year} and{' '}
                {money(total(data.balances.at(-1)))} at {single ? 'your death' : 'the second death'}
                .{' '}
                <InfoNote about="the balances chart">
                  Balances at the end of each year. A LIRA, and a workplace DC pension held as one,
                  cannot be drawn until it becomes a LIF, so those bands show money that is locked
                  until then. A defined benefit pension has no balance; it shows as income under
                  Income by source.
                </InfoNote>
              </p>
            </>
          ))}
        {chart === 'income' &&
          (table ? (
            <ChartTable
              caption="Income by source before tax"
              rows={data.income}
              columns={incomeColumns}
            />
          ) : (
            <>
              <IncomeView
                rows={data.income}
                drawdown={data.drawdown}
                year={incomeAt ? shown : undefined}
                onYear={setYear}
                max={incomeTop}
                markers={chartMarkers(result.plan.rows, (id) =>
                  fieldLabel(`futureEvents.${id}`, inputs),
                )}
                label={`Yearly money by source under ${STRATEGIES[strategyId].title}`}
                ages={ages}
                sliderId="income-year"
                inLines={inLinesFor(result)}
              />
            </>
          ))}
        {chart === 'tax' &&
          (table ? (
            <ChartTable
              caption={
                (single
                  ? 'Tax, including any clawback'
                  : 'Tax by spouse, including any clawback, after splitting') +
                (paid ? `, ${TAX_NOT_ON_PAY}` : '')
              }
              rows={data.tax}
              columns={[
                { label: 'Year', value: (r) => r.year },
                { label: both[0], value: (r) => money(r.spouse0) },
                ...(single ? [] : [{ label: both[1], value: (r: TaxRow) => money(r.spouse1) }]),
              ]}
            />
          ) : (
            <>
              <TaxChart rows={data.tax} names={names} deathYear={death} />
              <Legend
                items={names.map((n, i) => [n, SPOUSE_COLOURS[i as 0 | 1]] as [string, string])}
              />
              <p className="note">
                Income tax over the plan: {money(incomeTax)}.{' '}
                <InfoNote about="the tax chart">
                  Federal and Ontario income tax, including any OAS clawback
                  {single ? '' : ', after pension splitting'}. Tax on the final return and probate
                  are on the Estate chart.
                  {paid &&
                    ' Tax on pay is not included: pay is counted after its income tax and payroll deductions.'}
                </InfoNote>
              </p>
            </>
          ))}
        {chart === 'estate' && (
          <DollarsChoice
            legend="Show the estate in"
            year={result.estate.year}
            value={dollars}
            onChange={setDollars}
          />
        )}
        {chart === 'estate' &&
          (table ? (
            <ChartTable
              caption={`The estate in ${result.estate.year}`}
              rows={data.estate}
              columns={[
                { label: 'Step', value: (r) => r.name },
                {
                  label: 'Amount',
                  value: (r) => (r.kind === 'less' ? `−${money(r.value)}` : money(r.value)),
                },
              ]}
            />
          ) : (
            <>
              <EstateWaterfall steps={data.estate} goal={result.goals.legacy.goalToday * k} />
              <p className="note">
                At {lastSurvivor === 'You' ? 'your' : `${lastSurvivor}’s`} death in{' '}
                {result.estate.year}.{' '}
                <InfoNote about="the estate chart">
                  {dollars === 'today'
                    ? 'In today’s dollars: each amount is divided by the inflation from now until then.'
                    : `In ${result.estate.year} dollars: the amounts as they will be then. Debts such as a HELOC don’t grow with inflation, so they look smaller in today’s dollars.`}{' '}
                  The final return’s tax covers {money(result.estate.deemedRegisteredToday * k)} of
                  registered balances and {money(result.estate.deemedGainsToday * k)} of deemed
                  gains. Registered accounts and the TFSA name a beneficiary, so they skip probate;
                  non-registered savings and the home pass through the estate. The home is exempt
                  from capital gains tax.
                </InfoNote>
              </p>
            </>
          ))}
        {chart === 'estate' && investLoanOwed && (
          <p className="note">
            Money borrowed to invest is still owed at the end.{' '}
            <WhyLink to={LINKS.estateInvestLoan} />
          </p>
        )}
        {(chart === 'stagflation' ||
          chart === 'bad_timing' ||
          chart === 'lifestyle_creep' ||
          chart === 'early_death') && (
          <WhatIfPanel test={chart} table={table} goalToday={result.goals.legacy.goalToday} />
        )}
        <label className="check">
          <input type="checkbox" checked={table} onChange={(e) => setTable(e.target.checked)} />
          View as table
        </label>
      </div>
    </section>
  );
}

function ResultsBody({ result, assumptions }: { result: Result; assumptions: string }) {
  const banner = useShortfallBanner(result);
  const openHow = useOpenHow();
  // "See how it adds up" on the Estate tab opens the Estate chart (UX20).
  const toEstate = usePlan((s) => s.focus === 'results.estateChart');
  const [chart, setChart] = useState<ChartId>(toEstate ? 'estate' : 'balances');
  // One dollars choice for Goal 2 and the Estate chart (RA11).
  const [dollars, setDollars] = useState<Dollars>('today');
  // Goal 3's link opens the first failing stress test's tab, else the first (WI8, WI11).
  const showWhatIf = (test: TestId) => {
    setChart(test);
    document.querySelector('[aria-label="Charts"]')?.scrollIntoView({ block: 'start' });
  };
  const openId = usePlan((s) => s.openScenarioId);
  const many = usePlan((s) => s.scenarios.length >= 2);
  return (
    <>
      <UpdatingState>
        <Verdict result={result} />
        <p className="note assumptions">
          {assumptions}{' '}
          <button type="button" className="link" onClick={() => openHow()}>
            {HOW.name}
          </button>
        </p>
        {banner && <div className="banner-bad">{banner}</div>}
        <Goals result={result} onShowWhatIf={showWhatIf} dollars={dollars} setDollars={setDollars}>
          {/* Switching scenarios drops unapplied slider moves (SC10). */}
          <Adjusters key={openId} />
        </Goals>
        <WarningsList />
      </UpdatingState>
      {/* Outside both fades: the comparison doesn't fade while the open scenario updates (SC8). */}
      {many && <CompareScenarios />}
      <UpdatingState>
        <Charts
          result={result}
          chart={chart}
          setChart={setChart}
          dollars={dollars}
          setDollars={setDollars}
        />
        <AuditDownload result={result} />
      </UpdatingState>
    </>
  );
}

export function ResultsTab() {
  const status = useStatus();
  const many = usePlan((s) => s.scenarios.length >= 2);
  const result = usePlan((s) => s.result);
  const error = usePlan((s) => s.error);
  const spouses = usePlan((s) => s.inputs.spouses);
  const names = [useSpouseName(0), useSpouseName(1)];
  const targets = spouses
    .map((s, i) => (s.lifeExpectancyTarget !== null ? `${names[i]} ${s.lifeExpectancyTarget}` : ''))
    .filter(Boolean)
    .join(', ');
  const assumptions = `Today’s dollars · deaths at the target ages${targets ? ` (${targets})` : ''} · the same return every year.`;
  return (
    <div className="content">
      <div className="results-top">
        <StatusLine />
      </div>
      {status === 'incomplete' && <MissingList />}
      {status === 'error' && error && <IntegrityError error={error} />}
      {/* With no results to show, the comparison still shows below (SC8). */}
      {many && (status === 'incomplete' || (status === 'error' && error)) && <CompareScenarios />}
      {status !== 'incomplete' && status !== 'error' && result && (
        <ResultsBody result={result} assumptions={assumptions} />
      )}
    </div>
  );
}
