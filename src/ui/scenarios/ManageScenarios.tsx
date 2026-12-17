// The scenario dialogs (design: Saved scenarios, part 7; SC17).
// - Create Scenario: with no scenario yet, asks for a name and gives it to the plan.
// - Manage Scenarios: one row per scenario with Load, Rename, Clone and Delete,
//   and a Close button. Clone copies that scenario (up to 3) and leaves the open
//   one open; the copy's row starts renaming.
// Escape closes either dialog; focus goes to its heading or field on open and
// back to the header's button on close (the caller does that).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePlan, usePlanStore } from '../../state/react';
import { MAX_SCENARIO_NAME, MAX_SCENARIOS } from '../../state/scenarios';

function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose(): void;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!document.activeElement?.closest('[role="dialog"]')) heading.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return createPortal(
    <div className="dialog-backdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="scenarios-title" className="dialog">
        <h2 id="scenarios-title" ref={heading} tabIndex={-1}>
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Names the plan's first scenario (SC17). */
export function CreateScenario({ onClose }: { onClose(): void }) {
  const openId = usePlan((s) => s.openScenarioId);
  const renameScenario = usePlan((s) => s.renameScenario);
  const [name, setName] = useState('');
  const [reason, setReason] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  return (
    <Dialog title="Create Scenario" onClose={onClose}>
      <form
        className="scenario-create"
        onSubmit={(e) => {
          e.preventDefault();
          const why = renameScenario(openId, name);
          if (why) setReason(why);
          else onClose();
        }}
      >
        <label htmlFor="scenario-create-name">Scenario name</label>
        <input
          id="scenario-create-name"
          ref={input}
          value={name}
          maxLength={MAX_SCENARIO_NAME + 10}
          onChange={(e) => {
            setName(e.target.value);
            setReason(undefined);
          }}
          aria-describedby={reason ? 'scenario-create-why' : undefined}
        />
        {reason && (
          <span id="scenario-create-why" className="message" role="alert">
            {reason}
          </span>
        )}
        <p className="note">The plan as it is now becomes this scenario.</p>
        <div className="row">
          <button type="submit" className="btn-primary">
            Create
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}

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
  const renameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renaming && renameInput.current && document.activeElement !== renameInput.current) {
      renameInput.current.focus();
      renameInput.current.select();
    }
  }, [renaming?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    if (!renaming) return;
    const reason = renameScenario(renaming.id, renaming.name);
    if (reason) setRenaming({ ...renaming, reason });
    else setRenaming(undefined);
  };
  const toDelete = scenarios.find((s) => s.id === deleting);
  const last = scenarios.length === 1;

  return (
    <Dialog title="Manage Scenarios" onClose={onClose}>
      {toDelete ? (
        <>
          <p>
            Delete “{toDelete.name}”?{' '}
            {last
              ? 'The plan keeps its inputs, with no scenario.'
              : "Its inputs are removed. This can't be undone."}
          </p>
          <div className="row">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                deleteScenario(toDelete.id);
                setDeleting(undefined);
                if (last) onClose();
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
                          aria-label={`Load ${s.name}`}
                          onClick={() => {
                            openScenario(s.id);
                            onClose();
                          }}
                        >
                          Load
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
                      {scenarios.length < MAX_SCENARIOS && (
                        <button
                          type="button"
                          className="link"
                          aria-label={`Clone ${s.name}`}
                          onClick={() => {
                            const id = newScenario(s.id, { open: false });
                            // The copy is "Scenario <n>"; its row starts renaming.
                            const name = store.getState().scenarios.find((x) => x.id === id)?.name;
                            if (id && name) setRenaming({ id, name });
                          }}
                        >
                          Clone
                        </button>
                      )}
                      <button
                        type="button"
                        className="link"
                        aria-label={`Delete ${s.name}`}
                        onClick={() => setDeleting(s.id)}
                      >
                        Delete
                      </button>
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
          {scenarios.length >= MAX_SCENARIOS && (
            <p className="note">A plan holds up to {MAX_SCENARIOS} scenarios.</p>
          )}
          <div className="row">
            <button type="button" className="btn-primary" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
