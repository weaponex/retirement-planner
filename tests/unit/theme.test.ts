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

/** The CSS outside the `:root` block, one entry per line with its number. */
function cssOutsideRoot(text: string): [number, string][] {
  const out: [number, string][] = [];
  let inRoot = false;
  text.split('\n').forEach((line, i) => {
    if (line.startsWith(':root')) inRoot = true;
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
