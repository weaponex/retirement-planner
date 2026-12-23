// Plain names for input paths, for the missing-details list and the change
// summary ("Retirement year, Alex").
import { CATEGORY_GROUPS, categoryName } from './categories';
import { getAt, type PlanDraft } from './draft';
import type { TabId } from './store';
import type { AssetClass } from '../engine/types';

/** Each kind of investment, in full. */
export const ASSET_CLASS_NAMES: Record<AssetClass, string> = {
  cad_equity: 'Canadian stocks',
  us_equity: 'U.S. stocks',
  intl_equity: 'International developed stocks',
  em_equity: 'Emerging markets stocks',
  bonds: 'Bonds',
  cash: 'Cash and GICs',
};

const SPOUSE_FIELDS: Record<string, string> = {
  name: 'Name',
  birthYear: 'Birth year',
  birthMonth: 'Birth month',
  sexAtBirth: 'Sex at birth',
  retirementYear: 'Retirement age',
  lifeExpectancyTarget: 'Life expectancy target',
  cppAt65Today: 'CPP estimate at 65',
  cppAtStartToday: 'CPP estimate',
  arrivedInCanadaYear: 'Year arrived in Canada',
  grossPayToday: 'Gross yearly pay',
  cppStartAge: 'CPP start age',
  oasStartAge: 'OAS start age',
  yearsInCanadaAt65: 'Years in Canada at 65',
  care: 'Care at the end of life',
  'care.years': 'Years of care',
  'care.monthlyToday': 'Monthly care cost',
  survivorIncome: 'Paid to you as a survivor',
  'survivorIncome.cppMonthlyToday': 'Survivor CPP, monthly',
  'survivorIncome.dbAnnualToday': 'Survivor pension, yearly',
  'survivorIncome.dbIndexing': 'Survivor pension indexing',
  'survivorIncome.dbIndexRate': 'Survivor pension yearly increase',
};

const ACCOUNT_FIELDS: Record<string, string> = {
  balanceToday: 'balance',
  annualContributionToday: 'yearly contribution',
  employerContributionToday: 'employer contribution',
  tfsaRoomToday: 'contribution room',
  conversionAge: 'conversion age',
  lifUnlock50: '50% unlock',
  positions: 'holdings',
  originalCostToday: 'original cost',
  mixId: 'mix',
  mix: 'mix',
  dcPension: 'DC pension',
};

const ASSET_FIELDS: Record<string, string> = {
  id: 'id',
  name: 'name',
  owner: 'owner',
  owned: 'owned now or bought later',
  kind: 'kind of property',
  'owned.purchaseWhen': 'when it is bought',
  'owned.inherited': 'when it is inherited',
  'owned.inherited.year': 'year it is inherited',
  'owned.valueToday': 'value then',
  'downsize.when': 'when you downsize',
  'downsize.when.year': 'downsize year',
  'rentOut.when': 'when it is rented out',
  'sale.whenCareStarts': 'sold when care starts',
  'sale.atFirstDeath': 'sold at the first death',
  'mortgage.renewals': 'mortgage renewals',
  'downsize.mortgage.renewals': 'new mortgage renewals',
  'owned.purchaseYear': 'purchase year',
  'owned.priceToday': 'purchase price',
  'owned.mortgage.balanceToday': 'new mortgage',
  'owned.mortgage.rate': 'new mortgage rate',
  'owned.mortgage.paymentMonthlyToday': 'new mortgage payment',
  valueToday: 'value today',
  originalCostPaidNom: 'what was paid',
  'growth.mode': 'growth',
  'growth.rate': 'growth rate',
  costs: 'costs',
  'costs.propertyTaxYearToday': 'property tax',
  'costs.insuranceYearToday': 'insurance',
  'costs.maintenanceYearToday': 'maintenance',
  'costs.utilitiesYearToday': 'utilities',
  mortgage: 'mortgage',
  'mortgage.balanceNom': 'mortgage balance',
  'mortgage.rate': 'mortgage rate',
  'mortgage.paymentMonthlyNom': 'mortgage payment',
  rent: 'rent',
  'rent.monthlyToday': 'monthly rent',
  'rent.otherExpensesYearToday': 'other rental expenses',
  sellingCostPct: 'selling costs',
  buyingCostPct: 'buying costs',
  sale: 'sale',
  'sale.year': 'sale year',
  downsize: 'downsize',
  'downsize.year': 'downsize year',
  'downsize.toPriceToday': 'downsize price',
  'downsize.mortgage.balanceToday': 'new mortgage',
  'downsize.mortgage.rate': 'new mortgage rate',
  'downsize.mortgage.paymentMonthlyToday': 'new mortgage payment',
  rentOut: 'renting it out',
  'rentOut.when.year': 'year it is rented out',
  'rentOut.rentMonthlyToday': 'monthly rent',
  'rentOut.otherExpensesYearToday': 'other rental costs',
  laterSellingCostPct: 'selling costs of the next home',
  housingAfter: 'where you live next',
  'housingAfter.rentMonthlyToday': 'rent you pay',
  'housingAfter.none': 'no housing costs after leaving it',
  replacement: 'replacement',
  'replacement.priceToday': 'replacement price',
  'replacement.everyYears': 'years between replacements',
  otherUse: 'personal use or investment',
  // Stage D (D17).
  borrowing: 'borrowing against it',
  'borrowing.kind': 'HELOC or reverse mortgage',
  'borrowing.limitPct': 'borrowing limit',
  'borrowing.rate': 'borrowing rate',
  'borrowing.fromAge': 'age the reverse mortgage opens from',
  'borrowing.balanceNom': 'owed on it today',
  'borrowing.investNom': 'owed today for investments',
  'borrowing.investOwner': 'who owns the investments',
};

/** Future plans (Stage EV): each kind's name and each field's. */
const EVENT_FIELDS: Record<string, string> = {
  renovation: 'Renovation',
  inheritance_cash: 'Inheritance',
  life_insurance: 'Life insurance',
  extra_cost: 'Extra cost',
  extra_money_in: 'Money in',
  when: 'when',
  'when.year': 'year',
  'when.age': 'age',
  assetId: 'property',
  costToday: 'cost',
  addsToValueToday: 'adds to value',
  amountToday: 'amount',
  recipient: 'for whom',
  insured: 'insured',
  amount: 'benefit',
  premiumYear: 'premium',
  endAge: 'ends at age',
  name: 'name',
  taxable: 'taxable',
  repeat: 'repeats',
  'repeat.everyYears': 'every (years)',
  'repeat.until': 'until',
  'repeat.until.year': 'until',
  kind: 'kind of plan',
  growsWithInflation: 'grows with inflation',
  winters: 'winters away',
};

/** "renewal 2 rate" for `…renewals.1.rate` (Stage D, D6). */
function renewalLabel(field: string): string | undefined {
  const m = /renewals\.(\d+)\.(year|rate)$/.exec(field);
  return m ? `renewal ${Number(m[1]) + 1} ${m[2]}` : undefined;
}

const ACCOUNT_TYPES: Record<string, string> = {
  rrsp: 'RRSP',
  lira: 'LIRA',
  tfsa: 'TFSA',
  nonreg: 'Non-registered',
};

const OTHER: Record<string, string> = {
  'spending.mode': 'How spending is entered',
  'spending.monthlyTotalToday': 'Monthly spending',
  'spending.phases': 'Slower and later years',
  'spending.phases.0.fromYear': 'Slower years start',
  'spending.phases.0.keepPct': 'Slower years share',
  'spending.phases.1.fromYear': 'Later years start',
  'spending.phases.1.keepPct': 'Later years share',
  'spending.active': 'Active-years spending',
  'estate.survivorPct': 'Survivor spending',
  'estate.legacyGoalToday': 'Legacy goal',
  'spending.workingMonthlyToday': 'Living costs while working',
  'spending.assetCostsExcluded': 'Asset costs are not included',
  ownedAssets: 'Assets',
  'investing.mixId': 'Starting mix',
  'investing.mix': 'Investment mix',
  'investing.shapeId': 'As you get older',
  'investing.presetId': 'Which account holds what',
  'investing.returnOverride': 'Expected returns',
  'investing.rebalance': 'Rebalance once a year',
  'investing.feeLevel': 'Fee level',
  'investing.customFee': 'Custom fee',
  planStartYear: 'First year of the plan',
  'investing.mixFromAccount': 'One mix for every account',
  'withdrawal.strategyId': 'Withdrawal strategy',
  'withdrawal.bracketLevel': 'Bracket level',
  accounts: 'Accounts',
  dbPensions: 'Workplace pensions',
};

/** "Alex's", or "Your" for one person shown as "You". */
export function possessive(name: string): string {
  return name === 'You' ? 'Your' : `${name}'s`;
}

function spouseName(draft: PlanDraft, i: number): string {
  const name = getAt(draft, `spouses.${i}.name`);
  if (typeof name === 'string' && name.trim()) return name.trim();
  // One person with no name is "you" (Stage S).
  return draft.spouses.length === 1 ? 'You' : `Spouse ${i + 1}`;
}

/** A DB pension's fields, as `SavingsTab.tsx` labels them. */
const DB_FIELDS: Record<string, string> = {
  owner: 'owner',
  lifetimeAnnualToday: 'Yearly pension',
  startAge: 'Starts at age',
  bridgeAnnualToday: 'Bridge, yearly',
  bridgeEndAge: 'Bridge until age',
  indexing: 'Indexing',
  indexRate: 'Yearly increase',
  survivorPct: 'Survivor gets',
};

/**
 * "Alex's workplace pension", like an account: " 2", " 3" in list order when the
 * same owner has more than one (SC6). Unknown ids fall back to the id.
 */
function dbPensionName(draft: PlanDraft, id: string): string {
  const d = draft.dbPensions.find((p) => p.id === id) ?? draft.dbPensions[Number(id)];
  if (!d) return id;
  const owner = d.owner === 1 ? 1 : 0;
  const same = draft.dbPensions.filter((p) => (p.owner === 1 ? 1 : 0) === owner);
  const n = same.indexOf(d) + 1;
  return `${possessive(spouseName(draft, owner))} workplace pension${n > 1 ? ` ${n}` : ''}`;
}

/** A plain name for an input path. */
export function fieldLabel(path: string, draft: PlanDraft): string {
  const parts = path.split('.');
  if (parts[0] === 'spouses' && parts.length >= 3) {
    const field = SPOUSE_FIELDS[parts.slice(2).join('.')] ?? SPOUSE_FIELDS[parts[2]!] ?? parts[2];
    return `${field}, ${spouseName(draft, Number(parts[1]))}`;
  }
  if (parts[0] === 'accounts' && parts.length >= 3) {
    const [type, owner, n] = parts[1]!.split('-');
    const what = `${ACCOUNT_TYPES[type!] ?? type}${n && n !== '1' ? ` ${n}` : ''}`;
    const cls = ASSET_CLASS_NAMES[parts[3] as AssetClass];
    if (parts[2] === 'positions' && cls)
      return `${possessive(spouseName(draft, Number(owner)))} ${what}: ${cls}, ${parts[4] === 'originalCostToday' ? 'original cost' : 'value'}`;
    return `${possessive(spouseName(draft, Number(owner)))} ${what} ${ACCOUNT_FIELDS[parts[2]!] ?? parts[2]}`;
  }
  if (parts[0] === 'ownedAssets' && parts.length >= 3) {
    const name = getAt(draft, `ownedAssets.${parts[1]}.name`);
    const asset = typeof name === 'string' && name.trim() ? name.trim() : parts[1]!;
    const field = parts.slice(2).join('.');
    return `${asset}: ${ASSET_FIELDS[field] ?? renewalLabel(field) ?? field}`;
  }
  if (parts[0] === 'futureEvents' && parts.length >= 2) {
    const e = getAt(draft, `futureEvents.${parts[1]}`) as
      { kind?: string; name?: string } | undefined;
    const what = e?.name?.trim() || EVENT_FIELDS[e?.kind ?? ''] || 'Future plan';
    const field = parts.slice(2).join('.');
    return field ? `${what}: ${EVENT_FIELDS[field] ?? field}` : what;
  }
  if (parts[0] === 'dbPensions' && parts.length >= 3) {
    const field = DB_FIELDS[parts.slice(2).join('.')] ?? parts.slice(2).join('.');
    return `${dbPensionName(draft, parts[1]!)}: ${field}`;
  }
  if (parts[0] === 'investing' && parts[1] === 'mix' && parts[2]) return `Mix: ${parts[2]}`;
  if (parts[0] === 'investing' && parts[1] === 'returnOverride') return 'Expected return';
  if (parts[0] === 'spending' && parts[1] === 'categories' && parts[2]) {
    if (parts[3] === 'laterOverrideToday')
      return `${categoryName(parts[2])}, ${parts[4] === '0' ? 'slower' : 'later'} years`;
    return categoryName(parts[2]);
  }
  if (parts[0] === 'spending' && parts[1] === 'groupsMonthlyToday' && parts[2]) {
    const group = CATEGORY_GROUPS.find((g) => g.id === parts[2]);
    return `${group?.name ?? parts[2]}, one amount`;
  }
  if (parts[0] === 'ruleOverrides') return 'A rule value in Settings';
  return OTHER[path] ?? path;
}

/** Before a path: the link shows the item's row, without opening its editor. */
export const SHOW_ONLY = 'show:';

/** The tab where an input path is entered (moved from ResultsTab in Stage SC). */
export function tabFor(path: string, draft?: PlanDraft): TabId {
  // Future plans (Stage EV, EV2): its events, every purchase, inheritance, sale and downsize,
  // and every field of a property bought or inherited later.
  // A life insurance policy is on Spending (EV21).
  if (path.startsWith('futureEvents')) {
    const item = path.split('.').slice(0, 2).join('.');
    return draft && getAt(draft, `${item}.kind`) === 'life_insurance' ? 'spending' : 'future';
  }
  const asset = /^ownedAssets\.([^.]+)(?:\.(.+))?$/.exec(path);
  if (asset) {
    const field = asset[2] ?? '';
    if (
      /^(owned|sale|downsize|rentOut|sellingCostPct|laterSellingCostPct|buyingCostPct|housingAfter)(\.|$)/.test(
        field,
      )
    )
      return 'future';
    const owned = draft ? getAt(draft, `ownedAssets.${asset[1]}.owned`) : undefined;
    if (owned !== undefined && owned !== 'now') return 'future';
  }
  // Start ages and conversion ages are set on the Retirement income tab.
  if (/.(cppStartAge|oasStartAge|conversionAge)$/.test(path)) return 'withdrawals';
  if (path.startsWith('spouses')) return 'household';
  if (
    path.startsWith('accounts') ||
    path.startsWith('dbPensions') ||
    path.startsWith('investing')
  ) {
    return 'savings';
  }
  if (path.startsWith('ownedAssets')) return 'assets';
  if (path.startsWith('spending')) return 'spending';
  if (path.startsWith('estate')) return 'estate';
  return 'withdrawals';
}

/**
 * True when `fieldLabel` has a real label for the path, not its fallback (the
 * raw path, or a raw camelCase field name). The differences list needs one
 * for every field it can show (SC8).
 */
export function hasLabel(path: string, draft: PlanDraft): boolean {
  const label = fieldLabel(path, draft);
  const last = path.split('.').at(-1)!;
  return label !== path && !(/[A-Z]/.test(last) && label.includes(last));
}
