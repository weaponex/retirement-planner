// The audit workbook (A17): the .xlsx writer, and the sheets' numbers against
// the engine's rows and the screens' rows.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { runPlan } from '../../src/engine/index';
import { setAt } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { incomeRows, moneyIn, moneyOut } from '../../src/ui/charts/data';
import { auditFile, auditSource } from '../../src/ui/export/auditFile';
import { auditSheets, SHEETS } from '../../src/ui/export/auditWorkbook';
import { colName, crc32, workbookParts, type Cell, type Sheet } from '../../src/ui/export/xlsx';
import type { PlanInputs } from '../../src/engine/types';
import { completePlan, singlePlan } from './helpers/draftPlan';

const TODAY = new Date('2026-06-01T00:00:00Z');

/** The stored zip's files, checking each CRC. */
function unzip(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const dec = new TextDecoder();
  const out: Record<string, string> = {};
  let at = 0;
  while (view.getUint32(at, true) === 0x04034b50) {
    const crc = view.getUint32(at + 14, true);
    const size = view.getUint32(at + 18, true);
    const nameLen = view.getUint16(at + 26, true);
    const name = dec.decode(bytes.subarray(at + 30, at + 30 + nameLen));
    const data = bytes.subarray(at + 30 + nameLen, at + 30 + nameLen + size);
    expect(crc32(data)).toBe(crc);
    out[name] = dec.decode(data);
    at += 30 + nameLen + size;
  }
  return out;
}

function run() {
  const r = readyToRun(completePlan(), loadConfig());
  if (!r.ready) throw new Error('the test plan should be complete');
  const result = runPlan(r.inputs, { revision: 1, appVersion: 'test', today: TODAY });
  return { inputs: r.inputs, result };
}

const value = (c: Cell): number => {
  if (typeof c === 'number') return c;
  if (c && typeof c === 'object' && typeof c.v === 'number') return c.v;
  throw new Error(`not a number: ${JSON.stringify(c)}`);
};
const header = (s: Sheet) => s.rows[0]!.map((c) => (c && typeof c === 'object' ? c.v : c));
const col = (s: Sheet, name: string) => {
  const i = header(s).indexOf(name);
  expect(i, name).toBeGreaterThanOrEqual(0);
  return i;
};

describe('the .xlsx writer', () => {
  it('names columns like a spreadsheet', () => {
    expect([0, 25, 26, 27, 701, 702].map(colName)).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']);
  });

  it('writes a zip of the workbook parts, with formulas, inline text and escaped names', () => {
    const parts = workbookParts([
      {
        name: 'A & B',
        rows: [
          ['Year', { f: 'SUM(B2:B3)', v: 3 }],
          [1, 'x<y'],
        ],
      },
    ]);
    expect(Object.keys(parts)).toContain('xl/worksheets/sheet1.xml');
    expect(parts['xl/workbook.xml']).toContain('name="A &amp; B"');
    expect(parts['xl/workbook.xml']).toContain('fullCalcOnLoad="1"');
    const sheet = parts['xl/worksheets/sheet1.xml']!;
    expect(sheet).toContain('<c r="B1"><f>SUM(B2:B3)</f><v>3</v></c>');
    expect(sheet).toContain('<t xml:space="preserve">x&lt;y</t>');
  });

  it('makes a file whose every part reads back with a matching checksum', () => {
    const { inputs, result } = run();
    const file = auditFile(inputs, result, ['Dana', 'Sam'], { appVersion: 'test', now: TODAY });
    // Named like the plan file: the names in the plan and the local time.
    expect(file.name).toMatch(/^retirement-plan-audit-Alex-and-Sam-\d{4}-\d{2}-\d{2}-\d{6}\.xlsx$/);
    const files = unzip(file.bytes);
    expect(Object.keys(files)).toHaveLength(5 + Object.keys(SHEETS).length);
    expect(files['xl/workbook.xml']).toContain('name="Year by year"');
  });
});

describe('the audit workbook (A17)', () => {
  const { inputs, result } = run();
  const src = auditSource(inputs, result, ['Dana', 'Sam'], { appVersion: 'test', now: TODAY });
  const sheets = auditSheets(src);
  const sheet = (name: string) => sheets.find((s) => s.name === name)!;
  const years = sheet(SHEETS.years);
  const rows = years.rows.slice(1, 1 + result.plan.rows.length);

  it('balances every year: total in + not covered = total out', () => {
    const [i, s, o] = ['Total in', 'Not covered (shortfall)', 'Total out'].map((n) =>
      col(years, n),
    );
    for (const r of rows) expect(value(r[i!]) + value(r[s!]) - value(r[o!])).toBeCloseTo(0, 4);
  });

  it('works out each year’s spending need again from the Assumptions sheet', () => {
    const need = col(years, 'Spending need');
    const again = col(years, 'Spending need, worked out here');
    rows.forEach((r, k) => {
      expect(value(r[need])).toBeCloseTo(result.plan.rows[k]!.spendNeedNom, 4);
      expect(value(r[again])).toBeCloseTo(value(r[need]), 4);
    });
    const f = rows[0]![again] as { f: string };
    expect(f.f).toContain("'Assumptions'!$B$");
  });

  it('shows in Today dollars what the Income by source chart and its table show', () => {
    const today = sheet(SHEETS.today);
    const strategy = result.strategies.find((s) => s.strategyId === inputs.withdrawal.strategyId)!;
    const deflate = (n: number, year: number) =>
      n / (1 + src.inflation) ** (year - inputs.planStartYear);
    const screen = incomeRows(strategy.rows, deflate);
    const [i, o, s, t] = ['Total in', 'Total out', 'Not covered (shortfall)', 'Tax'].map((n) =>
      col(today, n),
    );
    screen.forEach((r, k) => {
      const row = today.rows[k + 1]!;
      expect(value(row[i!])).toBeCloseTo(moneyIn(r), 4);
      expect(value(row[o!])).toBeCloseTo(moneyOut(r), 4);
      expect(value(row[s!])).toBeCloseTo(r.shortfall, 4);
      expect(value(row[t!])).toBeCloseTo(r.tax, 4);
    });
  });

  it('rolls each account forward: start + in − out = end', () => {
    const acc = sheet(SHEETS.accounts);
    const end = col(acc, 'December 31 balance (engine)');
    const again = col(acc, 'Balance worked out here');
    for (const r of acc.rows.slice(1)) expect(value(r[again])).toBeCloseTo(value(r[end]), 4);
  });

  it("starts each account from last year's end plus January 1's move (E13)", () => {
    const acc = sheet(SHEETS.accounts);
    const check = col(acc, 'Last year’s December 31 + moved − January 1 (0)');
    for (const r of acc.rows.slice(1)) expect(value(r[check])).toBeCloseTo(0, 2);
  });

  it('points the Start here totals and the account bars at the right columns', () => {
    const formula = (c: Cell) => (c as { f: string }).f;
    // Start here: "Spending not covered" and "Tax over the plan" add up Today dollars columns.
    const today = sheet(SHEETS.today);
    const start = sheet(SHEETS.start);
    const total = (label: RegExp) =>
      formula(start.rows.find((r) => typeof r[0] === 'string' && label.test(r[0]))![1]);
    expect(total(/^Spending not covered/)).toContain(
      `!${colName(col(today, 'Not covered (shortfall)'))}2:`,
    );
    expect(total(/^Tax over the plan/)).toContain(`!${colName(col(today, 'Tax'))}2:`);
    // Account bars: January 1, drawn and December 31 add up the Accounts sheet's columns.
    const acc = sheet(SHEETS.accounts);
    const bars = sheet(SHEETS.bars);
    const sums = (name: string) =>
      formula(bars.rows[1]![col(bars, name)]!).match(/SUMIFS\('Accounts'!\$([A-Z]+):/)![1];
    expect(sums('RRSP / RRIF: January 1')).toBe(colName(col(acc, 'January 1 balance')));
    expect(sums('RRSP / RRIF: drawn')).toBe(colName(col(acc, 'Draws')));
    expect(sums('RRSP / RRIF: December 31')).toBe(
      colName(col(acc, 'December 31 balance (engine)')),
    );
  });
});

describe('the audit workbook with long-term care (Stage C)', () => {
  // Sam is in care for the last three years; after Alex's death nobody is at home.
  const draft = setAt(completePlan(), 'spouses.1.care', { years: 3, monthlyToday: 7_000 });
  const r = readyToRun(draft, loadConfig());
  if (!r.ready) throw new Error('the care plan should be complete');
  const result = runPlan(r.inputs, { revision: 1, appVersion: 'test', today: TODAY });
  const src = auditSource(r.inputs, result, ['Dana', 'Sam'], { appVersion: 'test', now: TODAY });
  const years = auditSheets(src).find((s) => s.name === SHEETS.years)!;
  const rows = years.rows.slice(1, 1 + result.plan.rows.length);

  it('works out the need in care years too: usual spending × the share kept, plus the care', () => {
    const need = col(years, 'Spending need');
    const again = col(years, 'Spending need, worked out here');
    const kept = col(years, 'Usual spending kept during care (1 = all)');
    const care = result.plan.rows.filter((row) => row.careNom > 0).length;
    expect(care).toBe(3);
    rows.forEach((row, k) => {
      expect(value(row[again]), String(result.plan.rows[k]!.year)).toBeCloseTo(value(row[need]), 4);
    });
    // The last year: Sam, the survivor, is in care, so the usual spending stops.
    expect(value(rows.at(-1)![kept])).toBe(0);
    expect((rows.at(-1)![again] as { f: string }).f).toContain("'Tax'!");
  });
});

describe('the audit workbook for one person (Stage S, SS12)', () => {
  const r = readyToRun(singlePlan(), loadConfig());
  if (!r.ready) throw new Error('the one-person plan should be complete');
  const result = runPlan(r.inputs, { revision: 1, appVersion: 'test', today: TODAY });
  const src = auditSource(r.inputs, result, ['Alex'], { appVersion: 'test', now: TODAY });
  const sheets = auditSheets(src);
  const sheet = (name: string) => sheets.find((s) => s.name === name)!;
  const years = sheet(SHEETS.years);
  const rows = years.rows.slice(1, 1 + result.plan.rows.length);

  it('has one person’s columns only', () => {
    expect(header(years).slice(0, 3)).toEqual([
      'Year',
      'Alex age',
      'Inflation factor (future $ per today $)',
    ]);
    const tax = header(sheet(SHEETS.tax));
    expect(
      tax.filter((h) => String(h).startsWith('Spouse 2') || String(h).includes('undefined')),
    ).toEqual([]);
    expect(tax.at(-3)).toBe("Alex: tax, today's dollars");
    expect(tax.at(-2)).toBe("Total tax, today's dollars");
    expect(tax.at(-1)).toBe('Long-term care costs');
  });

  it('keeps its checks: the formulas point at the right columns, and the need has no survivor share', () => {
    const totalIn = col(years, 'Total in');
    const firstIn = col(years, 'Inflation factor (future $ per today $)') + 1;
    const f = rows[0]![totalIn] as { f: string };
    expect(f.f.startsWith(`SUM(${colName(firstIn)}2:`)).toBe(true);
    const [i, s, o] = ['Total in', 'Not covered (shortfall)', 'Total out'].map((n) =>
      col(years, n),
    );
    for (const row of rows) {
      expect(value(row[i!]) + value(row[s!]) - value(row[o!])).toBeCloseTo(0, 4);
    }
    const need = col(years, 'Spending need');
    const again = col(years, 'Spending need, worked out here');
    rows.forEach((row, k) => {
      expect(value(row[need])).toBeCloseTo(result.plan.rows[k]!.spendNeedNom, 4);
      expect(value(row[again])).toBeCloseTo(value(row[need]), 4);
    });
    const assumptions = sheet(SHEETS.assumptions).rows.find((x) => x[0] === 'First death year')!;
    expect(assumptions[1]).toBe('none: a plan for one person');
  });
});

describe('the audit workbook with borrowing against property (Stage D, DD13)', () => {
  const base = run().inputs;
  // Spending savings can't cover, a HELOC owing at the start and a reverse mortgage.
  const inputs: PlanInputs = {
    ...base,
    spending: { ...base.spending, mode: 'one_total', monthlyTotalToday: 12_000 },
    ownedAssets: [
      {
        id: 'cottage-1',
        kind: 'cottage',
        name: 'Cottage',
        owner: 0,
        owned: 'now',
        valueToday: 600_000,
        originalCostPaidNom: 300_000,
        growth: { mode: 'inflation' },
        borrowing: {
          kind: 'heloc',
          limitPct: 0.65,
          rate: 0.07,
          balanceNom: 40_000,
          investNom: 50_000,
          investOwner: 0,
        },
      },
      {
        id: 'home-1',
        kind: 'home',
        name: 'Home',
        owner: 'joint',
        owned: 'now',
        valueToday: 1_500_000,
        growth: { mode: 'inflation' },
        borrowing: { kind: 'reverse_mortgage', limitPct: 0.55, rate: 0.065, fromAge: 70 },
      },
    ],
  };
  const result = runPlan(inputs, { revision: 1, appVersion: 'test', today: TODAY });
  const src = auditSource(inputs, result, ['Dana', 'Sam'], { appVersion: 'test', now: TODAY });
  const sheets = auditSheets(src);
  const sheet = (name: string) => sheets.find((s) => s.name === name)!;

  it('borrows in some years, and still balances every year', () => {
    expect(result.plan.rows.some((r) => r.borrowedNom > 0)).toBe(true);
    const years = sheet(SHEETS.years);
    const rows = years.rows.slice(1, 1 + result.plan.rows.length);
    const [i, s, o, b] = [
      'Total in',
      'Not covered (shortfall)',
      'Total out',
      'Borrowed against property',
    ].map((n) => col(years, n));
    rows.forEach((r, k) => {
      expect(value(r[b!])).toBeCloseTo(result.plan.rows[k]!.borrowedNom, 4);
      expect(value(r[i!]) + value(r[s!]) - value(r[o!])).toBeCloseTo(0, 4);
    });
    expect(col(sheet(SHEETS.today), 'Borrowed against property')).toBeGreaterThan(0);
  });

  it('rolls each loan forward in columns Y to AH: start + interest − paid + drawn − repaid = end', () => {
    const assets = sheet(SHEETS.assets);
    expect(colName(col(assets, 'HELOC or reverse mortgage, January 1'))).toBe('Y');
    expect(colName(col(assets, 'Interest charged'))).toBe('AA');
    const end = col(assets, 'HELOC or reverse mortgage, December 31 (engine)');
    const again = col(assets, 'Worked out here');
    expect([end, again].map(colName)).toEqual(['AF', 'AG']);
    for (const r of assets.rows.slice(1)) {
      expect(value(r[again])).toBeCloseTo(value(r[end]), 4);
      expect((r[again] as { f: string }).f).toMatch(/^Y\d+\+AA\d+-AB\d+\+AC\d+-AD\d+-AE\d+$/);
    }
  });

  it('shows what is owed for investments and the interest deducted (D20)', () => {
    const assets = sheet(SHEETS.assets);
    const owed = col(assets, 'Of which owed for investments, December 31');
    const deducted = col(assets, 'Interest deducted (on money borrowed to invest)');
    const cottage = assets.rows.slice(1).filter((r) => String(r[1]).startsWith('Cottage'));
    expect(value(cottage[0]![owed])).toBe(50_000);
    expect(value(cottage[0]![deducted])).toBeCloseTo(50_000 * 0.07, 6);
  });

  it('takes what is owed off the estate', () => {
    const estate = sheet(SHEETS.estate);
    const owed = estate.rows.find((r) => r[0] === 'less HELOCs and reverse mortgages')!;
    expect(value(owed[1]!)).toBeCloseTo(result.estate.propertyLoansToday, 4);
    const worked = estate.rows.find((r) => r[0] === 'Legacy worked out here')!;
    expect(value(worked[1]!)).toBeCloseTo(result.estate.afterTaxLegacyToday, 4);
  });
});

describe('the audit workbook without borrowing', () => {
  it('has no loan columns', () => {
    const { inputs, result } = run();
    const src = auditSource(inputs, result, ['Dana', 'Sam'], { appVersion: 'test', now: TODAY });
    const assets = auditSheets(src).find((s) => s.name === SHEETS.assets)!;
    expect(header(assets)).not.toContain('Drawn');
  });
});

describe('the audit workbook with future plans (Stage EV)', () => {
  const plan = JSON.parse(
    readFileSync(
      join(import.meta.dirname, '..', 'fixtures', 'reference-plan-events', 'inputs.json'),
      'utf8',
    ),
  ) as PlanInputs;
  const result = runPlan(plan, { revision: 1, appVersion: 'test', today: TODAY });
  const sheets = auditSheets(
    auditSource(plan, result, ['Alex', 'Jordan'], { appVersion: 'test', now: TODAY }),
  );
  const sheet = (name: string) => sheets.find((s) => s.name === name)!;

  it('balances every year and works out the need with premiums', () => {
    const years = sheet(SHEETS.years);
    const rows = years.rows.slice(1, 1 + result.plan.rows.length);
    const [i, s, o, need, again, left] = [
      'Total in',
      'Not covered (shortfall)',
      'Total out',
      'Spending need',
      'Spending need, worked out here',
      'Left out, can’t be paid (not in the totals)',
    ].map((n) => col(years, n));
    rows.forEach((r) => {
      expect(value(r[i!]) + value(r[s!]) - value(r[o!])).toBeCloseTo(0, 4);
      expect(value(r[again!])).toBeCloseTo(value(r[need!]), 4);
    });
    expect(rows.some((r) => value(r[left!]) > 0)).toBe(true);
  });

  it('opens on Start here, whose compared years point at the right cells', () => {
    expect(sheets[0]!.name).toBe(SHEETS.start);
    const rows = sheets[0]!.rows;
    const text = (c: Cell) => String(c && typeof c === 'object' ? c.v : (c ?? ''));
    const top = rows.findIndex((r) => text(r[0]!) === 'Today’s dollars');
    const picked = rows[top]!.slice(1).map((c) => Number(text(c).slice(-4)));
    expect(picked.length).toBeGreaterThan(1);
    expect(new Set(picked).size).toBe(picked.length);
    const names: Record<string, string> = {
      CPP: 'CPP',
      OAS: 'OAS',
      'From RRSP, RRIF and LIF': 'RRSP / RRIF / LIF',
      'From the TFSA': 'TFSA',
      Tax: 'Tax',
    };
    for (const n of ['Alex', 'Jordan']) names[`${n}: taxable income`] = `${n}: taxable income`;
    const tax = rows.find((r) => r[0] === 'Tax over the plan, before the final return')![1]!;
    expect(value(tax)).toBeGreaterThan(0);
    for (const [label, column] of Object.entries(names)) {
      const line = rows.slice(top).find((r) => r[0] === label)!;
      picked.forEach((year, i) => {
        const c = line[i + 1] as { f: string; v: number };
        const [, name, letters, row] = c.f.match(/^'([^']+)'!([A-Z]+)(\d+)/)!;
        const target = sheet(name!);
        const at = target.rows[Number(row) - 1]!;
        expect(Number(text(at[0]))).toBe(year);
        expect(colName(col(target, column))).toBe(letters);
        const factor = c.f.includes('/')
          ? value(sheet(SHEETS.today).rows[Number(row) - 1]![1]!)
          : 1;
        expect(c.v).toBeCloseTo(value(at[col(target, column)]!) / factor, 4);
      });
    }
  });

  it('says on Start here why another tool may differ, for a couple and one person', () => {
    const one = readyToRun(singlePlan(), loadConfig());
    if (!one.ready) throw new Error('the plan should be complete');
    const r = runPlan(one.inputs, { revision: 1, appVersion: 'test', today: TODAY });
    const alone = auditSheets(
      auditSource(one.inputs, r, ['Dana'], { appVersion: 'test', now: TODAY }),
    )[0]!;
    const all = (x: Sheet) => JSON.stringify(x.rows);
    expect(all(sheets[0]!)).toContain('While you both work, savings don’t pay living costs');
    expect(all(alone)).toContain('While you work, savings don’t pay living costs');
    expect(all(alone)).not.toMatch(/both|First year alone/);
    // A rule value written as {key} would show up raw.
    for (const x of [sheets[0]!, alone])
      for (const c of x.rows.flat()) if (typeof c === 'string') expect(c).not.toMatch(/[{}]/);
  });

  it('lists each year’s events on the Future plans sheet', () => {
    const events = sheet(SHEETS.events);
    expect(events.rows.length).toBeGreaterThan(5);
    expect(header(events)).toContain('Left out, can’t be paid');
  });

  it('counts life insurance paid to a beneficiary in the estate check', () => {
    expect(result.estate.lifeInsuranceToday).toBeGreaterThan(1);
    const rows = sheet(SHEETS.estate).rows;
    // Work the formula out from the cells it names, as a spreadsheet would.
    const cell = (ref: string) => value(rows[Number(ref.slice(1)) - 1]![1]!);
    const worked = rows.find((r) => r[0] === 'Legacy worked out here')![1] as { f: string };
    const sum = [...worked.f.matchAll(/([+-]?)(B\d+)/g)].reduce(
      (t, [, sign, ref]) => t + (sign === '-' ? -1 : 1) * cell(ref!),
      0,
    );
    expect(sum).toBeCloseTo(result.estate.afterTaxLegacyToday, 4);
    const at = (label: string) =>
      rows.findIndex((r) => {
        const c = r[0];
        return (c && typeof c === 'object' ? c.v : c) === label;
      }) + 1;
    const check = rows[at('Difference (0)') - 1]![1] as { f: string };
    expect(check.f).toBe(
      `ROUND(B${at('After-tax legacy (engine)')}-B${at('Legacy worked out here')},0)`,
    );
  });
});
