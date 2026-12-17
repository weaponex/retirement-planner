// Compare scenarios (design: Saved scenarios, part 7; SC8, SC14, SC16): a
// column per scenario, the open one first, with each goal's outcome in today's
// dollars, then "What differs", grouped by tab. Shown with 2 or more scenarios.
// On a phone the table becomes one card per scenario and each tab's
// differences fold.
import { useMemo } from 'react';
import type { EngineError, Result, StressTestOutcome } from '../../engine/types';
import { money } from '../../state/format';
import type { Missing } from '../../state/readiness';
import { usePlan } from '../../state/react';
import { scenarioDifferences } from '../../state/scenarioDifferences';
import type { ScenarioEntry } from '../../state/scenarios';
import type { TabId } from '../../state/store';
import { usePhone } from '../phone';
import { formatDifference } from './differenceFormat';
import { whatIfFailures } from './WhatIf';

const TAB_NAMES: Record<TabId, string> = {
  household: 'Household',
  savings: 'Savings',
  assets: 'Assets',
  spending: 'Spending',
  withdrawals: 'Withdrawals',
  estate: 'Estate',
  results: 'Results',
};

interface Column {
  entry: ScenarioEntry;
  open: boolean;
  result?: Result | undefined;
  stressTests?: StressTestOutcome[] | null | undefined;
  error?: EngineError | undefined;
  missing?: Missing[] | undefined;
  current: boolean;
}

type Cell = { text: string; action?: 'open' };

/** One column's rows; a state ("Working out…", "Incomplete" and so on) fills every row. */
function cells(c: Column): Record<'spending' | 'legacy' | 'stress' | 'tax', Cell> {
  const all = (cell: Cell) => ({ spending: cell, legacy: cell, stress: cell, tax: cell });
  if (c.missing && c.missing.length > 0) return all({ text: 'Incomplete', action: 'open' });
  if (c.error && c.current) return all({ text: 'Couldn’t work this out', action: 'open' });
  if (!c.result || !c.current) return all({ text: 'Working out…' });
  const g = c.result.goals;
  const goal = c.entry.inputs.estate.legacyGoalToday ?? 0;
  const legacy = g.legacy.afterTaxLegacyToday;
  const tests = c.stressTests?.filter((o) => o.id !== 'plan');
  const s = c.result.plan.summary;
  return {
    spending: {
      text: g.spending.met ? 'Every year' : `Short from ${g.spending.firstShortfallYear ?? '—'}`,
    },
    legacy: {
      text:
        goal > 0
          ? `${money(legacy)} (goal ${money(goal)}): ${legacy >= goal ? 'meets goal' : `${money(goal - legacy)} below goal`}`
          : money(legacy),
    },
    stress: {
      text:
        c.stressTests === undefined
          ? 'Working out…'
          : c.stressTests === null || !tests
            ? '—'
            : `${tests.filter((o) => whatIfFailures(o, goal).length === 0).length} of ${tests.length}`,
    },
    tax: { text: money(s.lifetimeTaxToday + s.payTaxToday) },
  };
}

const ROWS: { key: keyof ReturnType<typeof cells>; label: string }[] = [
  { key: 'spending', label: 'Spending covered' },
  { key: 'legacy', label: 'After-tax legacy' },
  { key: 'stress', label: 'Stress tests' },
  { key: 'tax', label: 'Lifetime tax, pay included' },
];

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

function CellText({ cell, id }: { cell: Cell; id: string }) {
  const openScenario = usePlan((s) => s.openScenario);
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
  const openId = usePlan((s) => s.openScenarioId);
  const scenarios = columns.map((c) => c.entry);
  const differences = useMemo(() => scenarioDifferences(scenarios, openId), [scenarios, openId]);
  if (columns.length < 2) return null;
  const goals = new Set(columns.map((c) => c.entry.inputs.estate.legacyGoalToday ?? 0));
  const byTab = new Map<TabId, typeof differences>();
  for (const d of differences) byTab.set(d.tab, [...(byTab.get(d.tab) ?? []), d]);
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
            const cs = cells(c);
            return (
              <div key={c.entry.id} className="compare-card">
                <p className="compare-name">{name(c)}</p>
                <dl>
                  {ROWS.map((r) => (
                    <div key={r.key}>
                      <dt>{r.label}</dt>
                      <dd>
                        <CellText cell={cs[r.key]} id={c.entry.id} />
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
                  <td key={c.entry.id}>
                    <CellText cell={cells(c)[r.key]} id={c.entry.id} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="note">
        All in today’s dollars.
        {goals.size > 1 &&
          ' The scenarios have different legacy goals; each is measured against its own.'}
      </p>
      <h3 className="compare-differs">What differs</h3>
      {differences.length === 0 ? (
        <p className="note">The scenarios’ inputs are the same.</p>
      ) : (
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
        })
      )}
    </section>
  );
}
