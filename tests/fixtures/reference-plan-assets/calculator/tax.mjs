// Personal tax for one return (federal + Ontario + OAS recovery tax), from the design's
// Tax scope (O11) section, plus the Stage A additions: the line 25200 non-capital loss
// deduction (Assets in the year, item 3) and a working spouse's payroll deductions and credits
// (decision A8, `incomeTax`). `ctx` comes from config.mjs makeCtx. Notes: ../NOTES.md [Axx].

export const ZERO_INCOME = Object.freeze({
  pensionEligible: 0,
  oas: 0,
  cpp: 0,
  otherOrdinary: 0,
  eligibleDividends: 0,
  foreignDividends: 0,
  capitalGains: 0,
});

export function addIncome(a, b) {
  const out = {};
  for (const k of Object.keys(ZERO_INCOME)) out[k] = (a[k] ?? 0) + (b[k] ?? 0);
  return out;
}

// Total income (T1 line 15000): eligible dividends grossed up, gains at the inclusion rate.
export function totalIncome(inc, ctx) {
  const grossDiv = inc.eligibleDividends * (1 + ctx.plain('federal.dividend.eligible.gross_up'));
  const total =
    inc.pensionEligible +
    inc.oas +
    inc.cpp +
    inc.otherOrdinary +
    grossDiv +
    inc.foreignDividends +
    inc.capitalGains * ctx.plain('federal.capital_gains.inclusion_rate');
  return { total, grossDiv };
}

// opts: { netDeduction: line 22215 (enhanced CPP + CPP2), lossDeduction: line 25200 }
// clawback base = total − netDeduction (line 23400); net = that − clawback (line 23600);
// taxable = net − lossDeduction (line 26000).
export function incomeTotals(inc, ctx, opts = {}) {
  const { total, grossDiv } = totalIncome(inc, ctx);
  const netDeduction = opts.netDeduction ?? 0;
  const base = total - netDeduction;
  const clawback = Math.min(
    inc.oas,
    ctx.plain('federal.oas.recovery.rate') *
      Math.max(0, base - ctx.num('federal.oas.recovery.threshold')),
  );
  const net = base - clawback;
  const taxable = net - (opts.lossDeduction ?? 0);
  return { total, grossDiv, clawback, net, taxable };
}

function bracketTax(rows, x) {
  let tax = 0;
  for (let i = 0; i < rows.length; i++) {
    const lo = rows[i].from;
    const hi = i + 1 < rows.length ? rows[i + 1].from : Infinity;
    if (x > lo) tax += rows[i].rate * (Math.min(x, hi) - lo);
  }
  return tax;
}

function ageAmount(age, net, amountKey, thresholdKey, rateKey, ctx) {
  if (age < ctx.plain('federal.credits.age.min_age')) return 0;
  return Math.max(
    0,
    ctx.num(amountKey) - ctx.plain(rateKey) * Math.max(0, net - ctx.num(thresholdKey)),
  );
}

export function federalTax(inc, age, ctx, opts = {}) {
  const t = incomeTotals(inc, ctx, opts);
  const rows = ctx.brackets('federal.tax.brackets');
  const taxable = t.taxable;
  const basic = ctx.num('federal.credits.basic');
  const basicMin = ctx.num('federal.credits.basic_min');
  const b4 = rows[3].from;
  const b5 = rows[4].from;
  let bpa;
  // The design says "up to taxable income equal to ..." [A21]
  if (taxable <= b4) bpa = basic;
  else if (taxable >= b5) bpa = basicMin;
  else bpa = basic - ((basic - basicMin) * (taxable - b4)) / (b5 - b4);
  const ageAmt = ageAmount(
    age,
    t.net,
    'federal.credits.age.amount',
    'federal.credits.age.reduction_threshold',
    'federal.credits.age.reduction_rate',
    ctx,
  );
  const pension = Math.min(ctx.num('federal.credits.pension.amount'), inc.pensionEligible);
  // A working spouse's base CPP and EI (lines 30800, 31200) and the Canada employment amount
  // (line 31260, federal only; amended 2026-12-11) [A40].
  const credits =
    (bpa + ageAmt + pension + (opts.payrollCredits ?? 0) + (opts.employmentAmount ?? 0)) *
    rows[0].rate;
  const divCredit = ctx.plain('federal.dividend.eligible.credit_rate') * t.grossDiv;
  const tax = Math.max(0, bracketTax(rows, taxable) - credits - divCredit);
  return { tax, clawback: t.clawback, totals: t };
}

export function ontarioTax(inc, age, ctx, opts = {}) {
  const t = incomeTotals(inc, ctx, opts);
  const taxable = t.taxable;
  const rows = ctx.brackets('ontario.tax.brackets');
  const bt = bracketTax(rows, taxable);
  const ageAmt = ageAmount(
    age,
    t.net,
    'ontario.credits.age.amount',
    'ontario.credits.age.reduction_threshold',
    'ontario.credits.age.reduction_rate',
    ctx,
  );
  const pension = Math.min(ctx.num('ontario.credits.pension.amount'), inc.pensionEligible);
  const credits =
    (ctx.num('ontario.credits.basic') + ageAmt + pension + (opts.payrollCredits ?? 0)) *
    rows[0].rate;
  const basicTax = Math.max(0, bt - credits);
  const thr = ctx.list('ontario.surtax.thresholds');
  const rates = ctx.list('ontario.surtax.rates');
  let surtax = 0;
  for (let i = 0; i < thr.length; i++) surtax += rates[i] * Math.max(0, basicTax - thr[i]);
  const afterDiv = Math.max(
    0,
    basicTax + surtax - ctx.plain('ontario.dividend.eligible.credit_rate') * t.grossDiv,
  );
  const reduction = Math.max(0, 2 * ctx.num('ontario.tax_reduction.basic') - afterDiv);
  const afterReduction = Math.max(0, afterDiv - reduction);
  const hp = healthPremium(taxable, ctx);
  return afterReduction + hp;
}

function healthPremium(income, ctx) {
  const rows = ctx.phaseIn('ontario.health_premium.schedule');
  let amount = 0;
  for (let i = 0; i < rows.length; i++) {
    if (income < rows[i].from) break;
    const prevCap = i === 0 ? 0 : rows[i - 1].cap;
    amount = Math.min(rows[i].cap, prevCap + rows[i].rate * (income - rows[i].from));
  }
  return amount;
}

export function personalTax(inc, age, ctx, opts = {}) {
  const f = federalTax(inc, age, ctx, opts);
  const provincial = ontarioTax(inc, age, ctx, opts);
  return {
    federal: f.tax,
    provincial,
    clawback: f.clawback,
    total: f.tax + provincial + f.clawback,
    taxableIncome: f.totals.taxable,
    netIncome: f.totals.net,
  };
}

// ---------------------------------------------------------------- payroll (A8, AR-H5) [A20]
// CPP: rate × (min(pay, YMPE) − basic exemption); its base part (base_rate) is a
// non-refundable credit (line 30800), the rest (first additional) a deduction (line 22215).
// CPP2: cpp2.rate × (min(pay, ceiling) − YMPE), a deduction (line 22215).
// EI: ei.rate × min(pay, maximum insurable earnings), a non-refundable credit (line 31200).
export function payrollDeductions(gross, ctx) {
  const ympe = ctx.num('federal.payroll.cpp.ympe');
  const pensionable = Math.max(
    0,
    Math.min(gross, ympe) - ctx.num('federal.payroll.cpp.basic_exemption'),
  );
  const cpp = ctx.plain('federal.payroll.cpp.rate') * pensionable;
  const cppBase = ctx.plain('federal.payroll.cpp.base_rate') * pensionable;
  const cpp2 =
    ctx.plain('federal.payroll.cpp2.rate') *
    Math.max(0, Math.min(gross, ctx.num('federal.payroll.cpp2.ceiling')) - ympe);
  const ei =
    ctx.plain('federal.payroll.ei.rate') *
    Math.min(gross, ctx.num('federal.payroll.ei.max_insurable'));
  return {
    cpp,
    cpp2,
    ei,
    total: cpp + cpp2 + ei,
    netDeduction: cpp - cppBase + cpp2,
    credits: cppBase + ei,
  };
}

// incomeTax(gross pay + other income) for a working spouse: the pay is employment income
// (otherOrdinary), with the payroll deductions and credits of that pay.
// Amended 2026-12-11 (goldfish review E12) [A40, A41]: `payDeduction` is the spouse's own
// contributions from pay to an unconverted RRSP (line 20800) or DC pension (line 20700), a
// deduction before net income like line 22215 (so it lowers the clawback base too), limited to
// what is left of total income after line 22215 so net income never goes below 0. The pay also
// earns the federal Canada employment amount: min(gross pay, federal.credits.employment.amount).
export function incomeTax(gross, other, age, ctx, lossDeduction = 0, payDeduction = 0) {
  const p = payrollDeductions(gross, ctx);
  const inc = addIncome(other, { otherOrdinary: gross });
  const room = Math.max(0, totalIncome(inc, ctx).total - p.netDeduction);
  return personalTax(inc, age, ctx, {
    netDeduction: p.netDeduction + Math.min(Math.max(0, payDeduction), room),
    payrollCredits: p.credits,
    employmentAmount: Math.min(Math.max(0, gross), ctx.num('federal.credits.employment.amount')),
    lossDeduction,
  });
}

// Pay after income tax, CPP, CPP2 and EI.
export function payAfterTax(gross, age, ctx, payDeduction = 0) {
  const p = payrollDeductions(gross, ctx);
  return gross - incomeTax(gross, ZERO_INCOME, age, ctx, 0, payDeduction).total - p.total;
}
