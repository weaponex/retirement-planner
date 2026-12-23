// The one form layout (design: Input forms, IF1; the approved mockup
// docs/designs/mockups/ux/forms.html): sections of rows, the label on the left
// and every control on one line down the right. `Field` lays itself out as a
// row inside `.rows`; the pieces here are the rest: sections, optional parts
// behind a switch, dropdowns, choices, and the totals box.
import { useId, type ReactNode } from 'react';
import { money } from '../../state/format';
import { usePlan } from '../../state/react';
import { useSpouseName } from '../common';
import { Field, useInfo } from './Field';
import { SegmentedChoice, type Choice } from './SegmentedChoice';

/** A titled part of a form; `side` is a short total or note at the right of the title. */
export function FormSection({
  title,
  side,
  info,
  children,
}: {
  title: string;
  side?: ReactNode | undefined;
  /** How this part works, behind an ⓘ beside the title (UX10). */
  info?: ReactNode | undefined;
  children: ReactNode;
}) {
  const about = useInfo(info, title);
  return (
    <section className="rows form-section" role="group" aria-label={title}>
      <header>
        <h3>
          {title}
          {about.button}
        </h3>
        {side && <span className="form-side">{side}</span>}
      </header>
      {about.note}
      {children}
    </section>
  );
}

/** The fields an optional part opens, set in under the row that opened them. */
export function Nested({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="form-nested" role="group" aria-label={label}>
      {children}
    </div>
  );
}

/** A dropdown row. */
export function SelectRow<T extends string>({
  label,
  hint,
  info,
  under,
  path,
  options,
  value,
  onChange,
}: {
  label: string;
  hint?: ReactNode | undefined;
  info?: ReactNode | undefined;
  under?: ReactNode | undefined;
  path?: string | undefined;
  options: readonly Choice<T>[];
  value: T;
  onChange(value: T): void;
}) {
  return (
    <Field label={label} hint={hint} info={info} under={under} path={path}>
      {(id, describedBy) => (
        <select
          id={id}
          aria-describedby={describedBy}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** Two or three short choices side by side. */
export function ChoiceRow<T extends string>({
  label,
  hint,
  info,
  under,
  path,
  options,
  value,
  onChange,
  stack,
}: {
  label: string;
  hint?: ReactNode | undefined;
  info?: ReactNode | undefined;
  under?: ReactNode | undefined;
  path?: string | undefined;
  options: readonly Choice<T>[];
  value: T | null | undefined;
  onChange(value: T): void;
  /** Too many choices for the control's width: they go under the label. */
  stack?: boolean | undefined;
}) {
  return (
    <Field label={label} hint={hint} info={info} under={under} path={path} stack={stack} group>
      {(_, describedBy) => (
        <SegmentedChoice
          legend={label}
          hideLegend
          describedBy={describedBy}
          options={options}
          value={value}
          onChange={onChange}
        />
      )}
    </Field>
  );
}

/** An on or off row; turning it on opens the fields that follow it. */
export function SwitchRow({
  label,
  hint,
  info,
  checked,
  onChange,
}: {
  label: string;
  hint?: ReactNode | undefined;
  info?: ReactNode | undefined;
  checked: boolean;
  onChange(on: boolean): void;
}) {
  return (
    <Field label={label} hint={hint} info={info}>
      {(id) => (
        <input
          id={id}
          type="checkbox"
          role="switch"
          className="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
      )}
    </Field>
  );
}

/** Who it is for or who owns it; hidden for one person, who owns everything (S2). */
export function WhoRow({
  label,
  joint,
  value,
  onChange,
}: {
  label: string;
  /** Offers "Joint" too. */
  joint?: boolean | undefined;
  value: 0 | 1 | 'joint';
  onChange(v: 0 | 1 | 'joint'): void;
}) {
  const names = [useSpouseName(0), useSpouseName(1)];
  const single = usePlan((s) => s.inputs.spouses.length === 1);
  if (single) return null;
  return (
    <ChoiceRow
      label={label}
      options={[
        { value: '0', label: names[0]! },
        { value: '1', label: names[1]! },
        ...(joint ? [{ value: 'joint', label: 'Joint' }] : []),
      ]}
      value={String(value)}
      onChange={(v) => onChange(v === 'joint' ? 'joint' : (Number(v) as 0 | 1))}
    />
  );
}

/** What the entries come to: lines, then the total they leave. */
export function SumBox({ lines, total }: { lines: [string, number][]; total: [string, number] }) {
  return (
    <dl className="sum-box">
      {lines.map(([name, v]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{money(v)}</dd>
        </div>
      ))}
      <div className="sum-total">
        <dt>{total[0]}</dt>
        <dd>{money(total[1])}</dd>
      </div>
    </dl>
  );
}

/** Two choices as cards, each with a line on what it means. */
export function CardChoice<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly { value: T; label: string; text: string }[];
  value: T;
  onChange(value: T): void;
}) {
  const name = useId();
  return (
    <div className="card-choice" role="radiogroup" aria-label={legend}>
      {options.map((o) => (
        <label key={o.value} className={o.value === value ? 'selected' : undefined}>
          <input
            type="radio"
            name={name}
            aria-label={o.label}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
          />
          <b>{o.label}</b>
          <span className="note">{o.text}</span>
        </label>
      ))}
    </div>
  );
}

/**
 * One choice of several, each on its own full-width line, with nothing chosen until answered
 * (Stage HC). A chosen line can hold a field of its own.
 */
export function LineChoice<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly { value: T; label: string; text: string; more?: ReactNode }[];
  value: T | undefined;
  onChange(value: T): void;
}) {
  const name = useId();
  return (
    <div className="line-choice" role="radiogroup" aria-label={legend}>
      {options.map((o) => (
        <div key={o.value} className={o.value === value ? 'selected' : undefined}>
          <label>
            <input
              type="radio"
              name={name}
              aria-label={o.label}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
            />
            <b>{o.label}</b>
            <span className="note">{o.text}</span>
          </label>
          {o.value === value && o.more}
        </div>
      ))}
    </div>
  );
}
