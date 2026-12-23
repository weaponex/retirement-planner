// How "What differs" shows a value (SC8): the way its input shows it. The
// names of every choice live here, in `CHOICE_NAMES`, and the input tabs build
// their options from them, so the screen and the differences list use one
// wording.
import type { DifferenceKind } from '../../state/differenceKinds';
import type { PlanDraft } from '../../state/draft';
import { ASSET_CLASS_NAMES } from '../../state/labels';
import type { AssetClass } from '../../engine/types';
import { money, percent } from '../../state/format';
import { STRATEGIES, SHAPES } from '../content/explanations';

/** Choice names by field, keyed by the field's last path segments. */
export const CHOICE_NAMES = {
  mixId: { conservative: 'Conservative', balanced: 'Balanced', growth: 'Growth', custom: 'Custom' },
  feeLevel: {
    index_etf: 'Index ETFs',
    robo: 'Robo-advisor',
    advisor: 'Mutual funds with an advisor',
    custom: 'Custom',
  },
  assetKind: {
    home: 'Home',
    cottage: 'Cottage or second home',
    rental: 'Rental property',
    vehicle: 'Vehicle',
    other: 'Other asset',
  },
  eventKind: {
    renovation: 'Renovation',
    inheritance_cash: 'Inheritance',
    life_insurance: 'Life insurance',
    extra_cost: 'Extra cost',
    extra_money_in: 'Money in',
  },
  loanKind: { none: 'None', heloc: 'HELOC', reverse_mortgage: 'Reverse mortgage' },
  owned: { now: 'Owned now', later: 'Bought later', inherited: 'Inherited later' },
  otherUse: { personal: 'Personal use', investment: 'Investment' },
  growthMode: {
    inflation: 'With inflation',
    inflation_plus: 'Inflation ± %',
    fixed: 'Fixed % a year',
  },
  sale: {
    keep: 'Keep',
    year: 'Sell in year…',
    downsize: 'Downsize',
    first_death: 'Sell at the first death',
    care: 'Sell when care starts',
  },
  spendingMode: { by_category: 'By category', one_total: 'One total' },
  indexing: { full: 'Full, with inflation', fixed: 'A fixed % a year', none: 'None' },
  household: { single: 'Just me', couple: 'The two of us' },
  bracketLevel: { first_bracket: 'Top of first bracket', oas_threshold: 'Under OAS clawback' },
} as const;

const ownerName = (value: unknown, inputs: PlanDraft) => {
  if (value === 'joint') return 'Joint';
  const i = Number(value);
  const name = inputs.spouses[i]?.name?.trim();
  return name || (inputs.spouses.length === 1 ? 'You' : `Spouse ${i + 1}`);
};

/** A choice's name for a path's value. */
function choiceName(path: string, value: unknown, inputs: PlanDraft): string {
  const last = path.split('.').at(-1)!;
  const v = String(value);
  const pick = (names: Record<string, string>) => names[v] ?? v;
  if (v === 'joint_first') return 'Both, first death';
  if (v === 'joint_second') return 'Both, second death';
  if (['owner', 'investOwner', 'recipient', 'insured', 'spouse'].includes(last))
    return ownerName(value, inputs);
  if (last === 'assetId') return inputs.ownedAssets.find((a) => a.id === v)?.name?.trim() || v;
  if (/^ownedAssets\.[^.]+\.kind$/.test(path)) return pick(CHOICE_NAMES.assetKind);
  if (/^futureEvents\.[^.]+\.kind$/.test(path)) return pick(CHOICE_NAMES.eventKind);
  if (last === 'strategyId') return STRATEGIES[v as keyof typeof STRATEGIES]?.title ?? v;
  if (last === 'shapeId') return SHAPES[v as keyof typeof SHAPES]?.title ?? v;
  if (last === 'mixId') return pick(CHOICE_NAMES.mixId);
  if (last === 'feeLevel') return pick(CHOICE_NAMES.feeLevel);
  if (path.endsWith('borrowing.kind')) return pick(CHOICE_NAMES.loanKind);
  if (last === 'otherUse') return pick(CHOICE_NAMES.otherUse);
  if (path.endsWith('growth.mode')) return pick(CHOICE_NAMES.growthMode);
  if (path === 'spending.mode') return pick(CHOICE_NAMES.spendingMode);
  if (last === 'indexing' || last === 'dbIndexing') return pick(CHOICE_NAMES.indexing);
  if (last === 'bracketLevel') return pick(CHOICE_NAMES.bracketLevel);
  if (last === 'owned') {
    if (!value || typeof value !== 'object') return CHOICE_NAMES.owned.now;
    return 'inherited' in value ? CHOICE_NAMES.owned.inherited : CHOICE_NAMES.owned.later;
  }
  if (last === 'sale') {
    if (!value || typeof value !== 'object') return CHOICE_NAMES.sale.keep;
    const s = value as {
      year?: number;
      age?: number;
      atFirstDeath?: boolean;
      whenCareStarts?: boolean;
    };
    if (s.year !== undefined) return `Sell in ${s.year}`;
    if (s.age !== undefined) return `Sell at age ${s.age}`;
    if (s.atFirstDeath) return CHOICE_NAMES.sale.first_death;
    if (s.whenCareStarts) return CHOICE_NAMES.sale.care;
  }
  return v;
}

/** A list of rows, one line per row ("2030: 4.5%"). */
function listText(path: string, value: unknown): string {
  if (!Array.isArray(value) && (value === null || typeof value !== 'object')) return '—';
  if (path.endsWith('renewals') && Array.isArray(value)) {
    return value.length === 0
      ? 'None'
      : (value as { year: number; rate: number }[])
          .map((r) => `${r.year}: ${percent(r.rate, 2)}`)
          .join('; ');
  }
  if (path === 'spending.phases' && Array.isArray(value)) {
    return (value as { fromYear: number | null; keepPct: number | null }[])
      .map((p) => `from ${p.fromYear ?? '—'} at ${p.keepPct ?? '—'}%`)
      .join('; ');
  }
  // A mix holds percents, expected returns fractions: "Bonds 40%", "Bonds 3.40%".
  const share = (v: number) => (path.endsWith('returnOverride') ? percent(v, 2) : `${v}%`);
  return Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => typeof v === 'number')
    .map(([k, v]) => `${ASSET_CLASS_NAMES[k as AssetClass] ?? k} ${share(v as number)}`)
    .join(', ');
}

/** A raw value as the input shows it. Empty values show as "—". */
export function formatDifference(
  kind: DifferenceKind,
  path: string,
  value: unknown,
  inputs: PlanDraft,
): string {
  if (kind === 'presence') return value ? 'Yes' : '—';
  if (kind === 'choice') return choiceName(path, value, inputs);
  if (kind === 'list') return listText(path, value);
  if (value === null || value === undefined || value === '') return '—';
  switch (kind) {
    case 'money':
      return money(Number(value));
    case 'percent':
      return `${Number(value)}%`;
    case 'fraction':
      return percent(Number(value), 2);
    case 'year':
      return String(value);
    case 'year-as-age': {
      const spouse = inputs.spouses[Number(path.split('.')[1])];
      const born = spouse?.birthYear;
      return typeof born === 'number' ? `${Number(value) - born}` : String(value);
    }
    case 'age':
    case 'count':
      return String(value);
    case 'boolean':
      return value ? 'Yes' : 'No';
    default:
      return String(value);
  }
}
