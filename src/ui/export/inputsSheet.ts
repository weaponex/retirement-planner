// The workbook's Inputs sheet (A17): everything entered, in the order of the
// app's tabs and under the names the screens use. The last column keeps each
// row's place in the plan file, so a figure can be traced back to it.
import type { PlanInputs } from '../../engine/types';
import { kindOf } from '../../state/differenceKinds';
import type { PlanDraft } from '../../state/draft';
import { fieldLabel } from '../../state/labels';
import { PRESETS } from '../content/explanations';
import { formatDifference } from '../results/differenceFormat';
import { ruleName } from '../settings/names';
import { STYLE, type Cell, type Sheet } from './xlsx';

type Node = Record<string, unknown>;

const SECTIONS: readonly [title: string, starts: string[]][] = [
  ['People', ['planStartYear', 'spouses']],
  ['Savings', ['accounts', 'dbPensions', 'investing']],
  ['Spending', ['spending']],
  ['Property', ['ownedAssets']],
  ['Future plans', ['futureEvents']],
  ['Retirement income', ['withdrawal']],
  ['Estate', ['estate']],
  ['Tax and benefit rules changed by hand', ['ruleOverrides']],
];

const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v);

/** A timing at an age or an event ("when Alex is 75, 2040"); a plain year has its own row. */
function timing(v: unknown, draft: PlanDraft): string | undefined {
  if (!isNode(v)) return undefined;
  if (typeof v.age === 'number' && typeof v.spouse === 'number') {
    const s = draft.spouses[v.spouse];
    const who = s?.name?.trim() || (draft.spouses.length === 1 ? 'you' : `Spouse ${v.spouse + 1}`);
    return `when ${who} ${who === 'you' ? 'are' : 'is'} ${v.age}, ${Number(s?.birthYear) + v.age}`;
  }
  if (v.atFirstDeath === true) return 'at the first death';
  if (v.whenCareStarts === true) return 'when care starts';
  return undefined;
}

/** What a money amount is for: a month, a year, or once. */
function unitOf(path: string): string {
  if (/(annual\w*|Annual\w*|Year)Today$|premiumYear$|grossPayToday$/.test(path)) return '$ a year';
  if (
    /Monthly\w*$|monthly\w*$|cppAt(65|Start)Today$|laterOverrideToday\.\d$|groupsMonthlyToday\./.test(
      path,
    )
  )
    return '$ a month';
  return '$';
}

type Account = PlanInputs['accounts'][number];

/** An account with nothing in it and nothing going in. */
const isEmpty = (a: Account) =>
  a.balanceToday === 0 &&
  a.annualContributionToday === 0 &&
  (a.employerContributionToday ?? 0) === 0;

/** Kept in the plan file, but nothing an advisor could use, or not used by this plan. */
function leftOut(path: string, value: unknown, inputs: PlanInputs): boolean {
  const sp = inputs.spending;
  const parts = path.split('.');
  if (path === 'schemaVersion' || parts.at(-1) === 'id' || parts.at(-1) === 'defaultTaxYear')
    return true;
  // The label already names the owner, the property or the plan.
  if (/^accounts\.[^.]+\.(type|owner)$/.test(path)) return true;
  if (/^(dbPensions\.[^.]+\.owner|(ownedAssets|futureEvents)\.[^.]+\.name)$/.test(path))
    return true;
  if (/^futureEvents\.[^.]+\.winters$/.test(path)) return true;
  if (/^futureEvents\.[^.]+\.kind$/.test(path)) return !String(value).startsWith('extra_');
  if (/^accounts\.[^.]+$/.test(path)) return isEmpty(value as Account);
  // The mix itself says more than its name.
  if (/^accounts\.[^.]+\.mixId$/.test(path))
    return inputs.accounts.find((a) => a.id === parts[1])?.mix !== undefined;
  if (path === 'investing.mixId') return true;
  if (path === 'investing.mix')
    return inputs.investing.presetId === 'own_mix' && inputs.accounts.every((a) => a.mix);
  if (path === 'spending.monthlyTotalToday') return sp.mode !== 'one_total';
  if (/^spending\.(categories|groupsMonthlyToday)\./.test(path))
    return sp.mode === 'one_total' || value === 0;
  if (path === 'investing.customFee') return inputs.investing.feeLevel !== 'custom';
  if (path === 'withdrawal.bracketLevel') return inputs.withdrawal.strategyId !== 'fill_brackets';
  return false;
}

/** One input's value cell and unit. */
function valueOf(path: string, value: unknown, draft: PlanDraft): [Cell, string] {
  const kind = kindOf(path);
  const n = Number(value);
  if (path.endsWith('.sexAtBirth')) return [value === 'F' ? 'Female' : 'Male', ''];
  if (path === 'investing.mixFromAccount') return ['Yes', ''];
  if (path === 'investing.presetId')
    return [PRESETS[value as keyof typeof PRESETS]?.title ?? 'Each account keeps its own mix', ''];
  if (kind === 'year-as-age') return [`${formatDifference(kind, path, value, draft)}, in ${n}`, ''];
  if (/^spending\.phases\.\d\.fromYear$/.test(path)) return [n, 'years after first retirement'];
  if (typeof value === 'boolean') return [value ? 'Yes' : 'No', ''];
  if (kind === 'money' || /\.laterOverrideToday\.\d$/.test(path))
    return [{ v: n, s: STYLE.money }, unitOf(path)];
  if (kind === 'percent') return [{ v: n / 100, s: STYLE.percent }, ''];
  if (kind === 'fraction') return [{ v: n, s: STYLE.percent }, ''];
  if (kind === 'list')
    return [{ v: formatDifference(kind, path, value, draft), s: STYLE.wrap }, ''];
  if (kind === 'choice') return [formatDifference(kind, path, value, draft), ''];
  return [typeof value === 'number' ? value : String(value), ''];
}

/** "Renovation 2: cost" for a second property or plan of the same name. */
function numbered(path: string, label: string, draft: PlanDraft): string {
  const [list, id] = path.split('.');
  if (list !== 'ownedAssets' && list !== 'futureEvents') return label;
  const nameOf = (x: string) => fieldLabel(`${list}.${x}.id`, draft).replace(/: id$/, '');
  const name = nameOf(id!);
  const same = (draft[list] ?? []).map((x) => x.id).filter((x) => nameOf(x) === name);
  const n = same.indexOf(id!) + 1;
  return n > 1 ? `${name} ${n}${label.slice(name.length)}` : label;
}

/** Every input that counts, as [label, value, unit, place in the plan file], by its top field. */
function inputRows(inputs: PlanInputs): Map<string, Cell[][]> {
  // The run's inputs are a draft with every needed field filled in.
  const draft = inputs as unknown as PlanDraft;
  const out = new Map<string, Cell[][]>();
  const add = (
    path: string,
    cells: [Cell, string],
    label = numbered(path, fieldLabel(path, draft), draft),
  ) => {
    const top = path.split('.')[0]!;
    if (!out.has(top)) out.set(top, []);
    out.get(top)!.push([label, ...cells, path]);
  };
  const walk = (v: unknown, path: string) => {
    if (v === null || v === undefined || leftOut(path, v, inputs)) return;
    const when = timing(v, draft);
    if (when) return add(path, [when, '']);
    if (/^ruleOverrides\.(.+)$/.test(path)) {
      const value = (v as { value: unknown }).value;
      const cell = typeof value === 'number' ? value : JSON.stringify(value);
      return add(path, [cell, ''], ruleName(path.slice('ruleOverrides.'.length)));
    }
    // A mix and expected returns are one row each: "Canadian stocks 20%, bonds 40%".
    if (/(^|\.)(mix|returnOverride)$/.test(path)) return add(path, valueOf(path, v, draft));
    if (Array.isArray(v)) {
      v.forEach((x, i) => walk(x, `${path}.${isNode(x) && 'id' in x ? String(x.id) : i}`));
    } else if (isNode(v)) {
      for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
    } else add(path, valueOf(path, v, draft));
  };
  walk(inputs, '');
  return out;
}

export function inputsSheet(name: string, inputs: PlanInputs): Sheet {
  const byTop = inputRows(inputs);
  const rows: Cell[][] = [
    ['Input', 'Value', 'Unit', 'In the plan file'].map((v) => ({ v, s: STYLE.header })),
    [
      'Amounts are in today’s dollars. Money owed, what was paid and insurance benefits are as on the statement.',
    ],
  ];
  for (const [title, tops] of SECTIONS) {
    const lines = tops.flatMap((t) => byTop.get(t) ?? []);
    if (lines.length === 0) continue;
    rows.push([], [{ v: title, s: STYLE.bold }], ...lines);
    if (title === 'Savings' && inputs.accounts.some(isEmpty))
      rows.push(['Empty accounts aren’t listed.']);
    if (title === 'Spending' && inputs.spending.mode === 'by_category')
      rows.push(['Categories left at $0 aren’t listed.']);
  }
  return { name, rows, widths: [58, 40, 28, 52], freeze: { rows: 1, cols: 0 } };
}
