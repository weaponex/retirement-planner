// The app shell (design file 45; UX4, UX14): the header with the household's
// names, the scenario control and the plan menu; the sidebar of tabs; the
// landing page and New's steps for an empty plan; the footer and the "How this
// works" page (HW1); and (stage 7) the notices about saving in the browser.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toPlanFile } from '../state/scenarios';
import { exportPlan } from '../state/persistence/exportImport';
import { BACKUP_KEY, browserStorage } from '../state/persistence/storage';
import { usePlan, usePlanStore } from '../state/react';
import { DISCLAIMER } from './content/disclaimer';
import { ConfigNotice } from './results/ConfigNotice';
import { ResultsBar } from './results/ResultsBar';
import { AppSidebar } from './AppSidebar';
import { Logo } from './Logo';
import { LinkIcon } from './inputs/LinkIcon';
import { followVisibleArea } from './keyboard';
import { useHouseholdNames } from './common';
import { usePhone } from './phone';
import { HOW, type EntryId } from './content/howItWorks';
import { HowItWorksContext } from './howItWorks/context';
import { HowItWorks } from './howItWorks/HowItWorks';
import { Landing } from './landing/Landing';
import { NewPlanSteps } from './landing/NewPlanSteps';
import { ImportButton, NewPlanButton, SampleButton, useEmptyPlan } from './planButtons';
import { CreateScenario, ManageScenarios } from './scenarios/ManageScenarios';
import { SettingsScreen } from './settings/SettingsScreen';
import { AssetsTab } from './tabs/AssetsTab';
import { FuturePlansTab } from './tabs/FuturePlansTab';
import { EstateTab } from './tabs/EstateTab';
import { HouseholdTab } from './tabs/HouseholdTab';
import { ResultsTab } from './tabs/ResultsTab';
import { SavingsTab } from './tabs/SavingsTab';
import { SpendingTab } from './tabs/SpendingTab';
import { WithdrawalsTab } from './tabs/WithdrawalsTab';
import { TABS } from './tabLabels';

export { TABS } from './tabLabels';

/** The tabs that show the results bar (PH3, RA6, RA7): every tab but Results. */
const BAR_TABS = new Set<string>([
  'household',
  'savings',
  'assets',
  'future',
  'spending',
  'withdrawals',
  'estate',
]);

/**
 * Saving in the browser (stage 7): a notice when a save failed, and the offer
 * when another tab saved the plan.
 */
/**
 * A quiet line when the browser won't promise to keep the data (P4): Chrome
 * declines for most sites a person hasn't bookmarked or installed, so this is
 * a reminder, not an alarm.
 */
function NotKeptNote() {
  const notKept = usePlan((s) => s.saveProblem?.kind === 'not_kept');
  return notKept ? (
    <span className="not-kept">
      This browser may clear saved plans when it needs space; Export keeps a copy.
    </span>
  ) : null;
}

/** True for Safari (not Chrome, Android, or Chrome or Firefox on iOS). */
export function isSafari(userAgent: string): boolean {
  return /^((?!chrome|android|crios|fxios).)*safari/i.test(userAgent);
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** SC15: Safari may delete a site's data after 7 days without a visit. */
export function SafariReminder({ userAgent, now }: { userAgent: string; now: () => Date }) {
  const changed = usePlan((s) => s.changedSinceExport);
  const exported = usePlan((s) => s.lastExportedAt);
  if (!isSafari(userAgent) || !changed) return null;
  if (exported && now().getTime() - Date.parse(exported) <= WEEK_MS) return null;
  return (
    <div className="notice">
      Safari may delete this plan if the site isn’t visited for 7 days.{' '}
      <ExportButton className="link" label="Export a copy" />.
    </div>
  );
}

/** Downloads the unreadable save exactly as it was kept. */
function exportBackup(key: string) {
  const text = browserStorage()?.getItem(key);
  if (!text) return;
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `retirement-plan-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function RecoveredNotice() {
  const recovered = usePlan((s) => s.recovered);
  const dismiss = usePlan((s) => s.dismissRecovered);
  if (!recovered) return null;
  const someKept = recovered.message === undefined;
  return (
    <div className="notice" role="alert">
      {someKept
        ? `Your saved plan couldn’t be fully read. A copy was kept. Left out: ${recovered.leftOut.join(', ')}.`
        : `Your saved plan couldn’t be read (${recovered.message}). A copy was kept, and a new plan was started.`}
      {recovered.notCopied && ' An older copy is already kept; this one wasn’t copied.'}{' '}
      <button
        type="button"
        className="link"
        onClick={() => exportBackup(recovered.backupKey ?? BACKUP_KEY)}
      >
        Export the copy
      </button>{' '}
      <button type="button" className="link" onClick={dismiss}>
        Close
      </button>
    </div>
  );
}

function SaveNotices({
  userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent,
  now = () => new Date(),
}: {
  userAgent?: string;
  now?: () => Date;
}) {
  const problem = usePlan((s) => s.saveProblem);
  const other = usePlan((s) => s.otherTabPlan);
  const answer = usePlan((s) => s.answerOtherTab);
  const many = usePlan((s) => s.scenarios.length >= 2);
  return (
    <>
      <RecoveredNotice />
      {problem?.kind === 'invalid' && (
        <div className="notice" role="alert">
          This plan couldn’t be saved: {problem.message}. Your last save is kept.
        </div>
      )}
      <SafariReminder userAgent={userAgent} now={now} />
      {problem?.kind === 'failed' && (
        <div className="notice" role="alert">
          This browser couldn’t save your plan (storage is full or turned off, as in some private
          windows). <ExportButton className="link" label="Export it" /> to keep a copy.
        </div>
      )}
      {other && (
        <div className="notice other-tab" role="alert">
          {many
            ? 'Another tab changed this plan’s scenarios. Reload them, or keep this version.'
            : 'This plan was changed in another tab.'}{' '}
          <span className="other-tab-actions">
            <button type="button" className="link" onClick={() => answer('reload')}>
              Reload it
            </button>
            <span className="wide-only"> or </span>
            <button type="button" className="link" onClick={() => answer('keep')}>
              keep this version
            </button>
            <span className="wide-only">.</span>
          </span>
        </div>
      )}
    </>
  );
}

/**
 * Loads an exported plan (AR2-X2). A plan already open is replaced only after
 * the user confirms, since it is not saved anywhere else.
 */
/** Saves the plan as a file (AR2-X1): the browser downloads it; nothing is sent anywhere. */
function ExportButton({
  className = 'btn',
  label = 'Export',
}: {
  className?: string;
  label?: string;
}) {
  const store = usePlanStore();
  const [problem, setProblem] = useState<string | undefined>();
  return (
    <>
      <button
        type="button"
        className={className}
        title="Save this plan as a file on this computer. The file is not encrypted."
        onClick={() => {
          const now = new Date();
          const file = exportPlan(
            toPlanFile(store.getState(), {
              appVersion: __APP_VERSION__,
              disclaimer: DISCLAIMER,
              now,
            }),
            { appVersion: __APP_VERSION__, disclaimer: DISCLAIMER, now },
          );
          const url = URL.createObjectURL(new Blob([file.text], { type: 'application/json' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = file.name;
          link.click();
          URL.revokeObjectURL(url);
          // Export is never refused (SC7): a plan that fails the check is written as it is.
          setProblem(file.problem);
          store.getState().markExported(now);
        }}
      >
        {label}
      </button>
      {problem && <span className="note export-problem">Exported with a problem: {problem}.</span>}
    </>
  );
}

function View() {
  const view = usePlan((s) => s.view);
  switch (view) {
    case 'household':
      return <HouseholdTab />;
    case 'savings':
      return <SavingsTab />;
    case 'assets':
      return <AssetsTab />;
    case 'future':
      return <FuturePlansTab />;
    case 'spending':
      return <SpendingTab />;
    case 'withdrawals':
      return <WithdrawalsTab />;
    case 'estate':
      return <EstateTab />;
    case 'results':
      return <ResultsTab />;
    default:
      return <SettingsScreen />;
  }
}

function HouseholdNames() {
  const names = useHouseholdNames();
  return names ? <span className="household-names">{names}</span> : null;
}

/**
 * The scenario part of the header (SC17). With no scenario yet, a "Create
 * Scenario" button that asks for a name; after that, the open scenario's name
 * and a "Manage Scenarios" button that opens the list.
 */
function ScenarioControl({ withDot }: { withDot: boolean }) {
  const name = usePlan((s) => s.scenarios.find((e) => e.id === s.openScenarioId)?.name ?? '');
  const many = usePlan((s) => s.scenarios.length >= 2);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus());
  };
  return (
    <span className="scenario-control">
      {withDot && name && (
        <span className="scenario-dot" aria-hidden="true">
          ·
        </span>
      )}
      {name && <span className="scenario-name-head">{name}</span>}
      {many && (
        <span className="shared-key">
          <LinkIcon /> Same in every scenario
        </span>
      )}
      <button
        ref={button}
        type="button"
        className="btn scenario-button"
        onClick={() => setOpen(true)}
      >
        {name ? 'Manage Scenarios' : 'Create Scenario'}
      </button>
      {open && (name ? <ManageScenarios onClose={close} /> : <CreateScenario onClose={close} />)}
    </span>
  );
}

/**
 * A phone's scenario bar, under the header (PH10): the open scenario's whole
 * name, and the scenario list behind it. With no scenario yet, it asks for a name.
 */
function ScenarioBar() {
  const name = usePlan((s) => s.scenarios.find((e) => e.id === s.openScenarioId)?.name ?? '');
  const many = usePlan((s) => s.scenarios.length >= 2);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus());
  };
  return (
    <>
      <button ref={button} type="button" className="scenario-bar" onClick={() => setOpen(true)}>
        {name ? (
          <>
            <span className="scenario-bar-text">
              <small>Scenario</small> <span className="scenario-name-head">{name}</span>
            </span>{' '}
            <span className="scenario-bar-go">
              {many ? 'Switch' : 'Manage'} <span aria-hidden="true">▾</span>
            </span>
          </>
        ) : (
          <span className="scenario-bar-go">
            <span aria-hidden="true">+ </span>Name this scenario
          </span>
        )}
      </button>
      {open && (name ? <ManageScenarios onClose={close} /> : <CreateScenario onClose={close} />)}
    </>
  );
}

/**
 * The plan buttons (PH1). On a desktop they sit in the header as they are; on
 * a phone they fold behind a ⋯ button and open as a menu. The menu closes on a
 * choice, a tap outside it or Escape.
 */
function PlanMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return (
    <div className="plan-menu" ref={ref}>
      <button
        type="button"
        className="btn menu-toggle"
        aria-label="Plan menu"
        aria-expanded={open}
        aria-controls="plan-menu-items"
        onClick={() => setOpen((o) => !o)}
      >
        ⋯
      </button>
      <div
        id="plan-menu-items"
        className={open ? 'plan-menu-items open' : 'plan-menu-items'}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) setOpen(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function App() {
  const view = usePlan((s) => s.view);
  const focus = usePlan((s) => s.focus);
  const setView = usePlan((s) => s.setView);
  const empty = useEmptyPlan();
  const householdNames = useHouseholdNames();
  // 'landing' until the user starts; 'new' while New's steps show (UX4).
  const [mode, setMode] = useState<'landing' | 'new' | 'started'>('landing');
  // The "How this works" page, when open, and the entry it opened at (HW7).
  const [how, setHow] = useState<{ entry?: EntryId | undefined } | null>(null);
  const openHow = useCallback((entry?: EntryId) => setHow({ entry }), []);
  const phone = usePhone();
  const many = usePlan((s) => s.scenarios.length >= 2);
  useEffect(() => followVisibleArea(), []);
  const welcome = empty && mode !== 'started' && view !== 'settings';
  const setStarted = (on: boolean) => setMode(on ? 'started' : 'landing');

  // A link to an input opens its tab, then focuses the field.
  useEffect(() => {
    if (!focus || view === 'settings') return;
    // A frame later, so a section the link opened has drawn its fields.
    const frame = requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-path="${focus}"]`);
      el?.scrollIntoView?.({ block: 'center' });
      (
        el?.querySelector<HTMLElement>('[data-focus]') ??
        el?.querySelector<HTMLElement>('input, select, button')
      )?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [view, focus]);

  // On a phone the tabs scroll sideways (PH2): keep the current one in view.
  useEffect(() => {
    document
      .querySelector<HTMLElement>('.tab-button.active')
      ?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [view]);

  // The sidebar holds the tabs (UX14); the landing page and Settings have none.
  const sidebar = view !== 'settings' && !welcome;
  return (
    <HowItWorksContext.Provider value={openHow}>
      <div className={sidebar ? 'app with-sidebar' : 'app'}>
        {sidebar && <AppSidebar tabs={TABS} />}
        <div className="app-body">
          <header className="app-header">
            {phone ? (
              // Who the plan is for takes the app name's place (PH10).
              <>
                <Logo />
                {view !== 'settings' && (
                  <span className={householdNames ? 'phone-title' : 'phone-title display'}>
                    {(!welcome && householdNames) || 'Retirement planner'}
                  </span>
                )}
              </>
            ) : (
              <span className="app-name display">
                <Logo /> Retirement planner
              </span>
            )}
            {view === 'settings' ? (
              <>
                <span className="header-crumb">Settings</span>
                {!phone && <ScenarioControl withDot />}
                <span className="spacer" />
                <button
                  type="button"
                  className="btn back-to-plan"
                  aria-label="Back to plan"
                  onClick={() => setView('household')}
                >
                  <span className="wide-only">Back to plan</span>
                  <span className="phone-only">‹ Plan</span>
                </button>
              </>
            ) : (
              <>
                {!phone && <HouseholdNames />}
                {!welcome && !phone && <ScenarioControl withDot={householdNames !== null} />}
                {/* The landing page has its own buttons (UX4). */}
                {!welcome && (
                  <PlanMenu>
                    <span className="spacer" />
                    <NewPlanButton className="btn menu-new" onCleared={() => setMode('new')} />
                    <SampleButton className="btn menu-sample" onLoaded={() => setStarted(true)} />
                    <ImportButton
                      label="Import"
                      className="btn menu-import"
                      onLoaded={() => setStarted(true)}
                    />
                    {
                      <>
                        <ExportButton className="btn menu-export" />
                        <button
                          type="button"
                          className="btn menu-settings"
                          onClick={() => setView('settings')}
                        >
                          Settings
                        </button>
                        <p className="note phone-only">
                          Export saves this plan as a file on this device. The file is not
                          encrypted.
                        </p>
                      </>
                    }
                  </PlanMenu>
                )}
              </>
            )}
          </header>
          {phone && !welcome && <ScenarioBar />}
          <SaveNotices />
          <ConfigNotice />
          <main>
            {/* On a phone the shared fields' key sits with the fields it explains (PH10). */}
            {phone && many && !welcome && (
              <p className="shared-key">
                <LinkIcon /> Purple boxes are the same in every scenario
              </p>
            )}
            {!welcome ? (
              <View />
            ) : mode === 'new' ? (
              <NewPlanSteps
                onBack={() => setMode('landing')}
                onStarted={() => setMode('started')}
              />
            ) : (
              <Landing onNew={() => setMode('new')} onStarted={() => setMode('started')} />
            )}
          </main>
          {!welcome && BAR_TABS.has(view) && <ResultsBar />}
          <footer className="app-footer">
            <NotKeptNote />
            <span className="app-version">Version {__APP_VERSION__}</span>
            <button type="button" className="link about-link" onClick={() => openHow()}>
              {HOW.name}
            </button>
          </footer>
        </div>
        {how && <HowItWorks entry={how.entry} onClose={() => setHow(null)} />}
      </div>
    </HowItWorksContext.Provider>
  );
}
