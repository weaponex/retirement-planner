// @vitest-environment happy-dom
// The landing page (UX4): its sections and images, New's two steps, the flag
// that starting sets, and "How this works" in the footer and the "not" box.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyPlan } from '../../src/state/defaults';
import { setAt } from '../../src/state/draft';
import { bundledConfig } from '../../src/ui/config';
import { TODAY } from './helpers/draftPlan';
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

const seen = () => localStorage.getItem('rp.disclaimer.seen');

describe('the landing page', () => {
  it('shows what it is, the sample charts, what it covers and what it is not', () => {
    renderApp(undefined, { firstRun: true });
    expect(
      screen.getByRole('heading', { name: 'Sketch your retirement, year by year.' }),
    ).toBeTruthy();
    expect(screen.getByText(/this is a learning tool, not advice/)).toBeTruthy();
    const images = screen.getAllByRole('img');
    expect(images.length).toBe(3);
    for (const img of images) expect(img.getAttribute('alt')).toMatch(/^Sample plan:/);
    expect(document.querySelectorAll('picture source[media]').length).toBe(3);
    const covers = within(screen.getByRole('region', { name: 'What it covers' }));
    expect(covers.getAllByRole('listitem').length).toBe(8);
    expect(screen.getByText(/Ontario only; it assumes the same return every year/)).toBeTruthy();
    // No tabs, no plan menu, no first-run dialog.
    expect(screen.queryByRole('navigation', { name: 'Plan' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Plan menu' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(seen()).toBeNull();
  });

  it('makes a couple with their names, and sets the flag', () => {
    const { store } = renderApp(undefined, { firstRun: true });
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    expect(seen()).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: /^The two of us/ }));
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: ' Robin ' } });
    fireEvent.change(screen.getByLabelText('Second name'), { target: { value: 'Kai' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(store.getState().inputs.spouses.map((x) => x.name)).toEqual(['Robin', 'Kai']);
    expect(store.getState().view).toBe('household');
    expect(screen.getByRole('navigation', { name: 'Plan' })).toBeTruthy();
    expect(screen.getByText('Robin and Kai')).toBeTruthy();
  });

  it('makes a plan for one person, and Back goes back a step', () => {
    const { store } = renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Start a new plan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: /Sketch your retirement/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    fireEvent.click(screen.getByRole('button', { name: /^Just me/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: /^Just me/ }));
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Pat' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(store.getState().inputs.spouses.map((x) => x.name)).toEqual(['Pat']);
    expect(screen.getByRole('region', { name: 'You' })).toBeTruthy();
  });

  it('opens on the tabs, not the landing page, for a saved plan with only names', () => {
    const named = setAt(emptyPlan(bundledConfig(), TODAY), 'spouses.0.name', 'Robin');
    renderApp(named);
    expect(screen.queryByRole('heading', { name: /Sketch your retirement/ })).toBeNull();
    expect(screen.getByRole('navigation', { name: 'Plan' })).toBeTruthy();
  });

  it('sets the flag when the sample loads', () => {
    const { store } = renderApp(undefined, { firstRun: true });
    fireEvent.click(screen.getByRole('button', { name: 'Sample' }));
    expect(seen()).toBe('1');
    expect(store.getState().inputs.spouses.map((x) => x.name)).toEqual(['Alex', 'Sam']);
  });

  it('opens "How this works" from the footer and the "What it’s not" box, and closes it', () => {
    renderApp(undefined, { firstRun: true });
    const box = within(screen.getByRole('note', { name: /What it’s not/ }));
    const footer = within(screen.getByRole('contentinfo'));
    for (const place of [footer, box]) {
      fireEvent.click(place.getByRole('button', { name: 'How this works' }));
      const page = within(screen.getByRole('dialog', { name: 'How this works' }));
      expect(page.getByText(/isn’t financial, tax or legal advice/)).toBeTruthy();
      fireEvent.click(page.getByRole('button', { name: 'Close' }));
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  });
});
