// @vitest-environment happy-dom
// Light, dark or automatic (UX26): the choice in the plan menu, what it saves,
// following the device, and the script that sets the look before the first draw.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { chooseTheme, startTheme, THEME_KEY } from '../../src/ui/theme';
import { completePlan } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

const original = window.matchMedia;
let deviceDark = false;
let changed: Set<() => void>;
let stop: (() => void) | undefined;
const look = () => document.documentElement.dataset.theme;

beforeEach(() => {
  deviceDark = false;
  changed = new Set();
  window.matchMedia = ((query: string) => ({
    get matches() {
      return query === '(prefers-color-scheme: dark)' && deviceDark;
    },
    media: query,
    addEventListener: (_: string, f: () => void) => changed.add(f),
    removeEventListener: (_: string, f: () => void) => changed.delete(f),
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  cleanup();
  stop?.();
  stop = undefined;
  localStorage.clear();
  window.matchMedia = original;
});

const start = () => {
  stop = startTheme();
};
const setDevice = (dark: boolean) =>
  act(() => {
    deviceDark = dark;
    changed.forEach((f) => f());
  });

describe('light, dark or automatic', () => {
  it('follows the device until the person chooses', () => {
    start();
    expect(look()).toBe('light');
    setDevice(true);
    expect(look()).toBe('dark');
    act(() => chooseTheme('light'));
    expect(look()).toBe('light');
    setDevice(false);
    setDevice(true);
    expect(look()).toBe('light');
    act(() => chooseTheme('auto'));
    expect(look()).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
  });

  it('is chosen in the plan menu and kept for the next visit', () => {
    start();
    renderApp(completePlan());
    fireEvent.click(screen.getByRole('button', { name: 'Plan menu' }));
    const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name });
    expect(radio('Automatic').checked).toBe(true);
    fireEvent.click(radio('Dark'));
    expect(radio('Dark').checked).toBe(true);
    expect(look()).toBe('dark');
    // Picking a look leaves the menu open, to see it and change it back.
    expect(screen.getByRole('button', { name: 'Plan menu' }).getAttribute('aria-expanded')).toBe(
      'true',
    );
    stop?.();
    start();
    expect(look()).toBe('dark');
  });

  it('follows a choice made in another tab', () => {
    start();
    localStorage.setItem(THEME_KEY, 'dark');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY }));
    });
    expect(look()).toBe('dark');
  });

  it('sets the same look before the app loads', () => {
    const script = readFileSync(join(__dirname, '../../public/theme.js'), 'utf8');
    for (const saved of [null, 'light', 'dark', 'nonsense']) {
      for (const dark of [false, true]) {
        deviceDark = dark;
        localStorage.clear();
        if (saved) localStorage.setItem(THEME_KEY, saved);
        new Function('window', 'document', 'localStorage', script)(window, document, localStorage);
        const first = look();
        start();
        expect(first, `${saved}, device ${dark ? 'dark' : 'light'}`).toBe(look());
        stop?.();
      }
    }
  });
});
