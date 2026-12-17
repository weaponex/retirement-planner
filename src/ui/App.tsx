// The app shell (design file 45; mockups Main, FirstRun): the header with the
// household's names, the tax-year chip and the plan buttons; the tab bar with
// the Results badge; the welcome screen for an empty plan; the footer
// disclaimer; the first-run dialog; and (stage 7) the sample plan and the
// notices about saving in the browser.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { toPlanFile, type PlanFile } from '../state/scenarios';
import { exportPlan, importPlan } from '../state/persistence/exportImport';
import { browserStorage } from '../state/persistence/storage';
import { usePlan, usePlanStore } from '../state/react';
import { emptyPlan } from '../state/defaults';
import { samplePlan } from '../state/samplePlan';
import type { TabId } from '../state/store';
import { bundledConfig } from './config';
import { DISCLAIMER } from './content/disclaimer';
import { ConfigNotice, TaxYearChip } from './results/ConfigNotice';
import { ResultsBadge } from './results/ResultsBadge';
import { ResultsBar } from './results/ResultsBar';
import { CreateScenario, ManageScenarios } from './scenarios/ManageScenarios';
import { SettingsScreen } from './settings/SettingsScreen';
import { AssetsTab } from './tabs/AssetsTab';
import { EstateTab } from './tabs/EstateTab';
import { HouseholdTab } from './tabs/HouseholdTab';
import { ResultsTab } from './tabs/ResultsTab';
import { SavingsTab } from './tabs/SavingsTab';
import { SpendingTab } from './tabs/SpendingTab';
import { WithdrawalsTab } from './tabs/WithdrawalsTab';

export const TABS: { id: TabId; label: string }[] = [
  { id: 'household', label: 'Household' },
  { id: 'savings', label: 'Savings' },
  { id: 'assets', label: 'Assets' },
  { id: 'spending', label: 'Spending' },
  { id: 'withdrawals', label: 'Withdrawals' },
  { id: 'estate', label: 'Estate' },
  { id: 'results', label: 'Results' },
];

/** The tabs that show the results bar (PH3, RA6, RA7): every tab but Results. */
const BAR_TABS = new Set<string>([
  'household',
  'savings',
  'assets',
  'spending',
  'withdrawals',
  'estate',
]);

const SEEN_KEY = 'rp.disclaimer.seen';

function seenDisclaimer(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function FirstRunDialog({ onClose }: { onClose(): void }) {
  return (
    <div className="dialog-backdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="first-run" className="dialog">
        <h2 id="first-run">Before you start</h2>
        <p>{DISCLAIMER}</p>
        <p>
          Tax and benefit amounts start at {bundledConfig().taxYear} values. You can change them in
          Settings.
        </p>
        <button
          type="button"
          className="btn-primary"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => {
            try {
              localStorage.setItem(SEEN_KEY, '1');
            } catch {
              // Private windows can refuse storage; the dialog shows again next time.
            }
            onClose();
          }}
        >
          I understand
        </button>
      </div>
    </div>
  );
}

type ImportState =
  | { kind: 'idle' }
  | { kind: 'refused'; message: string }
  | { kind: 'confirm'; name: string; file: PlanFile };

/**
 * Loads the made-up sample couple (design file 44). A plan already open is
 * replaced only after the user confirms, as for an import.
 */
function SampleButton({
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
function NewPlanButton({ className, onCleared }: { className: string; onCleared(): void }) {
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

/** With 2 or more scenarios, a confirmation says every one is replaced. */
function ReplacesAll() {
  const n = usePlan((s) => s.scenarios.length);
  return n >= 2 ? <> This replaces all {n} scenarios in this plan.</> : null;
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
        onClick={() => exportBackup(recovered.backupKey ?? 'rp.plan.v2.backup')}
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
function ImportButton({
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

function Welcome({ onStart }: { onStart(): void }) {
  return (
    <div className="welcome">
      <h1 className="display">Plan your retirement in Ontario, on your own or as a couple</h1>
      <p className="lead">
        Enter your ages, savings, pensions and spending, for one person or two. The planner works
        out, year by year, how much to withdraw from each account, the tax you pay, and what’s left
        at the end, in today’s dollars. For a couple, it plans the years after the first death too.
      </p>
      <div className="row">
        <SampleButton
          className="btn btn-large"
          onLoaded={onStart}
          label="Sample"
          title="Load a made-up couple, Alex and Sam, to see how the planner works"
        />
        <button
          type="button"
          className="btn-primary"
          title="Start an empty plan and enter your own details"
          onClick={onStart}
        >
          New
        </button>
        <ImportButton
          label="Import"
          className="btn btn-large"
          title="Open a plan file you exported earlier"
          onLoaded={onStart}
        />
      </div>
      <p className="note">
        The app cannot send what you enter over the network. Your plan is saved in this browser as
        you go; Export it to keep a copy anywhere else.
      </p>
    </div>
  );
}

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

/** True for a plan with nothing about the household yet, in every scenario. */
function useEmptyPlan(): boolean {
  return usePlan((s) =>
    s.scenarios
      .map((e) => (e.id === s.openScenarioId ? s.inputs : e.inputs))
      .every(
        (d) =>
          d.accounts.every((a) => !a.balanceToday) && d.spouses.every((x) => x.birthYear === null),
      ),
  );
}

/** "Alex and Sam", or "Alex" for one person, once a name of their own is entered; else null. */
function useHouseholdNames(): string | null {
  const names = usePlan((s) => s.inputs.spouses.map((x) => x.name?.trim() ?? '').join('|'));
  const [a, b] = names.split('|');
  const own = (n: string | undefined, i: number) => Boolean(n) && n !== `Spouse ${i + 1}`;
  // One person (Stage S): their name alone.
  if (b === undefined) return own(a, 0) ? a! : null;
  if (!own(a, 0) && !own(b, 1)) return null;
  return [a || 'Spouse 1', b || 'Spouse 2'].join(' and ');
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
  const [started, setStarted] = useState(false);
  const [firstRun, setFirstRun] = useState(() => !seenDisclaimer());
  const welcome = empty && !started && view !== 'settings';

  // A link to an input opens its tab, then focuses the field.
  useEffect(() => {
    if (!focus || view === 'settings') return;
    // A frame later, so a section the link opened has drawn its fields.
    const frame = requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-path="${focus}"]`);
      el?.scrollIntoView?.({ block: 'center' });
      el?.querySelector<HTMLElement>('input, select, button')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [view, focus]);

  // On a phone the tabs scroll sideways (PH2): keep the current one in view.
  useEffect(() => {
    document
      .querySelector<HTMLElement>('.tab-button.active')
      ?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [view]);

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-name display">Retirement planner</span>
        {view === 'settings' ? (
          <>
            <span className="header-crumb">Settings</span>
            <ScenarioControl withDot />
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
            <HouseholdNames />
            {!welcome && <ScenarioControl withDot={householdNames !== null} />}
            <PlanMenu>
              <TaxYearChip />
              <span className="spacer" />
              <NewPlanButton className="btn menu-new" onCleared={() => setStarted(false)} />
              <SampleButton className="btn menu-sample" onLoaded={() => setStarted(true)} />
              <ImportButton
                label="Import"
                className="btn menu-import"
                onLoaded={() => setStarted(true)}
              />
              {/* The landing page offers only Sample, New and Import (SC17). */}
              {!welcome && (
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
                    Export saves this plan as a file on this device. The file is not encrypted.
                  </p>
                </>
              )}
            </PlanMenu>
          </>
        )}
      </header>
      {view !== 'settings' && !welcome && (
        <nav className="tabs" aria-label="Plan">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={view === t.id ? 'page' : undefined}
              className={view === t.id ? 'tab-button active' : 'tab-button'}
              onClick={() => setView(t.id)}
            >
              {t.label}
              {t.id === 'results' && <ResultsBadge />}
            </button>
          ))}
        </nav>
      )}
      <SaveNotices />
      <ConfigNotice />
      <main>{welcome ? <Welcome onStart={() => setStarted(true)} /> : <View />}</main>
      {!welcome && BAR_TABS.has(view) && <ResultsBar />}
      <footer className="app-footer">
        <NotKeptNote />
        <span className="app-version">Version {__APP_VERSION__}</span>
      </footer>
      {firstRun && <FirstRunDialog onClose={() => setFirstRun(false)} />}
    </div>
  );
}
