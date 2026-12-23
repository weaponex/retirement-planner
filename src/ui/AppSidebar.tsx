// The app's sidebar (design: Simpler screens, UX14): the app name and the
// plan's tabs. On a desktop it is a column on the left; on a phone the name is
// hidden (the header shows it) and the tabs scroll sideways under the header
// (PH2). The app's version is at the bottom, always in sight on a desktop
// (UX17). The tabs keep their names and the "Plan" navigation landmark.
import type { ComponentType } from 'react';
import {
  Banknote,
  CalendarRange,
  ChartColumn,
  House,
  PiggyBank,
  ScrollText,
  Users,
  Wallet,
  type LucideProps,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlan } from '../state/react';
import type { TabId } from '../state/store';
import { Logo } from './Logo';
import { ResultsBadge } from './results/ResultsBadge';

const ICONS: Record<TabId, ComponentType<LucideProps>> = {
  household: Users,
  savings: PiggyBank,
  assets: House,
  future: CalendarRange,
  spending: Wallet,
  withdrawals: Banknote,
  estate: ScrollText,
  results: ChartColumn,
};

export function AppSidebar({ tabs }: { tabs: { id: TabId; label: string }[] }) {
  const view = usePlan((s) => s.view);
  const setView = usePlan((s) => s.setView);
  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <Logo />
        <span className="display">Retirement planner</span>
      </div>
      <nav className="tabs" aria-label="Plan">
        {tabs.map((t) => {
          const Icon = ICONS[t.id];
          const on = view === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-current={on ? 'page' : undefined}
              className={cn('tab-button', on && 'active')}
              onClick={() => setView(t.id)}
            >
              <Icon className="tab-icon" aria-hidden="true" />
              {t.label}
              {t.id === 'results' && <ResultsBadge />}
            </button>
          );
        })}
      </nav>
      <p className="sidebar-version">Version {__APP_VERSION__}</p>
    </aside>
  );
}
