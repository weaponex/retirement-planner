// The messages between the app and the engine Worker (design file 41), and
// the Worker's handling of one run. Kept apart from engine.worker.ts so it can
// be tested without a Worker.
import { engineError, runPlan, runRange, runTips } from '../engine/index';
import type { EngineError, PlanInputs, RangeResult, Result, Tips } from '../engine/index';

export interface RunRequest {
  type: 'run';
  inputs: PlanInputs;
  revision: number;
  appVersion: string;
}

export type WorkerReply =
  | { type: 'result'; revision: number; result: Result }
  | { type: 'tips'; revision: number; tips: Tips }
  /** Stage R: the range of outcomes; null when it failed. */
  | { type: 'range'; revision: number; range: RangeResult | null }
  | { type: 'error'; revision: number; error: EngineError };

/**
 * One run: the main results first, the tips in a second message, then the
 * range of outcomes in a third (Stage R, R5). A failed main run posts an error
 * and nothing else; failed tips are logged and posted empty, and a failed range
 * is logged and posted as null, so the results stay on screen.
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
  let range: RangeResult | null;
  try {
    range = runRange(inputs);
  } catch (error) {
    console.warn('The range of outcomes failed and was dropped:', error);
    range = null;
  }
  post({ type: 'range', revision, range });
}
