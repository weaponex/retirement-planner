// The Stage A tax cases (design: Assets (Stage A) verification): a rental
// operating loss, a loss carried forward and deducted the next year, and a
// sale-year gain that triggers the OAS clawback. Each was checked against
// TaxTips.ca's 2026 calculator within one dollar.
import { describe, expect, it } from 'vitest';
import cases from '../fixtures/tax-cases-assets.json';
import { incomeTotals } from '../../src/engine/jurisdiction/federal';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { personalTax } from '../../src/engine/tax/personalTax';
import type { TaxableIncome } from '../../src/engine/types';
import { context } from './taxContext';

interface AssetTaxCase {
  id: string;
  carriesTo?: string;
  age: number;
  income: TaxableIncome;
  federalTax: number;
  ontarioTax: number;
  clawback: number;
  newNonCapitalLoss: number;
}

const TOLERANCE = 1;
const all = cases as AssetTaxCase[];

describe('personalTax against tests/fixtures/tax-cases-assets.json', () => {
  it.each(all)('$id matches within one dollar', (c) => {
    const ctx = context();
    const result = personalTax(c.income, c.age, ontario, ctx);
    expect(Math.abs(result.federal - c.federalTax)).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(result.provincial - c.ontarioTax)).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(result.clawback - c.clawback)).toBeLessThanOrEqual(TOLERANCE);
    const totals = incomeTotals(c.income, ctx);
    expect(Math.abs(totals.newNonCapitalLoss - c.newNonCapitalLoss)).toBeLessThanOrEqual(TOLERANCE);
  });

  it('carries the loss year’s non-capital loss into the next year’s deduction', () => {
    const from = all.find((c) => c.carriesTo);
    const to = all.find((c) => c.id === from?.carriesTo);
    expect(from && to).toBeTruthy();
    expect(to!.income.lossDeductionNom).toBe(from!.newNonCapitalLoss);
  });
});
