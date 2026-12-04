// The one-person reference plan (Stage S, S4; design: One-person plans): a
// made-up widowed person with a CPP survivor benefit capped once their own CPP
// starts, a workplace pension survivor share, a home and a rental, built by a
// separate session from the design alone. Money cells match within $1; other
// cells exactly.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { differences } from './referencePlan.test';

const DIR = join(import.meta.dirname, '..', 'fixtures', 'reference-plan-single');

describe('one-person reference plan', () => {
  it('matches every cell of expected-rows.csv (money within $1)', () => {
    const diffs = differences(DIR);
    expect(diffs.slice(0, 40)).toEqual([]);
  });
});
