// Owned assets (Stage A), from the design's "Assets in the year (Stage A)", "Assets at death
// (Stage A)" and "Assets (Stage A) data contracts". Only what this fixture exercises is
// implemented: assets owned now, with a growth mode and no costs, rent, mortgage, sale,
// downsize or replacement. Anything else throws rather than guess.

export const OWNED_ASSET_FIELDS = [
  'startNom',
  'purchaseNom',
  'growthNom',
  'saleNom',
  'endNom',
  'rentNom',
  'costsNom',
  'otherExpensesNom',
  'replacementNom',
  'mortgageStartNom',
  'mortgageNewNom',
  'mortgagePaymentsNom',
  'mortgageInterestNom',
  'mortgagePayoffNom',
  'mortgageEndNom',
  'purchaseCashNom',
  'saleProceedsNom',
  'operatingIncomeNom',
  'gainNom',
  'ownerShare0',
  'ownerShare1',
];

function growthRate(growth, ctx) {
  const inflation = ctx.plain('market.inflation');
  if (growth.mode === 'inflation') return inflation;
  if (growth.mode === 'inflation_plus') return (1 + inflation) * (1 + growth.rate) - 1;
  if (growth.mode === 'fixed') return growth.rate;
  throw new Error(`growth mode ${growth.mode}`);
}

// normalizeInputs + initialState: plan-start values at factor 1.
export function initAssets(inputs, ctx0) {
  return (inputs.ownedAssets ?? []).map((a) => {
    if (a.owned !== 'now') throw new Error(`${a.id}: purchases are not exercised by this fixture`);
    for (const f of ['mortgage', 'rent', 'sale', 'downsize', 'replacement'])
      if (a[f] !== undefined) throw new Error(`${a.id}: ${f} is not exercised by this fixture`);
    if (a.costs && Object.values(a.costs).some((v) => v)) throw new Error(`${a.id}: costs`);
    if (a.kind !== 'home') throw new Error(`${a.id}: only a home is exercised by this fixture`);
    const ownerShares = a.owner === 'joint' ? [0.5, 0.5] : a.owner === 0 ? [1, 0] : [0, 1];
    return {
      id: a.id,
      kind: a.kind,
      ownerShares,
      held: true,
      valueNom: a.valueToday,
      costNom: a.originalCostPaidNom ?? 0,
      growthRate: growthRate(a.growth, ctx0),
    };
  });
}

// assets.startOfYear: the first-death handover (joint and sole assets pass to the survivor at
// cost), then events (none here). Returns this year's amounts.
export function startOfYear(assets, handover) {
  if (handover) {
    for (const a of assets) {
      a.ownerShares[handover.to] += a.ownerShares[handover.from];
      a.ownerShares[handover.from] = 0;
    }
  }
  const perAsset = {};
  for (const a of assets) {
    perAsset[a.id] = Object.fromEntries(OWNED_ASSET_FIELDS.map((f) => [f, 0]));
    perAsset[a.id].startNom = a.held ? a.valueNom : 0;
  }
  return {
    perAsset,
    bySpouse: [
      { operatingIncomeNom: 0, gainsNom: 0 },
      { operatingIncomeNom: 0, gainsNom: 0 },
    ],
    cashInNom: 0,
    cashOutNom: 0,
    saleProceedsByOwner: [0, 0],
  };
}

// assets.endOfYear: growth at the asset's rate, never below $0.
export function endOfYear(assets, amounts) {
  for (const a of assets) {
    if (!a.held) continue;
    const g = Math.max(-a.valueNom, a.valueNom * a.growthRate);
    a.valueNom += g;
    amounts.perAsset[a.id].growthNom += g;
  }
}

// assets.yearRecord: one OwnedAssetYear per asset, with its identities checked.
export function yearRecord(assets, amounts, year) {
  const out = {};
  for (const a of assets) {
    const r = { ...amounts.perAsset[a.id] };
    r.endNom = a.held ? a.valueNom : 0;
    r.ownerShare0 = a.ownerShares[0];
    r.ownerShare1 = a.ownerShares[1];
    const lhs = r.startNom + r.purchaseNom + r.growthNom - r.saleNom;
    if (Math.abs(lhs - r.endNom) > 0.05) throw new Error(`asset identity ${year} ${a.id}`);
    const m =
      r.mortgageStartNom +
      r.mortgageNewNom +
      r.mortgageInterestNom -
      r.mortgagePaymentsNom -
      r.mortgagePayoffNom;
    if (Math.abs(m - r.mortgageEndNom) > 0.05) throw new Error(`mortgage identity ${year} ${a.id}`);
    out[a.id] = r;
  }
  return out;
}

// assets.atSecondDeath: each asset still held is deemed sold at its end-of-year value. A home's
// gain is 0 (principal residence).
export function atSecondDeath(assets) {
  let deemedGainsNom = 0;
  let propertyNom = 0;
  for (const a of assets) {
    if (!a.held) continue;
    propertyNom += a.valueNom;
    if (a.kind !== 'home') deemedGainsNom += a.valueNom - a.costNom; // not exercised
  }
  return { deemedGainsNom, propertyNom, realPropertyMortgagesNom: 0, mortgagesNom: 0 };
}
