// @vitest-environment happy-dom
// Sales as markers on the income chart (A15) and the chosen year's bar with
// Play and Pause (A16).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IncomeRow } from '../../src/ui/charts/data';
import { gross, IncomeChart } from '../../src/ui/charts/IncomeChart';
import { PLAY_STEP_MS, YearBar } from '../../src/ui/charts/YearBar';

function row(year: number, extra: Partial<IncomeRow> = {}): IncomeRow {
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
const rows = [row(2026), row(2027, { sales: 600_000 }), row(2028), row(2029)];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('IncomeChart sales (A15)', () => {
  it('leaves a sale out of the stack and marks its year with a label', () => {
    expect(gross(rows[1]!)).toBe(70_000);
    const { container } = render(<IncomeChart rows={rows} label="Income" />);
    const marks = container.querySelectorAll('[data-sale]');
    expect(marks).toHaveLength(1);
    expect(marks[0]!.getAttribute('data-sale')).toBe('2027');
    expect(marks[0]!.textContent).toBe('Sale $600k');
    // The scale fits the yearly money, not the sale: the top gridline is $70k.
    expect(container.textContent).toContain('$70k');
    expect(container.textContent).not.toContain('$600k$');
  });
});

function Harness({ start = 2026 }: { start?: number }) {
  const [year, setYear] = useState(start);
  return <YearBar rows={rows} year={year} onChange={setYear} />;
}

describe('YearBar (A16)', () => {
  it('shows the year, its total with the sale, and a taller scale for the sale', () => {
    render(<Harness start={2027} />);
    expect(screen.getByText('2027')).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('$670,000');
    expect(screen.getByText('Taller scale this year, for the sale')).toBeTruthy();
  });

  it('Play steps a year at a time and stops on the last year', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => void vi.advanceTimersByTime(PLAY_STEP_MS));
    expect(screen.getByText('2027')).toBeTruthy();
    for (let i = 0; i < 5; i++) act(() => void vi.advanceTimersByTime(PLAY_STEP_MS));
    expect(screen.getByText('2029')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('Pause holds the year; Play on the last year starts again from the first', () => {
    render(<Harness start={2029} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByText('2026')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => void vi.advanceTimersByTime(PLAY_STEP_MS * 3));
    expect(screen.getByText('2026')).toBeTruthy();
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
