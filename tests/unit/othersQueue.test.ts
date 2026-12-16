// The queue for the second engine client (design: Saved scenarios, part 4; SC9).
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import type { Result } from '../../src/engine/types';
import { emptyPlan } from '../../src/state/defaults';
import { createOthersQueue, type OtherScenario } from '../../src/state/othersQueue';
import { completePlan, TODAY } from './helpers/draftPlan';

const cfg = loadConfig();
const plan = completePlan();
const scenarios = [
  { id: 's1', inputs: plan },
  { id: 's2', inputs: plan },
  { id: 's3', inputs: plan },
];
const result = (revision: number) => ({ revision }) as Result;
const done = (revision: number): OtherScenario => ({ result: result(revision), stressTests: [] });

describe('createOthersQueue', () => {
  it('returns the other scenarios in list order, one at a time until done', () => {
    const q = createOthersQueue();
    const changedAt = { s1: 1, s2: 1, s3: 1 };
    expect(q.next(scenarios, 's1', changedAt, {}, cfg)).toMatchObject({ id: 's2', revision: 1 });
    expect(q.running()).toBe('s2');
    expect(q.next(scenarios, 's1', changedAt, {}, cfg)).toBeUndefined();
    q.done('s2', 1);
    expect(q.next(scenarios, 's1', changedAt, { s2: done(1) }, cfg)).toMatchObject({ id: 's3' });
  });

  it('works out staleness from changedAt and others', () => {
    const q = createOthersQueue();
    // s2 current; s3's result is older than its change.
    const others = { s2: done(4), s3: done(2) };
    expect(q.next(scenarios, 's1', { s1: 4, s2: 4, s3: 4 }, others, cfg)).toMatchObject({
      id: 's3',
      revision: 4,
    });
    q.done('s3', 4);
    // A failed run is final; stress tests still to come are stale.
    const failed = { s2: { result: result(4), stressTests: null }, s3: { result: result(4) } };
    expect(q.next(scenarios, 's1', { s1: 4, s2: 4, s3: 4 }, failed, cfg)).toMatchObject({
      id: 's3',
    });
  });

  it('returns a scenario that is not ready as missing once per changedAt', () => {
    const q = createOthersQueue();
    const list = [scenarios[0]!, { id: 's2', inputs: emptyPlan(cfg, TODAY) }];
    const step = q.next(list, 's1', { s1: 1, s2: 1 }, {}, cfg);
    expect(step && 'missing' in step && step.missing.length).toBeGreaterThan(0);
    expect(q.running()).toBeUndefined();
    expect(q.next(list, 's1', { s1: 1, s2: 1 }, {}, cfg)).toBeUndefined();
    expect(q.next(list, 's1', { s1: 1, s2: 2 }, {}, cfg)).toMatchObject({ id: 's2', revision: 2 });
  });

  it('closes the gate on an edit and opens it on openGate', () => {
    const q = createOthersQueue();
    q.edited();
    expect(q.next(scenarios, 's1', { s1: 1, s2: 1, s3: 1 }, {}, cfg)).toBeUndefined();
    q.openGate();
    expect(q.next(scenarios, 's1', { s1: 1, s2: 1, s3: 1 }, {}, cfg)).toMatchObject({ id: 's2' });
  });

  it('runs again a scenario left before its stress tests arrived', () => {
    const q = createOthersQueue();
    const left = { s2: { result: result(3) }, s3: done(3) };
    expect(q.next(scenarios, 's1', { s1: 3, s2: 3, s3: 3 }, left, cfg)).toMatchObject({ id: 's2' });
  });

  it('remove of the running scenario frees the slot', () => {
    const q = createOthersQueue();
    q.next(scenarios, 's1', { s1: 1, s2: 1, s3: 1 }, {}, cfg);
    q.remove('s2');
    expect(q.running()).toBeUndefined();
    // s2 was deleted: the next is s3.
    const left = scenarios.filter((x) => x.id !== 's2');
    expect(q.next(left, 's1', { s1: 1, s3: 1 }, {}, cfg)).toMatchObject({ id: 's3' });
  });

  it('sends nothing for typing in the open scenario: only the open one changed', () => {
    const q = createOthersQueue();
    const others = { s2: done(1), s3: done(1) };
    q.edited();
    q.openGate();
    expect(q.next(scenarios, 's1', { s1: 9, s2: 1, s3: 1 }, others, cfg)).toBeUndefined();
  });
});
