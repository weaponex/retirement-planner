// The messages between the app and the engine Worker (design file 41), and
// the Worker's handling of one run. Kept apart from engine.worker.ts so it can
// be tested without a Worker.
import { engineError, runPlan, runScenarios, runTips } from '../engine/index';
import type { EngineError, PlanInputs, Result, ScenarioOutcome, Tips } from '../engine/index';

export interface RunRequest {
  type: 'run';
  inputs: PlanInputs;
  revision: number;
  appVersion: string;
}

export type WorkerReply =
  | { type: 'result'; revision: number; result: Result }
  | { type: 'tips'; revision: number; tips: Tips }
  /** What if: the plan and the five scenarios (WI1); null when they failed. */
  | { type: 'scenarios'; revision: number; scenarios: ScenarioOutcome[] | null }
  | { type: 'error'; revision: number; error: EngineError };

/**
 * One run: the main results first, the tips in a second message, then What
 * if's scenarios in a third (WI1). A failed main run posts an error and nothing
 * else; failed tips are logged and posted empty, and failed scenarios are
 * logged and posted as null, so the results stay on screen.
 */
export function handleRun(
  request: RunRequest,
  post: (reply: WorkerReply) => void,
  today: Date = new Date(),
): void {
  const { inputs, revision, appVersion } = request;
  let result: Result;
  try {
    result = runPlan(inputs, { revision, appVersion, today });
  } catch (error) {
    post({ type: 'error', revision, error: engineError(error, revision, appVersion) });
    return;
  }
  post({ type: 'result', revision, result });
  let tips: Tips;
  try {
    tips = runTips(inputs, result);
  } catch (error) {
    console.warn('Tips failed and were dropped:', error);
    tips = { revision, byWarning: {}, notes: {} };
  }
  post({ type: 'tips', revision, tips });
  let scenarios: ScenarioOutcome[] | null;
  try {
    scenarios = runScenarios(inputs);
  } catch (error) {
    console.warn('What if failed and was dropped:', error);
    scenarios = null;
  }
  post({ type: 'scenarios', revision, scenarios });
}
