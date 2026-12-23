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
  const seeSettings = (
    <button type="button" className="link" onClick={() => setView('settings', FILTER_UNCHECKED)}>
      See Settings
    </button>
  );
  return (
    <div className="notice config-notice" role="note">
      {status.outOfDate && (
        <p>
          The default values are from tax year {status.taxYear}. {seeSettings}
        </p>
      )}
      {unvalidated > 0 && (
        <p>
          {unvalidated} default value{unvalidated === 1 ? ' has' : 's have'} not been checked
          against the source yet. {seeSettings}
        </p>
      )}
      {changed > 0 && (
        <p>
          You changed {changed} rule value{changed === 1 ? '' : 's'} ·{' '}
          <button
            type="button"
            className="link"
            onClick={() => setView('settings', FILTER_CHANGED)}
          >
            Review in Settings
          </button>
        </p>
      )}
    </div>
  );
}
