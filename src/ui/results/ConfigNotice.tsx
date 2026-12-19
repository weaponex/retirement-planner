// The config notices (UX7): shown only when they apply, and never on Settings,
// which states the tax year at its top.
import { usePlan } from '../../state/react';
import { configStatus } from '../../engine/config/load';
import { bundledConfig } from '../config';
import { FILTER_CHANGED, FILTER_UNCHECKED } from '../settings/SettingsScreen';

export function useConfigStatus() {
  const overrides = usePlan((s) => s.inputs.ruleOverrides);
  return configStatus(bundledConfig(), overrides ?? {}, new Date());
}

/** Rule values the user changed; the stress-test sizes are plan choices, not rules. */
export function changedRuleCount(overriddenKeys: readonly string[]): number {
  return overriddenKeys.filter((k) => !k.startsWith('planning.stress.')).length;
}

export function ConfigNotice() {
  const status = useConfigStatus();
  const view = usePlan((s) => s.view);
  const setView = usePlan((s) => s.setView);
  if (view === 'settings') return null;
  const unvalidated = status.unvalidatedKeys.length + status.unfetchedKeys.length;
  const changed = changedRuleCount(status.overriddenKeys);
  if (!status.outOfDate && unvalidated === 0 && changed === 0) return null;
  return (
    <>
      {(status.outOfDate || unvalidated > 0) && (
        <div className="notice" role="note">
          {status.outOfDate && `The default values are from tax year ${status.taxYear}. `}
          {unvalidated > 0 &&
            `${unvalidated} default value${unvalidated === 1 ? ' has' : 's have'} not been checked against the source yet. `}
          <button
            type="button"
            className="link"
            onClick={() => setView('settings', FILTER_UNCHECKED)}
          >
            See Settings
          </button>
        </div>
      )}
      {changed > 0 && (
        <div className="notice" role="note">
          You changed {changed} rule value{changed === 1 ? '' : 's'} ·{' '}
          <button
            type="button"
            className="link"
            onClick={() => setView('settings', FILTER_CHANGED)}
          >
            Review in Settings
          </button>
        </div>
      )}
    </>
  );
}
