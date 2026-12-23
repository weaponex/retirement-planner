// The tabs' names, in order (UX11): one list for the tab bar, the sidebar and
// every screen that names a tab.
import type { TabId } from '../state/store';

export const TABS: { id: TabId; label: string }[] = [
  { id: 'household', label: 'Household' },
  { id: 'savings', label: 'Savings' },
  { id: 'assets', label: 'Assets' },
  { id: 'future', label: 'Future plans' },
  { id: 'spending', label: 'Spending' },
  { id: 'withdrawals', label: 'Retirement income' },
  { id: 'estate', label: 'Estate' },
  { id: 'results', label: 'Results' },
];

export const TAB_LABELS = Object.fromEntries(TABS.map((t) => [t.id, t.label])) as Record<
  TabId,
  string
>;
