// The plan buttons (UX4): Sample, New and Import, each replacing an open plan
// only after the user confirms, and the test for an empty plan.
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PlanFile } from '../state/scenarios';
import { importPlan } from '../state/persistence/exportImport';
import { usePlan } from '../state/react';
import { emptyPlan } from '../state/defaults';
import { samplePlan } from '../state/samplePlan';
import { bundledConfig } from './config';

type ImportState =
  | { kind: 'idle' }
  | { kind: 'refused'; message: string }
  | { kind: 'confirm'; name: string; file: PlanFile };

/**
 * Loads the made-up sample couple (design file 44). A plan already open is
 * replaced only after the user confirms, as for an import.
 */
export function SampleButton({
  className,
  onLoaded,
  label = 'Load sample plan',
  title = 'A made-up couple, Alex and Sam, to try the planner with',
}: {
  className: string;
  onLoaded(): void;
  label?: string;
  title?: string;
}) {
  const loadPlan = usePlan((s) => s.loadPlan);
  const empty = useEmptyPlan();
  const [confirm, setConfirm] = useState(false);
  const load = () => {
    loadPlan(samplePlan(bundledConfig()));
    setConfirm(false);
    onLoaded();
  };
  return (
    <>
      <button
        type="button"
        className={className}
        title={title}
        onClick={() => (empty ? load() : setConfirm(true))}
      >
        {label}
      </button>
      {confirm &&
        createPortal(
          <div className="dialog-backdrop">
            <div role="dialog" aria-modal="true" aria-labelledby="sample-title" className="dialog">
              <h2 id="sample-title">Replace this plan with the sample?</h2>
              <p>
                The sample plan, a made-up couple, replaces the plan open now and its copy saved in
                this browser. Export the plan open now first to keep it.
                <ReplacesAll />
              </p>
              <div className="row">
                <button type="button" className="btn-primary" onClick={load}>
                  Replace the plan
                </button>
                <button type="button" className="btn" onClick={() => setConfirm(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/**
 * Empties the plan and goes back to the welcome screen. Like the sample and an
 * import, it replaces a plan already open only after the user confirms.
 */
export function NewPlanButton({ className, onCleared }: { className: string; onCleared(): void }) {
  const loadPlan = usePlan((s) => s.loadPlan);
  const setView = usePlan((s) => s.setView);
  const empty = useEmptyPlan();
  const [confirm, setConfirm] = useState(false);
  const clear = () => {
    loadPlan(emptyPlan(bundledConfig()));
    setView('household');
    setConfirm(false);
    onCleared();
  };
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => (empty ? clear() : setConfirm(true))}
      >
        Start a new plan
      </button>
      {confirm &&
        createPortal(
          <div className="dialog-backdrop">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="new-plan-title"
              className="dialog"
            >
              <h2 id="new-plan-title">Start a new plan?</h2>
              <p>
                An empty plan replaces the plan open now and its copy saved in this browser,
                including any changes in Settings. Export the plan open now first to keep it.
                <ReplacesAll />
              </p>
              <div className="row">
                <button type="button" className="btn-primary" onClick={clear}>
                  Start a new plan
                </button>
                <button type="button" className="btn" onClick={() => setConfirm(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** With 2 or more scenarios, a confirmation says every one is replaced. */
export function ReplacesAll() {
  const n = usePlan((s) => s.scenarios.length);
  return n >= 2 ? <> This replaces all {n} scenarios in this plan.</> : null;
}

export function ImportButton({
  label,
  className,
  onLoaded,
  title,
}: {
  label: string;
  className: string;
  onLoaded(): void;
  title?: string;
}) {
  const loadPlan = usePlan((s) => s.loadPlan);
  const empty = useEmptyPlan();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<ImportState>({ kind: 'idle' });
  const load = (inputs: PlanFile) => {
    loadPlan(inputs);
    setState({ kind: 'idle' });
    onLoaded();
  };
  const close = () => setState({ kind: 'idle' });
  return (
    <>
      <button
        type="button"
        className={className}
        title={title}
        onClick={() => input.current?.click()}
      >
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="Plan file to import"
        style={{ display: 'none' }}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const r = importPlan(await file.text(), file.name);
          if (!r.ok) setState({ kind: 'refused', message: r.message });
          else if (empty) load(r.file);
          else setState({ kind: 'confirm', name: file.name, file: r.file });
        }}
      />
      {state.kind !== 'idle' &&
        createPortal(
          <div className="dialog-backdrop">
            <div role="dialog" aria-modal="true" aria-labelledby="import-title" className="dialog">
              <h2 id="import-title">
                {state.kind === 'refused' ? 'The plan could not be imported' : 'Replace this plan?'}
              </h2>
              {state.kind === 'refused' ? (
                <p>{state.message}</p>
              ) : (
                <p>
                  {state.name} replaces the plan open now, and its copy saved in this browser.
                  Export the plan open now first to keep it.
                  <ReplacesAll />
                </p>
              )}
              <div className="row">
                {state.kind === 'confirm' && (
                  <button type="button" className="btn-primary" onClick={() => load(state.file)}>
                    Replace the plan
                  </button>
                )}
                <button type="button" className="btn" onClick={close}>
                  {state.kind === 'confirm' ? 'Cancel' : 'Close'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/**
 * True for a plan with nothing about the household yet, in every scenario. A
 * name entered (New's second step) counts as something (UX4).
 */
export function useEmptyPlan(): boolean {
  return usePlan((s) =>
    s.scenarios
      .map((e) => (e.id === s.openScenarioId ? s.inputs : e.inputs))
      .every(
        (d) =>
          d.accounts.every((a) => !a.balanceToday) &&
          d.spouses.every(
            (x, i) =>
              x.birthYear === null && (!x.name?.trim() || x.name.trim() === `Spouse ${i + 1}`),
          ),
      ),
  );
}
