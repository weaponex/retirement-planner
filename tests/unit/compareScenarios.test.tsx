// @vitest-environment happy-dom
// Compare scenarios on Results, the scenario button and Manage scenarios
// (design: Saved scenarios, part 7; SC8, SC10, SC16).
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setAt } from '../../src/state/draft';
import type { PlanFile } from '../../src/state/scenarios';
import { completePlan } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

afterEach(cleanup);

const nav = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Plan' })).getByRole('button', {
      name: new RegExp(`^${name}`),
    }),
  );

function twoScenarios(goalB = 100_000): PlanFile {
  const a = setAt(completePlan(), 'estate.legacyGoalToday', 100_000);
  return {
    schemaVersion: 2,
    scenarios: [
      { id: 's1', name: 'Keep the cottage', inputs: a },
      {
        id: 's2',
        name: 'CPP at 65',
        inputs: setAt(setAt(a, 'spouses.0.cppStartAge', 65), 'estate.legacyGoalToday', goalB),
      },
    ],
    openScenarioId: 's1',
    meta: {},
  };
}

describe('Compare scenarios', () => {
  it('shows nothing with one scenario', () => {
    renderApp(completePlan());
    nav('Results');
    expect(screen.queryByRole('region', { name: 'Compare scenarios' })).toBeNull();
  });

  it('shows a column per scenario, the open one first, and what differs', () => {
    renderApp(twoScenarios(), { stressTests: true });
    nav('Results');
    const table = screen.getByRole('table', { name: 'Each scenario’s outcome, today’s dollars' });
    const heads = within(table)
      .getAllByRole('columnheader')
      .map((h) => h.textContent);
    expect(heads).toEqual(['', 'Keep the cottage (open)', 'CPP at 65']);
    const rows = within(table)
      .getAllByRole('row')
      .map((r) => r.querySelector('th')!.textContent);
    expect(rows.slice(1)).toEqual([
      'Spending covered',
      'After-tax legacy',
      'Stress tests',
      'Lifetime tax, pay included',
    ]);
    expect(table.textContent).toMatch(/of 3/);
    const differs = screen.getByRole('table', { name: 'What differs: Withdrawals' });
    expect(differs.textContent).toContain('CPP start age, Alex');
    expect(table.textContent).not.toContain('Incomplete');
    // Each column's own legacy goal; no note while the goals are equal (SC16).
    expect(screen.queryByText(/different legacy goals/)).toBeNull();
  });

  it('notes when the legacy goals differ (SC16)', () => {
    renderApp(twoScenarios(300_000), { stressTests: true });
    nav('Results');
    expect(screen.getByText(/different legacy goals/)).toBeTruthy();
    const table = screen.getByRole('table', { name: 'Each scenario’s outcome, today’s dollars' });
    expect(table.textContent).toContain('goal $300,000');
  });

  it('shows "Incomplete" for a scenario with inputs missing, and still shows while the open one is incomplete', () => {
    const file = twoScenarios();
    file.scenarios[1]!.inputs = setAt(file.scenarios[1]!.inputs, 'spouses.0.birthYear', null);
    file.scenarios[1]!.inputs = setAt(file.scenarios[1]!.inputs, 'spouses.0.birthYear', null);
    renderApp(file, { stressTests: true });
    nav('Results');
    // Birth year is shared, so both are incomplete; the comparison still shows.
    expect(screen.getByRole('region', { name: 'Compare scenarios' }).textContent).toContain(
      'Incomplete',
    );
  });
});

describe('the scenario button and Manage scenarios', () => {
  it('names the open scenario in the header and opens the dialog, returning focus on close', () => {
    renderApp(completePlan());
    const button = screen.getByRole('button', { name: /Scenario: Scenario 1/ });
    fireEvent.click(button);
    const dialog = screen.getByRole('dialog', { name: 'Scenarios' });
    expect(document.activeElement?.textContent).toBe('Scenarios');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('makes a copy, renames it at once, and asks before deleting', () => {
    const { store } = renderApp(completePlan());
    fireEvent.click(screen.getByRole('button', { name: /Scenario: Scenario 1/ }));
    fireEvent.click(screen.getByRole('button', { name: 'New scenario (a copy of Scenario 1)' }));
    const input = screen.getByLabelText('Name for Scenario 2') as HTMLInputElement;
    expect(input.value).toBe('Scenario 2');
    fireEvent.change(input, { target: { value: 'Scenario 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Another scenario/);
    fireEvent.change(input, { target: { value: 'Sell the cottage' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(store.getState().scenarios.map((s) => s.name)).toEqual([
      'Scenario 1',
      'Sell the cottage',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Delete Sell the cottage' }));
    expect(screen.getByText("Delete “Sell the cottage”? This can't be undone.")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(store.getState().scenarios).toHaveLength(1);
  });

  it('says every scenario is replaced in the confirmations', () => {
    const { store } = renderApp(twoScenarios());
    act(() => store.getState().setView('household'));
    fireEvent.click(screen.getAllByRole('button', { name: /Start a new plan/ })[0]!);
    expect(screen.getByText(/This replaces all 2 scenarios in this plan\./)).toBeTruthy();
  });

  it('shows "Same in every scenario" on shared fields and Settings with 2 or more', () => {
    const { store } = renderApp(twoScenarios());
    expect(screen.getAllByText('Same in every scenario').length).toBeGreaterThan(3);
    act(() => store.getState().setView('settings'));
    expect(screen.getByText('Settings apply to every scenario.')).toBeTruthy();
  });

  it('drops unapplied slider moves when switching scenarios (SC10)', () => {
    const { store } = renderApp(twoScenarios());
    nav('Results');
    const slider = screen.getAllByRole('slider')[0]!;
    const before = slider.getAttribute('aria-valuenow') ?? (slider as HTMLInputElement).value;
    fireEvent.change(slider, { target: { value: String(Number(before) + 2) } });
    act(() => store.getState().openScenario('s2'));
    act(() => store.getState().openScenario('s1'));
    const after = screen.getAllByRole('slider')[0]!;
    expect((after as HTMLInputElement).value).toBe(before);
  });
});

describe('save notices (Stage SC)', () => {
  it('shows the recovery notice and the save problem', () => {
    const { store } = renderApp(completePlan());
    act(() => store.setState({ recovered: { leftOut: ['Sell'], backupKey: 'rp.plan.v2.backup' } }));
    expect(
      screen.getByText(/couldn’t be fully read\. A copy was kept\. Left out: Sell\./),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Export the copy' })).toBeTruthy();
    act(() =>
      store.setState({
        recovered: { leftOut: [], message: 'its text is damaged', notCopied: true },
      }),
    );
    expect(
      screen.getByText(
        /couldn’t be read \(its text is damaged\)\. A copy was kept, and a new plan was started\./,
      ),
    ).toBeTruthy();
    expect(screen.getByText(/An older copy is already kept/)).toBeTruthy();
    act(() => store.getState().setSaveProblem({ kind: 'invalid', message: 'names clash' }));
    expect(
      screen.getByText('This plan couldn’t be saved: names clash. Your last save is kept.'),
    ).toBeTruthy();
  });
});
