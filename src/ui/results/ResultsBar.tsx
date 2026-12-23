// The results bar at the bottom of an input tab (stage PH, PH3; on a desktop
// too, RA6): how many goals are met, which are missed (UX17) and the after-tax
// legacy, so an edit's effect is in sight; clicking it opens Results.
import { moneyShort } from '../../state/format';
import { usePlan } from '../../state/react';
import { useStatus } from '../hooks';
import { goalStatuses, goalsSummary } from './goalStatus';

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
  const result = usePlan((s) => s.result);
  const stressTests = usePlan((s) => s.stressTests);
  const setView = usePlan((s) => s.setView);

  let t: BarText;
  if (status === 'incomplete') t = { dot: 'quiet', rest: 'Results need a few more inputs' };
  else if (status === 'error') t = { dot: 'bad', rest: 'The plan couldn’t be worked out' };
  else if (!result) t = { dot: 'quiet', rest: 'Working out the plan…' };
  else {
    const legacy = `legacy ${moneyCompact(result.goals.legacy.afterTaxLegacyToday)}`;
    const goals = goalsSummary(goalStatuses(result, stressTests));
    const missed = goals.missed.length > 0 ? ` · missed: ${goals.missed.join(', ')}` : '';
    const checking = goals.pending ? ' · checking the stress test…' : '';
    t =
      status === 'updating'
        ? { dot: 'quiet', rest: `Updating… · was: ${goals.text.toLowerCase()}, ${legacy}` }
        : {
            dot: !goals.met ? 'bad' : goals.pending ? 'quiet' : 'good',
            lead: goals.text,
            rest: `${missed}${checking} · ${legacy}`,
          };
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
