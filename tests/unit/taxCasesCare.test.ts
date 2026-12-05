// The Stage C tax cases (design: Long-term care, C7): long-term care costs
// claimed as medical expenses, below and above the dollar threshold. Each was
// checked against TaxTips.ca's 2026 calculator within one dollar.
import { describe, expect, it } from 'vitest';
import cases from '../fixtures/tax-cases-care.json';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { personalTax } from '../../src/engine/tax/personalTax';
import type { TaxableIncome } from '../../src/engine/types';
import { context } from './taxContext';

interface CareTaxCase {
  id: string;
  age: number;
  income: TaxableIncome;
  federalTax: number;
  ontarioTax: number;
  clawback: number;
}

const TOLERANCE = 1;

describe('personalTax against tests/fixtures/tax-cases-care.json', () => {
  it.each(cases as CareTaxCase[])('$id matches within one dollar', (c) => {
    const result = personalTax(c.income, c.age, ontario, context());
    expect(Math.abs(result.federal - c.federalTax)).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(result.provincial - c.ontarioTax)).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(result.clawback - c.clawback)).toBeLessThanOrEqual(TOLERANCE);
  });
});
