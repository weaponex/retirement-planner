// @vitest-environment happy-dom
// SC15: on Safari, a reminder to export when the plan changed since an export
// more than 7 days old (or never exported).
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { PlanStoreContext } from '../../src/state/react';
import { singleScenario } from '../../src/state/scenarios';
import { createPlanStore } from '../../src/state/store';
import { isSafari, SafariReminder } from '../../src/ui/App';
import { completePlan, TODAY } from './helpers/draftPlan';

afterEach(cleanup);

const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const TEXT = /Safari may delete this plan if the site isn’t visited for 7 days\./;
const daysAgo = (n: number) => new Date(TODAY.getTime() - n * 86_400_000).toISOString();

function show(meta: { savedAt?: string; lastExportedAt?: string }, userAgent = SAFARI) {
  const store = createPlanStore({
    cfg: loadConfig(),
    now: () => TODAY,
    initial: { ...singleScenario(completePlan()), meta },
    connect: () => ({ run() {}, dispose() {} }),
  });
  render(
    <PlanStoreContext.Provider value={store}>
      <SafariReminder userAgent={userAgent} now={() => TODAY} />
    </PlanStoreContext.Provider>,
  );
  return store;
}

describe('the Safari reminder (SC15)', () => {
  it('knows Safari from Chrome and Chrome on iOS', () => {
    expect(isSafari(SAFARI)).toBe(true);
    expect(isSafari(CHROME)).toBe(false);
    expect(isSafari(SAFARI.replace('Version/17.0', 'CriOS/120.0'))).toBe(false);
  });

  it('shows on Safari for a plan never exported, and not elsewhere', () => {
    show({});
    expect(screen.getByText(TEXT)).toBeTruthy();
    cleanup();
    show({}, CHROME);
    expect(screen.queryByText(TEXT)).toBeNull();
  });

  it('waits until an export is more than 7 days old, and only for a changed plan', () => {
    show({ savedAt: daysAgo(1), lastExportedAt: daysAgo(6) });
    expect(screen.queryByText(TEXT)).toBeNull();
    cleanup();
    show({ savedAt: daysAgo(1), lastExportedAt: daysAgo(8) });
    expect(screen.getByText(TEXT)).toBeTruthy();
    cleanup();
    // Unchanged since an old export: nothing to keep.
    show({ savedAt: daysAgo(8), lastExportedAt: daysAgo(8) });
    expect(screen.queryByText(TEXT)).toBeNull();
  });

  it('goes when the user exports', () => {
    const store = show({});
    expect(screen.getByText(TEXT)).toBeTruthy();
    act(() => store.getState().markExported(TODAY));
    expect(screen.queryByText(TEXT)).toBeNull();
  });
});
