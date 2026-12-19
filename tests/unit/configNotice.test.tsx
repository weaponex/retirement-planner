// @vitest-environment happy-dom
// The rules-changed notice (UX7): counts the rule values changed, but not the
// stress-test sizes, links to Settings' changed values, and stays off Settings.
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changedRuleCount } from '../../src/ui/results/ConfigNotice';
import { completePlan } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';
import { bundledConfig } from '../../src/ui/config';
import type { PlanDraft } from '../../src/state/draft';

beforeEach(() => {
  vi.useFakeTimers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

/** A plan with each key set to its own bundled value, as an override. */
function withOverrides(keys: string[]): PlanDraft {
  const plan = completePlan();
  const cfg = bundledConfig();
  plan.ruleOverrides = Object.fromEntries(
    keys.map((k) => [k, { value: cfg.entries.get(k)!.value }]),
  ) as PlanDraft['ruleOverrides'];
  return plan;
}

const stressKey = () =>
  [...bundledConfig().entries.keys()].find((k) => k.startsWith('planning.stress.'))!;
const ruleKeys = () =>
  [...bundledConfig().entries.keys()].filter((k) => k.startsWith('federal.oas.')).slice(0, 2);

describe('the rules-changed notice', () => {
  it('leaves the stress-test sizes out of the count', () => {
    expect(changedRuleCount([stressKey(), ...ruleKeys()])).toBe(2);
    expect(changedRuleCount([stressKey()])).toBe(0);
  });

  it('is hidden with no changes, and with only a stress-test size changed', () => {
    renderApp(withOverrides([stressKey()]));
    expect(screen.queryByText(/You changed/)).toBeNull();
  });

  it('uses the singular for one, and opens Settings on the changed values', () => {
    const { store } = renderApp(withOverrides([ruleKeys()[0]!]));
    expect(screen.getByText(/You changed 1 rule value ·/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Review in Settings' }));
    expect(store.getState().view).toBe('settings');
    expect(screen.queryByText(/You changed 1 rule value ·/)).toBeNull();
    expect(screen.getByRole('button', { name: /^Changed/ }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('uses the plural for more than one', () => {
    renderApp(withOverrides(ruleKeys()));
    expect(screen.getByText(/You changed 2 rule values ·/)).toBeTruthy();
  });
});
