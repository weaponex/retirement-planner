// Owned assets (Stage A), written from the design's "Assets (Stage A)" sections only:
// Assets in the year, Assets at death, Assets (Stage A) units and data contracts, Fields by
// kind. No engine code was read. Notes: ../NOTES.md [Axx].

const MONTHS = 12;

// Flags (design: "Flags (assets/kinds.ts)").
export function flags(asset) {
  switch (asset.kind) {
    case 'home':
      return { principalResidence: true, personalUse: false, noTax: false, rental: false };
    case 'cottage':
      return { principalResidence: false, personalUse: true, noTax: false, rental: false };
    case 'rental':
      return { principalResidence: false, personalUse: false, noTax: false, rental: true };
    case 'vehicle':
      return { principalResidence: false, personalUse: true, noTax: true, rental: false };
    case 'other':
      return {
        principalResidence: false,
        personalUse: asset.otherUse !== 'investment',
        noTax: false,
        rental: false,
      };
    default:
      throw new Error(`unknown asset kind ${asset.kind}`);
  }
}

// Half-yearly compounding: monthly rate = (1 + rate/2)^(1/6) − 1.
export function monthlyRate(rate) {
  return Math.pow(1 + rate / 2, 1 / 6) - 1;
}

// One year's schedule: 12 monthly payments, the last capped at the balance [A08].
export function yearSchedule(balance, rateMonthly, payment) {
  let bal = balance;
  let interest = 0;
  let payments = 0;
  for (let m = 0; m < MONTHS; m++) {
    if (bal <= 0) break;
    const i = bal * rateMonthly;
    const pay = Math.min(payment, bal + i);
    interest += i;
    payments += pay;
    bal = bal + i - pay;
  }
  return { interest, payments, endBalance: Math.max(0, bal) };
}

function sharesOf(owner) {
  if (owner === 'joint') return [0.5, 0.5];
  if (owner === 0) return [1, 0];
  if (owner === 1) return [0, 1];
  throw new Error(`bad owner ${owner}`);
}

function growthRateOf(growth, inflation) {
  if (growth.mode === 'inflation') return inflation;
  if (growth.mode === 'inflation_plus') return (1 + inflation) * (1 + growth.rate) - 1;
  if (growth.mode === 'fixed') return growth.rate;
  throw new Error(`bad growth mode ${growth.mode}`);
}

// normalizeInputs for assets: plan-start amounts at factor 1; a purchase or downsize price
// and its new mortgage at the purchase year's inflation factor; events sorted by year, sales
// before purchases (A2).
export function normalizeAssets(inputs, inflation) {
  const start = inputs.planStartYear;
  const f = (y) => Math.pow(1 + inflation, y - start);
  const list = inputs.ownedAssets ?? [];
  if (list.length > 6) throw new Error('at most 6 assets (A3)');
  const assets = [];
  const events = [];
  for (const a of list) {
    // PU2 pays a purchase from unused HELOC room after savings; no asset here has a loan [A42].
    if (a.borrowing) throw new Error(`a loan against ${a.id} is not exercised`);
    if (a.buyingCostPct || a.downsize?.buyingCostPct)
      throw new Error(`buying costs of ${a.id} are not exercised`);
    const c = a.costs ?? {};
    const st = {
      id: a.id,
      kind: a.kind,
      otherUse: a.otherUse,
      ownerShares: sharesOf(a.owner),
      growthRate: growthRateOf(a.growth, inflation),
      costsYearToday:
        (c.propertyTaxYearToday ?? 0) +
        (c.insuranceYearToday ?? 0) +
        (c.maintenanceYearToday ?? 0) +
        (c.utilitiesYearToday ?? 0),
      rentMonthlyToday: a.rent?.monthlyToday ?? 0,
      otherExpensesYearToday: a.rent?.otherExpensesYearToday ?? 0,
      replacementYearToday: a.replacement ? a.replacement.priceToday / a.replacement.everyYears : 0,
      sellAtFirstDeath: !!a.sale?.atFirstDeath,
      held: false,
      leftOut: false, // its purchase couldn't be paid in full (PU1): never held
      valueNom: 0,
      costNom: 0,
      mortgage: null,
    };
    if (a.owned === 'now') {
      st.held = true;
      st.valueNom = a.valueToday ?? 0;
      st.costNom = a.originalCostPaidNom ?? 0;
      if (a.mortgage)
        st.mortgage = {
          balanceNom: a.mortgage.balanceNom,
          rateMonthly: monthlyRate(a.mortgage.rate),
          paymentMonthlyNom: a.mortgage.paymentMonthlyNom,
        };
    } else {
      const y = a.owned.purchaseYear;
      events.push(purchaseEvent(a.id, y, a.owned.priceToday, a.owned.mortgage, f(y)));
    }
    if (a.sale && a.sale.year !== undefined)
      events.push({ year: a.sale.year, assetId: a.id, kind: 'sale' });
    if (a.downsize) {
      const y = a.downsize.year;
      events.push({ year: y, assetId: a.id, kind: 'sale' });
      events.push(purchaseEvent(a.id, y, a.downsize.toPriceToday, a.downsize.mortgage, f(y)));
    }
    assets.push(st);
  }
  events.sort((x, y) => x.year - y.year || (x.kind === y.kind ? 0 : x.kind === 'sale' ? -1 : 1));
  return { assets, events };
}

function purchaseEvent(id, year, priceToday, mortgage, factor) {
  const ev = { year, assetId: id, kind: 'purchase', priceNom: priceToday * factor };
  if (mortgage) {
    if (mortgage.balanceToday > priceToday) throw new Error('a new mortgage is at most its price');
    ev.newMortgage = {
      balanceNom: mortgage.balanceToday * factor,
      rateMonthly: monthlyRate(mortgage.rate),
      paymentMonthlyNom: mortgage.paymentMonthlyToday * factor,
    };
  }
  return ev;
}

function gainOnSale(asset, proceedsNom) {
  const fl = flags(asset);
  if (fl.principalResidence || fl.noTax) return 0;
  const g = proceedsNom - asset.costNom;
  return fl.personalUse ? Math.max(0, g) : g;
}

const zeroAmounts = () => ({
  startNom: 0,
  purchaseNom: 0,
  saleNom: 0,
  rentNom: 0,
  costsNom: 0,
  otherExpensesNom: 0,
  replacementNom: 0,
  mortgageStartNom: 0,
  mortgageNewNom: 0,
  mortgagePaymentsNom: 0,
  mortgageInterestNom: 0,
  mortgagePayoffNom: 0,
  mortgageEndNom: 0,
  purchaseCashNom: 0,
  saleProceedsNom: 0,
  operatingIncomeNom: 0,
  gainNom: 0,
});

// assets.startOfYear: handover at the first death (year after it), "sell at the first death"
// sales, this year's events (sales, then purchases), the mortgage schedule, rent and costs.
// opts: { year, factor, events, handoverFrom?: deceased index, sellAtFirstDeath: bool,
//   leftOutIds: Set of the properties whose purchase this year is left out (PU1) }
export function startOfYear(assets, opts) {
  const { year, factor } = opts;
  const perAsset = {};
  for (const a of assets) {
    const am = zeroAmounts();
    am.startNom = a.held ? a.valueNom : 0;
    am.mortgageStartNom = a.held && a.mortgage ? a.mortgage.balanceNom : 0;
    perAsset[a.id] = am;
  }
  const bySpouse = [
    { operatingIncomeNom: 0, gainsNom: 0 },
    { operatingIncomeNom: 0, gainsNom: 0 },
  ];
  const saleProceedsByOwner = [0, 0];
  const events = [];

  // Handover: joint assets pass directly; sole assets roll over at cost [A11].
  if (opts.handoverFrom !== undefined) {
    const d = opts.handoverFrom;
    const s = 1 - d;
    for (const a of assets) {
      if (a.ownerShares[d] > 0) {
        a.ownerShares = [0, 0];
        a.ownerShares[s] = 1;
      }
    }
  }

  const sell = (a) => {
    const am = perAsset[a.id];
    const v = a.valueNom;
    const payoff = a.mortgage ? a.mortgage.balanceNom : 0;
    am.saleNom += v;
    am.mortgagePayoffNom += payoff;
    const proceeds = v - payoff;
    am.saleProceedsNom += proceeds;
    const gain = gainOnSale(a, v);
    am.gainNom += gain;
    for (const i of [0, 1]) {
      bySpouse[i].gainsNom += gain * a.ownerShares[i];
      saleProceedsByOwner[i] += proceeds * a.ownerShares[i];
    }
    a.held = false;
    a.valueNom = 0;
    a.costNom = 0;
    a.mortgage = null;
  };

  if (opts.sellAtFirstDeath) {
    for (const a of assets) {
      if (a.sellAtFirstDeath && a.held) {
        sell(a);
        events.push({ year, assetId: a.id, kind: 'sale', atFirstDeath: true });
      }
    }
  }
  for (const ev of opts.events) {
    if (ev.year !== year) continue;
    const a = assets.find((x) => x.id === ev.assetId);
    // Left out (PU, "Left out"): no price, new mortgage, rent or costs; the property is never
    // held, so its later sale has no effect. A left-out downsize (PU3) is not exercised.
    if (ev.kind === 'purchase' && opts.leftOutIds.has(a.id)) {
      if (a.held || events.some((e) => e.assetId === a.id))
        throw new Error(`a downsize left out is not exercised: ${a.id} ${year}`);
      a.leftOut = true;
    }
    if (a.leftOut) continue;
    events.push(ev);
    if (ev.kind === 'sale') {
      if (!a.held) throw new Error(`sale of an asset not held: ${a.id} ${year}`);
      sell(a);
    } else {
      if (a.held) throw new Error(`purchase of an asset already held: ${a.id} ${year}`);
      const am = perAsset[a.id];
      a.held = true;
      a.valueNom = ev.priceNom;
      a.costNom = ev.priceNom;
      am.purchaseNom += ev.priceNom;
      let mort = 0;
      if (ev.newMortgage) {
        a.mortgage = { ...ev.newMortgage };
        mort = ev.newMortgage.balanceNom;
        am.mortgageNewNom += mort;
      }
      am.purchaseCashNom += ev.priceNom - mort;
    }
  }

  let cashInNom = 0;
  let cashOutNom = 0;
  for (const a of assets) {
    const am = perAsset[a.id];
    if (a.held) {
      if (a.mortgage) {
        const s = yearSchedule(
          a.mortgage.balanceNom,
          a.mortgage.rateMonthly,
          a.mortgage.paymentMonthlyNom,
        );
        am.mortgageInterestNom = s.interest;
        am.mortgagePaymentsNom = s.payments;
        am.mortgageEndNom = s.endBalance;
      }
      am.costsNom = a.costsYearToday * factor;
      am.replacementNom = a.replacementYearToday * factor;
      if (flags(a).rental) {
        am.rentNom = MONTHS * a.rentMonthlyToday * factor;
        am.otherExpensesNom = a.otherExpensesYearToday * factor;
        am.operatingIncomeNom =
          am.rentNom - am.costsNom - am.otherExpensesNom - am.mortgageInterestNom;
        for (const i of [0, 1])
          bySpouse[i].operatingIncomeNom += am.operatingIncomeNom * a.ownerShares[i];
      }
    }
    cashInNom += am.rentNom + am.saleProceedsNom;
    cashOutNom +=
      am.costsNom +
      am.otherExpensesNom +
      am.mortgagePaymentsNom +
      am.purchaseCashNom +
      am.replacementNom;
  }
  return { perAsset, bySpouse, cashInNom, cashOutNom, saleProceedsByOwner, events };
}

// assets.endOfYear: growth (never below $0) and each mortgage's end balance.
export function endOfYear(assets, amounts) {
  for (const a of assets) {
    const am = amounts.perAsset[a.id];
    if (!a.held) {
      am.growthNom = 0;
      am.endNom = 0;
      continue;
    }
    const v0 = a.valueNom;
    const v1 = Math.max(0, v0 * (1 + a.growthRate));
    am.growthNom = v1 - v0;
    am.endNom = v1;
    a.valueNom = v1;
    if (a.mortgage) {
      a.mortgage.balanceNom = am.mortgageEndNom;
      if (a.mortgage.balanceNom <= 0) a.mortgage = null;
    }
  }
}

// assets.yearRecord: one OwnedAssetYear per asset, in the contract's field order.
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

export function yearRecord(assets, amounts) {
  const out = {};
  for (const a of assets) {
    const am = amounts.perAsset[a.id];
    out[a.id] = { ...am, ownerShare0: a.ownerShares[0], ownerShare1: a.ownerShares[1] }; // [A17]
  }
  return out;
}

// assets.atSecondDeath: deemed sale of every asset still held, at its end-of-year value.
export function atSecondDeath(assets) {
  let deemedGainsNom = 0;
  let propertyNom = 0;
  let realPropertyMortgagesNom = 0;
  let mortgagesNom = 0;
  for (const a of assets) {
    if (!a.held) continue;
    propertyNom += a.valueNom;
    deemedGainsNom += gainOnSale(a, a.valueNom);
    const m = a.mortgage ? a.mortgage.balanceNom : 0;
    mortgagesNom += m;
    if (a.kind !== 'vehicle') realPropertyMortgagesNom += m;
  }
  return { deemedGainsNom, propertyNom, realPropertyMortgagesNom, mortgagesNom };
}

// Identity checks for the asset records.
export function checkAssets(year, assets, amounts) {
  for (const a of assets) {
    const am = amounts.perAsset[a.id];
    const v = am.startNom + am.purchaseNom + am.growthNom - am.saleNom - am.endNom;
    if (Math.abs(v) > 0.05) throw new Error(`asset identity ${year} ${a.id}: ${v}`);
    const m =
      am.mortgageStartNom +
      am.mortgageNewNom +
      am.mortgageInterestNom -
      am.mortgagePaymentsNom -
      am.mortgagePayoffNom -
      am.mortgageEndNom;
    if (Math.abs(m) > 0.05) throw new Error(`mortgage identity ${year} ${a.id}: ${m}`);
    if (am.mortgageEndNom < -1e-9) throw new Error(`negative mortgage ${year} ${a.id}`);
    if (!a.held && Math.abs(am.endNom) > 1e-9)
      throw new Error(`unheld asset holds value ${year} ${a.id}`);
    // A left-out property is never held: every amount of its record is 0 (PU1).
    if (a.leftOut && (a.held || Object.values(am).some((x) => x !== 0)))
      throw new Error(`left-out asset in the plan ${year} ${a.id}`);
  }
}
