// The borrowing reference plan (Stage D, D12; design: Borrowing against property): a
// made-up retired couple whose savings run out, with a HELOC on the cottage owing at the
// start, a reverse mortgage on the home that opens at an age, and a mortgage renewal, built
// by a separate session from the design alone. Money cells match within $1; other cells
// exactly.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { differences } from './referencePlan.test';

const DIR = join(import.meta.dirname, '..', 'fixtures', 'reference-plan-borrowing');

describe('borrowing reference plan', () => {
  it('matches every cell of expected-rows.csv (money within $1)', () => {
    const diffs = differences(DIR, { loans: true, gis: true });
    expect(diffs.slice(0, 40)).toEqual([]);
  });
});
