// Owned assets (Stage A) with borrowing against property (Stage D), selling and buying costs
// (A30) and changes to the home (Stage HC), written from the design's sections of those names,
// decisions A1 to A30, D1 to D19 and HC1 to HC9, and the data contracts only. No engine code was
// read. It starts from the borrowing reference plan's calculator. Notes: ../NOTES.md [Hxx];
// [Axx] and [Dxx] are carried over from the assets and borrowing reference plans.

const MONTHS = 12;

// Flags (design: "Flags (assets/kinds.ts)"). Read from the state's kind, which a move changes
// from home to rental (HC2) [H01].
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

// EventWhen (EV4): { year }, or { age, spouse } = that spouse's birth year + the age.
export function resolveWhen(when, inputs) {
  if (when.year !== undefined) return when.year;
  if (when.age !== undefined) return inputs.spouses[when.spouse].birthYear + when.age;
  throw new Error(`timing not exercised: ${JSON.stringify(when)}`);
}

// Order within a year: sales, then the move, then purchases (HC2) [H02].
const ORDER = { sale: 0, rent_out: 1, purchase: 2 };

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
      // A home's rent waits for its move: only a rental's state earns it (HC2) [H01].
      rentMonthlyToday: a.rentOut?.rentMonthlyToday ?? a.rent?.monthlyToday ?? 0,
      otherExpensesYearToday:
        a.rentOut?.otherExpensesYearToday ?? a.rent?.otherExpensesYearToday ?? 0,
      housingRentMonthlyToday: a.housingAfter?.rentMonthlyToday ?? 0,
      homeLeft: undefined, // the last year this property stopped being the home
      replacementYearToday: a.replacement ? a.replacement.priceToday / a.replacement.everyYears : 0,
      held: false,
      valueNom: 0,
      costNom: 0,
      mortgage: null,
      loan: null,
    };
    if (a.sale?.atFirstDeath || a.sale?.whenCareStarts)
      throw new Error('a sale at the first death or when care starts is not exercised');
    if (a.borrowing) {
      // D2, D3, D5, D18; DD2: a HELOC's monthly rate is rate / 12, a reverse mortgage's
      // monthlyRate(rate) (compounded twice a year) [D01].
      const b = a.borrowing;
      if (!['home', 'cottage', 'rental'].includes(a.kind))
        throw new Error('only real estate can carry a loan (D4)');
      if (b.kind !== 'heloc' && b.kind !== 'reverse_mortgage') throw new Error('bad loan kind');
      if (b.kind === 'reverse_mortgage' && b.fromAge === undefined)
        throw new Error('a reverse mortgage needs fromAge (D5)');
      st.loan = {
        kind: b.kind,
        limitPct: b.limitPct,
        rateMonthly: b.kind === 'heloc' ? b.rate / MONTHS : monthlyRate(b.rate),
        fromAge: b.kind === 'heloc' ? 0 : b.fromAge,
        balanceNom: b.balanceNom ?? 0,
      };
      if (a.owned !== 'now' && st.loan.balanceNom > 0)
        throw new Error('a loan owing at the start needs a property held at the start');
    }
    if (a.owned === 'now') {
      st.held = true;
      st.valueNom = a.valueToday ?? 0;
      st.costNom = a.originalCostPaidNom ?? 0;
      if (a.mortgage)
        st.mortgage = {
          balanceNom: a.mortgage.balanceNom,
          rateMonthly: monthlyRate(a.mortgage.rate),
          paymentMonthlyNom: a.mortgage.paymentMonthlyNom,
          renewals: normRenewals(a.mortgage.renewals),
        };
    } else {
      const y = a.owned.purchaseYear;
      events.push(
        purchaseEvent(a.id, y, a.owned.priceToday, a.owned.mortgage, f(y), a.buyingCostPct),
      );
    }
    const stepYear = a.downsize
      ? (a.downsize.year ?? resolveWhen(a.downsize.when, inputs))
      : a.rentOut
        ? resolveWhen(a.rentOut.when, inputs)
        : undefined;
    if (a.sale) {
      const y = resolveWhen(a.sale, inputs);
      if (stepYear !== undefined && y <= stepYear)
        throw new Error('a later sale comes after the downsize or the move (HC1, HC2)');
      // The sale after a downsize has its own selling costs (HC1) [H05].
      const pct = a.downsize ? a.laterSellingCostPct : a.sellingCostPct;
      events.push({ year: y, assetId: a.id, kind: 'sale', costPct: pct ?? 0 });
    }
    if (a.downsize) {
      const y = stepYear;
      const d = a.downsize;
      events.push({ year: y, assetId: a.id, kind: 'sale', costPct: a.sellingCostPct ?? 0 });
      events.push(purchaseEvent(a.id, y, d.toPriceToday, d.mortgage, f(y), a.buyingCostPct));
    }
    if (a.rentOut) {
      if (a.kind !== 'home' || a.downsize || a.borrowing?.kind === 'reverse_mortgage')
        throw new Error('rentOut: a home, without a downsize or a reverse mortgage (HC2, HC3)');
      events.push({ year: stepYear, assetId: a.id, kind: 'rent_out' });
    }
    assets.push(st);
  }
  events.sort((x, y) => x.year - y.year || ORDER[x.kind] - ORDER[y.kind]);
  return { assets, events };
}

// Renewals (D6): { year, rate } → { year, rateMonthly }, ascending.
function normRenewals(list) {
  return (list ?? [])
    .map((r) => ({ year: r.year, rateMonthly: monthlyRate(r.rate) }))
    .sort((x, y) => x.year - y.year);
}

// Months left on a mortgage (D6): n = −ln(1 − i·B/P) / ln(1 + i), not rounded [D02].
export function monthsLeft(balance, rateMonthly, payment) {
  if (rateMonthly === 0) return balance / payment;
  const x = 1 - (rateMonthly * balance) / payment;
  if (x <= 0) throw new Error('a payment at or below the interest never pays the mortgage off');
  return -Math.log(x) / Math.log(1 + rateMonthly);
}

// The payment that pays `balance` off over the months left at the new monthly rate (D6) [D02].
export function renewedPayment(balance, oldRateMonthly, payment, newRateMonthly) {
  const n = monthsLeft(balance, oldRateMonthly, payment);
  if (newRateMonthly === 0) return balance / n;
  return (balance * newRateMonthly) / (1 - Math.pow(1 + newRateMonthly, -n));
}

function purchaseEvent(id, year, priceToday, mortgage, factor, buyingCostPct) {
  const priceNom = priceToday * factor;
  // A30: the buying cost is paid with the purchase and joins the tax cost.
  const buyingCostNom = priceNom * (buyingCostPct ?? 0);
  const ev = { year, assetId: id, kind: 'purchase', priceNom, buyingCostNom };
  if (mortgage) {
    if (mortgage.balanceToday > priceToday) throw new Error('a new mortgage is at most its price');
    ev.newMortgage = {
      balanceNom: mortgage.balanceToday * factor,
      rateMonthly: monthlyRate(mortgage.rate),
      paymentMonthlyNom: mortgage.paymentMonthlyToday * factor,
      renewals: normRenewals(mortgage.renewals),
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
  loanStartNom: 0,
  loanLimitNom: 0,
  loanInterestNom: 0,
  loanInterestPaidNom: 0,
  loanDrawnNom: 0,
  loanRepaidNom: 0,
  loanPayoffNom: 0,
  loanEndNom: 0,
  _sellingCostNom: 0, // for the checks only: no row field (A30)
  loanBaseInterestNom: 0, // AssetYearAmounts only: a HELOC's interest on the Jan 1 balance
});

// assets.startOfYear: handover at the first death (year after it), this year's events (sales,
// the move, then purchases), the mortgage schedule, rent, costs and housing rent (HC5).
// Stage D: then renewals, each loan's limit and a HELOC's interest on the January 1 balance.
// opts: { year, factor, events, handoverFrom?: deceased index,
//         ages: [row age, row age], alive: [bool, bool] }
export function startOfYear(assets, opts) {
  const { year, factor } = opts;
  const perAsset = {};
  for (const a of assets) {
    const am = zeroAmounts();
    am.startNom = a.held ? a.valueNom : 0;
    am.mortgageStartNom = a.held && a.mortgage ? a.mortgage.balanceNom : 0;
    am.loanStartNom = a.loan ? a.loan.balanceNom : 0;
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

  const sell = (a, costPct) => {
    const am = perAsset[a.id];
    const v = a.valueNom;
    const payoff = a.mortgage ? a.mortgage.balanceNom : 0;
    // D14: the sale repays the loan from the proceeds, after the mortgage.
    const loanPayoff = a.loan ? a.loan.balanceNom : 0;
    am.saleNom += v;
    am.mortgagePayoffNom += payoff;
    am.loanPayoffNom += loanPayoff;
    if (a.loan) a.loan.balanceNom = 0;
    const sellingCost = v * costPct; // A30: off the proceeds and off the gain
    const proceeds = v - sellingCost - payoff - loanPayoff;
    if (proceeds < 0) throw new Error('a sale for less than what it owes (A21) is not exercised');
    am.saleProceedsNom += proceeds;
    const gain = gainOnSale(a, v - sellingCost);
    am._sellingCostNom += sellingCost;
    am.gainNom += gain;
    for (const i of [0, 1]) {
      bySpouse[i].gainsNom += gain * a.ownerShares[i];
      saleProceedsByOwner[i] += proceeds * a.ownerShares[i];
    }
    if (a.kind === 'home') a.homeLeft = year;
    a.held = false;
    a.valueNom = 0;
    a.costNom = 0;
    a.mortgage = null;
  };

  for (const ev of opts.events) {
    if (ev.year !== year) continue;
    const a = assets.find((x) => x.id === ev.assetId);
    events.push(ev);
    if (ev.kind === 'sale') {
      if (!a.held) throw new Error(`sale of an asset not held: ${a.id} ${year}`);
      sell(a, ev.costPct);
    } else if (ev.kind === 'rent_out') {
      // HC2, HC7: the kind becomes rental and the tax cost the value on January 1 of the move.
      // Nothing else changes: no money moves and no gain is recorded [H03].
      if (!a.held || a.kind !== 'home') throw new Error(`a move out of no home: ${a.id} ${year}`);
      a.kind = 'rental';
      a.costNom = a.valueNom;
      a.homeLeft = year;
    } else {
      if (a.held) throw new Error(`purchase of an asset already held: ${a.id} ${year}`);
      const am = perAsset[a.id];
      a.held = true;
      a.valueNom = ev.priceNom;
      a.costNom = ev.priceNom + ev.buyingCostNom;
      a.homeLeft = undefined;
      am.purchaseNom += ev.priceNom;
      let mort = 0;
      if (ev.newMortgage) {
        a.mortgage = { ...ev.newMortgage, renewals: [...ev.newMortgage.renewals] };
        mort = ev.newMortgage.balanceNom;
        am.mortgageNewNom += mort;
      }
      am.purchaseCashNom += ev.priceNom + ev.buyingCostNom - mort;
    }
  }

  // Renewals (D6) on January 1, after the year's events, before the schedule: the time left
  // from the balance, the old monthly rate and the payment; the new payment pays the balance
  // off over that time at the new rate. A renewal of a mortgage not held does nothing [D02].
  for (const a of assets) {
    if (!a.held || !a.mortgage) continue;
    for (const r of a.mortgage.renewals.filter((x) => x.year === year)) {
      a.mortgage.paymentMonthlyNom = renewedPayment(
        a.mortgage.balanceNom,
        a.mortgage.rateMonthly,
        a.mortgage.paymentMonthlyNom,
        r.rateMonthly,
      );
      a.mortgage.rateMonthly = r.rateMonthly;
      events.push({ year, assetId: a.id, kind: 'renewal' });
    }
  }

  // Limits (D2, D5) and a HELOC's interest on the January 1 balance (D19; in cashOutNom).
  for (const a of assets) {
    if (!a.loan) continue;
    const am = perAsset[a.id];
    let limit = a.held ? a.loan.limitPct * a.valueNom : 0;
    if (a.loan.kind === 'reverse_mortgage') {
      // The youngest living owner's row age [D03].
      const owners = [0, 1].filter((i) => a.ownerShares[i] > 0 && opts.alive[i]);
      const youngest = Math.min(...owners.map((i) => opts.ages[i]));
      if (owners.length === 0 || youngest < a.loan.fromAge) limit = 0;
    }
    am.loanLimitNom = limit;
    if (a.loan.kind === 'heloc')
      am.loanBaseInterestNom = MONTHS * a.loan.balanceNom * a.loan.rateMonthly; // [D04]
  }

  if (assets.filter((a) => a.held && a.kind === 'home').length > 1)
    throw new Error(`two homes held in ${year}`);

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
      am.replacementNom +
      am.loanBaseInterestNom;
  }

  // Housing rent (HC5): in a year with no home held and someone living, the rent entered on the
  // home left last; a whole year's, from the year it is left; never scaled [H06, H07].
  let housingRentNom = 0;
  if (!assets.some((a) => a.held && a.kind === 'home') && (opts.alive[0] || opts.alive[1])) {
    const left = assets.filter((a) => a.homeLeft !== undefined);
    left.sort((x, y) => y.homeLeft - x.homeLeft);
    if (left.length > 0) housingRentNom = MONTHS * left[0].housingRentMonthlyToday * factor;
  }
  cashOutNom += housingRentNom; // a cost of the year, like a home's yearly costs [H06]
  return {
    perAsset,
    bySpouse,
    cashInNom,
    cashOutNom,
    housingRentNom,
    saleProceedsByOwner,
    events,
  };
}

// loanMonths (D19, DD4): the 12 months of the year's loans. `gapNom` is what the accounts can't
// cover (offered to the loans), `surplusNom` the money left over; at most one is above 0. Each
// is spread evenly over the months. Each month: interest on the opening balance (a HELOC's paid,
// a reverse mortgage's added to the balance); the month's need (its share of the gap plus the
// HELOC interest beyond the January 1 balance's) is drawn from HELOCs, then reverse mortgages,
// in list order, each up to its limit less what it owes; a month with cash to spare repays
// HELOCs in list order, and the rest is left over [D05-D09].
export function loanMonths(assets, amounts, gapNom, surplusNom) {
  if (gapNom > 0 && surplusNom > 0) throw new Error('a gap and a surplus in one year');
  const loans = assets.filter((a) => a.loan);
  const order = [
    ...loans.filter((a) => a.loan.kind === 'heloc'),
    ...loans.filter((a) => a.loan.kind === 'reverse_mortgage'),
  ];
  const gapM = gapNom / MONTHS;
  const surM = surplusNom / MONTHS;
  let drawn = 0;
  let repaid = 0;
  let left = 0;
  let unmet = 0;
  let extra = 0;
  for (let m = 0; m < MONTHS; m++) {
    let need = gapM - surM;
    for (const a of order) {
      const am = amounts.perAsset[a.id];
      const i = a.loan.balanceNom * a.loan.rateMonthly;
      am.loanInterestNom += i;
      if (a.loan.kind === 'heloc') {
        am.loanInterestPaidNom += i;
        const e = i - am.loanBaseInterestNom / MONTHS;
        need += e;
        extra += e;
      } else {
        a.loan.balanceNom += i;
      }
    }
    if (need > 0) {
      for (const a of order) {
        if (need <= 0) break;
        const am = amounts.perAsset[a.id];
        const room = Math.max(0, am.loanLimitNom - a.loan.balanceNom);
        const take = Math.min(need, room);
        if (take <= 0) continue;
        a.loan.balanceNom += take;
        am.loanDrawnNom += take;
        drawn += take;
        need -= take;
      }
      unmet += need;
    } else if (need < 0) {
      let spare = -need;
      for (const a of order) {
        if (a.loan.kind !== 'heloc' || spare <= 0) continue;
        const am = amounts.perAsset[a.id];
        const take = Math.min(spare, a.loan.balanceNom);
        if (take <= 0) continue;
        a.loan.balanceNom -= take;
        am.loanRepaidNom += take;
        repaid += take;
        spare -= take;
      }
      left += spare;
    }
  }
  for (const a of loans) amounts.perAsset[a.id].loanEndNom = a.loan.balanceNom;
  return { drawnNom: drawn, repaidNom: repaid, leftNom: left, unmetNom: unmet, extraNom: extra };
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
  'loanStartNom',
  'loanLimitNom',
  'loanInterestNom',
  'loanInterestPaidNom',
  'loanDrawnNom',
  'loanRepaidNom',
  'loanPayoffNom',
  'loanEndNom',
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
  let propertyLoansNom = 0;
  for (const a of assets) {
    if (!a.held) continue;
    propertyNom += a.valueNom;
    deemedGainsNom += gainOnSale(a, a.valueNom);
    const m = a.mortgage ? a.mortgage.balanceNom : 0;
    mortgagesNom += m;
    if (a.kind !== 'vehicle') realPropertyMortgagesNom += m;
    // D16, DD4: what a property loan owes is a debt on real property, counted with the real
    // property mortgages for probate and on its own (propertyLoansNom) for the legacy [D10].
    const l = a.loan ? a.loan.balanceNom : 0;
    propertyLoansNom += l;
    realPropertyMortgagesNom += l;
  }
  return { deemedGainsNom, propertyNom, realPropertyMortgagesNom, mortgagesNom, propertyLoansNom };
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
    // A30: the selling cost is the sale less the payoffs less the proceeds.
    const p =
      am.saleNom -
      am._sellingCostNom -
      am.mortgagePayoffNom -
      am.loanPayoffNom -
      am.saleProceedsNom;
    if (Math.abs(p) > 0.05) throw new Error(`sale proceeds ${year} ${a.id}: ${p}`);
    // HCR-4: a home never has a gain or rent; only a rental earns rent.
    if (a.held && a.kind === 'home' && (am.gainNom !== 0 || am.rentNom !== 0))
      throw new Error(`a home with a gain or rent ${year} ${a.id}`);
    // Stage D (DD6): start + interest − paid + drawn − repaid − payoff = end, never below 0;
    // a draw never takes what is owed above the limit.
    const l =
      am.loanStartNom +
      am.loanInterestNom -
      am.loanInterestPaidNom +
      am.loanDrawnNom -
      am.loanRepaidNom -
      am.loanPayoffNom -
      am.loanEndNom;
    if (Math.abs(l) > 0.05) throw new Error(`loan identity ${year} ${a.id}: ${l}`);
    if (am.loanEndNom < -1e-9) throw new Error(`negative loan ${year} ${a.id}`);
    if (am.loanDrawnNom > 0 && am.loanEndNom > am.loanLimitNom + 0.05)
      throw new Error(`a draw above the limit ${year} ${a.id}`);
    if (a.loan && !a.held && a.loan.balanceNom > 1e-9)
      throw new Error(`a loan on a property not held ${year} ${a.id}`);
    if (!a.held && Math.abs(am.endNom) > 1e-9)
      throw new Error(`unheld asset holds value ${year} ${a.id}`);
  }
}
