// The app's side of the engine Worker (design file 41; Components and data
// flow, Live recalculation). A Worker can't read a new message mid-run, so a
// newer revision sent while a run is in progress terminates the Worker and
// starts a new one. Replies for any revision and scenario but the latest are
// dropped (SC9: the open scenario and the others each have their own client).
import type { EngineError, PlanInputs, Result, StressTestOutcome, Tips } from '../engine/index';
import type { RunRequest, WorkerReply } from './protocol';

/** The parts of a Worker the client uses, so tests can pass a fake. */
export interface WorkerLike {
  postMessage(message: RunRequest): void;
  terminate(): void;
  onmessage: ((event: { data: WorkerReply }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

/** Each callback gets the reply's scenario last; a test may leave it out for the open scenario. */
export interface EngineCallbacks {
  onResult(result: Result, scenarioId?: string): void;
  onTips(tips: Tips, scenarioId?: string): void;
  /** What if's stress tests for `revision` (WI1), or null when they failed. */
  onStressTests(
    stressTests: StressTestOutcome[] | null,
    revision: number,
    scenarioId?: string,
  ): void;
  onError(error: EngineError, scenarioId?: string): void;
}

export interface EngineClient {
  run(inputs: PlanInputs, revision: number, scenarioId?: string, opts?: { tips?: boolean }): void;
  /** Ends a busy run without starting another; its replies are dropped. */
  stop?(): void;
  dispose(): void;
}

export function createEngineClient(
  makeWorker: () => WorkerLike,
  appVersion: string,
  callbacks: EngineCallbacks,
): EngineClient {
  let worker: WorkerLike | undefined;
  let latest: { revision: number; scenarioId: string } | undefined;
  let busy = false;

  function start(): WorkerLike {
    const w = makeWorker();
    w.onmessage = ({ data }) => {
      if (!latest || data.revision !== latest.revision || data.scenarioId !== latest.scenarioId) {
        return;
      }
      if (data.type === 'result') {
        callbacks.onResult(data.result, data.scenarioId);
      } else if (data.type === 'tips') {
        callbacks.onTips(data.tips, data.scenarioId);
      } else if (data.type === 'stressTests') {
        busy = false;
        callbacks.onStressTests(data.stressTests, data.revision, data.scenarioId);
      } else {
        busy = false;
        callbacks.onError(data.error, data.scenarioId);
      }
    };
    w.onerror = (event) => {
      busy = false;
      callbacks.onError(
        {
          revision: latest?.revision ?? 0,
          appVersion,
          kind: 'unexpected',
          message: event.message ?? 'The engine Worker failed',
        },
        latest?.scenarioId ?? 's1',
      );
    };
    return w;
  }

  return {
    run(inputs, revision, scenarioId = 's1', opts) {
      latest = { revision, scenarioId };
      if (worker && busy) {
        worker.terminate();
        worker = undefined;
      }
      worker ??= start();
      busy = true;
      worker.postMessage({
        type: 'run',
        inputs,
        revision,
        scenarioId,
        appVersion,
        ...(opts?.tips === false && { tips: false }),
      });
    },
    stop() {
      latest = undefined;
      if (worker && busy) {
        worker.terminate();
        worker = undefined;
      }
      busy = false;
    },
    dispose() {
      worker?.terminate();
      worker = undefined;
      busy = false;
    },
  };
}
