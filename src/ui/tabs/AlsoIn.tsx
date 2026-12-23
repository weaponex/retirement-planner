// "Also in": copies an event, a policy or a property bought later to other scenarios (EV16).
import { useState } from 'react';
import type { PlanDraft } from '../../state/draft';
import { usePlan } from '../../state/react';
import { FormSection } from '../inputs/FormRows';

/** "Also in": copy what is open to other scenarios (EV16). */
export function AlsoIn({ what }: { what: { eventId: string } | { assetId: string } }) {
  const scenarios = usePlan((s) => s.scenarios);
  const open = usePlan((s) => s.openScenarioId);
  const draft = usePlan((s) => s.inputs);
  const copy = usePlan((s) => s.copyToScenarios);
  const [picked, setPicked] = useState<string[]>([]);
  const [refused, setRefused] = useState<{ scenarioId: string; why: string }[]>([]);
  const others = scenarios.filter((e) => e.id !== open);
  if (others.length === 0) return null;
  const mine =
    'eventId' in what
      ? (draft.futureEvents ?? []).find((x) => x.id === what.eventId)
      : (draft.ownedAssets ?? []).find((x) => x.id === what.assetId);
  const stateIn = (inputs: PlanDraft) => {
    const theirs =
      'eventId' in what
        ? (inputs.futureEvents ?? []).find((x) => x.id === what.eventId)
        : (inputs.ownedAssets ?? []).find((x) => x.id === what.assetId);
    if (!theirs) return "doesn't have it";
    return JSON.stringify(theirs) === JSON.stringify(mine) ? 'has it' : 'has a different version';
  };
  return (
    <FormSection title="Also in" side="Copies it as it is now">
      {others.map((e) => (
        <label key={e.id} className="fp-also-row">
          <input
            type="checkbox"
            checked={picked.includes(e.id)}
            onChange={(ev) =>
              setPicked(ev.target.checked ? [...picked, e.id] : picked.filter((x) => x !== e.id))
            }
          />
          {e.name || 'Scenario'}
          <span className="note">
            · {refused.find((r) => r.scenarioId === e.id)?.why ?? stateIn(e.inputs)}
          </span>
        </label>
      ))}
      <div>
        <button
          type="button"
          className="btn"
          disabled={picked.length === 0}
          onClick={() => {
            setRefused(copy(what, picked));
            setPicked([]);
          }}
        >
          Copy
        </button>
      </div>
    </FormSection>
  );
}
