// Plain names for input paths, for the missing-details list and the change
// summary ("Retirement year, Alex").
import { CATEGORY_GROUPS, categoryName } from './categories';
import { getAt, type PlanDraft } from './draft';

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
};

const ACCOUNT_FIELDS: Record<string, string> = {
  balanceToday: 'balance',
  annualContributionToday: 'yearly contribution',
  employerContributionToday: 'employer contribution',
  tfsaRoomToday: 'TFSA room',
  conversionAge: 'conversion age',
  lifUnlock50: '50% unlock',
  positions: 'holdings',
  originalCostToday: 'original cost',
  mixId: 'mix',
  mix: 'mix',
};

const ASSET_FIELDS: Record<string, string> = {
  id: 'id',
  name: 'name',
  owner: 'owner',
  owned: 'owned now or bought later',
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
    return `${possessive(spouseName(draft, Number(owner)))} ${what} ${ACCOUNT_FIELDS[parts[2]!] ?? parts[2]}`;
  }
  if (parts[0] === 'ownedAssets' && parts.length >= 3) {
    const name = getAt(draft, `ownedAssets.${parts[1]}.name`);
    const asset = typeof name === 'string' && name.trim() ? name.trim() : parts[1]!;
    const field = parts.slice(2).join('.');
    return `${asset}: ${ASSET_FIELDS[field] ?? renewalLabel(field) ?? field}`;
  }
  if (parts[0] === 'dbPensions' && parts.length >= 3) {
    return `Workplace pension ${Number(parts[1]) + 1}: ${parts[2]}`;
  }
  if (parts[0] === 'investing' && parts[1] === 'mix' && parts[2]) return `Mix: ${parts[2]}`;
  if (parts[0] === 'investing' && parts[1] === 'returnOverride') return 'Expected return';
  if (parts[0] === 'spending' && parts[1] === 'categories' && parts[2]) {
    return categoryName(parts[2]);
  }
  if (parts[0] === 'spending' && parts[1] === 'groupsMonthlyToday' && parts[2]) {
    const group = CATEGORY_GROUPS.find((g) => g.id === parts[2]);
    return `${group?.name ?? parts[2]}, one amount`;
  }
  if (parts[0] === 'ruleOverrides') return 'A rule value in Settings';
  return OTHER[path] ?? path;
}
