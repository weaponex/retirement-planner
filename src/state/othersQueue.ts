// The queue for the second engine client (design: Saved scenarios, part 4;
// SC9, G-SC5): the scenarios other than the open one run on their own Worker,
// one at a time, in list order, without tips. A pure object, kept out of the
// store so it can be tested alone. Which scenarios are stale is worked out from
// the state passed to `next`, so there is no "mark stale" call.
import type { Config } from '../engine/config/load';
import type { EngineError, PlanInputs, Result, StressTestOutcome } from '../engine/types';
import type { PlanDraft } from './draft';
import { readyToRun, type Missing } from './readiness';

/** What the store keeps for a scenario that isn't open. */
export interface OtherScenario {
  result?: Result | undefined;
  /** null when the stress tests failed (final); undefined while still to come. */
  stressTests?: StressTestOutcome[] | null | undefined;
  error?: EngineError | undefined;
  missing?: Missing[] | undefined;
}

export type QueueStep =
  | { id: string; revision: number; inputs: PlanInputs }
  | { id: string; revision: number; missing: Missing[] };

export interface OthersQueue {
  /** An edit to the open scenario: closes the gate until its first message. */
  edited(): void;
  openGate(): void;
  /** The scenario client #2 is running, if any. */
  running(): string | undefined;
  /** Forgets a scenario; frees the run slot if it is the running one. */
  remove(id: string): void;
  /** Client #2's stress tests or error arrived; frees the slot. */
  done(id: string, revision: number): void;
  next(
    scenarios: readonly { id: string; inputs: PlanDraft }[],
    openId: string,
    changedAt: Readonly<Record<string, number>>,
    others: Readonly<Record<string, OtherScenario>>,
    cfg: Config,
  ): QueueStep | undefined;
}

/** True when a scenario needs a run: no result, an old one, or its stress tests still to come. */
export function isStale(other: OtherScenario | undefined, changedAt: number): boolean {
  if (other?.error && other.error.revision === changedAt) return false;
  const r = other?.result;
  if (!r || r.revision !== changedAt) return true;
  return other.stressTests === undefined;
}

export function createOthersQueue(): OthersQueue {
  let gateOpen = true;
  let runningId: string | undefined;
  /** The `changedAt` at which a scenario was last returned as not ready. */
  const missingAt = new Map<string, number>();

  return {
    edited() {
      gateOpen = false;
    },
    openGate() {
      gateOpen = true;
    },
    running() {
      return runningId;
    },
    remove(id) {
      if (runningId === id) runningId = undefined;
      missingAt.delete(id);
    },
    done(id) {
      if (runningId === id) runningId = undefined;
    },
    next(scenarios, openId, changedAt, others, cfg) {
      if (!gateOpen || runningId !== undefined) return undefined;
      for (const s of scenarios) {
        if (s.id === openId) continue;
        const revision = changedAt[s.id] ?? 0;
        if (missingAt.get(s.id) === revision) continue;
        if (!isStale(others[s.id], revision)) continue;
        const r = readyToRun(s.inputs, cfg);
        if (!r.ready) {
          missingAt.set(s.id, revision);
          return { id: s.id, revision, missing: r.missing };
        }
        runningId = s.id;
        return { id: s.id, revision, inputs: r.inputs };
      }
      return undefined;
    },
  };
}
