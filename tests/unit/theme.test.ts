// Every colour and font on screen is a named value in `:root` (design: Simpler
// screens, UX3), so a look is one block of values. The Excel export is exempt:
// spreadsheet fills need fixed colour values.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const UI = join(__dirname, '../../src/ui');
const EXEMPT = new Set(['export/xlsx.ts']);

/** A colour written out: #rgb, #rgba, #rrggbb or #rrggbbaa, rgb(), rgba(), hsl() or hsla(). */
const LITERAL =
  /(?<![\w&/])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(/;
/** A colour keyword used as a CSS value. */
const KEYWORD =
  /(?:color|background|border(?:-[a-z]+)?|fill|stroke|outline|box-shadow)\s*:\s*['"]?[^;'"{}]*\b(?:white|black|red|green|blue|gray|grey|orange|yellow|purple|pink)\b/;
/** A font family named outside `:root`. */
const FONT = /font-family\s*:(?!\s*var\()|fontFamily\s*[:=]/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** A block of named values: the light look's, or dark.css's (UX26). */
const ROOT = /^:root(\[data-theme='dark'\])? \{$/;

/** The CSS outside the `:root` blocks, one entry per line with its number. */
function cssOutsideRoot(text: string): [number, string][] {
  const out: [number, string][] = [];
  let inRoot = false;
  text.split('\n').forEach((line, i) => {
    if (ROOT.test(line)) inRoot = true;
    else if (inRoot && line === '}') inRoot = false;
    else if (!inRoot) out.push([i + 1, line]);
  });
  return out;
}

describe('named colours and fonts (UX3)', () => {
  it('keeps every colour and font in :root, out of rules and code', () => {
    const found: string[] = [];
    for (const path of files(UI)) {
      const rel = relative(UI, path).replace(/\\/g, '/');
      if (EXEMPT.has(rel)) continue;
      const text = readFileSync(path, 'utf8');
      const lines: [number, string][] = path.endsWith('.css')
        ? cssOutsideRoot(text)
        : /\.tsx?$/.test(path)
          ? text.split('\n').map((l, i) => [i + 1, l])
          : [];
      for (const [n, line] of lines) {
        const code = line.replace(/\/\/.*$|\/\*.*?\*\//g, '');
        if (LITERAL.test(code) || KEYWORD.test(code) || FONT.test(code)) {
          found.push(`${rel}:${n}: ${line.trim()}`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  it('defines every named value it uses', () => {
    // The theme (theme.css, UX13) and the app's own named values (styles.css).
    const defined = new Set<string>();
    for (const file of ['theme.css', 'styles.css']) {
      const css = readFileSync(join(UI, file), 'utf8');
      const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
      for (const m of root.matchAll(/^\s+--([a-z0-9-]+):/gm)) defined.add(m[1]!);
    }
    const used = new Set<string>();
    for (const path of files(UI)) {
      if (!/\.(css|tsx?)$/.test(path)) continue;
      for (const m of readFileSync(path, 'utf8').matchAll(
        /var\(--((?:chart|hatch|font)-[a-z0-9-]+)\)/g,
      )) {
        used.add(m[1]!);
      }
    }
    expect([...used].filter((u) => !defined.has(u))).toEqual([]);
  });

  it('uses only the named text sizes (UX16); chart drawings label at 11 pixels', () => {
    const found: string[] = [];
    for (const path of files(UI)) {
      const rel = relative(UI, path).replace(/\\/g, '/');
      if (EXEMPT.has(rel)) continue;
      readFileSync(path, 'utf8')
        .split('\n')
        .forEach((line, n) => {
          const css = /(?<![\w-])font-size:\s*([^;]+)/.exec(line);
          const jsx = /fontSize(?::\s*|=)["'{]*([^"'},\s]+)/.exec(line);
          const size = path.endsWith('.css') ? css?.[1] : jsx?.[1];
          if (!size || /^var\(--size-[a-z]+\)$|^inherit$/.test(size)) return;
          if (rel.startsWith('charts/') && size === '11') return;
          found.push(`${rel}:${n + 1} ${size}`);
        });
    }
    expect(found).toEqual([]);
  });

  it('stops a phone from enlarging some text and not other text', () => {
    expect(readFileSync(join(UI, 'styles.css'), 'utf8')).toMatch(/-webkit-text-size-adjust: 100%/);
  });
});

/** The named values in a file's first block of them. */
function named(file: string): Map<string, string> {
  const css = readFileSync(join(UI, file), 'utf8');
  const start = css.search(/^:root/m);
  const root = css.slice(start, css.indexOf('\n}', start));
  return new Map([...root.matchAll(/^\s+--([a-z0-9-]+):\s*([^;]+);/gm)].map((m) => [m[1]!, m[2]!]));
}

/** WCAG contrast between two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('dark mode (UX26)', () => {
  const lightLook = new Map([...named('theme.css'), ...named('styles.css')]);
  const dark = named('dark.css');

  it('gives every colour a dark value', () => {
    // White on a strong fill, and a mask, are the same in both looks.
    const same = new Set([
      'primary-foreground',
      'sidebar-primary-foreground',
      'on-strong',
      'mask-solid',
    ]);
    const missing = [...lightLook]
      .filter(([name, value]) => LITERAL.test(value) && !dark.has(name) && !same.has(name))
      .map(([name]) => name);
    expect(missing).toEqual([]);
  });

  it('keeps words readable: at least 4.5:1', () => {
    const value = (name: string) => dark.get(name) ?? lightLook.get(name)!;
    const pairs: [string, string][] = [
      ['foreground', 'page'],
      ['foreground', 'card'],
      ['foreground', 'muted'],
      ['ink-2', 'muted'],
      ['muted-foreground', 'page'],
      ['muted-foreground', 'card'],
      ['muted-foreground', 'muted'],
      ['link', 'page'],
      ['link', 'card'],
      ['link', 'muted'],
      ['link', 'scenario-bar'],
      ['primary-foreground', 'primary'],
      ['secondary-foreground', 'secondary'],
      ['sidebar-foreground', 'sidebar'],
      ['sidebar-accent-foreground', 'sidebar-accent'],
      ['pick-ink', 'pick'],
      ['tile-ink', 'tile-from'],
      ['met-ink', 'met-bg'],
      ['missed-ink', 'missed-bg'],
      ['good-ink', 'good-bg'],
      ['bad-ink', 'bad-bg'],
      ['amber-ink', 'amber-bg'],
      ['amber-text', 'amber-bg'],
      ['rule-ink', 'rule-pill'],
      ['fp-property-ink', 'fp-property-bg'],
      ['fp-in-ink', 'fp-in-bg'],
      ['fp-out-ink', 'fp-out-bg'],
      ['fp-ins-ink', 'fp-ins-bg'],
    ];
    const low = pairs
      .map(([ink, bg]) => [`${ink} on ${bg}`, contrast(value(ink), value(bg))] as const)
      .filter(([, ratio]) => !(ratio >= 4.5));
    expect(low).toEqual([]);
  });
});
