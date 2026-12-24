// Light, dark or automatic (UX26). The choice belongs to this browser, not to
// the plan, so it is kept on its own and never exported. The look itself is the
// `data-theme` attribute on the page, which dark.css reads.
import { useSyncExternalStore } from 'react';

export type ThemeChoice = 'auto' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

export const THEME_KEY = 'rp.theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The look for a choice: automatic follows the device. */
export function resolveTheme(choice: ThemeChoice, deviceDark: boolean): Theme {
  if (choice === 'auto') return deviceDark ? 'dark' : 'light';
  return choice;
}

function readChoice(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

function deviceQuery(): MediaQueryList | undefined {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY)
    : undefined;
}

// Kept here too, so a choice still works for the visit when storage is refused.
let choice: ThemeChoice = 'auto';
const listeners = new Set<() => void>();

const currentTheme = () => resolveTheme(choice, deviceQuery()?.matches ?? false);

function apply() {
  document.documentElement.dataset.theme = currentTheme();
  listeners.forEach((l) => l());
}

/** Reads the saved choice, then follows the device and this app's other tabs. */
export function startTheme(): () => void {
  const reread = (e: StorageEvent) => {
    // A null key means the browser's storage was cleared.
    if (e.key !== THEME_KEY && e.key !== null) return;
    choice = readChoice();
    apply();
  };
  const device = deviceQuery();
  choice = readChoice();
  apply();
  device?.addEventListener('change', apply);
  window.addEventListener('storage', reread);
  return () => {
    device?.removeEventListener('change', apply);
    window.removeEventListener('storage', reread);
  };
}

export function chooseTheme(next: ThemeChoice) {
  choice = next;
  try {
    if (next === 'auto') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, next);
  } catch {
    // Private windows can refuse storage; the choice lasts for this visit.
  }
  apply();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useThemeChoice = () =>
  useSyncExternalStore(
    subscribe,
    () => choice,
    () => 'auto' as const,
  );
/** The look on screen now, for the few things colours can't reach, such as pictures. */
export const useTheme = () => useSyncExternalStore(subscribe, currentTheme, () => 'light' as const);
