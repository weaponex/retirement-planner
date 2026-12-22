// A percent input (design file 49). `stored: 'fraction'` keeps 0.3 for 30%;
// `stored: 'percent'` keeps 30.
import { useState, type ReactNode } from 'react';
import { getAt } from '../../state/draft';
import { usePlan } from '../../state/react';
import { Field } from './Field';

const PERCENT = 100;

export function parsePercent(text: string, stored: 'fraction' | 'percent'): number | null {
  const cleaned = text.replace(/[%\s]/g, '');
  if (cleaned === '') return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return stored === 'fraction' ? n / PERCENT : n;
}

export function shownPercent(value: number | null | undefined, stored: 'fraction' | 'percent') {
  if (value === null || value === undefined) return '';
  const p = stored === 'fraction' ? value * PERCENT : value;
  return String(Math.round(p * PERCENT) / PERCENT);
}

export interface PercentInputProps {
  path: string;
  label: string;
  stored: 'fraction' | 'percent';
  term?: string | undefined;
  hint?: ReactNode | undefined;
  info?: ReactNode | undefined;
  /** Show and enter the value with its sign flipped (a fall typed as a positive number). */
  negate?: boolean | undefined;
}

export function PercentInput({ path, label, stored, term, hint, info, negate }: PercentInputProps) {
  const raw = usePlan((s) => getAt(s.inputs, path) as number | null | undefined);
  const sign = negate ? -1 : 1;
  const value = raw === null || raw === undefined ? raw : sign * raw;
  const setInput = usePlan((s) => s.setInput);
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <Field label={label} term={term} hint={hint} info={info} path={path}>
      {(id, describedBy) => (
        <span className="with-unit">
          <input
            id={id}
            aria-describedby={describedBy}
            inputMode="decimal"
            value={editing ?? shownPercent(value, stored)}
            onFocus={() => setEditing(shownPercent(value, stored))}
            onBlur={() => setEditing(null)}
            onChange={(e) => {
              setEditing(e.target.value);
              const parsed = parsePercent(e.target.value, stored);
              setInput(path, parsed === null ? null : sign * parsed);
            }}
          />
          <span className="unit">%</span>
        </span>
      )}
    </Field>
  );
}
