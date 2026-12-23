// @vitest-environment happy-dom
// The ⓘ note (UX10): one button that opens a note inline under its field or
// heading, by click or keyboard, and the glossary terms use it too.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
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

const spouse = () => within(screen.getByRole('region', { name: 'Spouse 1' }));

describe('the ⓘ note', () => {
  it('opens and closes by click, and says so with aria-expanded', () => {
    renderApp(completePlan());
    const button = spouse().getByRole('button', { name: 'About Life expectancy target' });
    const note = document.getElementById(button.getAttribute('aria-controls')!)!;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(note.hidden).toBe(true);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(note.hidden).toBe(false);
    fireEvent.click(button);
    expect(note.hidden).toBe(true);
  });

  it('is a real button, so the keyboard opens it', () => {
    renderApp(completePlan());
    const button = spouse().getByRole('button', { name: 'About Life expectancy target' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    // A button's Enter and Space are a click: the browser does it, not the app.
    button.focus();
    expect(document.activeElement).toBe(button);
  });

  it('holds the glossary meaning first, then the field’s own note', () => {
    renderApp(completePlan());
    const button = spouse().getByRole('button', { name: 'About Life expectancy target' });
    const note = document.getElementById(button.getAttribute('aria-controls')!)!;
    expect(note.textContent).toMatch(/^The age the plan assumes a spouse lives to/);
    expect(note.textContent).toMatch(/Go lower and you’re more likely to outlive the plan\./);
    // No hover-only tooltip on the label any more.
    expect(document.querySelector('label[title]')).toBeNull();
  });
});
