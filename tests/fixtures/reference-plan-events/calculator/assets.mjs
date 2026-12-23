// Owned assets (Stage A) with borrowing against property (Stage D) and the Stage EV additions
// (inherited properties, renovations, the HELOC's event part and its deductible parts), written
// from the design's "Assets (Stage A)" sections, "Borrowing against property (Stage D)",
// decisions D1 to D23 and EV1 to EV19, "Future plans (EV)" and the Stage D and Stage EV data
// contracts only. No engine code was read. Notes: ../NOTES.md [Axx] and [Dxx] (carried over
// from the borrowing reference plan) and [Exx] (Stage EV).

const MONTHS = 12;
const EPS = 1e-9;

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

// resolveWhen (EV4, "Plan inputs"): { year } → year; { age, spouse } → that spouse's birth year
// + age, whether or not that spouse is still alive (EV5). `{ atFirstDeath }` is handled by the
// existing sale-at-first-death path; `{ whenCareStarts }` is not exercised [E01].
export function resolveWhen(when, inputs) {
  if (when === undefined || when === null) return undefined;
  if (typeof when.year === 'number') return when.year;
  if (typeof when.age === 'number') return inputs.spouses[when.spouse].birthYear + when.age;
  throw new Error(`timing not exercised by this calculator: ${JSON.stringify(when)}`);
}

const ORDER = { sale: 0, purchase: 1, inherit: 1, renovation: 2 };

// normalizeInputs for assets: plan-start amounts at factor 1; a purchase, downsize or inherited
// property and a renovation at its year's inflation factor; events sorted by year, then sales,
// then purchases and inherits, then renovations (EV-1 units.ts entry) [E02].
export function normalizeAssets(inputs, inflation) {
  const start = inputs.planStartYear;
  const end = Math.max(...inputs.spouses.map((s) => s.birthYear + s.lifeExpectancyTarget));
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
      rentMonthlyToday: a.rent?.monthlyToday ?? 0,
      otherExpensesYearToday: a.rent?.otherExpensesYearToday ?? 0,
      replacementYearToday: a.replacement ? a.replacement.priceToday / a.replacement.everyYears : 0,
      sellAtFirstDeath: !!a.sale?.atFirstDeath,
      held: false,
      valueNom: 0,
      costNom: 0,
      mortgage: null,
      loan: null,
    };
    if (a.borrowing) {
      // D2, D3, D5, D18; DD2: a HELOC's monthly rate is rate / 12, a reverse mortgage's
      // monthlyRate(rate) (compounded twice a year) [D01]. Stage EV: `balanceNom` is the whole
      // balance (every part); `eventNom` is the event part within it and `deductible` the
      // rental-id map within the event part (EV7) [E03].
      const b = a.borrowing;
      if (!['home', 'cottage', 'rental'].includes(a.kind))
        throw new Error('only real estate can carry a loan (D4)');
      if (b.kind !== 'heloc' && b.kind !== 'reverse_mortgage') throw new Error('bad loan kind');
      if (b.kind === 'reverse_mortgage' && b.fromAge === undefined)
        throw new Error('a reverse mortgage needs fromAge (D5)');
      if (b.investNom) throw new Error('the D20 investment part is not exercised');
      st.loan = {
        kind: b.kind,
        limitPct: b.limitPct,
        rateMonthly: b.kind === 'heloc' ? b.rate / MONTHS : monthlyRate(b.rate),
        fromAge: b.kind === 'heloc' ? 0 : b.fromAge,
        balanceNom: b.balanceNom ?? 0,
        eventNom: 0,
        deductible: {},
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
    } else if (a.owned.inherited !== undefined) {
      // EV3, "Engine": like a purchase with no cash out; the value is also the tax cost.
      const y = resolveWhen(a.owned.inherited, inputs);
      if (y !== undefined && y >= start && y <= end)
        events.push({
          year: y,
          assetId: a.id,
          kind: 'inherit',
          valueNom: a.owned.valueToday * f(y),
        });
    } else {
      if (a.owned.purchaseYear !== undefined && a.owned.purchaseWhen !== undefined)
        throw new Error('both purchaseYear and purchaseWhen');
      const y = a.owned.purchaseYear ?? resolveWhen(a.owned.purchaseWhen, inputs);
      events.push(purchaseEvent(a.id, y, a.owned.priceToday, a.owned.mortgage, f(y)));
    }
    if (a.sale && !a.sale.atFirstDeath) {
      const y = resolveWhen(a.sale, inputs);
      if (y !== undefined && y <= end) events.push({ year: y, assetId: a.id, kind: 'sale' });
    }
    if (a.downsize) {
      if (a.downsize.year !== undefined && a.downsize.when !== undefined)
        throw new Error('both downsize.year and downsize.when');
      const y = a.downsize.year ?? resolveWhen(a.downsize.when, inputs);
      events.push({ year: y, assetId: a.id, kind: 'sale' });
      events.push(purchaseEvent(a.id, y, a.downsize.toPriceToday, a.downsize.mortgage, f(y)));
    }
    assets.push(st);
  }
  // Renovations (EV3, "Engine"): adds addsToValueNom to the value; on a cottage or rental the
  // cost also raises the tax cost. The cost itself is a cash event (normalizeEvents).
  (inputs.futureEvents ?? []).forEach((ev, listIndex) => {
    if (ev.kind !== 'renovation') return;
    const y = resolveWhen(ev.when, inputs);
    if (y === undefined || y < start || y > end) return; // a notice, no effect [E10]
    events.push({
      year: y,
      assetId: ev.assetId,
      eventId: ev.id,
      listIndex,
      kind: 'renovation',
      costNom: ev.costToday * f(y),
      addsToValueNom: ev.addsToValueToday * f(y),
    });
  });
  events.sort(
    (x, y) =>
      x.year - y.year || ORDER[x.kind] - ORDER[y.kind] || (x.listIndex ?? 0) - (y.listIndex ?? 0),
  );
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

function purchaseEvent(id, year, priceToday, mortgage, factor) {
  const ev = { year, assetId: id, kind: 'purchase', priceNom: priceToday * factor };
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
  loanBaseInterestNom: 0, // AssetYearAmounts only: a HELOC's interest on the Jan 1 balance
  // Stage EV (the six OwnedAssetYear fields, in the contract's order)
  improvementNom: 0,
  inheritedNom: 0,
  eventCostNom: 0,
  eventInterestNom: 0,
  eventDrawnNom: 0,
  eventRepaidNom: 0,
  // Stage EV, for the checks only (not in the CSV)
  _eventStartNom: 0,
  _eventPayoffNom: 0,
  _eventEndNom: 0,
});

// assets.startOfYear: handover at the first death (year after it), "sell at the first death"
// sales, this year's events (sales, then purchases and inherits), renewals, each loan's limit
// and a HELOC's interest on the January 1 balance (every part, the event part reported as
// eventInterestNom), the deductible interest on rental renovations, and only then this year's
// renovations (EV6: the limit is set before them), then the mortgage schedule, rent and costs.
// opts: { year, factor, events, handoverFrom?: deceased index, sellAtFirstDeath: bool,
//         ages: [row age, row age], alive: [bool, bool], excluded: Set of event ids }
export function startOfYear(assets, opts) {
  const { year, factor } = opts;
  const excluded = opts.excluded ?? new Set();
  const perAsset = {};
  for (const a of assets) {
    const am = zeroAmounts();
    am.startNom = a.held ? a.valueNom : 0;
    am.mortgageStartNom = a.held && a.mortgage ? a.mortgage.balanceNom : 0;
    am.loanStartNom = a.loan ? a.loan.balanceNom : 0;
    am._eventStartNom = a.loan ? a.loan.eventNom : 0;
    perAsset[a.id] = am;
  }
  const bySpouse = [
    { operatingIncomeNom: 0, gainsNom: 0, interestDeductionNom: 0 },
    { operatingIncomeNom: 0, gainsNom: 0, interestDeductionNom: 0 },
  ];
  const saleProceedsByOwner = [0, 0];
  const events = [];
  const noYearIds = [];
  const renovations = [];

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
    // D14: the sale repays the loan (every part, EV7) from the proceeds, after the mortgage.
    const loanPayoff = a.loan ? a.loan.balanceNom : 0;
    am.saleNom += v;
    am.mortgagePayoffNom += payoff;
    am.loanPayoffNom += loanPayoff;
    if (a.loan) {
      am._eventPayoffNom += a.loan.eventNom;
      a.loan.balanceNom = 0;
      a.loan.eventNom = 0;
      a.loan.deductible = {};
    }
    // EV7: a sold rental's deductible entries on any other HELOC join the plain event part.
    for (const b of assets) if (b.loan) delete b.loan.deductible[a.id];
    const proceeds = v - payoff - loanPayoff;
    if (proceeds < 0) throw new Error('a sale for less than what it owes (A21) is not exercised');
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
    if (ev.kind === 'renovation') {
      renovations.push(ev); // applied after the limits [E04]
      continue;
    }
    events.push(ev);
    if (ev.kind === 'sale') {
      if (!a.held) throw new Error(`sale of an asset not held: ${a.id} ${year}`);
      sell(a);
    } else if (ev.kind === 'inherit') {
      // EV3, EV5: the property's owner inherits; one who has died is replaced by the survivor.
      if (a.held) throw new Error(`inherit of an asset already held: ${a.id} ${year}`);
      const am = perAsset[a.id];
      a.held = true;
      a.valueNom = ev.valueNom;
      a.costNom = ev.valueNom;
      am.inheritedNom += ev.valueNom;
      if (!opts.alive[0] || !opts.alive[1]) {
        const s = opts.alive[0] ? 0 : 1;
        a.ownerShares = [0, 0];
        a.ownerShares[s] = 1;
      }
    } else {
      if (a.held) throw new Error(`purchase of an asset already held: ${a.id} ${year}`);
      const am = perAsset[a.id];
      a.held = true;
      a.valueNom = ev.priceNom;
      a.costNom = ev.priceNom;
      am.purchaseNom += ev.priceNom;
      let mort = 0;
      if (ev.newMortgage) {
        a.mortgage = { ...ev.newMortgage, renewals: [...ev.newMortgage.renewals] };
        mort = ev.newMortgage.balanceNom;
        am.mortgageNewNom += mort;
      }
      am.purchaseCashNom += ev.priceNom - mort;
    }
  }

  // Renewals (D6) on January 1, after the year's events, before the schedule [D02].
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

  // Limits (D2, D5) and a HELOC's interest on the January 1 balance (D19; in cashOutNom). The
  // balance is every part (EV7); the event part's share is eventInterestNom (EV8). Interest on
  // each deductible entry's January 1 balance is deducted by the rental's owners in their
  // shares (EV7, "Rental renovations") [E05].
  for (const a of assets) {
    if (!a.loan) continue;
    const am = perAsset[a.id];
    let limit = a.held ? a.loan.limitPct * a.valueNom : 0;
    if (a.loan.kind === 'reverse_mortgage') {
      const owners = [0, 1].filter((i) => a.ownerShares[i] > 0 && opts.alive[i]);
      const youngest = Math.min(...owners.map((i) => opts.ages[i]));
      if (owners.length === 0 || youngest < a.loan.fromAge) limit = 0;
    }
    am.loanLimitNom = limit;
    if (a.loan.kind === 'heloc') {
      am.loanBaseInterestNom = MONTHS * a.loan.balanceNom * a.loan.rateMonthly; // [D04]
      am.eventInterestNom = MONTHS * a.loan.eventNom * a.loan.rateMonthly; // EV8
      for (const [rentalId, bal] of Object.entries(a.loan.deductible)) {
        const rental = assets.find((x) => x.id === rentalId);
        const interest = MONTHS * bal * a.loan.rateMonthly;
        for (const i of [0, 1])
          bySpouse[i].interestDeductionNom += interest * rental.ownerShares[i];
      }
    }
  }

  // Renovations (EV3, EV4, EV6): value += addsToValueNom; on a cottage or rental the cost is
  // also added to the tax cost. One on a property not held is skipped (noYearIds); one left out
  // of the year (excluded) has no cost, no added value and no tax cost.
  const renovationCosts = [];
  for (const ev of renovations) {
    if (excluded.has(ev.eventId)) continue;
    const a = assets.find((x) => x.id === ev.assetId);
    if (!a.held) {
      noYearIds.push(ev.eventId);
      continue;
    }
    const am = perAsset[a.id];
    a.valueNom += ev.addsToValueNom;
    am.improvementNom += ev.addsToValueNom;
    if (a.kind === 'cottage' || a.kind === 'rental') a.costNom += ev.costNom;
    events.push(ev);
    renovationCosts.push({
      eventId: ev.eventId,
      assetId: a.id,
      rentalId: a.kind === 'rental' ? a.id : undefined,
      amountNom: ev.costNom,
      listIndex: ev.listIndex,
    });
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
      am.replacementNom +
      am.loanBaseInterestNom;
  }
  return {
    perAsset,
    bySpouse,
    cashInNom,
    cashOutNom,
    saleProceedsByOwner,
    events,
    noYearIds,
    renovationCosts,
  };
}

// Repays `take` of a HELOC: the spending and event parts fall in proportion to their balances,
// and the deductible entries with the event part in proportion (EV7) [E06].
function repayHeloc(a, am, take) {
  const total = a.loan.balanceNom;
  const eventShare = total > 0 ? a.loan.eventNom / total : 0;
  const eventTake = take * eventShare;
  const before = a.loan.eventNom;
  a.loan.balanceNom -= take;
  a.loan.eventNom -= eventTake;
  if (a.loan.eventNom < EPS) a.loan.eventNom = Math.max(0, a.loan.eventNom);
  const k = before > 0 ? a.loan.eventNom / before : 0;
  for (const id of Object.keys(a.loan.deductible)) a.loan.deductible[id] *= k;
  am.loanRepaidNom += take;
  am.eventRepaidNom += eventTake;
}

// loanMonths (D19, DD4, EV6, EV7): the 12 months of the year's loans. `gapNom` is the living
// gap the accounts can't cover (offered to the loans), `surplusNom` the money left over; at most
// one is above 0. `eventGaps` lists the event costs the accounts can't cover, in list order:
// { eventId, assetId?, rentalId?, amountNom }. Each is spread evenly over the months. Each
// month: interest on the opening balance (a HELOC's paid, a reverse mortgage's added to the
// balance); the living need (its share of the gap plus the HELOC interest beyond the January 1
// balance's) draws HELOCs, then reverse mortgages, in list order; then each event gap draws its
// tied HELOC, then the other HELOCs in list order (never a reverse mortgage), each up to its
// limit less what it owes, adding to the event part (and, for a rental's renovation, to that
// rental's deductible entry); a month with cash to spare repays HELOCs in list order, each part
// in proportion, and the rest is left over [D05-D09, E06, E07].
export function loanMonths(assets, amounts, gapNom, surplusNom, eventGaps = []) {
  const totalEventGap = eventGaps.reduce((s, g) => s + g.amountNom, 0);
  if ((gapNom > 0 || totalEventGap > 0) && surplusNom > 0)
    throw new Error('a gap and a surplus in one year');
  const loans = assets.filter((a) => a.loan);
  const helocs = loans.filter((a) => a.loan.kind === 'heloc');
  const order = [...helocs, ...loans.filter((a) => a.loan.kind === 'reverse_mortgage')];
  const gapM = gapNom / MONTHS;
  const surM = surplusNom / MONTHS;
  let drawn = 0;
  let eventDrawn = 0;
  let repaid = 0;
  let left = 0;
  let unmet = 0;
  let extra = 0;
  const eventUnmet = Object.fromEntries(eventGaps.map((g) => [g.eventId, 0]));
  const room = (a) => Math.max(0, amounts.perAsset[a.id].loanLimitNom - a.loan.balanceNom);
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
        const take = Math.min(need, room(a));
        if (take <= 0) continue;
        a.loan.balanceNom += take;
        am.loanDrawnNom += take;
        drawn += take;
        need -= take;
      }
      unmet += need;
    } else if (need < 0) {
      let spare = -need;
      for (const a of helocs) {
        if (spare <= 0) break;
        const am = amounts.perAsset[a.id];
        const take = Math.min(spare, a.loan.balanceNom);
        if (take <= 0) continue;
        repayHeloc(a, am, take);
        repaid += take;
        spare -= take;
      }
      left += spare;
    }
    for (const g of eventGaps) {
      let want = g.amountNom / MONTHS;
      const tied = helocs.filter((a) => a.id === g.assetId);
      const others = helocs.filter((a) => a.id !== g.assetId);
      for (const a of [...tied, ...others]) {
        if (want <= 0) break;
        const am = amounts.perAsset[a.id];
        const take = Math.min(want, room(a));
        if (take <= 0) continue;
        a.loan.balanceNom += take;
        a.loan.eventNom += take;
        if (g.rentalId) a.loan.deductible[g.rentalId] = (a.loan.deductible[g.rentalId] ?? 0) + take;
        am.loanDrawnNom += take;
        am.eventDrawnNom += take;
        drawn += take;
        eventDrawn += take;
        want -= take;
      }
      eventUnmet[g.eventId] += want;
    }
  }
  for (const a of loans) {
    const am = amounts.perAsset[a.id];
    am.loanEndNom = a.loan.balanceNom;
    am._eventEndNom = a.loan.eventNom;
  }
  return {
    drawnNom: drawn,
    eventDrawnNom: eventDrawn,
    repaidNom: repaid,
    leftNom: left,
    unmetNom: unmet,
    extraNom: extra,
    eventUnmet,
  };
}

// assets.endOfYear: growth (never below $0) and each mortgage's end balance. Growth is on the
// value after this year's inherits and renovations, so growthNom excludes them (contract).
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

// Stage EV: the six OwnedAssetYear fields, after the loan fields (ReferenceOptions.events).
export const EVENT_ASSET_FIELDS = [
  'improvementNom',
  'inheritedNom',
  'eventCostNom',
  'eventInterestNom',
  'eventDrawnNom',
  'eventRepaidNom',
];

export function yearRecord(assets, amounts) {
  const out = {};
  for (const a of assets) {
    const am = amounts.perAsset[a.id];
    out[a.id] = {
      ...am,
      ownerShare0: a.ownerShares[0],
      ownerShare1: a.ownerShares[1],
      _deductibleEnd: a.loan ? { ...a.loan.deductible } : {},
    }; // [A17]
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
    // D16, DD4, EV7: what a property loan owes (every part) is a debt on real property [D10].
    const l = a.loan ? a.loan.balanceNom : 0;
    propertyLoansNom += l;
    realPropertyMortgagesNom += l;
  }
  return { deemedGainsNom, propertyNom, realPropertyMortgagesNom, mortgagesNom, propertyLoansNom };
}

// Identity checks for the asset records.
export function checkAssets(year, assets, amounts) {
  const tol = 0.05;
  for (const a of assets) {
    const am = amounts.perAsset[a.id];
    // Stage EV (EV-3 invariants.ts entry): the identity adds improvementNom and inheritedNom.
    const v =
      am.startNom +
      am.purchaseNom +
      am.inheritedNom +
      am.improvementNom +
      am.growthNom -
      am.saleNom -
      am.endNom;
    if (Math.abs(v) > tol) throw new Error(`asset identity ${year} ${a.id}: ${v}`);
    const m =
      am.mortgageStartNom +
      am.mortgageNewNom +
      am.mortgageInterestNom -
      am.mortgagePaymentsNom -
      am.mortgagePayoffNom -
      am.mortgageEndNom;
    if (Math.abs(m) > tol) throw new Error(`mortgage identity ${year} ${a.id}: ${m}`);
    if (am.mortgageEndNom < -1e-9) throw new Error(`negative mortgage ${year} ${a.id}`);
    // Stage D (DD6): start + interest − paid + drawn − repaid − payoff = end, never below 0;
    // a draw never takes what is owed above the limit. Every part is in the balance (EV7).
    const l =
      am.loanStartNom +
      am.loanInterestNom -
      am.loanInterestPaidNom +
      am.loanDrawnNom -
      am.loanRepaidNom -
      am.loanPayoffNom -
      am.loanEndNom;
    if (Math.abs(l) > tol) throw new Error(`loan identity ${year} ${a.id}: ${l}`);
    if (am.loanEndNom < -1e-9) throw new Error(`negative loan ${year} ${a.id}`);
    if (am.loanDrawnNom > 0 && am.loanEndNom > am.loanLimitNom + tol)
      throw new Error(`a draw above the limit ${year} ${a.id}`);
    if (a.loan && !a.held && a.loan.balanceNom > 1e-9)
      throw new Error(`a loan on a property not held ${year} ${a.id}`);
    if (!a.held && Math.abs(am.endNom) > 1e-9)
      throw new Error(`unheld asset holds value ${year} ${a.id}`);
    // Stage EV: the event part's own identity, within the balance; the deductible entries
    // within the event part; event figures only on a HELOC; the base interest's event share.
    const e =
      am._eventStartNom +
      am.eventDrawnNom -
      am.eventRepaidNom -
      am._eventPayoffNom -
      am._eventEndNom;
    if (Math.abs(e) > tol) throw new Error(`event part identity ${year} ${a.id}: ${e}`);
    if (am._eventEndNom < -1e-9 || am._eventEndNom > am.loanEndNom + tol)
      throw new Error(`event part outside the balance ${year} ${a.id}`);
    if (am.eventDrawnNom > am.loanDrawnNom + tol || am.eventRepaidNom > am.loanRepaidNom + tol)
      throw new Error(`event draws or repayments above the loan's ${year} ${a.id}`);
    if (a.loan) {
      const ded = Object.values(a.loan.deductible).reduce((s, x) => s + x, 0);
      if (ded > a.loan.eventNom + tol) throw new Error(`deductible above the event part ${year}`);
      if (a.loan.kind !== 'heloc' && (am.eventDrawnNom > 0 || a.loan.eventNom > 0))
        throw new Error(`a reverse mortgage lent for an event ${year} ${a.id}`);
      if (am.eventInterestNom > am.loanBaseInterestNom + tol)
        throw new Error(`event interest above the HELOC's January 1 interest ${year} ${a.id}`);
    }
  }
}
