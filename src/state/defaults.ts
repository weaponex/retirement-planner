// The empty plan and the defaults the store fills in (design file 42; Design
// values, Other defaults). Planning values come from the config.
import { ASSET_CLASSES, type AssetClass } from '../engine/config/keys';
import type { Config } from '../engine/config/load';
import { planObject, planValue } from '../engine/config/read';
import type { AssetKind, SpendingPhase, FutureEventKind } from '../engine/types';
import { CATEGORY_IDS } from './categories';
import type { PlanDraft } from './draft';

const PERCENT = 100;

/**
 * FP Canada's 25%-survival age for this sex at this age: the table row at or
 * below the age (the first row below the table, the last row above it), and
 * never below age + 1.
 */
export function defaultLifeExpectancy(sex: 'F' | 'M', age: number, cfg: Config): number {
  const key = sex === 'F' ? 'planning.life_expectancy.female' : 'planning.life_expectancy.male';
  const rows = Object.entries(planObject<Record<string, number>>(cfg, key))
    .map(([a, v]) => [Number(a), v] as const)
    .sort((x, y) => x[0] - y[0]);
  let value = rows[0]![1];
  for (const [rowAge, v] of rows) if (rowAge <= age) value = v;
  return Math.max(value, age + 1);
}

/** A starting mix from `planning.mixes`, in whole percent. */
export function startingMix(
  mixId: 'conservative' | 'balanced' | 'growth',
  cfg: Config,
): Record<AssetClass, number> {
  const mixes = planObject<Record<string, Record<AssetClass, number>>>(cfg, 'planning.mixes');
  return Object.fromEntries(ASSET_CLASSES.map((c) => [c, mixes[mixId]![c]])) as Record<
    AssetClass,
    number
  >;
}

export const emptySpouse = (name: string): PlanDraft['spouses'][number] => ({
  name,
  birthYear: null,
  birthMonth: null,
  sexAtBirth: null,
  retirementYear: null,
  lifeExpectancyTarget: null,
  // Empty means the default: the average CPP at 65, moved to the start age (AR-H2).
  cppAtStartToday: null,
  // 70 for both (AR-W2).
  cppStartAge: 70,
  oasStartAge: 70,
  // Empty means born in Canada (AR-H4).
  arrivedInCanadaYear: null,
  grossPayToday: null,
});

/** The account types every new plan starts with, for each spouse (AR-S2). */
export const STARTING_ACCOUNT_TYPES = ['rrsp', 'tfsa', 'lira', 'nonreg'] as const;

/** A new account: no balance yet, Balanced, converting at the latest age (AR-S4). */
export function newAccount(
  type: 'rrsp' | 'lira' | 'tfsa' | 'nonreg',
  owner: 0 | 1,
  id: string,
  cfg: Config,
): PlanDraft['accounts'][number] {
  return {
    id,
    owner,
    type,
    balanceToday: 0,
    annualContributionToday: 0,
    mixId: 'balanced',
    mix: startingMix('balanced', cfg),
    ...(type === 'tfsa' && { tfsaRoomToday: 0 }),
    ...((type === 'rrsp' || type === 'lira') && {
      conversionAge: planValue(cfg, 'federal.rrif.latest_conversion_age'),
    }),
    ...(type === 'lira' && { lifUnlock50: false }),
  };
}

/** The name a new asset starts with. */
export const ASSET_KIND_NAMES: Record<AssetKind, string> = {
  home: 'Home',
  cottage: 'Cottage',
  rental: 'Rental',
  vehicle: 'Vehicle',
  other: 'Other asset',
};

/**
 * The kinds "Add asset" offers: real estate only (Stage D, D9, D10). A vehicle
 * or "other" asset in a plan file still loads and edits (BD-1).
 */
export const ADDABLE_ASSET_KINDS: readonly AssetKind[] = ['home', 'cottage', 'rental'];

/** The kinds that can carry a HELOC or reverse mortgage (Stage D, D4). */
export const BORROWING_KINDS: readonly AssetKind[] = ['home', 'cottage', 'rental'];

type LoanDraft = NonNullable<PlanDraft['ownedAssets'][number]['borrowing']>;

/**
 * A HELOC or reverse mortgage as first chosen, or switched from the other kind
 * (Stage D, D17): the limit, rate and balance carry over; only a reverse
 * mortgage has an opening age; only a property owned now can owe money today (D18).
 */
export function newPropertyLoan(
  kind: LoanDraft['kind'],
  ownedNow: boolean,
  prev?: LoanDraft,
): LoanDraft {
  return {
    kind,
    limitPct: prev?.limitPct ?? null,
    rate: prev?.rate ?? null,
    ...(kind === 'reverse_mortgage' && { fromAge: prev?.fromAge ?? null }),
    ...(ownedNow && { balanceNom: prev?.balanceNom ?? null }),
    // A HELOC on a property owned now can carry money borrowed to invest (D20).
    ...(ownedNow && kind === 'heloc' && { investNom: prev?.investNom ?? null }),
    ...(prev?.investOwner !== undefined && kind === 'heloc' && { investOwner: prev.investOwner }),
  };
}

/**
 * A new owned asset with the field table's defaults (design: Assets data
 * contracts): owned now, joint for the home and spouse 1 otherwise, growing
 * with inflation except a vehicle (a fixed rate, entered).
 */
export function newOwnedAsset(kind: AssetKind, id: string): PlanDraft['ownedAssets'][number] {
  const needsCost = kind === 'cottage' || kind === 'rental' || kind === 'other';
  return {
    id,
    kind,
    name: ASSET_KIND_NAMES[kind],
    owner: kind === 'home' ? 'joint' : 0,
    owned: 'now',
    valueToday: null,
    ...(needsCost && { originalCostPaidNom: null }),
    growth: kind === 'vehicle' ? { mode: 'fixed', rate: null } : { mode: 'inflation' },
    ...(kind === 'rental' && { rent: { monthlyToday: null } }),
    ...(kind === 'vehicle' && { replacement: { priceToday: null, everyYears: null } }),
    ...(kind === 'other' && { otherUse: 'personal' as const }),
  };
}

/** What a "Winters away" cost is called everywhere (EV22). */
export const WINTERS_AWAY = 'Winters away';

/** A new Future plans event (Stage EV), its numbers empty until entered. */
export function newFutureEvent(
  kind: FutureEventKind,
  id: string,
  opts: { year: number | null; assetId?: string | undefined; winters?: boolean | undefined },
): NonNullable<PlanDraft['futureEvents']>[number] {
  const when = { year: opts.year };
  switch (kind) {
    case 'renovation':
      return {
        id,
        kind,
        assetId: opts.assetId ?? '',
        when,
        costToday: null,
        addsToValueToday: null,
      };
    case 'inheritance_cash':
      return { id, kind, when, amountToday: null, recipient: 0 };
    case 'life_insurance':
      return { id, kind, insured: 0, amount: null, premiumYear: null };
    case 'extra_cost':
      if (opts.winters)
        return {
          id,
          kind,
          name: WINTERS_AWAY,
          when,
          amountToday: null,
          repeat: { everyYears: 1, until: { age: null, spouse: 0 } },
          winters: true,
        };
      return { id, kind, name: '', when, amountToday: null };
    default:
      return { id, kind, name: '', when, amountToday: null, recipient: 0, taxable: false };
  }
}

/** The highest `n` used in `<prefix>-<n>` among these ids, or 0. */
export function highestIdNumber(prefix: string, ids: Iterable<string>): number {
  let high = 0;
  for (const id of ids) {
    if (!id.startsWith(`${prefix}-`)) continue;
    const n = Number(id.slice(prefix.length + 1));
    if (Number.isInteger(n) && n > high) high = n;
  }
  return high;
}

/**
 * Gives every DB pension without an id `db-<owner>-<n>`, in list order, with `n`
 * one above the highest already used for that prefix (SC6). Plans saved before
 * SC have none; the engine ignores ids, so results don't change.
 */
export function withDbPensionIds(draft: PlanDraft): PlanDraft {
  if (draft.dbPensions.every((d) => typeof d.id === 'string')) return draft;
  const ids = draft.dbPensions.flatMap((d) => (typeof d.id === 'string' ? [d.id] : []));
  const dbPensions = draft.dbPensions.map((d) => {
    if (typeof d.id === 'string') return d;
    const prefix = `db-${d.owner === 1 ? 1 : 0}`;
    const id = `${prefix}-${highestIdNumber(prefix, ids) + 1}`;
    ids.push(id);
    return { id, ...d };
  });
  return { ...draft, dbPensions };
}

export function emptyPlan(cfg: Config, today: Date = new Date()): PlanDraft {
  const phases = planObject<[SpendingPhase, SpendingPhase]>(cfg, 'planning.spending_phases');
  return {
    schemaVersion: 1,
    planStartYear: today.getFullYear(),
    spouses: [emptySpouse('Spouse 1'), emptySpouse('Spouse 2')],
    accounts: ([0, 1] as const).flatMap((o) =>
      STARTING_ACCOUNT_TYPES.map((t) => newAccount(t, o, `${t}-${o}-1`, cfg)),
    ),
    dbPensions: [],
    ownedAssets: [],
    spending: {
      mode: 'by_category',
      monthlyTotalToday: null,
      categories: Object.fromEntries(CATEGORY_IDS.map((id) => [id, { monthlyToday: 0 }])),
      phases: [{ ...phases[0] }, { ...phases[1] }],
      workingMonthlyToday: null,
    },
    estate: {
      survivorPct: Math.round(planValue(cfg, 'planning.survivor_spending') * PERCENT),
      legacyGoalToday: 0,
    },
    investing: {
      mixId: 'balanced',
      mix: startingMix('balanced', cfg),
      shapeId: 'steady',
      presetId: 'own_mix',
      rebalance: true,
      feeLevel: 'index_etf',
    },
    withdrawal: { strategyId: 'registered_last', bracketLevel: 'first_bracket' },
    ruleOverrides: {},
  };
}
