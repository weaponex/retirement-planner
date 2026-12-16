// The messages between the app and the engine Worker (design file 41), and
// the Worker's handling of one run. Kept apart from engine.worker.ts so it can
// be tested without a Worker.
import { engineError, runPlan, runStressTests, runTips } from '../engine/index';
import type { EngineError, PlanInputs, Result, StressTestOutcome, Tips } from '../engine/index';

export interface RunRequest {
  type: 'run';
  inputs: PlanInputs;
  revision: number;
  /** The saved scenario this run is for (SC9). */
  scenarioId: string;
  appVersion: string;
  /** False for the other scenarios: no tips are worked out or posted. Default true. */
  tips?: boolean;
}

export type WorkerReply =
  | { type: 'result'; revision: number; scenarioId: string; result: Result }
  | { type: 'tips'; revision: number; scenarioId: string; tips: Tips }
  /** What if: the plan and the stress tests (WI1); null when they failed. */
  | {
      type: 'stressTests';
      revision: number;
      scenarioId: string;
      stressTests: StressTestOutcome[] | null;
    }
  | { type: 'error'; revision: number; scenarioId: string; error: EngineError };

/**
 * One run: the main results first, the tips in a second message, then What
 * if's stress tests in a third (WI1). A failed main run posts an error and nothing
 * else; failed tips are logged and posted empty, and failed stress tests are
 * logged and posted as null, so the results stay on screen.
 */
export function handleRun(
  request: RunRequest,
  post: (reply: WorkerReply) => void,
  today: Date = new Date(),
): void {
  const { inputs, revision, appVersion, scenarioId } = request;
  let result: Result;
  try {
    result = runPlan(inputs, { revision, appVersion, today });
  } catch (error) {
    post({ type: 'error', revision, scenarioId, error: engineError(error, revision, appVersion) });
    return;
  }
  post({ type: 'result', revision, scenarioId, result });
  if (request.tips !== false) {
    let tips: Tips;
    try {
      tips = runTips(inputs, result);
    } catch (error) {
      console.warn('Tips failed and were dropped:', error);
      tips = { revision, byWarning: {}, notes: {} };
    }
    post({ type: 'tips', revision, scenarioId, tips });
  }
  let stressTests: StressTestOutcome[] | null;
  try {
    stressTests = runStressTests(inputs);
  } catch (error) {
    console.warn('What if failed and was dropped:', error);
    stressTests = null;
  }
  post({ type: 'stressTests', revision, scenarioId, stressTests });
}
