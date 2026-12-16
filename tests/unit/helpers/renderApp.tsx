// Renders the app with a plan store whose "Worker" runs the real engine at
// once, so screen tests see real results.
import { render } from '@testing-library/react';
import { loadConfig } from '../../../src/engine/config/load';
import { engineError, runPlan, runStressTests, runTips } from '../../../src/engine/index';
import type { PlanDraft } from '../../../src/state/draft';
import type { PlanFile } from '../../../src/state/scenarios';
import { PlanStoreContext } from '../../../src/state/react';
import { createPlanStore, type PlanStore } from '../../../src/state/store';
import { App } from '../../../src/ui/App';
import { TODAY } from './draftPlan';

export function renderApp(
  initial?: PlanDraft | PlanFile,
  /** `stress tests`: also post What if's stress tests (WI1). */
  options: { fail?: boolean; firstRun?: boolean; stressTests?: boolean } = {},
) {
  if (!options.firstRun) localStorage.setItem('rp.disclaimer.seen', '1');
  const store: PlanStore = createPlanStore({
    cfg: loadConfig(),
    now: () => TODAY,
    ...(initial && { initial }),
    // Client #1 (the open scenario) and, with 2 or more scenarios, client #2 (the
    // others, `tips: false`: the result, then the stress tests or null, so the
    // queue moves on).
    connect: (cb) => ({
      run(inputs, revision, scenarioId = 's1', opts) {
        if (options.fail) {
          cb.onError(engineError(new Error('boom'), revision, 'test'), scenarioId);
          return;
        }
        const result = runPlan(inputs, { revision, appVersion: 'test', today: TODAY });
        cb.onResult(result, scenarioId);
        if (opts?.tips !== false) cb.onTips(runTips(inputs, result), scenarioId);
        if (options.stressTests) cb.onStressTests(runStressTests(inputs), revision, scenarioId);
        else if (opts?.tips === false) cb.onStressTests(null, revision, scenarioId);
      },
      stop() {},
      dispose() {},
    }),
  });
  const view = render(
    <PlanStoreContext.Provider value={store}>
      <App />
    </PlanStoreContext.Provider>,
  );
  return { store, ...view };
}
