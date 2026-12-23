// Compare scenarios (design: Saved scenarios, part 7; SC8, SC14, SC16): a
// column per scenario, the open one first, with each goal's outcome in today's
// dollars, the best in each row marked (SC18), then "What differs", folded and
// grouped by tab (UX21). Shown with 2 or more scenarios.
// On a phone the table becomes one card per scenario and each tab's
// differences fold.
import { useMemo, useState } from 'react';
import type { EngineError, Result, StressTestOutcome } from '../../engine/types';
import { money } from '../../state/format';
import type { PlanDraft } from '../../state/draft';
import type { Missing } from '../../state/readiness';
import { usePlan } from '../../state/react';
import { scenarioDifferences } from '../../state/scenarioDifferences';
import type { ScenarioEntry } from '../../state/scenarios';
import type { TabId } from '../../state/store';
import { TAB_LABELS } from '../tabLabels';
import { usePhone } from '../phone';
import { homeCostMonthly, nonHomeMonthly } from '../tabs/spendingTotals';
import { formatDifference } from './differenceFormat';
import { withoutLeftOut } from './leftOut';
import { whatIfFailures } from './WhatIf';

const TAB_NAMES = TAB_LABELS;

interface Column {
  entry: ScenarioEntry;
  open: boolean;
  result?: Result | undefined;
  stressTests?: StressTestOutcome[] | null | undefined;
  error?: EngineError | undefined;
  missing?: Missing[] | undefined;
  current: boolean;
}

/** A row's text, and a score where higher is better, when there is a result to rank (SC18). */
type Cell = { text: string; action?: 'open'; score?: number };

/** "Alex 62 · Sam 61"; someone retired when the plan starts reads "retired". */
function retirementText(d: PlanDraft): string {
  const ages = d.spouses.map((s) => {
    if (s.birthYear === null || s.retirementYear === null) return '—';
    if (d.planStartYear !== null && s.retirementYear <= d.planStartYear) return 'retired';
    return String(s.retirementYear - s.birthYear);
  });
  if (ages.length === 1) return ages[0]!;
  return ages.map((a, i) => `${d.spouses[i]!.name?.trim() || `Spouse ${i + 1}`} ${a}`).join(' · ');
}

/** One column's rows; a state ("Working out…", "Incomplete" and so on) fills every row. */
function cells(
  c: Column,
): Record<'retire' | 'spending' | 'legacy' | 'stress' | 'tax' | 'nonHome' | 'home', Cell> {
  // An input, so it shows whatever state the run is in; no age is "best" (UX21).
  const retire: Cell = { text: retirementText(c.entry.inputs) };
  const all = (cell: Cell) => ({
    retire,
    spending: cell,
    legacy: cell,
    stress: cell,
    tax: cell,
    nonHome: cell,
    home: cell,
  });
  if (c.missing && c.missing.length > 0) return all({ text: 'Incomplete', action: 'open' });
  // Worked out from the inputs, so it shows while the run is still going (SC19); once it is
  // done, without a property the run left out (PU1).
  const inputs =
    c.result && c.current ? withoutLeftOut(c.entry.inputs, c.result.plan.rows) : c.entry.inputs;
  const monthly = (n: number | undefined, sign: 1 | -1): Cell =>
    n === undefined ? { text: '—' } : { text: `${money(n)}/mo`, score: sign * Math.round(n) };
  const nonHome = monthly(nonHomeMonthly(inputs), 1);
  // Less spent on a place to live is better (SC20).
  const home = monthly(homeCostMonthly(inputs), -1);
  if (c.error && c.current)
    return { ...all({ text: 'Couldn’t work this out', action: 'open' }), nonHome, home };
  if (!c.result || !c.current) return { ...all({ text: 'Working out…' }), nonHome, home };
  const g = c.result.goals;
  const goal = c.entry.inputs.estate.legacyGoalToday ?? 0;
  const legacy = g.legacy.afterTaxLegacyToday;
  const tests = c.stressTests?.filter((o) => o.id !== 'plan');
  const s = c.result.plan.summary;
  return {
    retire,
    spending: {
      text: g.spending.met ? 'Every year' : `Short from ${g.spending.firstShortfallYear ?? '—'}`,
      // Covered every year ranks first; otherwise a later first short year is better.
      score: g.spending.met ? Infinity : (g.spending.firstShortfallYear ?? -Infinity),
    },
    legacy: {
      text:
        goal > 0
          ? `${money(legacy)} (goal ${money(goal)}): ${legacy >= goal ? 'meets goal' : `${money(goal - legacy)} below goal`}`
          : money(legacy),
      score: Math.round(legacy),
    },
    stress:
      c.stressTests === undefined
        ? { text: 'Working out…' }
        : c.stressTests === null || !tests
          ? { text: '—' }
          : (() => {
              const passed = tests.filter((o) => whatIfFailures(o, goal).length === 0).length;
              // Ranked by the share passed: a fourth test (Early death, EV12) earns nothing by itself (SC18).
              return {
                text: `${passed} of ${tests.length}`,
                score: passed / Math.max(1, tests.length),
              };
            })(),
    // Less tax is better.
    tax: {
      text: money(s.lifetimeTaxToday + s.payTaxToday),
      score: -Math.round(s.lifetimeTaxToday + s.payTaxToday),
    },
    nonHome,
    home,
  };
}

type RowKey = keyof ReturnType<typeof cells>;

const ROWS: { key: RowKey; label: string }[] = [
  { key: 'retire', label: 'Retirement age' },
  { key: 'spending', label: 'Spending covered' },
  { key: 'legacy', label: 'After-tax legacy' },
  { key: 'stress', label: 'Stress tests' },
  { key: 'tax', label: 'Lifetime tax, pay included' },
  { key: 'nonHome', label: 'Non-home spending, active years' },
  { key: 'home', label: 'Home costs and rent, average' },
];

/**
 * For each row, the ids of the best scenarios (SC18): the highest score, ties
 * included. None while any column has no score yet, or when every column has
 * the same score.
 */
export function bestIds(
  rows: { id: string; cells: Record<RowKey, Cell> }[],
): Record<RowKey, Set<string>> {
  const out = {} as Record<RowKey, Set<string>>;
  for (const { key } of ROWS) {
    const scores = rows.map((r) => r.cells[key].score);
    const best = new Set<string>();
    if (scores.every((x): x is number => x !== undefined)) {
      const top = Math.max(...scores);
      if (scores.some((x) => x !== top)) {
        rows.forEach((r, i) => {
          if (scores[i] === top) best.add(r.id);
        });
      }
    }
    out[key] = best;
  }
  return out;
}

function useColumns(): Column[] {
  const scenarios = usePlan((s) => s.scenarios);
  const openId = usePlan((s) => s.openScenarioId);
  const inputs = usePlan((s) => s.inputs);
  const result = usePlan((s) => s.result);
  const stressTests = usePlan((s) => s.stressTests);
  const error = usePlan((s) => s.error);
  const missing = usePlan((s) => s.missing);
  const others = usePlan((s) => s.others);
  const changedAt = usePlan((s) => s.changedAt);
  const revision = usePlan((s) => s.inputsRevision);
  return useMemo(() => {
    const open = scenarios.find((e) => e.id === openId)!;
    const cols: Column[] = [
      {
        entry: { ...open, inputs },
        open: true,
        result,
        stressTests,
        error,
        missing,
        current: (result?.revision ?? error?.revision) === revision,
      },
    ];
    for (const e of scenarios) {
      if (e.id === openId) continue;
      const o = others[e.id] ?? {};
      const rev = changedAt[e.id];
      cols.push({
        entry: e,
        open: false,
        result: o.result,
        stressTests: o.stressTests,
        error: o.error,
        missing: o.missing,
        current: (o.result?.revision ?? o.error?.revision) === rev,
      });
    }
    return cols;
  }, [scenarios, openId, inputs, result, stressTests, error, missing, others, changedAt, revision]);
}

function CellText({ cell, id, best }: { cell: Cell; id: string; best?: boolean }) {
  const openScenario = usePlan((s) => s.openScenario);
  if (best) {
    return (
      <>
        {cell.text} <span className="best-tag">Best</span>
      </>
    );
  }
  if (cell.action === 'open') {
    return (
      <>
        {cell.text}{' '}
        <button type="button" className="link" onClick={() => openScenario(id)}>
          Open it
        </button>
      </>
    );
  }
  return <>{cell.text}</>;
}

export function CompareScenarios() {
  const columns = useColumns();
  const phone = usePhone();
  const [showDiffers, setShowDiffers] = useState(false);
  const openId = usePlan((s) => s.openScenarioId);
  const scenarios = columns.map((c) => c.entry);
  const differences = useMemo(() => scenarioDifferences(scenarios, openId), [scenarios, openId]);
  if (columns.length < 2) return null;
  const goals = new Set(columns.map((c) => c.entry.inputs.estate.legacyGoalToday ?? 0));
  const byTab = new Map<TabId, typeof differences>();
  for (const d of differences) byTab.set(d.tab, [...(byTab.get(d.tab) ?? []), d]);
  const allCells = columns.map((c) => ({ id: c.entry.id, cells: cells(c) }));
  const best = bestIds(allCells);
  const cellsOf = (id: string) => allCells.find((x) => x.id === id)!.cells;
  const inputsOf = (id: string) => columns.find((c) => c.entry.id === id)!.entry.inputs;
  const name = (c: Column) => (
    <>
      {c.entry.name}
      {c.open && <span className="note"> (open)</span>}
    </>
  );

  // Both tables share these widths, so each scenario's column lines up (SC17).
  const colgroup = (
    <colgroup>
      <col className="compare-label-col" />
      {columns.map((c) => (
        <col key={c.entry.id} />
      ))}
    </colgroup>
  );
  return (
    <section className="card compare-scenarios" aria-label="Compare scenarios">
      <h2 className="card-title">Compare scenarios</h2>
      {phone ? (
        <div className="compare-cards">
          {columns.map((c) => {
            const cs = cellsOf(c.entry.id);
            return (
              <div key={c.entry.id} className="compare-card">
                <p className="compare-name">{name(c)}</p>
                <dl>
                  {ROWS.map((r) => (
                    <div key={r.key} className={best[r.key].has(c.entry.id) ? 'best' : undefined}>
                      <dt>{r.label}</dt>
                      <dd>
                        <CellText
                          cell={cs[r.key]}
                          id={c.entry.id}
                          best={best[r.key].has(c.entry.id)}
                        />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      ) : (
        <table className="compare-table" aria-label="Each scenario’s outcome, today’s dollars">
          {colgroup}
          <thead>
            <tr>
              <th scope="col" />
              {columns.map((c) => (
                <th key={c.entry.id} scope="col">
                  {name(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.key}>
                <th scope="row">{r.label}</th>
                {columns.map((c) => (
                  <td key={c.entry.id} className={best[r.key].has(c.entry.id) ? 'best' : undefined}>
                    <CellText
                      cell={cellsOf(c.entry.id)[r.key]}
                      id={c.entry.id}
                      best={best[r.key].has(c.entry.id)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="note">
        All in today’s dollars. “Best” marks the strongest scenario in each row: spending covered
        longest, the largest legacy, the most stress tests passed, the least tax, the most to spend
        on things other than the home and the lowest home costs. Non-home spending is the Spending
        tab’s active-years total a month less the Home costs, the home’s own costs on Assets and any
        rent you pay. Home costs and rent is the average month from the first retirement to the end
        of the plan. It leaves out a home once it’s rented out.
        {goals.size > 1 &&
          ' The scenarios have different legacy goals; each is measured against its own.'}
      </p>
      {differences.length === 0 ? (
        <p className="note">The scenarios’ inputs are the same.</p>
      ) : (
        <h3 className="compare-differs">
          <button
            type="button"
            className="fold-head"
            aria-expanded={showDiffers}
            onClick={() => setShowDiffers(!showDiffers)}
          >
            <span className="chev" aria-hidden="true">
              {showDiffers ? '▾' : '▸'}
            </span>
            <span className="title">What differs</span>
            <span className="fold-summary">
              {differences.length === 1 ? '1 difference' : `${differences.length} differences`}
            </span>
            <span className="open-label">{showDiffers ? 'Hide' : 'Show'}</span>
          </button>
        </h3>
      )}
      {showDiffers &&
        [...byTab].map(([tab, list]) => {
          const table = (
            <table className="compare-table differs" aria-label={`What differs: ${TAB_NAMES[tab]}`}>
              {!phone && colgroup}
              <thead>
                <tr>
                  <th scope="col">{TAB_NAMES[tab]}</th>
                  {columns.map((c) => (
                    <th key={c.entry.id} scope="col">
                      {c.entry.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((d) => (
                  <tr key={d.path}>
                    <th scope="row">
                      {d.kind === 'presence' ? `${d.label}: only in some` : d.label}
                    </th>
                    {columns.map((c) => (
                      <td key={c.entry.id}>
                        {formatDifference(
                          d.kind,
                          d.path,
                          d.values[c.entry.id],
                          inputsOf(c.entry.id),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
          return phone ? (
            <details key={tab} className="compare-fold">
              <summary>
                {TAB_NAMES[tab]} ({list.length})
              </summary>
              {table}
            </details>
          ) : (
            <div key={tab}>{table}</div>
          );
        })}
    </section>
  );
}
