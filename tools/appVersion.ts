// The app version shown in the footer and written into exports (design A24).
import { execSync } from 'node:child_process';

/**
 * The app version (A24), from git at build time: the nearest stage tag, the
 * commits since it and the commit, e.g. "stage-5+22 (4152e85)"; "stage-5
 * (abc1234)" on a tagged commit; "+ edits" when built with uncommitted changes.
 * Without git (or its tags) it falls back to `fallback`, package.json's version.
 */
export function appVersion(describe: () => string, fallback: string): string {
  let d: string;
  try {
    d = describe().trim();
  } catch {
    return fallback;
  }
  const dirty = d.endsWith('-dirty');
  if (dirty) d = d.slice(0, -'-dirty'.length);
  const m = /^(.+)-(\d+)-g([0-9a-f]+)$/.exec(d);
  const base = m ? `${m[1]}${m[2] === '0' ? '' : `+${m[2]}`} (${m[3]})` : d;
  return dirty ? `${base} + edits` : base;
}

/** `git describe` for the checkout: nearest tag, commits since, commit, and "-dirty". */
export const gitDescribe = (): string =>
  execSync('git describe --tags --long --always --dirty', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
