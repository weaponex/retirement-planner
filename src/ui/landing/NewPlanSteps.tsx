// New's two steps (UX4): one person or two, then the name or names. Start
// makes the plan and opens Household; Back returns to where New was pressed.
import { useState } from 'react';
import { usePlan } from '../../state/react';

export function NewPlanSteps({ onBack, onStarted }: { onBack(): void; onStarted(): void }) {
  const startPlan = usePlan((s) => s.startPlan);
  const [people, setPeople] = useState<1 | 2 | null>(null);
  const [names, setNames] = useState(['', '']);
  if (people === null) {
    return (
      <section className="card new-steps" aria-labelledby="new-who">
        <h1 id="new-who" className="display">
          Who is the plan for?
        </h1>
        <div className="new-choices">
          <button type="button" className="new-choice" onClick={() => setPeople(1)}>
            <b>Just me</b>
            <span className="note">One person, taxed alone.</span>
          </button>
          <button type="button" className="new-choice" onClick={() => setPeople(2)}>
            <b>The two of us</b>
            <span className="note">A couple, including the years after the first death.</span>
          </button>
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={onBack}>
            Back
          </button>
        </div>
      </section>
    );
  }
  const start = () => {
    startPlan({ people, names });
    onStarted();
  };
  return (
    <section className="card new-steps" aria-labelledby="new-names">
      <h1 id="new-names" className="display">
        {people === 1 ? 'What’s your name?' : 'What are your names?'}
      </h1>
      <form
        className="new-names"
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        {Array.from({ length: people }, (_, i) => (
          <div className="field" key={i}>
            <label htmlFor={`new-name-${i}`}>
              {people === 1 ? 'Your name' : i === 0 ? 'First name' : 'Second name'}
            </label>
            <input
              id={`new-name-${i}`}
              type="text"
              autoComplete="off"
              autoFocus={i === 0}
              value={names[i]}
              onChange={(e) => setNames((n) => n.map((x, k) => (k === i ? e.target.value : x)))}
            />
          </div>
        ))}
        <p className="note">Only used to label the plan. Leave blank if you prefer.</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => setPeople(null)}>
            Back
          </button>
          <button type="submit" className="btn-primary">
            Start
          </button>
        </div>
      </form>
    </section>
  );
}
