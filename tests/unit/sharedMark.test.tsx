// @vitest-environment happy-dom
// The shared mark (UX8): with 2 or more scenarios a shared field's input is
// described as "Same in every scenario", and the header shows the key.
import { act, cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { completePlan } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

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

const description = (el: HTMLElement) =>
  (el.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)
    .join(' ');

describe('the shared mark', () => {
  it('is absent with one scenario', () => {
    renderApp(completePlan());
    const name = within(screen.getByRole('region', { name: 'Spouse 1' })).getByLabelText('Name');
    expect(description(name)).toBe('');
    expect(document.querySelector('.field.shared')).toBeNull();
    expect(screen.queryByText('Same in every scenario')).toBeNull();
  });

  it('describes a shared input and shows the key with two scenarios', () => {
    const { store } = renderApp(completePlan());
    act(() => {
      store.getState().newScenario();
    });
    const s = within(screen.getByRole('region', { name: 'Spouse 1' }));
    expect(description(s.getByLabelText('Name'))).toBe('Same in every scenario');
    expect(description(s.getByLabelText('Birth year'))).toBe('Same in every scenario');
    // A field per scenario has no mark.
    const pay = s.getByLabelText('Gross yearly pay while working');
    expect(description(pay)).toBe('');
    expect(document.querySelectorAll('.field.shared svg.link-icon').length).toBeGreaterThan(0);
    expect(document.querySelector('.shared-key')!.textContent).toContain(
      'Purple boxes are the same in every scenario',
    );
  });
});
