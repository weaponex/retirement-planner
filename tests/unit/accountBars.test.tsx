// @vitest-environment happy-dom
// One-off years named above the income chart (UX19), the chosen year's account bars
// with Play and Pause (A16), and where the money went, with the breakdown that
// balances (A18).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountBars, axisTicks, PLAY_STEP_MS } from '../../src/ui/charts/AccountBars';
import { usualHeight } from '../../src/ui/charts/data';
import type { BalanceGroup, Drawdown, DrawdownRow, IncomeRow } from '../../src/ui/charts/data';
import { gross, IncomeChart } from '../../src/ui/charts/IncomeChart';
import { Breakdown, OUT_LINES, planLines } from '../../src/ui/charts/IncomeView';

function income(year: number, extra: Partial<IncomeRow> = {}): IncomeRow {
  return {
    year,
    work: 0,
    db: 0,
    cpp: 20_000,
    oas: 8_000,
    gis: 0,
    registered: 30_000,
    nonreg: 0,
    tfsa: 0,
    rent: 12_000,
    sales: 0,
    tax: 10_000,
    clawback: 0,
    savedToTfsa: 0,
    spendNeed: 55_000,
    care: 0,
    assetCosts: 0,
    loanInterest: 0,
    loanRepaid: 0,
    purchases: 0,
    propertyLoan: 0,
    eventLoan: 0,
    contributions: 0,
    savedToNonreg: 0,
    shortfall: 0,
    eventIn: 0,
    payout: 0,
    premiums: 0,
    eventCosts: 0,
    leftOut: 0,
    interestBorrowed: 0,
    ...extra,
  };
}
const incomeRows = [income(2026), income(2027, { sales: 600_000 }), income(2028)];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('IncomeChart one-off years (A15, UX19)', () => {
  it('leaves a sale out of the stack and says what happened above its year', () => {
    expect(gross(incomeRows[1]!)).toBe(70_000);
    const { container } = render(<IncomeChart rows={incomeRows} label="Income" />);
    const marks = container.querySelectorAll('[data-one-off]');
    expect(marks).toHaveLength(1);
    expect(marks[0]!.getAttribute('data-one-off')).toBe('2027');
    expect(marks[0]!.textContent).toBe('2027: sold $600k');
    // The scale fits the yearly money, not the sale: the top gridline is $70k.
    expect(container.textContent).toContain('$70k');
  });

  it('keeps the usual years’ scale when a purchase towers over them, and marks it cut off', () => {
    const bought = income(2028, { sales: 870_000, purchases: 640_000 });
    const rows = [income(2026), income(2027), bought, income(2029)];
    expect(usualHeight(rows, gross)).toBeLessThan(80_000);
    const { container } = render(<IncomeChart rows={rows} label="Income" />);
    const mark = container.querySelector('[data-one-off="2028"]')!;
    expect(mark.textContent).toContain('2028: sold $870k, bought $640k');
    expect(mark.querySelector('[data-cut]') ?? mark.closest('[data-cut]')).not.toBeNull();
    // With nothing but one-off years there is no usual height: the tallest is the scale.
    expect(usualHeight([bought], gross)).toBeGreaterThan(600_000);
  });
});

describe('where the money went (A18)', () => {
  // $70k in; $55k spending, $12k asset costs, $10k tax: $7k not covered.
  const short = income(2030, { assetCosts: 12_000, shortfall: 7_000 });

  it('draws a not-covered band above the stack in a short year, and none otherwise', () => {
    const { container, rerender } = render(<IncomeChart rows={[short, short]} label="Income" />);
    expect(container.querySelector('[data-shortfall]')).not.toBeNull();
    rerender(<IncomeChart rows={incomeRows} label="Income" />);
    expect(container.querySelector('[data-shortfall]')).toBeNull();
  });

  it('draws the dashed line at everything to pay and marks the first short year', () => {
    // From 2036, income ($70k) is above the $55k spending but short of the $77k to pay.
    const rows = Array.from({ length: 16 }, (_, k) =>
      income(2030 + k, k >= 6 ? { assetCosts: 12_000, shortfall: 7_000 } : {}),
    );
    const { container } = render(<IncomeChart rows={rows} label="Income" />);
    const pts = (d: string) =>
      d
        .replace(/[MZ]/g, '')
        .split(' L')
        .map((p) => p.split(',').map(Number));
    const line = pts(container.querySelector('path[stroke-dasharray="6 4"]')!.getAttribute('d')!);
    const band = pts(container.querySelector('[data-shortfall]')!.getAttribute('d')!);
    // The band's upper edge (stack + not covered) is the line, year by year.
    expect(line[6]).toEqual(band[6]);
    expect(line[0]![1]).toBeGreaterThan(line[6]![1]!);
    expect(container.querySelector('[data-first-short]')!.textContent).toBe('2036 short');
  });

  it('balances the breakdown: total in + not covered = total out', () => {
    render(<Breakdown row={short} ages="70 / 68" />);
    const table = screen.getByRole('table', { name: '2030 breakdown' });
    const cell = (name: string) =>
      Array.from(table.querySelectorAll('tr'))
        .find((tr) => tr.querySelector('th')?.textContent === name)
        ?.querySelector('td.num')?.textContent;
    expect(cell('Total in')).toBe('$70,000');
    expect(cell('Total out')).toBe('$77,000');
    expect(cell('Not covered (shortfall)')).toBe('$7,000');
    expect(cell('Asset costs and mortgage payments')).toBe('$12,000');
    expect(screen.getByText('$70,000 in + $7,000 not covered = $77,000 out.')).toBeTruthy();
  });

  it('counts borrowing against property as money in, stacked on the sources (D11)', () => {
    // The same year, with the $7k borrowed on a reverse mortgage instead of short.
    const borrowed = income(2030, { assetCosts: 12_000, propertyLoan: 7_000 });
    expect(gross(borrowed)).toBe(77_000);
    const { container } = render(<IncomeChart rows={[borrowed, borrowed]} label="Income" />);
    expect(container.querySelector('[data-property-loan]')).not.toBeNull();
    expect(container.querySelector('[data-shortfall]')).toBeNull();
    cleanup();
    render(<Breakdown row={borrowed} ages="80 / 78" />);
    const table = screen.getByRole('table', { name: '2030 breakdown' });
    const row = Array.from(table.querySelectorAll('tr')).find(
      (tr) => tr.querySelector('th')?.textContent === 'Borrowed against property',
    );
    expect(row?.querySelector('td.num')?.textContent).toBe('$7,000');
    expect(screen.getByText('$77,000 in + $0 not covered = $77,000 out.')).toBeTruthy();
    // The HELOC interest shows as a part of the asset costs once the plan has any.
    cleanup();
    const paying = { ...borrowed, loanInterest: 1_400 };
    render(<Breakdown row={paying} ages="80 / 78" outLines={planLines(OUT_LINES, [paying])} />);
    const interest = Array.from(
      screen.getByRole('table', { name: '2030 breakdown' }).querySelectorAll('tr'),
    ).find((tr) => tr.querySelector('th')?.textContent === 'of which interest on borrowing');
    expect(interest?.querySelector('td.num')?.textContent).toBe('$1,400');
    expect(screen.queryByText('of which paying borrowing down')).toBeNull();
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

  it('marks round amounts on a y axis with gridlines across the bars', () => {
    expect(axisTicks(420_000)).toEqual([100_000, 200_000, 300_000, 400_000]);
    expect(axisTicks(1_300_000)).toEqual([250_000, 500_000, 750_000, 1_000_000, 1_250_000]);
    const { container } = render(<Harness start={2028} />);
    const labels = Array.from(container.querySelectorAll('.account-bars-gridline span')).map(
      (e) => e.textContent,
    );
    expect(labels).toEqual(['$0', '$100k', '$200k', '$300k', '$400k']);
  });

  it('keeps one scale for every year, so a smaller balance draws a shorter bar', () => {
    const { container } = render(<Harness start={2026} />);
    const left = () =>
      (container.querySelector('[data-group="registered"] .account-bar-left') as HTMLElement).style
        .height;
    // The tallest balance in any year is $420,000.
    expect(left()).toBe('95.24%');
  });

  it('draws on a held scale when it is higher than the rows need', () => {
    const { container } = render(
      <AccountBars rows={rows} year={2026} onChange={() => {}} max={800_000} />,
    );
    const left = (
      container.querySelector('[data-group="registered"] .account-bar-left') as HTMLElement
    ).style.height;
    // Half of what it is on the rows' own $420,000 scale.
    expect(left).toBe('50.00%');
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

describe('tax in a year with pay (A8)', () => {
  it('is named tax on other income, since pay is after its tax', () => {
    render(<Breakdown row={income(2026, { work: 60_000 })} ages="40" />);
    expect(screen.getByRole('rowheader', { name: 'Tax on other income' })).toBeTruthy();
    cleanup();
    render(<Breakdown row={income(2026)} ages="70" />);
    expect(screen.getByRole('rowheader', { name: 'Tax' })).toBeTruthy();
  });
});
