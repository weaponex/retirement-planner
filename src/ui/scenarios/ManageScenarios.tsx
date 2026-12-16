// Manage scenarios (design: Saved scenarios, part 7; Commit 4): one row per
// scenario with Open, Rename and Delete, and "New scenario (a copy of …)"
// while there are fewer than 3. Escape closes it; focus goes to its heading on
// open and back to the header's scenario button on close (the caller does that).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePlan, usePlanStore } from '../../state/react';
import { MAX_SCENARIO_NAME, MAX_SCENARIOS } from '../../state/scenarios';

export function ManageScenarios({ onClose }: { onClose(): void }) {
  const store = usePlanStore();
  const scenarios = usePlan((s) => s.scenarios);
  const openId = usePlan((s) => s.openScenarioId);
  const openScenario = usePlan((s) => s.openScenario);
  const newScenario = usePlan((s) => s.newScenario);
  const renameScenario = usePlan((s) => s.renameScenario);
  const deleteScenario = usePlan((s) => s.deleteScenario);
  const [renaming, setRenaming] = useState<{ id: string; name: string; reason?: string }>();
  const [deleting, setDeleting] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const renameInput = useRef<HTMLInputElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    heading.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (renaming && renameInput.current && document.activeElement !== renameInput.current) {
      renameInput.current.focus();
      renameInput.current.select();
    }
  }, [renaming?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const openName = scenarios.find((s) => s.id === openId)?.name ?? '';
  const save = () => {
    if (!renaming) return;
    const reason = renameScenario(renaming.id, renaming.name);
    if (reason) setRenaming({ ...renaming, reason });
    else setRenaming(undefined);
  };
  const toDelete = scenarios.find((s) => s.id === deleting);

  return createPortal(
    <div className="dialog-backdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="scenarios-title" className="dialog">
        <h2 id="scenarios-title" ref={heading} tabIndex={-1}>
          Scenarios
        </h2>
        {toDelete ? (
          <>
            <p>Delete “{toDelete.name}”? This can't be undone.</p>
            <div className="row">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  deleteScenario(toDelete.id);
                  setDeleting(undefined);
                }}
              >
                Delete
              </button>
              <button type="button" className="btn" onClick={() => setDeleting(undefined)}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <ul className="scenario-rows">
              {scenarios.map((s) => (
                <li key={s.id} className="scenario-row">
                  {renaming?.id === s.id ? (
                    <form
                      className="scenario-rename"
                      onSubmit={(e) => {
                        e.preventDefault();
                        save();
                      }}
                    >
                      <label htmlFor={`rename-${s.id}`} className="sr-only">
                        Name for {s.name}
                      </label>
                      <input
                        id={`rename-${s.id}`}
                        ref={renameInput}
                        value={renaming.name}
                        maxLength={MAX_SCENARIO_NAME + 10}
                        onChange={(e) => setRenaming({ id: s.id, name: e.target.value })}
                        aria-describedby={renaming.reason ? `rename-why-${s.id}` : undefined}
                      />
                      <button type="submit" className="btn">
                        Save
                      </button>
                      <button type="button" className="link" onClick={() => setRenaming(undefined)}>
                        Cancel
                      </button>
                      {renaming.reason && (
                        <span id={`rename-why-${s.id}`} className="message" role="alert">
                          {renaming.reason}
                        </span>
                      )}
                    </form>
                  ) : (
                    <>
                      <span className="scenario-name">
                        {s.name}
                        {s.id === openId && <span className="note"> (open)</span>}
                      </span>
                      <span className="scenario-actions">
                        {s.id !== openId && (
                          <button
                            type="button"
                            className="link"
                            onClick={() => {
                              openScenario(s.id);
                              onClose();
                            }}
                          >
                            Open
                          </button>
                        )}
                        <button
                          type="button"
                          className="link"
                          aria-label={`Rename ${s.name}`}
                          onClick={() => setRenaming({ id: s.id, name: s.name })}
                        >
                          Rename
                        </button>
                        {scenarios.length > 1 && (
                          <button
                            type="button"
                            className="link"
                            aria-label={`Delete ${s.name}`}
                            onClick={() => setDeleting(s.id)}
                          >
                            Delete
                          </button>
                        )}
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <div className="row">
              {scenarios.length < MAX_SCENARIOS && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const id = newScenario();
                    // The copy opens as "Scenario <n>"; its row starts renaming.
                    const name = store.getState().scenarios.find((x) => x.id === id)?.name;
                    if (id && name) setRenaming({ id, name });
                  }}
                >
                  New scenario (a copy of {openName})
                </button>
              )}
              <button type="button" className="btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
