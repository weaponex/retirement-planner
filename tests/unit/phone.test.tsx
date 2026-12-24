// @vitest-environment happy-dom
// The phone layout (stage PH, decisions PH1 to PH9): with the phone media
// query matching, the screens switch to their phone parts.
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { samplePlan } from '../../src/state/samplePlan';
import { RUN_DELAY_MS } from '../../src/state/store';
import { moneyCompact } from '../../src/ui/results/ResultsBar';
import { ONE_PERSON_QUERY, PHONE_QUERY } from '../../src/ui/phone';
import { completePlan, TODAY } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

/** Makes the phone media query match, as on a screen under 760 pixels wide. */
function asPhone(matches = true) {
  window.matchMedia = ((query: string) => ({
    matches: query === PHONE_QUERY || query === ONE_PERSON_QUERY ? matches : false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
}

const original = window.matchMedia;
beforeEach(() => {
  vi.useFakeTimers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  asPhone();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
  window.matchMedia = original;
});

const sample = () => samplePlan(loadConfig(), TODAY);
const nav = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Plan' })).getByRole('button', {
      name: new RegExp(`^${name}`),
    }),
  );
const settle = () => act(() => vi.advanceTimersByTime(RUN_DELAY_MS));

describe('the header menu (PH1)', () => {
  it('opens and closes, and a choice in it closes it', () => {
    const { store } = renderApp(completePlan());
    const toggle = screen.getByRole('button', { name: 'Plan menu' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(store.getState().view).toBe('settings');
    expect(screen.getByRole('button', { name: 'Back to plan' }).textContent).toContain('‹ Plan');
  });

  it('closes on a tap outside it', () => {
    renderApp(completePlan());
    const toggle = screen.getByRole('button', { name: 'Plan menu' });
    fireEvent.click(toggle);
    fireEvent.pointerDown(document.body);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('the results bar (PH3)', () => {
  it('shows the result on input tabs and opens Results', () => {
    const { store } = renderApp(completePlan());
    settle();
    const g = store.getState().result!.goals;
    expect(g.spending.met).toBe(true);
    const bar = screen.getByRole('button', { name: /Open Results$/ });
    expect(bar.textContent).toMatch(/goals? met/);
    expect(bar.textContent).toContain(`legacy ${moneyCompact(g.legacy.afterTaxLegacyToday)}`);
    // Withdrawals has it too (RA7); Results doesn't.
    nav('Retirement income');
    expect(screen.getByRole('button', { name: /Open Results$/ })).toBeTruthy();
    // The disclaimer is no longer in the footer (RA7).
    expect(document.querySelector('.app-footer')!.textContent).not.toContain('legal advice');
    nav('Estate');
    fireEvent.click(screen.getByRole('button', { name: /Open Results$/ }));
    expect(store.getState().view).toBe('results');
    expect(screen.queryByRole('button', { name: /Open Results$/ })).toBeNull();
  });

  it('greys while a run is pending and keeps the last result', () => {
    const { store } = renderApp(completePlan());
    settle();
    act(() => store.getState().setInput('estate.legacyGoalToday', 1));
    const bar = screen.getByRole('button', { name: /Open Results$/ });
    expect(bar.className).toContain('updating');
    expect(bar.textContent).toMatch(/^Updating… · was: /);
  });

  it('formats a legacy compactly', () => {
    expect(moneyCompact(2_327_869)).toBe('$2.33M');
    expect(moneyCompact(850_000)).toBe('$850k');
    expect(moneyCompact(-1_500_000)).toBe('−$1.50M');
  });
});

describe('lists and full-screen editors (PH4, PH5)', () => {
  it('lists accounts by owner, takes a balance in the row and edits one full screen', () => {
    const { store } = renderApp(sample());
    nav('Savings');
    fireEvent.click(screen.getByRole('button', { name: /^Accounts/ }));
    expect(screen.queryByRole('table')).toBeNull();
    const balance = screen.getByLabelText("Alex's RRSP balance") as HTMLInputElement;
    fireEvent.focus(balance);
    fireEvent.change(balance, { target: { value: '400000' } });
    expect(store.getState().inputs.accounts.find((a) => a.id === 'rrsp-0-1')!.balanceToday).toBe(
      400_000,
    );
    fireEvent.click(screen.getByRole('button', { name: "Edit Alex's TFSA" }));
    const editor = screen.getByRole('dialog', { name: "Alex's TFSA" });
    fireEvent.change(within(editor).getByLabelText('Yearly saving, until retiring'), {
      target: { value: '5000' },
    });
    expect(
      store.getState().inputs.accounts.find((a) => a.id === 'tfsa-0-1')!.annualContributionToday,
    ).toBe(5000);
    fireEvent.click(within(editor).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: "Edit Alex's TFSA" }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove this account' }));
    expect(store.getState().inputs.accounts.some((a) => a.id === 'tfsa-0-1')).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('edits an asset full screen and closes on Escape', () => {
    const { store } = renderApp(sample());
    nav('Assets');
    const home = store.getState().inputs.ownedAssets[0]!;
    fireEvent.click(screen.getByRole('button', { name: `Edit ${home.name}` }));
    const editor = screen.getByRole('dialog', { name: home.name });
    expect(within(editor).getByText('The home')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: `Edit ${home.name}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove this asset' }));
    expect(store.getState().inputs.ownedAssets).toHaveLength(0);
  });

  it('lists spending groups and opens one full screen', () => {
    renderApp(sample());
    nav('Spending');
    fireEvent.click(screen.getByRole('button', { name: /^Edit Food and drink/ }));
    const editor = screen.getByRole('dialog', { name: 'Food and drink' });
    expect(within(editor).getByRole('button', { name: '‹ Spending' })).toBeTruthy();
    fireEvent.click(within(editor).getByRole('button', { name: '‹ Spending' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes an editor on the phone’s back gesture', () => {
    renderApp(sample());
    nav('Spending');
    const push = vi.spyOn(history, 'pushState');
    fireEvent.click(screen.getByRole('button', { name: /^Edit Travel/ }));
    act(() => vi.advanceTimersByTime(1));
    expect(push).toHaveBeenCalledWith({ rpEditor: true }, '');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    push.mockRestore();
  });
});

describe('folds and strategies (PH6, PH7)', () => {
  it('shows one spouse at a time, with a switch at the top (IF5)', () => {
    renderApp(sample());
    const name = () => (screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value;
    expect(name()).toBe('Alex');
    expect(screen.queryByRole('region', { name: 'Spouse 2' })).toBeNull();
    expect(screen.getAllByRole('button', { name: /^About CPP at/ }).length).toBeGreaterThan(0);
    const who = within(screen.getByRole('group', { name: 'Whose details' }));
    fireEvent.click(who.getByLabelText('Sam'));
    expect(name()).toBe('Sam');
    expect(screen.queryByRole('region', { name: 'Spouse 1' })).toBeNull();
  });

  it('has no chart key beside the table (UX19), and Learn more names what the card leaves off', () => {
    renderApp(sample());
    settle();
    nav('Retirement income');
    expect(screen.queryByText('Show key')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Learn more about Registered last' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/^To TFSA \$[\d,]+ · Clawback years \d+$/)).toBeTruthy();
  });

  it('leaves the desktop layout as it was', () => {
    asPhone(false);
    renderApp(sample());
    expect(screen.queryByRole('region', { name: 'Spouse 2' })!.textContent).toMatch(/Name/);
    nav('Savings');
    fireEvent.click(screen.getByRole('button', { name: /^Accounts/ }));
    fireEvent.click(screen.getByRole('button', { name: "Edit Alex's RRSP" }));
    expect(document.querySelector('.full-editor')).toBeNull();
  });

  it('shows who the plan is for and the whole scenario name, and lists the scenarios (PH10)', () => {
    const { store } = renderApp(sample());
    const header = document.querySelector('.app-header')!;
    expect(header.textContent).toContain('Alex and Sam');
    expect(header.textContent).not.toContain('Retirement planner');
    fireEvent.click(screen.getByRole('button', { name: /Name this scenario/ }));
    const long = 'Downsize, retire at 60 and buy a cottage';
    fireEvent.change(screen.getByLabelText('Scenario name'), { target: { value: long } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    settle();

    fireEvent.click(screen.getByRole('button', { name: `Scenario ${long} Manage` }));
    const list = screen.getByRole('dialog', { name: 'Scenarios' });
    expect(list.textContent).toContain('For Alex and Sam.');
    expect(within(list).getByRole('button', { name: /Open now · Legacy \$/ })).toBeTruthy();
    // Rename, Clone and Delete wait behind ⋯.
    expect(within(list).queryByRole('button', { name: `Rename ${long}` })).toBeNull();
    fireEvent.click(within(list).getByRole('button', { name: `More for ${long}` }));
    expect(within(list).getByRole('button', { name: `Delete ${long}` })).toBeTruthy();

    fireEvent.click(within(list).getByRole('button', { name: /Copy the open one/ }));
    fireEvent.change(within(list).getByLabelText('Name for Scenario 2'), {
      target: { value: 'Stay put' },
    });
    fireEvent.click(within(list).getByRole('button', { name: 'Save' }));
    fireEvent.click(within(list).getByRole('button', { name: /^Stay put/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      store.getState().scenarios.find((s) => s.id === store.getState().openScenarioId)!.name,
    ).toBe('Stay put');
    expect(screen.getByRole('button', { name: 'Scenario Stay put Switch' })).toBeTruthy();
    // The shared fields' key moves from the header to the page.
    expect(document.querySelector('main > .shared-key')!.textContent).toContain(
      'Purple boxes are the same in every scenario',
    );
    expect(document.querySelector('.app-header .shared-key')).toBeNull();
  });
});
