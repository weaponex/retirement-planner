// The gain on selling an owned asset (design: SA10; Assets in the year, step 2).
import { describe, expect, it } from 'vitest';
import { gainOnSale } from '../../src/engine/assets/tax';

describe('gainOnSale', () => {
  it('the home (principal residence) never has a taxable gain', () => {
    expect(gainOnSale({ kind: 'home', costNom: 200_000 }, 900_000)).toBe(0);
  });

  it('a cottage gain is taxed; its loss is nil (personal use)', () => {
    expect(gainOnSale({ kind: 'cottage', costNom: 300_000 }, 500_000)).toBe(200_000);
    expect(gainOnSale({ kind: 'cottage', costNom: 300_000 }, 250_000)).toBe(0);
  });

  it('a rental loss is a capital loss', () => {
    expect(gainOnSale({ kind: 'rental', costNom: 400_000 }, 350_000)).toBe(-50_000);
  });

  it('a vehicle has no tax', () => {
    expect(gainOnSale({ kind: 'vehicle', costNom: 10_000 }, 50_000)).toBe(0);
  });

  it('an other asset: personal use floors at 0, an investment keeps its loss', () => {
    expect(gainOnSale({ kind: 'other', costNom: 50_000, otherUse: 'personal' }, 40_000)).toBe(0);
    expect(gainOnSale({ kind: 'other', costNom: 50_000, otherUse: 'investment' }, 40_000)).toBe(
      -10_000,
    );
    expect(gainOnSale({ kind: 'other', costNom: 50_000 }, 40_000)).toBe(0);
  });
});
