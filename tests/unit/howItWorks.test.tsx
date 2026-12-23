// @vitest-environment happy-dom
// The "How this works" page (HW1 to HW11): every entry is complete, names real
// decisions and a real test, and types no figure; the page opens over the app
// and closes back to the same place.
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAt } from '../../src/state/draft';
import { DIRECTIONS, ENTRIES, entryText, HOW } from '../../src/ui/content/howItWorks';
import { defaultsByKey } from '../../src/ui/config';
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

const design = readFileSync('docs/designs/retirement-planner.md', 'utf8');
const texts = ENTRIES.flatMap((e) =>
  [false, true].flatMap((single) => Object.values(entryText(e, single))),
);
const page = () => within(screen.getByRole('dialog', { name: 'How this works' }));
const open = () =>
  fireEvent.click(
    within(screen.getByRole('contentinfo')).getByRole('button', { name: 'How this works' }),
  );

describe('the entries', () => {
  it('are 14, each with its own id and every text', () => {
    expect(ENTRIES.length).toBe(14);
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(14);
    for (const t of texts) expect(t.trim()).not.toBe('');
  });

  it.each(ENTRIES.map((e) => [e.id, e] as const))(
    '%s names decisions in the design and a test that exists (HW9)',
    (_, e) => {
      expect(e.decisions.length).toBeGreaterThan(0);
      for (const id of e.decisions) {
        expect(design, id).toMatch(new RegExp(`^\\| \\**${id}\\** `, 'm'));
      }
      expect(readFileSync(e.proof.file, 'utf8')).toContain(e.proof.name);
    },
  );

  it('type no dollar amount or percentage, and give no advice', () => {
    for (const t of [...texts, ...JSON.stringify(HOW).split('","')]) {
      expect(t).not.toMatch(/\$|%|you should/i);
    }
  });

  it('read rule values that exist', () => {
    for (const t of texts) {
      for (const [, key] of t.matchAll(/\{([\w.]+)\}/g)) expect(defaultsByKey()[key!]).toBeTruthy();
    }
  });

  it('say what would push an "either" each way (HW3)', () => {
    for (const e of ENTRIES.filter((x) => x.direction === 'either')) {
      for (const single of [false, true]) {
        const { life } = entryText(e, single);
        expect(life, e.id).toMatch(/\bmore\b/i);
        expect(life, e.id).toMatch(/\bless\b/i);
      }
    }
  });
});

describe('the page', () => {
  it('shows every entry with its direction, and no unfilled value', () => {
    renderApp(completePlan());
    open();
    for (const e of ENTRIES) {
      const card = within(page().getByRole('article', { name: e.title }));
      expect(card.getByText(DIRECTIONS[e.direction])).toBeTruthy();
    }
    expect(document.querySelector('.how')!.textContent).not.toMatch(/[{}]|not set/);
  });

  it('shows a rule value the plan has changed', () => {
    const d = setAt(completePlan(), 'ruleOverrides', {
      'planning.survivor_spending': { value: 0.65, taxYear: 2026 },
    });
    renderApp(d);
    open();
    expect(page().getByText(/roughly 65% of what a couple spends/)).toBeTruthy();
  });

  it('has its own words for one person', () => {
    const d = completePlan();
    renderApp({
      ...d,
      spouses: [d.spouses[0]!],
      accounts: d.accounts.filter((a) => a.owner === 0),
    });
    open();
    const text = document.querySelector('.how')!.textContent!;
    expect(text).toContain('You die at the age you set');
    expect(text).not.toMatch(/both work|one of you|each of you|the last of you|first death/i);
  });

  it('covers the app, takes focus, and gives it back on Close', () => {
    renderApp(completePlan());
    const link = within(screen.getByRole('contentinfo')).getByRole('button', {
      name: 'How this works',
    });
    link.focus();
    fireEvent.click(link);
    expect(document.querySelector('.app')!.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(page().getByRole('heading', { name: HOW.title }));
    fireEvent.click(page().getByRole('button', { name: 'Close' }));
    expect(document.querySelector('.app')!.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(link);
  });

  it('closes with Escape and with Back', () => {
    renderApp(completePlan());
    open();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    open();
    act(() => void vi.advanceTimersByTime(10));
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens from Results, and keeps the chosen chart and an unapplied slider move', () => {
    const { store } = renderApp(completePlan());
    act(() => store.getState().setView('results'));
    act(() => void vi.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole('tab', { name: 'Tax by spouse' }));
    const slider = screen.getAllByRole('slider')[0] as HTMLInputElement;
    const moved = String(Number(slider.value) + Number(slider.step || 1));
    fireEvent.change(slider, { target: { value: moved } });
    fireEvent.click(
      within(document.querySelector<HTMLElement>('.assumptions')!).getByRole('button', {
        name: 'How this works',
      }),
    );
    fireEvent.click(page().getByRole('button', { name: 'Close' }));
    expect((screen.getAllByRole('slider')[0] as HTMLInputElement).value).toBe(moved);
    expect(screen.getByRole('tab', { name: 'Tax by spouse' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });
});
