// The changes-to-the-home reference plan (Stage HC, HC9; design: Changes to the home): a
// made-up couple who rent out their home and buy another, sell the first later, downsize
// the second, sell it too and then pay rent. Built by a separate session from the design
// alone; money cells match within $1, other cells exactly.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { differences } from './referencePlan.test';

const DIR = join(import.meta.dirname, '..', 'fixtures', 'reference-plan-home');

describe('changes to the home reference plan', () => {
  it('matches every cell of expected-rows.csv (money within $1)', () => {
    const diffs = differences(DIR, { loans: true, housing: true });
    expect(diffs.slice(0, 40)).toEqual([]);
  });
});
