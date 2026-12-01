// The assets reference plan (Stage A; design: Assets verification): a made-up
// couple with a rental, a cottage, a downsized home, a vehicle and an
// investment, built by a separate session from the design alone. Money cells
// match within $1; other cells exactly.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { differences } from './referencePlan.test';

const DIR = join(import.meta.dirname, '..', 'fixtures', 'reference-plan-assets');

describe('assets reference plan', () => {
  it('matches every cell of expected-rows.csv (money within $1)', () => {
    const diffs = differences(DIR);
    expect(diffs.slice(0, 20)).toEqual([]);
  });
});
