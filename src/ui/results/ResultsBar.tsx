// The results bar at the bottom of an input tab on a phone (stage PH, PH3):
// whether spending is covered and the after-tax legacy, so an edit's effect
// is in sight; tapping it opens Results. Hidden on a desktop by the styles.
import { moneyShort } from '../../state/format';
import { usePlan } from '../../state/react';
import { useStatus } from '../hooks';

const MILLION = 1_000_000;

/** "$2.33M", or "$850k" under a million. */
export function moneyCompact(n: number): string {
  if (Math.abs(n) < MILLION) return moneyShort(n);
  return `${n < 0 ? '−' : ''}$${(Math.abs(n) / MILLION).toFixed(2)}M`;
}

interface BarText {
  dot: 'good' | 'bad' | 'quiet';
  /** The bold part, if any, then the rest. */
  lead?: string;
  rest: string;
}

export function ResultsBar() {
  const status = useStatus();
  const goals = usePlan((s) => s.result?.goals);
  const setView = usePlan((s) => s.setView);

  let t: BarText;
  if (status === 'incomplete') t = { dot: 'quiet', rest: 'Results need a few more inputs' };
  else if (status === 'error') t = { dot: 'bad', rest: 'The plan couldn’t be worked out' };
  else if (!goals) t = { dot: 'quiet', rest: 'Working out the plan…' };
  else {
    const legacy = `legacy ${moneyCompact(goals.legacy.afterTaxLegacyToday)}`;
    const spending = goals.spending.met
      ? 'Spending covered'
      : `Short from ${goals.spending.firstShortfallYear}`;
    t =
      status === 'updating'
        ? { dot: 'quiet', rest: `Updating… · was: ${spending.toLowerCase()}, ${legacy}` }
        : { dot: goals.spending.met ? 'good' : 'bad', lead: spending, rest: ` · ${legacy}` };
  }
  return (
    <button
      type="button"
      className={status === 'updating' ? 'results-bar updating' : 'results-bar'}
      aria-label={`${t.lead ?? ''}${t.rest}. Open Results`}
      onClick={() => setView('results')}
    >
      <span className={`results-bar-dot ${t.dot}`} aria-hidden="true" />
      <span className="results-bar-text">
        {t.lead && <b>{t.lead}</b>}
        {t.rest}
      </span>
      <span className="results-bar-go" aria-hidden="true">
        Results ›
      </span>
    </button>
  );
}
