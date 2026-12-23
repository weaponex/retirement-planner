// @vitest-environment happy-dom
// Compare scenarios on Results, the scenario button and Manage scenarios
// (design: Saved scenarios, part 7; SC8, SC10, SC16).
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setAt } from '../../src/state/draft';
import type { PlanFile } from '../../src/state/scenarios';
import { completePlan } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';
import { bestIds } from '../../src/ui/results/CompareScenarios';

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
    schemaVersion: 4,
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
      'Retirement age',
      'Spending covered',
      'After-tax legacy',
      'Stress tests',
      'Lifetime tax, pay included',
      'Non-home spending, active years',
      'Home costs and rent, average',
    ]);
    expect(table.textContent).toMatch(/of 3/);
    // The ages come from the inputs; "What differs" starts folded (UX21).
    const ages = within(table).getByRole('row', { name: /^Retirement age/ });
    expect(ages.textContent).toMatch(/Alex .+ · Sam /);
    expect(ages.textContent).not.toContain('Best');
    const fold = screen.getByRole('button', { name: /What differs/, expanded: false });
    expect(fold.textContent).toContain('1 difference');
    expect(screen.queryByRole('table', { name: /^What differs/ })).toBeNull();
    fireEvent.click(fold);
    const differs = screen.getByRole('table', { name: 'What differs: Retirement income' });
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

/** The bar under the header, on every size (UX17). */
const scenarioBar = () => document.querySelector<HTMLElement>('button.scenario-bar')!;

describe('the scenario bar and Manage Scenarios (SC17, UX17)', () => {
  it('shows no scenario control, Settings or Export on the landing page', () => {
    renderApp();
    expect(screen.getByRole('button', { name: 'Sample' })).toBeTruthy();
    expect(document.querySelector('.scenario-bar')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Export' })).toBeNull();
  });

  it('asks to name the scenario when none has a name, and asks only for a name', () => {
    const { store } = renderApp(completePlan());
    expect(screen.queryByText('Scenario 1')).toBeNull();
    const button = screen.getByRole('button', { name: /Name this scenario/ });
    fireEvent.click(button);
    const dialog = screen.getByRole('dialog', { name: 'Create Scenario' });
    const input = within(dialog).getByLabelText('Scenario name');
    expect(document.activeElement).toBe(input);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }));
    expect(within(dialog).getByRole('alert').textContent).toBe('Enter a name.');
    fireEvent.change(input, { target: { value: '  Keep the cottage ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.getState().scenarios.map((s) => s.name)).toEqual(['Keep the cottage']);
    expect(screen.getByText('Keep the cottage')).toBeTruthy();
    expect(scenarioBar()).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Name this scenario/ })).toBeNull();
  });

  it('lists each scenario with Load, Rename, Clone and Delete, and closes', () => {
    const { store } = renderApp(twoScenarios());
    fireEvent.click(scenarioBar());
    const dialog = screen.getByRole('dialog', { name: 'Manage Scenarios' });
    expect(document.activeElement?.textContent).toBe('Manage Scenarios');
    for (const action of ['Rename', 'Clone', 'Delete']) {
      expect(
        within(dialog).getByRole('button', { name: `${action} Keep the cottage` }),
      ).toBeTruthy();
      expect(within(dialog).getByRole('button', { name: `${action} CPP at 65` })).toBeTruthy();
    }
    // The open scenario has no Load.
    expect(within(dialog).queryByRole('button', { name: 'Load Keep the cottage' })).toBeNull();

    // Clone leaves the open scenario open and starts renaming the copy.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Clone CPP at 65' }));
    expect(store.getState().openScenarioId).toBe('s1');
    const input = within(dialog).getByLabelText('Name for Scenario 2') as HTMLInputElement;
    expect(input.value).toBe('Scenario 2');
    fireEvent.change(input, { target: { value: 'cpp at 65' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByRole('alert').textContent).toMatch(/Another scenario/);
    fireEvent.change(input, { target: { value: 'CPP at 70' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const s3 = store.getState().scenarios.find((s) => s.name === 'CPP at 70')!;
    expect(s3.inputs.spouses[0]!.cppStartAge).toBe(65);
    // At 3 scenarios there is no Clone.
    expect(within(dialog).queryByRole('button', { name: /^Clone/ })).toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete CPP at 70' }));
    expect(screen.getByText(/Delete “CPP at 70”\? Its inputs are removed\./)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(store.getState().scenarios).toHaveLength(2);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Load CPP at 65' }));
    expect(store.getState().openScenarioId).toBe('s2');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('CPP at 65')).toBeTruthy();

    fireEvent.click(scenarioBar());
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('deleting the last scenario keeps the inputs and asks for a name again', () => {
    const { store } = renderApp(completePlan());
    fireEvent.click(screen.getByRole('button', { name: /Name this scenario/ }));
    fireEvent.change(screen.getByLabelText('Scenario name'), { target: { value: 'Base' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    const inputs = store.getState().inputs;
    fireEvent.click(scenarioBar());
    fireEvent.click(screen.getByRole('button', { name: 'Delete Base' }));
    expect(screen.getByText(/The plan keeps its inputs, with no scenario\./)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.getState().scenarios.map((s) => s.name)).toEqual(['']);
    expect(store.getState().inputs).toBe(inputs);
    expect(screen.getByRole('button', { name: /Name this scenario/ })).toBeTruthy();
  });

  it('treats a lone scenario named "Scenario 1" from before SC17 as no scenario', () => {
    const { store } = renderApp({
      schemaVersion: 4,
      scenarios: [{ id: 's1', name: 'Scenario 1', inputs: completePlan() }],
      openScenarioId: 's1',
      meta: {},
    });
    expect(store.getState().scenarios[0]!.name).toBe('');
    expect(screen.getByRole('button', { name: /Name this scenario/ })).toBeTruthy();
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

describe('the best scenario in each row (SC18)', () => {
  const cell = (score?: number) => (score === undefined ? { text: '' } : { text: '', score });
  const row = (id: string, s: (number | undefined)[]) => ({
    id,
    cells: {
      retire: cell(),
      spending: cell(s[0]),
      legacy: cell(s[1]),
      stress: cell(s[2]),
      tax: cell(s[3]),
      nonHome: cell(s[4]),
      home: cell(s[4]),
    },
  });

  it('marks the highest score, ties included, and nothing when all are equal', () => {
    const best = bestIds([row('s1', [Infinity, 500, 3, -900]), row('s2', [2040, 700, 3, -800])]);
    expect([...best.spending]).toEqual(['s1']);
    expect([...best.legacy]).toEqual(['s2']);
    expect([...best.stress]).toEqual([]);
    expect([...best.tax]).toEqual(['s2']);
    const tie = bestIds([row('a', [1, 9, 2, 0]), row('b', [1, 9, 3, 0]), row('c', [0, 9, 3, 0])]);
    expect([...tie.spending]).toEqual(['a', 'b']);
    expect([...tie.stress]).toEqual(['b', 'c']);
  });

  it('marks nothing in a row while any scenario has no score yet', () => {
    const best = bestIds([
      row('s1', [Infinity, 500, undefined, -1]),
      row('s2', [2040, 700, 2, -2]),
    ]);
    expect(best.stress.size).toBe(0);
    expect([...best.legacy]).toEqual(['s2']);
  });

  it('tags the best cells in the table', () => {
    renderApp(twoScenarios(), { stressTests: true });
    nav('Results');
    const table = screen.getByRole('table', { name: 'Each scenario’s outcome, today’s dollars' });
    const tagged = within(table).queryAllByText('Best');
    expect(tagged.length).toBeGreaterThan(0);
    tagged.forEach((t) => expect(t.closest('td')!.className).toContain('best'));
    expect(table.querySelectorAll('td.best').length).toBe(tagged.length);
  });
});
