// @vitest-environment happy-dom
// Sales as markers on the income chart (A15) and the chosen year's account
// bars with Play and Pause (A16).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountBars, PLAY_STEP_MS } from '../../src/ui/charts/AccountBars';
import type { BalanceGroup, Drawdown, DrawdownRow, IncomeRow } from '../../src/ui/charts/data';
import { gross, IncomeChart } from '../../src/ui/charts/IncomeChart';

function income(year: number, extra: Partial<IncomeRow> = {}): IncomeRow {
  return {
    year,
    work: 0,
    db: 0,
    cpp: 20_000,
    oas: 8_000,
    registered: 30_000,
    nonreg: 0,
    tfsa: 0,
    rent: 12_000,
    sales: 0,
    tax: 10_000,
    clawback: 0,
    savedToTfsa: 0,
    spendNeed: 55_000,
    assetCosts: 0,
    purchases: 0,
    ...extra,
  };
}
const incomeRows = [income(2026), income(2027, { sales: 600_000 }), income(2028)];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('IncomeChart sales (A15)', () => {
  it('leaves a sale out of the stack and marks its year with a label', () => {
    expect(gross(incomeRows[1]!)).toBe(70_000);
    const { container } = render(<IncomeChart rows={incomeRows} label="Income" />);
    const marks = container.querySelectorAll('[data-sale]');
    expect(marks).toHaveLength(1);
    expect(marks[0]!.getAttribute('data-sale')).toBe('2027');
    expect(marks[0]!.textContent).toBe('Sale $600k');
    // The scale fits the yearly money, not the sale: the top gridline is $70k.
    expect(container.textContent).toContain('$70k');
  });
});

const none: Drawdown = { start: 0, drawn: 0, end: 0 };
function drawdown(year: number, rrsp: Drawdown, tfsa: Drawdown): DrawdownRow {
  const groups: Record<BalanceGroup, Drawdown> = {
    registered: rrsp,
    locked: none,
    pension: none,
    nonreg: none,
    tfsa,
  };
  return { year, groups };
}
const rows = [
  drawdown(
    2026,
    { start: 400_000, drawn: 0, end: 420_000 },
    { start: 50_000, drawn: 0, end: 60_000 },
  ),
  drawdown(
    2027,
    { start: 420_000, drawn: 40_000, end: 399_000 },
    { start: 60_000, drawn: 0, end: 70_000 },
  ),
  drawdown(
    2028,
    { start: 399_000, drawn: 45_000, end: 371_700 },
    { start: 70_000, drawn: 10_000, end: 63_000 },
  ),
  drawdown(
    2029,
    { start: 371_700, drawn: 45_000, end: 343_000 },
    { start: 63_000, drawn: 10_000, end: 55_650 },
  ),
];

function Harness({ start = 2026 }: { start?: number }) {
  const [year, setYear] = useState(start);
  return <AccountBars rows={rows} year={year} onChange={setYear} />;
}

const label = (name: string) =>
  screen
    .getAllByRole('img')
    .map((e) => e.getAttribute('aria-label') ?? '')
    .find((l) => l.startsWith(name));

describe('AccountBars (A16)', () => {
  it('draws one bar per account type with money, with the year’s draw and end', () => {
    const { container } = render(<Harness start={2028} />);
    expect(container.querySelectorAll('.account-bar')).toHaveLength(2);
    expect(label('RRSP / RRIF')).toBe(
      'RRSP / RRIF in 2028: $399,000 on January 1, $45,000 drawn, $371,700 at the end of the year',
    );
    expect(container.textContent).toContain('−$45k');
    expect(container.textContent).toContain('drawn from savings this year $55,000');
  });

  it('keeps one scale for every year, so a smaller balance draws a shorter bar', () => {
    const { container } = render(<Harness start={2026} />);
    const left = () =>
      (container.querySelector('[data-group="registered"] .account-bar-left') as HTMLElement).style
        .height;
    // The tallest balance in any year is $420,000.
    expect(left()).toBe('95.24%');
  });

  it('Play steps a year at a time and stops on the last year', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => void vi.advanceTimersByTime(PLAY_STEP_MS));
    expect(label('RRSP / RRIF')).toContain('2027');
    for (let i = 0; i < 4; i++) act(() => void vi.advanceTimersByTime(PLAY_STEP_MS));
    expect(label('RRSP / RRIF')).toContain('2029');
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('Pause holds the year; Play on the last year starts again from the first', () => {
    render(<Harness start={2029} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(label('RRSP / RRIF')).toContain('2026');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => void vi.advanceTimersByTime(PLAY_STEP_MS * 3));
    expect(label('RRSP / RRIF')).toContain('2026');
  });

  it('has no Play under the reduced-motion setting', () => {
    const spy = vi
      .spyOn(window, 'matchMedia')
      .mockReturnValue({ matches: true } as unknown as MediaQueryList);
    render(<Harness />);
    expect(screen.queryByRole('button', { name: 'Play' })).toBeNull();
    spy.mockRestore();
  });
});
