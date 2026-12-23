// How each compared field is shown in the differences list (SC8): an ordered
// list of path patterns, each with a kind; the first match wins. `*` matches
// one path segment.

export type DifferenceKind =
  | 'money'
  | 'percent'
  | 'fraction'
  | 'year'
  | 'year-as-age'
  | 'age'
  | 'count'
  | 'boolean'
  | 'choice'
  | 'text'
  | 'list'
  | 'presence';

export const DIFFERENCE_KINDS: readonly (readonly [string, DifferenceKind])[] = [
  ['spouses.*.retirementYear', 'year-as-age'],
  ['spouses.*.lifeExpectancyTarget', 'age'],
  ['spouses.*.cppStartAge', 'age'],
  ['spouses.*.oasStartAge', 'age'],
  ['spouses.*.care.years', 'count'],
  ['spouses.*.survivorIncome.dbIndexing', 'choice'],
  ['spouses.*.survivorIncome.dbIndexRate', 'fraction'],
  ['accounts.*.conversionAge', 'age'],
  ['accounts.*.lifUnlock50', 'boolean'],
  ['accounts.*.dcPension', 'boolean'],
  ['accounts.*.mixId', 'choice'],
  ['accounts.*.mix', 'list'],
  ['dbPensions.*.owner', 'choice'],
  ['dbPensions.*.startAge', 'age'],
  ['dbPensions.*.bridgeEndAge', 'age'],
  ['dbPensions.*.indexing', 'choice'],
  ['dbPensions.*.indexRate', 'fraction'],
  ['dbPensions.*.survivorPct', 'percent'],
  ['ownedAssets.*.kind', 'choice'],
  ['ownedAssets.*.name', 'text'],
  ['ownedAssets.*.owner', 'choice'],
  ['ownedAssets.*.owned', 'choice'],
  ['ownedAssets.*.otherUse', 'choice'],
  ['ownedAssets.*.growth.mode', 'choice'],
  ['ownedAssets.*.growth.rate', 'fraction'],
  ['ownedAssets.*.borrowing.kind', 'choice'],
  ['ownedAssets.*.borrowing.investOwner', 'choice'],
  ['ownedAssets.*.borrowing.limitPct', 'fraction'],
  ['ownedAssets.*.borrowing.fromAge', 'age'],
  ['ownedAssets.*.sellingCostPct', 'fraction'],
  ['ownedAssets.*.buyingCostPct', 'fraction'],
  ['ownedAssets.*.laterSellingCostPct', 'fraction'],
  ['ownedAssets.*.housingAfter', 'choice'],
  ['ownedAssets.*.housingAfter.none', 'boolean'],
  ['ownedAssets.*.replacement.everyYears', 'count'],
  ['ownedAssets.*.sale', 'choice'],
  ['ownedAssets.*.sale.whenCareStarts', 'boolean'],
  ['ownedAssets.*.sale.atFirstDeath', 'boolean'],
  // Future plans (Stage EV).
  ['futureEvents.*.kind', 'choice'],
  ['futureEvents.*.assetId', 'choice'],
  ['futureEvents.*.recipient', 'choice'],
  ['futureEvents.*.insured', 'choice'],
  ['futureEvents.*.name', 'text'],
  ['futureEvents.*.taxable', 'boolean'],
  ['futureEvents.*.winters', 'boolean'],
  ['futureEvents.*.growsWithInflation', 'boolean'],
  ['futureEvents.*.endAge', 'age'],
  ['futureEvents.*.when.age', 'age'],
  ['futureEvents.*.amount', 'money'],
  ['futureEvents.*.premiumYear', 'money'],
  ['futureEvents.*.repeat.everyYears', 'count'],
  ['**.when.spouse', 'choice'],
  ['**.when.age', 'age'],
  ['spending.mode', 'choice'],
  ['spending.groupsMonthlyToday.*', 'money'],
  ['spending.phases', 'list'],
  ['estate.survivorPct', 'percent'],
  ['investing.mixId', 'choice'],
  ['investing.mix', 'list'],
  ['investing.returnOverride', 'list'],
  ['investing.feeLevel', 'choice'],
  ['investing.customFee', 'fraction'],
  ['investing.rebalance', 'boolean'],
  ['investing.shapeId', 'choice'],
  ['withdrawal.strategyId', 'choice'],
  ['withdrawal.bracketLevel', 'choice'],
  // Generic endings, after the specific ones above.
  ['**.renewals', 'list'],
  ['**.rate', 'fraction'],
  ['**Pct', 'percent'],
  ['**Year', 'year'],
  ['**.year', 'year'],
  ['**Today', 'money'],
  ['**Nom', 'money'],
];

function matches(pattern: string, path: string): boolean {
  if (pattern.startsWith('**')) return path.endsWith(pattern.slice(2));
  const p = pattern.split('.');
  const q = path.split('.');
  return p.length === q.length && p.every((x, i) => x === '*' || x === q[i]);
}

/** The kind for a path, or undefined when no pattern matches. */
export function kindOf(path: string): DifferenceKind | undefined {
  return DIFFERENCE_KINDS.find(([pattern]) => matches(pattern, path))?.[1];
}
