// Independent year-by-year calculator for the Stage A (Assets) reference plan, written from
// the design (docs/designs/retirement-planner.md), docs/units-and-conventions.md and the config
// only, without reading any engine code. It starts from the pre-Stage A reference plan's
// calculator (git HEAD, tests/fixtures/reference-plan/calculator) and adds the Stage A rules.
// Readings of unclear rules are in ../NOTES.md: [Nxx] are the pre-Stage A notes carried over,
// [Axx] the Stage A ones.
import { makeCtx } from './config.mjs';
import {
  ZERO_INCOME,
  addIncome,
  incomeTotals,
  personalTax,
  incomeTax,
  payAfterTax,
} from './tax.mjs';
import * as assetsMod from './assets.mjs';

// Engine settings (design file 23, constants.ts). Not rule values.
const SOLVER_PRECISION = 0.01;
const SOLVER_MAX_STEPS = 40;
const SPLIT_STEP = 0.05;
const MAX_SPLIT_PASSES = 3;
const BENEFIT_REFERENCE_AGE = 65;
const MONTHS = 12;
const TIE_TOLERANCE = 1e-6; // [N30]
const INVARIANT_TOLERANCE = 0.05;
const NON_CAPITAL_LOSS_YEARS = 20; // config/SOURCES.md, "Rules without numbers" [A13]
const EPS = 1e-9;
const PAID_IN_FULL_TOLERANCE = 1e-6; // a purchase's unpaid part at or below this is paid [A43]

const CLASSES = ['cad_equity', 'us_equity', 'intl_equity', 'em_equity', 'bonds', 'cash'];
const STOCKS = ['cad_equity', 'us_equity', 'intl_equity', 'em_equity'];
const SAFE = ['bonds', 'cash'];
const FILL_ORDER = ['cash', 'bonds', 'em_equity', 'intl_equity', 'us_equity', 'cad_equity'];
const INCOME_TYPE = {
  cad_equity: 'eligibleDividends',
  us_equity: 'foreignDividends',
  intl_equity: 'foreignDividends',
  em_equity: 'foreignDividends',
  bonds: 'otherOrdinary',
  cash: 'otherOrdinary',
};
const REGISTERED = new Set(['rrsp', 'rrif', 'lira', 'lif']);

// ---------------------------------------------------------------- small helpers

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const bal = (acct) => CLASSES.reduce((s, c) => s + acct.holdings[c].v, 0);
const cost = (acct) => CLASSES.reduce((s, c) => s + acct.holdings[c].c, 0);
const emptyHoldings = () => Object.fromEntries(CLASSES.map((c) => [c, { v: 0, c: 0 }]));
const sum = (xs) => xs.reduce((s, x) => s + x, 0);

function sellProRata(acct, amount) {
  const total = bal(acct);
  if (amount <= 0 || total <= 0) return 0;
  const frac = Math.min(1, amount / total);
  let gain = 0;
  for (const c of CLASSES) {
    const h = acct.holdings[c];
    const takeV = h.v * frac;
    const takeC = h.c * frac;
    gain += takeV - takeC;
    h.v -= takeV;
    h.c -= takeC;
  }
  return gain;
}

function depositProRata(acct, amount, mix) {
  if (amount <= 0) return;
  const total = bal(acct);
  for (const c of CLASSES) {
    const w = total > 0 ? acct.holdings[c].v / total : mix[c];
    acct.holdings[c].v += amount * w;
    acct.holdings[c].c += amount * w;
  }
}

function waterFill(amount, items, given = new Map()) {
  let left = amount;
  for (let guard = 0; guard < 100 && left > EPS; guard++) {
    const open = items.filter((it) => it.cap - (given.get(it.id) ?? 0) > EPS && it.weight > 0);
    if (open.length === 0) break;
    const wsum = open.reduce((s, it) => s + it.weight, 0);
    let next = 0;
    for (const it of open) {
      const room = it.cap - (given.get(it.id) ?? 0);
      const want = (left * it.weight) / wsum;
      const take = Math.min(want, room);
      given.set(it.id, (given.get(it.id) ?? 0) + take);
      next += want - take;
    }
    left = next;
  }
  return { given, left };
}

// ---------------------------------------------------------------- returns, mix, placement

function classReturns(inputs, ctx) {
  const levels = ctx.plain('planning.fee_levels');
  const fee =
    inputs.investing.feeLevel === 'custom'
      ? inputs.investing.customFee
      : levels[inputs.investing.feeLevel];
  const out = {};
  for (const c of CLASSES) {
    const gross = inputs.investing.returnOverride?.[c] ?? ctx.plain(`market.${c}.geometric_return`);
    const total = gross - fee;
    // A29: every return is growth that stays in the account; no class pays a yield.
    out[c] = { total, yield: 0, price: total, incomeType: INCOME_TYPE[c] };
  }
  return out;
}

function shapeAt(points, t) {
  const p = [...points].sort((a, b) => a.yearsFromRetirement - b.yearsFromRetirement);
  if (t <= p[0].yearsFromRetirement) return p[0].stockChange;
  if (t >= p[p.length - 1].yearsFromRetirement) return p[p.length - 1].stockChange;
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i];
    const b = p[i + 1];
    if (t >= a.yearsFromRetirement && t <= b.yearsFromRetirement) {
      const f = (t - a.yearsFromRetirement) / (b.yearsFromRetirement - a.yearsFromRetirement);
      return a.stockChange + f * (b.stockChange - a.stockChange);
    }
  }
  throw new Error('shape interpolation');
}

function mixForYear(inputs, ctx, t, t0) {
  const user = Object.fromEntries(CLASSES.map((c) => [c, (inputs.investing.mix[c] ?? 0) / 100]));
  const points = ctx.plain('planning.shapes')[inputs.investing.shapeId].points;
  const change = shapeAt(points, t) - shapeAt(points, t0);
  const stock = STOCKS.reduce((s, c) => s + user[c], 0);
  const safe = SAFE.reduce((s, c) => s + user[c], 0);
  const newStock = Math.min(1, Math.max(0, stock + change));
  const newSafe = 1 - newStock;
  const mix = {};
  if (stock > 0) for (const c of STOCKS) mix[c] = (user[c] * newStock) / stock;
  else throw new Error('a mix with no stocks is not exercised');
  if (safe > 0) for (const c of SAFE) mix[c] = (user[c] * newSafe) / safe;
  else for (const c of SAFE) mix[c] = c === 'bonds' ? newSafe : 0;
  return mix;
}

function groupOf(type) {
  if (REGISTERED.has(type)) return 'registered';
  return type;
}

function targetHoldings(accounts, mix, preset) {
  const total = accounts.reduce((s, a) => s + bal(a), 0);
  const room = new Map(accounts.map((a) => [a.id, bal(a)]));
  const target = new Map(
    accounts.map((a) => [a.id, Object.fromEntries(CLASSES.map((c) => [c, 0]))]),
  );
  for (const c of FILL_ORDER) {
    const column = c === 'cad_equity' ? 'cad_equity' : SAFE.includes(c) ? 'bonds' : 'global_equity';
    let need = mix[c] * total;
    for (const g of preset[column]) {
      if (need <= 0) break;
      const members = accounts.filter((a) => groupOf(a.type) === g);
      const groupRoom = members.reduce((s, a) => s + room.get(a.id), 0);
      if (groupRoom <= 0) continue;
      const take = Math.min(need, groupRoom);
      for (const a of members) {
        const r = room.get(a.id);
        const alloc = (take * r) / groupRoom;
        target.get(a.id)[c] += alloc;
        room.set(a.id, r - alloc);
      }
      need -= take;
    }
  }
  return target;
}

function rebalance(accounts, targets) {
  const gains = [0, 0];
  for (const a of accounts) {
    const t = targets.get(a.id);
    for (const c of CLASSES) {
      const h = a.holdings[c];
      const v1 = t[c];
      if (a.type === 'nonreg') {
        if (v1 < h.v) {
          const sold = h.v - v1;
          const soldCost = h.v > 0 ? (h.c * sold) / h.v : 0;
          gains[a.owner] += sold - soldCost;
          h.c -= soldCost;
        } else {
          h.c += v1 - h.v;
        }
      } else {
        h.c = v1;
      }
      h.v = v1;
    }
  }
  return gains;
}

// ---------------------------------------------------------------- benefits

function monthsFactorFirstYear(birthMonth) {
  return (MONTHS - birthMonth) / MONTHS;
}

function cppAnnualFull(sp, ctx) {
  const months = (sp.cppStartAge - BENEFIT_REFERENCE_AGE) * MONTHS;
  const adj =
    months < 0
      ? 1 - ctx.plain('federal.cpp.adjust.early_per_month') * -months
      : 1 + ctx.plain('federal.cpp.adjust.late_per_month') * months;
  return sp.cppAt65Today * MONTHS * ctx.deflator * adj;
}

function cppPaid(sp, age, ctx) {
  if (age < sp.cppStartAge) return 0;
  const f = age === sp.cppStartAge ? monthsFactorFirstYear(sp.birthMonth) : 1;
  return cppAnnualFull(sp, ctx) * f;
}

function oasPaid(sp, age, ctx) {
  if (age < sp.oasStartAge) return 0;
  if (sp.yearsInCanadaAt65 < ctx.plain('federal.oas.residence.min_years')) return 0;
  const full = ctx.plain('federal.oas.residence.full_years');
  const months = Math.min(
    (sp.oasStartAge - BENEFIT_REFERENCE_AGE) * MONTHS,
    ctx.plain('federal.oas.deferral.max_months'),
  );
  const base =
    ctx.num('federal.oas.base_at_65') *
    (Math.min(sp.yearsInCanadaAt65, full) / full) *
    (1 + ctx.plain('federal.oas.deferral.per_month') * months);
  const startF = age === sp.oasStartAge ? monthsFactorFirstYear(sp.birthMonth) : 1;
  const incAge = ctx.plain('federal.oas.increase_age');
  const f75 = age < incAge ? 0 : age === incAge ? monthsFactorFirstYear(sp.birthMonth) : 1;
  return base * startF * (1 + ctx.plain('federal.oas.increase_rate') * f75);
}

function cppSurvivor(deceased, survivorAge, ownCpp, ctx) {
  const dec = cppAnnualFull(deceased, ctx); // [N12]
  const raw =
    survivorAge >= BENEFIT_REFERENCE_AGE
      ? ctx.plain('federal.cpp.survivor.pct_65_plus') * dec
      : ctx.num('federal.cpp.survivor.flat_under_65') +
        ctx.plain('federal.cpp.survivor.pct_under_65') * dec;
  const cap = ctx.num('federal.cpp.survivor.max_combined');
  return Math.max(0, Math.min(ownCpp + raw, cap) - ownCpp);
}

// ---------------------------------------------------------------- accounts

function minFactor(age, ctx) {
  const f = ctx.ageTable('federal.rrif.min_factor', age);
  if (f !== undefined) return f;
  return 1 / (ctx.plain('federal.rrif.min_factor_base_age') - age);
}

function lifLimits(acct, startBal, ageStart, opening, ctx) {
  const min = opening ? 0 : minFactor(ageStart, ctx) * startBal;
  const factorMax = ctx.ageTable('ontario.lif.max_factor', ageStart) * startBal;
  const max = opening ? factorMax : Math.max(factorMax, acct.lifPrevEarnings ?? 0);
  return { min, max };
}

function netGains(realized, carried) {
  if (realized >= 0) {
    const used = Math.min(carried, realized);
    return { taxable: realized - used, carried: carried - used };
  }
  return { taxable: 0, carried: carried - realized };
}

const lossTotal = (list) => sum(list.map((l) => l.amountNom));

// Use `amount` of the kept non-capital losses, oldest first [A12].
function consumeLosses(list, amount) {
  let left = amount;
  const out = [];
  for (const l of [...list].sort((a, b) => a.year - b.year)) {
    const take = Math.min(left, l.amountNom);
    left -= take;
    if (l.amountNom - take > EPS) out.push({ year: l.year, amountNom: l.amountNom - take });
  }
  return out;
}

// ---------------------------------------------------------------- the plan

export function runPlan(inputs, cfgEntries) {
  const startYear = inputs.planStartYear;
  const sp = inputs.spouses;
  const deathYear = sp.map((s) => s.birthYear + s.lifeExpectancyTarget);
  const firstDead = deathYear[0] <= deathYear[1] ? 0 : 1;
  const lastDead = 1 - firstDead;
  const firstDeathYear = deathYear[firstDead];
  const secondDeathYear = deathYear[lastDead];
  if (firstDeathYear === secondDeathYear)
    throw new Error('same-year deaths not exercised by this fixture');
  const firstRetirement = Math.min(sp[0].retirementYear, sp[1].retirementYear);
  const t0 = startYear - firstRetirement;
  const ctx0 = makeCtx(cfgEntries, 0);
  const preset = ctx0.plain('planning.presets')[inputs.investing.presetId];
  const inflation = ctx0.plain('market.inflation');
  if (inputs.spending.mode !== 'one_total') throw new Error('fixture uses one_total');
  if ((inputs.dbPensions ?? []).length > 0) throw new Error('this fixture has no DB pension');
  // Other future costs are judged after purchases (PU6); this plan has none.
  if ((inputs.futureEvents ?? []).length > 0) throw new Error('this fixture has no future events');

  // ---- initial state
  let accounts = inputs.accounts.map((a) => {
    const acct = {
      id: a.id,
      owner: a.owner,
      type: a.type,
      holdings: emptyHoldings(),
      conversionAge: a.conversionAge,
      lifUnlock50: !!a.lifUnlock50,
      contributionToday: a.annualContributionToday ?? 0,
      dcPension: !!a.dcPension,
      openedYear: undefined,
      lifPrevEarnings: undefined,
    };
    if (a.type === 'nonreg') {
      for (const [c, p] of Object.entries(a.positions ?? {}))
        acct.holdings[c] = { v: p.valueToday, c: p.originalCostToday };
    } else {
      acct.pendingBalance = a.balanceToday;
    }
    return acct;
  });
  for (const i of [0, 1]) {
    if (!accounts.some((a) => a.owner === i && a.type === 'nonreg'))
      throw new Error('fixture gives every spouse a non-registered account');
  }
  for (const a of accounts) {
    const age = startYear - sp[a.owner].birthYear;
    if (
      (a.type === 'rrsp' || a.type === 'lira') &&
      a.conversionAge !== undefined &&
      age > a.conversionAge
    ) {
      a.type = a.type === 'rrsp' ? 'rrif' : 'lif';
      a.openedYear = startYear - 1;
    }
  }
  {
    const mix0 = mixForYear(inputs, ctx0, t0, t0);
    for (const a of accounts) {
      if (a.pendingBalance !== undefined) {
        for (const c of CLASSES)
          a.holdings[c] = { v: a.pendingBalance * mix0[c], c: a.pendingBalance * mix0[c] };
        delete a.pendingBalance;
      }
    }
  }
  accounts.sort(byId);

  const norm = assetsMod.normalizeAssets(inputs, inflation);
  let assets = norm.assets;
  const events = norm.events;

  let spouses = [0, 1].map((i) => ({
    carriedLoss: 0,
    nonCapitalLosses: [],
    tfsaRoom: inputs.accounts
      .filter((a) => a.owner === i && a.type === 'tfsa')
      .reduce((s, a) => s + (a.tfsaRoomToday ?? 0), 0),
    tfsaWithdrawnLastYear: 0,
  }));
  let split = { from: 0, share: 0 };
  const rows = [];

  // Purchases that can't be paid (PU1, PU2, "Judging"): work the year out with every purchase;
  // if savings can't pay one in full, leave it out and work the year out again from the same
  // January 1 state. The amount short is the first working-out's [A43].
  const snapshot = () => structuredClone({ accounts, assets, spouses, split });
  const restore = (snap) => {
    ({ accounts, assets, spouses, split } = structuredClone(snap));
  };
  for (let year = startYear; year <= secondDeathYear; year++) {
    const snap = snapshot();
    let res = runYear(year, new Set());
    let leftOutIds = [];
    let unaffordable = 0;
    if (res.purchaseUnpaid > PAID_IN_FULL_TOLERANCE) {
      if (res.purchaseIds.length !== 1)
        throw new Error(`judging several purchases in one year is not exercised: ${year}`);
      leftOutIds = res.purchaseIds;
      unaffordable = res.purchaseUnpaid;
      restore(snap);
      res = runYear(year, new Set(leftOutIds));
      if (res.purchaseUnpaid !== 0) throw new Error(`a kept purchase not paid in full ${year}`);
    }
    res.row.events = { unaffordableNom: unaffordable, leftOutAssetIds: leftOutIds };
    rows.push(res.row);
  }
  checkLeftOut();
  return rows;

  // Every left-out property is never held, before or after its year, and its year is short
  // (isShortYear: shortfallNom or events.unaffordableNom above the tolerance; $1 here [A43]).
  function checkLeftOut() {
    const isShort = (r) => r.shortfallNom > 1 || r.events.unaffordableNom > 1;
    for (const r of rows) {
      if (r.purchaseShortfallNom !== 0 || r.estate.purchaseDebtNom !== 0)
        throw new Error(`purchase shortfall or debt in ${r.year}`);
      if (r.events.leftOutAssetIds.length > 0 !== r.events.unaffordableNom > 0)
        throw new Error(`left-out ids and amount disagree in ${r.year}`);
      for (const id of r.events.leftOutAssetIds) {
        if (!isShort(r)) throw new Error(`${id} left out but ${r.year} is not short`);
        for (const q of rows)
          for (const [f, x] of Object.entries(q.ownedAssets[id]))
            if (!f.startsWith('ownerShare') && x !== 0)
              throw new Error(`left-out ${id} has ${f} ${x} in ${q.year}`);
      }
    }
  }

  function runYear(year, leftOutIds) {
    const yi = year - startYear;
    const ctx = makeCtx(cfgEntries, yi);
    const R = classReturns(inputs, ctx);
    const age = [0, 1].map((i) => year - sp[i].birthYear);
    const alive = [0, 1].map((i) => year <= deathYear[i]);
    const working = [0, 1].map((i) => alive[i] && year < sp[i].retirementYear);
    const afterFirstDeath = year > firstDeathYear;

    // ---- step 0a: first-death transfers
    if (year === firstDeathYear + 1) {
      for (const a of accounts) if (a.owner === firstDead) a.owner = lastDead;
      spouses[firstDead].carriedLoss = 0;
      spouses[firstDead].nonCapitalLosses = []; // dropped at the first death (A8)
      split = { from: 0, share: 0 };
    }

    // ---- step 0b: conversions, unlock, TFSA room
    for (const a of accounts) {
      if (a.type !== 'rrsp' && a.type !== 'lira') continue;
      const ownerAge = year - sp[a.owner].birthYear;
      const latest = ctx.plain('federal.rrif.latest_conversion_age');
      const convAge = a.conversionAge ?? latest;
      if (ownerAge >= Math.min(convAge, latest)) {
        if (a.type === 'rrsp') {
          a.type = 'rrif';
          a.openedYear = year;
        } else {
          a.type = 'lif';
          a.openedYear = year;
          if (a.lifUnlock50) {
            const share = ctx.plain('ontario.lif.unlock_share');
            const dest = accounts.filter(
              (b) => b.owner === a.owner && (b.type === 'rrsp' || b.type === 'rrif'),
            )[0];
            if (!dest) throw new Error('unlock with no RRSP/RRIF not exercised');
            for (const c of CLASSES) {
              const mv = a.holdings[c].v * share;
              a.holdings[c].v -= mv;
              a.holdings[c].c -= a.holdings[c].c * share;
              dest.holdings[c].v += mv;
              dest.holdings[c].c += mv;
            }
          }
        }
      }
    }
    if (yi > 0) {
      for (const i of [0, 1]) {
        if (!alive[i]) continue;
        spouses[i].tfsaRoom +=
          ctx.num('federal.tfsa.annual_limit') + spouses[i].tfsaWithdrawnLastYear;
      }
    }
    for (const i of [0, 1]) spouses[i].tfsaWithdrawnLastYear = 0;
    // Non-capital losses more than 20 years old are dropped [A13].
    for (const i of [0, 1])
      spouses[i].nonCapitalLosses = spouses[i].nonCapitalLosses.filter(
        (l) => year - l.year <= NON_CAPITAL_LOSS_YEARS,
      );
    const lossesAtStart = spouses.map((s) => s.nonCapitalLosses.map((l) => ({ ...l })));

    // ---- assets.startOfYear (prepareYear, after the first-death transfers)
    const am = assetsMod.startOfYear(assets, {
      year,
      factor: ctx.deflator,
      events,
      handoverFrom: year === firstDeathYear + 1 ? firstDead : undefined,
      sellAtFirstDeath: year === firstDeathYear + 1, // [A10]
      leftOutIds,
    });

    const rec = new Map(
      accounts.map((a) => [
        a.id,
        {
          startNom: bal(a),
          contributionsNom: 0,
          depositsNom: 0,
          reinvestedYieldNom: 0,
          withholdingNom: 0,
          priceReturnNom: 0,
          drawsNom: 0,
          endNom: 0,
        },
      ]),
    );
    const startBal = new Map(accounts.map((a) => [a.id, bal(a)]));

    // ---- step 2: rebalance
    const mix = mixForYear(inputs, ctx, year - firstRetirement, t0);
    const targets = targetHoldings(accounts, mix, preset);
    const rebalanceGains = rebalance(accounts, targets);
    // Asset gains are added to the rebalance gains (Assets in the year, item 2) [A14].
    const setupGains = [0, 1].map((i) => rebalanceGains[i] + am.bySpouse[i].gainsNom);

    // Cash yields on the January 1 holdings.
    const cashYield = [0, 1].map(() => ({ ...ZERO_INCOME }));
    const shelteredYield = new Map();
    let cashYieldTotal = 0;
    for (const a of accounts) {
      if (a.type === 'nonreg') {
        for (const c of CLASSES) {
          const y = a.holdings[c].v * R[c].yield;
          cashYield[a.owner][R[c].incomeType] += y;
          cashYieldTotal += y;
        }
      } else {
        const byClass = {};
        let gross = 0;
        let wh = 0;
        for (const c of CLASSES) {
          const y = a.holdings[c].v * R[c].yield;
          const w =
            R[c].incomeType === 'foreignDividends'
              ? y * ctx.plain('market.foreign_withholding_rate')
              : 0;
          byClass[c] = y - w;
          gross += y;
          wh += w;
        }
        shelteredYield.set(a.id, { gross, withholding: wh, byClass });
      }
    }

    const spouseRow = [0, 1].map((i) => ({
      age: age[i],
      alive: alive[i],
      cppNom: 0,
      oasNom: 0,
      dbNom: 0,
      payNom: 0,
      withdrawals: {},
      forcedDrawsNom: 0,
      realizedGainsNom: 0,
      taxableIncomeNom: 0,
      taxNom: 0,
      clawbackNom: 0,
      splitShare: 0,
    }));

    // ---- step 3: fixed income and pay
    const fixed = [0, 1].map(() => ({ cpp: 0, oas: 0, db: 0, pay: 0, gross: 0, payDeduction: 0 }));
    for (const i of [0, 1]) {
      if (!alive[i]) continue;
      fixed[i].cpp = cppPaid(sp[i], age[i], ctx);
      fixed[i].oas = oasPaid(sp[i], age[i], ctx);
      if (working[i]) {
        if (sp[i].grossPayToday === undefined)
          throw new Error('grossPayToday required while working');
        fixed[i].gross = sp[i].grossPayToday * ctx.deflator; // [A04]
        // Amended 2026-12-11 (E12) [A40]: own contributions this year to an RRSP not yet a RRIF
        // (line 20800) or a DC pension (a LIRA with dcPension, not yet a LIF; line 20700, the
        // owner's part only). TFSA and non-registered contributions are not deducted.
        for (const a of accounts)
          if (a.owner === i && (a.type === 'rrsp' || (a.type === 'lira' && a.dcPension)))
            fixed[i].payDeduction += a.contributionToday * ctx.deflator;
        fixed[i].pay = payAfterTax(fixed[i].gross, age[i], ctx, fixed[i].payDeduction); // [A02]
      }
    }
    if (afterFirstDeath && alive[lastDead]) {
      const s = lastDead;
      fixed[s].cpp += cppSurvivor(sp[firstDead], age[s], fixed[s].cpp, ctx);
    }
    // Each spouse's operating income from rentals (otherOrdinary, may be < 0).
    const opIncome = [0, 1].map((i) => (alive[i] ? am.bySpouse[i].operatingIncomeNom : 0));
    if (opIncome.some((x, i) => !alive[i] && Math.abs(am.bySpouse[i].operatingIncomeNom) > EPS))
      throw new Error('asset income for a dead spouse');

    // ---- step 4: RRIF and LIF minimums
    const minDraw = new Map();
    const lifMax = new Map();
    for (const a of accounts) {
      if (a.type !== 'rrif' && a.type !== 'lif') continue;
      const ageStart = year - sp[a.owner].birthYear - 1;
      const opening = a.openedYear === year;
      const sb = startBal.get(a.id);
      let min = opening ? 0 : minFactor(ageStart, ctx) * sb;
      if (a.type === 'lif') {
        const lim = lifLimits(a, sb, ageStart, opening, ctx);
        min = lim.min;
        lifMax.set(a.id, lim.max);
      }
      min = Math.min(min, bal(a));
      if (min > 0) minDraw.set(a.id, min);
    }

    // ---- the year's need, asset cash and contributions (Assets in the year, item 4)
    const yrs = year - firstRetirement;
    let need;
    if (year < firstRetirement) {
      need = MONTHS * inputs.spending.workingMonthlyToday * ctx.deflator; // [A05]
    } else {
      const [slower, later] = inputs.spending.phases;
      const keep =
        yrs >= later.fromYear ? later.keepPct : yrs >= slower.fromYear ? slower.keepPct : 100;
      need = MONTHS * inputs.spending.monthlyTotalToday * (keep / 100) * ctx.deflator;
    }
    if (afterFirstDeath) need *= inputs.estate.survivorPct / 100;
    const contribPlan = []; // { acct, amount } for each working owner's account [A06]
    for (const a of accounts) {
      if (!working[a.owner]) continue;
      const amt = a.contributionToday * ctx.deflator;
      if (amt > 0) contribPlan.push({ acct: a, amount: amt });
    }
    const contributionsTotal = sum(contribPlan.map((c) => c.amount));
    const target = need + am.cashOutNom + contributionsTotal;

    // Take the minimums now (they are not part of W).
    for (const a of accounts) {
      const m = minDraw.get(a.id) ?? 0;
      if (m > 0) sellProRata(a, m);
    }

    const nonregs = accounts.filter((a) => a.type === 'nonreg');
    const tfsas = accounts.filter((a) => a.type === 'tfsa');
    const regs = accounts.filter((a) => a.type === 'rrsp' || a.type === 'rrif' || a.type === 'lif');
    const regCap = (a) =>
      a.type === 'lif'
        ? Math.max(0, Math.min(bal(a), lifMax.get(a.id) - (minDraw.get(a.id) ?? 0)))
        : bal(a);
    const nonregTotal = nonregs.reduce((s, a) => s + bal(a), 0);
    const regTotalCap = regs.reduce((s, a) => s + regCap(a), 0);
    const tfsaTotal = tfsas.reduce((s, a) => s + bal(a), 0);
    const available = nonregTotal + regTotalCap + tfsaTotal;

    function planDraws(W) {
      const out = new Map();
      const n = Math.min(W, nonregTotal);
      if (n > 0) for (const a of nonregs) out.set(a.id, (n * bal(a)) / nonregTotal);
      let rest = W - n;
      const r = Math.min(rest, regTotalCap);
      if (r > 0)
        for (const [id, amt] of distributeRegistered(r)) out.set(id, (out.get(id) ?? 0) + amt);
      rest -= r;
      const t = Math.min(rest, tfsaTotal);
      if (t > 0)
        for (const a of tfsas) out.set(a.id, (out.get(a.id) ?? 0) + (t * bal(a)) / tfsaTotal);
      return out;
    }

    function distributeRegistered(r) {
      const poolBal = regs.reduce((s, a) => s + bal(a), 0);
      const given = new Map();
      const excessByOwner = [0, 0];
      for (const a of regs) {
        const share = (r * bal(a)) / poolBal;
        const cap = regCap(a);
        const take = Math.min(share, cap);
        given.set(a.id, take);
        excessByOwner[a.owner] += share - take;
      }
      let leftover = 0;
      for (const o of [0, 1]) {
        if (excessByOwner[o] <= EPS) continue;
        const own = regs
          .filter((a) => a.owner === o && a.type !== 'lif')
          .map((a) => ({ id: a.id, weight: bal(a), cap: regCap(a) }));
        const r1 = waterFill(excessByOwner[o], own, given);
        const other = regs
          .filter((a) => a.owner !== o)
          .map((a) => ({ id: a.id, weight: bal(a), cap: regCap(a) }));
        const r2 = waterFill(r1.left, other, given);
        leftover += r2.left;
      }
      if (leftover > EPS) {
        const all = regs.map((a) => ({ id: a.id, weight: bal(a), cap: regCap(a) }));
        waterFill(leftover, all, given);
      }
      return given;
    }

    // Tax for one spouse on a given (after-split) income [A02, A03, A12].
    function spouseTax(i, incI) {
      if (!alive[i]) return { total: 0, clawback: 0, taxableIncome: 0, newLoss: 0, lossUsed: 0 };
      const kept = lossTotal(spouses[i].nonCapitalLosses);
      if (working[i]) {
        if (kept > EPS)
          throw new Error('a working spouse with kept non-capital losses is not exercised');
        const g = fixed[i].gross;
        const pd = fixed[i].payDeduction;
        const base = incomeTax(g, ZERO_INCOME, age[i], ctx, 0, pd);
        const comb = incomeTax(g, incI, age[i], ctx, 0, pd);
        if (comb.netIncome < 0) throw new Error('negative net income while working not exercised');
        return {
          total: comb.total - base.total,
          clawback: comb.clawback - base.clawback,
          taxableIncome: comb.taxableIncome,
          newLoss: 0,
          lossUsed: 0,
        };
      }
      const t = incomeTotals(incI, ctx);
      let inc = incI;
      let newLoss = 0;
      let lossUsed = 0;
      if (t.net < 0) {
        // Net income below 0 because of a rental operating loss: set to 0, keep the excess.
        if (!(opIncome[i] < 0)) throw new Error('negative net income without an operating loss');
        newLoss = -t.net;
        inc = addIncome(incI, { otherOrdinary: newLoss });
      } else {
        lossUsed = Math.min(kept, t.net);
      }
      const r = personalTax(inc, age[i], ctx, { lossDeduction: lossUsed });
      return { ...r, newLoss, lossUsed };
    }

    function evaluate(W, sp0) {
      const draws = planDraws(W);
      const realized = [setupGains[0], setupGains[1]];
      const regDraws = [
        { elig: 0, other: 0 },
        { elig: 0, other: 0 },
      ];
      for (const a of accounts) {
        const amt = (draws.get(a.id) ?? 0) + (minDraw.get(a.id) ?? 0);
        if (amt <= 0) continue;
        if (a.type === 'nonreg') {
          const b = bal(a);
          realized[a.owner] += (draws.get(a.id) ?? 0) * (b > 0 ? 1 - cost(a) / b : 0);
        } else if (REGISTERED.has(a.type)) {
          if (
            (a.type === 'rrif' || a.type === 'lif') &&
            age[a.owner] >= ctx.plain('federal.credits.pension.min_age_rrif')
          )
            regDraws[a.owner].elig += amt;
          else regDraws[a.owner].other += amt;
        }
      }
      const inc = [0, 1].map((i) => {
        if (!alive[i]) return { ...ZERO_INCOME };
        const ng = netGains(realized[i], spouses[i].carriedLoss);
        return addIncome(cashYield[i], {
          cpp: fixed[i].cpp,
          oas: fixed[i].oas,
          pensionEligible: fixed[i].db + regDraws[i].elig,
          otherOrdinary: regDraws[i].other + opIncome[i],
          capitalGains: ng.taxable,
        });
      });
      const splitElig = [0, 1].map((i) => {
        let e = fixed[i].db;
        for (const a of accounts) {
          if (a.owner !== i || (a.type !== 'rrif' && a.type !== 'lif')) continue;
          if (age[i] >= ctx.plain('federal.split.min_age_rrif'))
            e += (draws.get(a.id) ?? 0) + (minDraw.get(a.id) ?? 0);
        }
        return e;
      });
      const canSplit = alive[0] && alive[1] && !working[0] && !working[1];
      const taxFor = (incs) => [0, 1].map((i) => spouseTax(i, incs[i]));
      const applySplit = (s) => {
        const out = [{ ...inc[0] }, { ...inc[1] }];
        if (!canSplit || s.share <= 0) return out;
        const amt = s.share * splitElig[s.from];
        out[s.from].pensionEligible -= amt;
        out[1 - s.from].pensionEligible += amt;
        return out;
      };
      const incSplit = applySplit(sp0);
      const taxes = taxFor(incSplit);
      let drawTotal = 0;
      for (const v of draws.values()) drawTotal += v;
      for (const v of minDraw.values()) drawTotal += v;
      const fixedTotal = sum([0, 1].map((i) => fixed[i].cpp + fixed[i].oas + fixed[i].db));
      const payTotal = fixed[0].pay + fixed[1].pay;
      const taxTotal = taxes[0].total + taxes[1].total;
      // after-tax cash [A07]
      const cash = fixedTotal + payTotal + drawTotal + cashYieldTotal + am.cashInNom - taxTotal;
      return {
        draws,
        realized,
        inc,
        incSplit,
        taxes,
        taxTotal,
        cash,
        canSplit,
        splitElig,
        applySplit,
        taxFor,
      };
    }

    function bestSplit(ev) {
      let best = {
        from: 0,
        share: 0,
        tax: sum(ev.taxFor(ev.applySplit({ from: 0, share: 0 })).map((t) => t.total)),
      };
      if (!ev.canSplit) return best;
      const steps = Math.round(ctx.plain('federal.split.max_share') / SPLIT_STEP);
      for (let k = 1; k <= steps; k++) {
        const share = k * SPLIT_STEP;
        for (const from of [0, 1]) {
          if (ev.splitElig[from] <= 0) continue;
          const tax = sum(ev.taxFor(ev.applySplit({ from, share })).map((t) => t.total));
          if (tax < best.tax - TIE_TOLERANCE) best = { from, share, tax };
        }
      }
      return best;
    }

    function solve(s) {
      const f = (W) => evaluate(W, s).cash - target;
      if (f(0) >= 0) return { W: 0, gap: 0 };
      const fa = f(available);
      if (fa < 0) return { W: available, gap: -fa };
      let lo = 0;
      let hi = available;
      let steps = 0;
      while (hi - lo > SOLVER_PRECISION && steps < SOLVER_MAX_STEPS) {
        const mid = (lo + hi) / 2;
        if (f(mid) >= 0) hi = mid;
        else lo = mid;
        steps++;
      }
      if (hi - lo > SOLVER_PRECISION) throw new Error(`bisection did not converge in ${year}`);
      return { W: hi, gap: 0 };
    }

    let current = split.share > 0 ? { ...split } : { from: 0, share: 0 };
    let sol;
    let ev;
    for (let pass = 1; pass <= MAX_SPLIT_PASSES; pass++) {
      sol = solve(current);
      ev = evaluate(sol.W, current);
      const best = bestSplit(ev);
      const same =
        (best.share === 0 && current.share === 0) ||
        (best.share === current.share && best.from === current.from);
      if (same) break;
      if (pass === MAX_SPLIT_PASSES) break;
      current = { from: best.from, share: best.share };
    }
    split = { ...current };

    // What savings can't pay: purchases first, then the need (EV6's order) [A09]. A purchase
    // with an unpaid part is left out and this working-out is thrown away (PU1), so
    // purchaseShortfallNom is always 0.
    const purchaseIds = Object.keys(am.perAsset).filter(
      (id) => am.perAsset[id].purchaseCashNom > 0,
    );
    const purchaseCashTotal = sum(purchaseIds.map((id) => am.perAsset[id].purchaseCashNom));
    const purchaseUnpaid = Math.min(sol.gap, purchaseCashTotal);
    const shortfall = sol.gap - purchaseUnpaid;

    // ---- apply the year's draws
    for (const a of accounts) {
      const m = minDraw.get(a.id) ?? 0;
      const w = ev.draws.get(a.id) ?? 0;
      if (m + w <= 0) continue;
      if (w > 0) sellProRata(a, w);
      rec.get(a.id).drawsNom += m + w;
      spouseRow[a.owner].withdrawals[a.id] = (spouseRow[a.owner].withdrawals[a.id] ?? 0) + m + w;
      spouseRow[a.owner].forcedDrawsNom += m;
      if (a.type === 'tfsa') spouses[a.owner].tfsaWithdrawnLastYear += w;
    }
    for (const i of [0, 1]) {
      if (!alive[i]) continue;
      const ng = netGains(ev.realized[i], spouses[i].carriedLoss);
      spouses[i].carriedLoss = ng.carried;
      const t = ev.taxes[i];
      if (t.newLoss > 0) spouses[i].nonCapitalLosses.push({ year, amountNom: t.newLoss });
      if (t.lossUsed > 0)
        spouses[i].nonCapitalLosses = consumeLosses(spouses[i].nonCapitalLosses, t.lossUsed);
      spouseRow[i].cppNom = fixed[i].cpp;
      spouseRow[i].oasNom = fixed[i].oas;
      spouseRow[i].dbNom = fixed[i].db;
      spouseRow[i].payNom = fixed[i].pay;
      spouseRow[i].realizedGainsNom = ev.realized[i];
      spouseRow[i].taxableIncomeNom = t.taxableIncome;
      spouseRow[i].taxNom = t.total;
      spouseRow[i].clawbackNom = t.clawback;
      spouseRow[i].splitShare = ev.canSplit && current.from === i ? current.share : 0;
      spouseRow[i].incomeSplit = ev.incSplit[i];
      spouseRow[i]._newLoss = t.newLoss;
      spouseRow[i]._lossUsed = t.lossUsed;
    }

    reinvestShelteredYields();

    // ---- step 6: surplus (item 5) [N27, A15]
    const surplus = sol.W === 0 ? Math.max(0, ev.cash - target) : 0;
    if (surplus > 0) {
      const saleSum = am.saleProceedsByOwner[0] + am.saleProceedsByOwner[1];
      const salePart = Math.min(surplus, Math.max(0, saleSum));
      const byOwner = [0, 0];
      if (salePart > 0)
        for (const i of [0, 1]) byOwner[i] += (salePart * am.saleProceedsByOwner[i]) / saleSum;
      const rest = surplus - salePart;
      if (rest > 0) {
        const forced = [0, 1].map((i) => spouseRow[i].forcedDrawsNom);
        const fsum = forced[0] + forced[1];
        let shares;
        if (fsum > 0) shares = forced.map((f) => f / fsum);
        else {
          const fx = [0, 1].map((i) =>
            alive[i] ? fixed[i].cpp + fixed[i].oas + fixed[i].db + fixed[i].pay + rentOf(i) : 0,
          );
          const s = fx[0] + fx[1];
          if (s > 0) shares = fx.map((x) => x / s);
          else {
            const n = alive.filter(Boolean).length;
            shares = alive.map((al) => (al ? 1 / n : 0));
          }
        }
        for (const i of [0, 1]) byOwner[i] += rest * shares[i];
      }
      for (const i of [0, 1]) if (byOwner[i] > 0) depositToSpouse(i, byOwner[i], mix);
    }

    // ---- step 7: price returns, assets.endOfYear, then contributions
    applyPriceReturns();
    assetsMod.endOfYear(assets, am);
    for (const { acct: a, amount: amt } of contribPlan) {
      if (a.type === 'rrsp' || a.type === 'lira') {
        depositProRata(a, amt, mix);
        rec.get(a.id).contributionsNom += amt;
      } else if (a.type === 'rrif' || a.type === 'lif' || a.type === 'nonreg') {
        const nr =
          a.type === 'nonreg'
            ? a
            : accounts.filter((b) => b.owner === a.owner && b.type === 'nonreg')[0];
        depositProRata(nr, amt, mix);
        rec.get(nr.id).contributionsNom += amt;
      } else if (a.type === 'tfsa') {
        const inRoom = Math.min(amt, Math.max(0, spouses[a.owner].tfsaRoom));
        depositProRata(a, inRoom, mix);
        rec.get(a.id).contributionsNom += inRoom;
        spouses[a.owner].tfsaRoom -= inRoom;
        const excess = amt - inRoom;
        if (excess > 0) {
          const nr = accounts.filter((b) => b.owner === a.owner && b.type === 'nonreg')[0];
          depositProRata(nr, excess, mix);
          rec.get(nr.id).contributionsNom += excess;
        }
      }
    }
    assetsMod.checkAssets(year, assets, am);

    // ---- household identity (Assets (Stage A) verification)
    {
      let draws = 0;
      let deposits = 0;
      let contributions = 0;
      for (const r of rec.values()) {
        draws += r.drawsNom;
        deposits += r.depositsNom;
        contributions += r.contributionsNom;
      }
      const fixedTotal = sum([0, 1].map((i) => fixed[i].cpp + fixed[i].oas + fixed[i].db));
      const payTotal = fixed[0].pay + fixed[1].pay;
      const lhs =
        draws +
        fixedTotal +
        payTotal +
        cashYieldTotal +
        am.cashInNom -
        ev.taxTotal -
        deposits -
        contributions -
        (am.cashOutNom - purchaseUnpaid);
      if (Math.abs(lhs - (need - shortfall)) > INVARIANT_TOLERANCE)
        throw new Error(`household identity ${year}: ${lhs} vs ${need - shortfall}`);
      if (Math.abs(contributions - contributionsTotal) > INVARIANT_TOLERANCE)
        throw new Error(`contributions ${year}`);
      // after-tax cash meets the target, or a shortfall is recorded
      if (sol.gap === 0 && ev.cash < target - SOLVER_PRECISION)
        throw new Error(`cash short ${year}`);
    }

    const estate = year === secondDeathYear ? finalReturn() : undefined;
    const row = finishRow({
      spendNeed: need,
      afterTaxCash: ev.cash,
      surplus,
      shortfall,
      estate,
    });
    return { row, purchaseIds, purchaseUnpaid };

    // ------------------------------------------------------------ shared steps
    function rentOf(i) {
      let r = 0;
      for (const a of assets) r += (am.perAsset[a.id].rentNom ?? 0) * a.ownerShares[i];
      return r;
    }

    function depositToSpouse(i, amount, mixNow) {
      const tfsa = accounts.filter((a) => a.owner === i && a.type === 'tfsa')[0];
      let left = amount;
      if (tfsa) {
        const inRoom = Math.min(left, Math.max(0, spouses[i].tfsaRoom));
        if (inRoom > 0) {
          depositProRata(tfsa, inRoom, mixNow);
          rec.get(tfsa.id).depositsNom += inRoom;
          spouses[i].tfsaRoom -= inRoom;
          left -= inRoom;
        }
      }
      if (left > 0) {
        const nr = accounts.filter((a) => a.owner === i && a.type === 'nonreg')[0];
        depositProRata(nr, left, mixNow);
        rec.get(nr.id).depositsNom += left;
      }
    }

    function reinvestShelteredYields() {
      for (const a of accounts) {
        const y = shelteredYield.get(a.id);
        if (!y) continue;
        for (const c of CLASSES) {
          a.holdings[c].v += y.byClass[c];
          a.holdings[c].c += y.byClass[c];
        }
        rec.get(a.id).reinvestedYieldNom += y.gross;
        rec.get(a.id).withholdingNom += y.withholding;
      }
    }

    function applyPriceReturns() {
      for (const a of accounts) {
        let pr = 0;
        for (const c of CLASSES) {
          const g = a.holdings[c].v * R[c].price;
          a.holdings[c].v += g;
          pr += g;
        }
        rec.get(a.id).priceReturnNom += pr;
        if (a.type === 'lif') {
          const r = rec.get(a.id);
          a.lifPrevEarnings = r.reinvestedYieldNom - r.withholdingNom + pr; // [N19]
        }
      }
    }

    // Final return and estate (Death and estate; Assets at death) [A16, A18, A19].
    function finalReturn() {
      const d = lastDead;
      let deemedReg = 0;
      let nonregGain = 0;
      for (const a of accounts) {
        if (REGISTERED.has(a.type)) deemedReg += bal(a);
        if (a.type === 'nonreg') nonregGain += bal(a) - cost(a);
      }
      const at = assetsMod.atSecondDeath(assets);
      const deemedGains = Math.max(0, nonregGain + at.deemedGainsNom - spouses[d].carriedLoss);
      const full = addIncome(spouseRow[d].incomeSplit, {
        otherOrdinary: deemedReg,
        capitalGains: deemedGains,
      });
      if (working[d]) throw new Error('a deceased spouse still working is not exercised');
      const t = incomeTotals(full, ctx);
      const kept = lossTotal(lossesAtStart[d]);
      const lossUsed = t.net > 0 ? Math.min(kept, t.net) : 0;
      if (t.net < 0) throw new Error('negative final return not exercised');
      const fullTax = personalTax(full, age[d], ctx, { lossDeduction: lossUsed }).total;
      const finalTax = fullTax - spouseRow[d].taxNom;
      const nonregEnd = accounts.filter((a) => a.type === 'nonreg').reduce((s, a) => s + bal(a), 0);
      const base = Math.max(0, nonregEnd + at.propertyNom - at.realPropertyMortgagesNom); // A12
      const thr = ctx.num('ontario.probate.threshold');
      const probate = base <= thr ? 0 : ctx.plain('ontario.probate.rate') * (base - thr);
      const all = accounts.reduce((s, a) => s + bal(a), 0);
      return {
        deemedRegisteredNom: deemedReg,
        deemedGainsNom: deemedGains,
        finalReturnTaxNom: finalTax,
        propertyNom: at.propertyNom,
        mortgagesNom: at.mortgagesNom,
        purchaseDebtNom: 0, // always 0 (PU, "Unchanged")
        probateNom: probate,
        afterTaxLegacyNom: all + at.propertyNom - at.mortgagesNom - finalTax - probate,
        _probateBase: base,
        _assetDeemedGains: at.deemedGainsNom,
      };
    }

    function finishRow({ spendNeed, afterTaxCash, surplus, shortfall, estate }) {
      const acc = {};
      for (const a of accounts) {
        const r = rec.get(a.id);
        r.endNom = bal(a);
        const lhs =
          r.startNom +
          r.contributionsNom +
          r.depositsNom +
          r.reinvestedYieldNom -
          r.withholdingNom +
          r.priceReturnNom -
          r.drawsNom;
        if (Math.abs(lhs - r.endNom) > INVARIANT_TOLERANCE)
          throw new Error(`account identity ${year} ${a.id}`);
        for (const c of CLASSES) {
          if (a.holdings[c].v < -1e-6 || a.holdings[c].c < -1e-6)
            throw new Error(`negative ${year} ${a.id} ${c}`);
        }
        acc[a.id] = r;
      }
      if (spouses.some((s) => s.tfsaRoom < -1e-6)) throw new Error(`TFSA room below 0 in ${year}`);
      return {
        year,
        spouse: spouseRow,
        accounts: acc,
        balancesEndNom: Object.fromEntries(accounts.map((a) => [a.id, bal(a)])),
        cashYieldNom: cashYieldTotal,
        spendNeedNom: spendNeed,
        afterTaxCashNom: afterTaxCash,
        surplusNom: surplus,
        shortfallNom: shortfall,
        estate: estate ?? {
          deemedRegisteredNom: 0,
          deemedGainsNom: 0,
          finalReturnTaxNom: 0,
          propertyNom: 0,
          mortgagesNom: 0,
          purchaseDebtNom: 0,
          probateNom: 0,
          afterTaxLegacyNom: 0,
        },
        ownedAssets: assetsMod.yearRecord(assets, am),
        assetCashInNom: am.cashInNom,
        assetCashOutNom: am.cashOutNom,
        purchaseShortfallNom: 0, // always 0 (PU, "Unchanged")
        _diag: {
          W: sol.W,
          target,
          contributions: contributionsTotal,
          available,
          losses: spouses.map((s) => lossTotal(s.nonCapitalLosses)),
          carried: spouses.map((s) => s.carriedLoss),
          split: { ...current },
          events: am.events.map((e) => `${e.kind}:${e.assetId}`),
        },
        _types: Object.fromEntries(accounts.map((a) => [a.id, `${a.type}@${a.owner}`])),
      };
    }
  }
}
