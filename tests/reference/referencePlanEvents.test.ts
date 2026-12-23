// The future plans reference plan (Stage EV, EV17; design: Future plans (EV)): a made-up
// retired couple with every kind of future event, built by a separate session from the
// design alone, before the engine had any event logic. Skipped until commit EV-4, when
// the engine has every event kind; money cells then match within $1, other cells exactly.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { differences } from './referencePlan.test';

const DIR = join(import.meta.dirname, '..', 'fixtures', 'reference-plan-events');

describe.skip('future plans reference plan', () => {
  it('matches every cell of expected-rows.csv (money within $1)', () => {
    const diffs = differences(DIR, { loans: true, gis: true, events: true });
    expect(diffs.slice(0, 40)).toEqual([]);
  });
});
