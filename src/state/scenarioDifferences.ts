// "What differs" between saved scenarios (design: Saved scenarios, part 6;
// SC8, G-SC4): every per-scenario field whose value differs, matched by id for
// accounts, DB pensions and owned assets and by key for spending categories.
// Values are raw; the screen formats them by `kind`.
import { kindOf, type DifferenceKind } from './differenceKinds';
import { ID_LISTS, type PlanDraft } from './draft';
import { fieldLabel, tabFor } from './labels';
import { isSharedPath, NOT_COMPARED, type ScenarioEntry } from './scenarios';
import type { TabId } from './store';

export interface ScenarioDifference {
  tab: TabId;
  label: string;
  path: string;
  kind: DifferenceKind;
  values: Record<string, unknown>;
}

/** Objects compared as one value: a list without ids, or a choice with several shapes. */
const WHOLE = [
  /\.mix$/,
  /^investing\.returnOverride$/,
  /\.renewals$/,
  /^spending\.phases$/,
  /^ownedAssets\.[^.]+\.sale$/,
];

/** Every compared leaf of a draft, by path. */
export function leaves(draft: PlanDraft): Map<string, unknown> {
  const out = new Map<string, unknown>();
  const walk = (node: unknown, path: string, key: string) => {
    if (path && WHOLE.some((r) => r.test(path))) {
      out.set(path, node);
      return;
    }
    if (Array.isArray(node)) {
      if ((ID_LISTS as readonly string[]).includes(key)) {
        for (const item of node as { id?: string }[]) {
          if (typeof item?.id === 'string') walk(item, `${path}.${item.id}`, '');
        }
      } else if (path === 'spouses') {
        node.forEach((s, i) => walk(s, `spouses.${i}`, ''));
      } else {
        out.set(path, node);
      }
      return;
    }
    if (node !== null && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k, k);
      return;
    }
    out.set(path, node);
  };
  walk(draft, '', '');
  return out;
}

/** The id-matched item a path belongs to (`accounts.<id>`), or undefined. */
function itemOf(path: string): string | undefined {
  const [list, id] = path.split('.');
  return (ID_LISTS as readonly string[]).includes(list!) && id ? `${list}.${id}` : undefined;
}

function skipped(path: string, modes: Set<string>): boolean {
  if (path === 'schemaVersion' || isSharedPath(path)) return true;
  if (NOT_COMPARED.some((n) => path === n || path.startsWith(`${n}.`))) return true;
  const last = path.split('.').at(-1);
  const item = itemOf(path);
  // Ids are matched on, not compared; an account's type and owner are in its id.
  if (last === 'id') return true;
  if (item?.startsWith('accounts.') && (last === 'type' || last === 'owner')) return true;
  if (item?.startsWith('ownedAssets.') && last === 'kind') return true;
  // Spending amounts count only in the mode every scenario uses.
  if (
    /^spending\.(categories|groupsMonthlyToday)\./.test(path) &&
    !(modes.size === 1 && modes.has('by_category'))
  ) {
    return true;
  }
  if (path === 'spending.monthlyTotalToday' && !(modes.size === 1 && modes.has('one_total')))
    return true;
  return false;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The differences between the scenarios, in walk order. Empty with one
 * scenario. Each entry is labelled from the open scenario's draft, or, for an
 * item not in it, from the first scenario that has it.
 */
export function scenarioDifferences(
  scenarios: readonly ScenarioEntry[],
  openId: string = scenarios[0]?.id ?? 's1',
): ScenarioDifference[] {
  if (scenarios.length < 2) return [];
  const ordered = [
    ...scenarios.filter((s) => s.id === openId),
    ...scenarios.filter((s) => s.id !== openId),
  ];
  const maps = new Map(ordered.map((s) => [s.id, leaves(s.inputs)]));
  const modes = new Set(ordered.map((s) => s.inputs.spending.mode));
  const paths: string[] = [];
  const seen = new Set<string>();
  for (const s of ordered) {
    for (const p of maps.get(s.id)!.keys()) {
      if (!seen.has(p)) {
        seen.add(p);
        paths.push(p);
      }
    }
  }
  const draftFor = (path: string): PlanDraft => {
    const item = itemOf(path);
    const has = (s: ScenarioEntry) =>
      !item || [...maps.get(s.id)!.keys()].some((p) => p.startsWith(`${item}.`));
    return (ordered.find(has) ?? ordered[0]!).inputs;
  };
  const out: ScenarioDifference[] = [];
  const itemsDone = new Set<string>();
  for (const path of paths) {
    if (skipped(path, modes)) continue;
    const item = itemOf(path);
    if (item) {
      // An item in some scenarios only is one entry, "only in <names>".
      const holders = ordered.filter((s) =>
        [...maps.get(s.id)!.keys()].some((p) => p.startsWith(`${item}.`)),
      );
      if (holders.length < ordered.length) {
        if (itemsDone.has(item)) continue;
        itemsDone.add(item);
        out.push({
          tab: tabFor(item, draftFor(item)),
          label: fieldLabel(`${item}.name`, draftFor(item)).replace(/(: name| name)$/, ''),
          path: item,
          kind: 'presence',
          values: Object.fromEntries(ordered.map((s) => [s.id, holders.includes(s)])),
        });
        continue;
      }
    }
    const values = Object.fromEntries(ordered.map((s) => [s.id, maps.get(s.id)!.get(path)]));
    const first = values[ordered[0]!.id];
    if (ordered.every((s) => same(values[s.id], first))) continue;
    out.push({
      tab: tabFor(path, draftFor(path)),
      label: fieldLabel(path, draftFor(path)),
      path,
      kind: kindOf(path) ?? 'text',
      values,
    });
  }
  return out;
}
