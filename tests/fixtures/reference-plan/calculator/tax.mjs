// Personal tax for one return (federal + Ontario + OAS recovery tax), from the design's
// Tax scope (O11) section, and the working spouse's income tax with payroll deductions
// (Stage A, decision A8). `ctx` comes from config.mjs makeCtx.

export const ZERO_INCOME = Object.freeze({
  pensionEligible: 0,
  oas: 0,
  cpp: 0,
  otherOrdinary: 0,
  eligibleDividends: 0,
  foreignDividends: 0,
  capitalGains: 0,
  // Stage G (2026-12-14) [N67]: GIS, reported on line 14600 and deducted on line 25000: in total
  // and net income (so in the clawback base and the age amount's reduction), not in taxable income.
  gis: 0,
});

const NO_PAYROLL = Object.freeze({ deduction: 0, payrollCredit: 0, employmentAmount: 0 });

export function addIncome(a, b) {
  const out = {};
  for (const k of Object.keys(ZERO_INCOME)) out[k] = (a[k] ?? 0) + (b[k] ?? 0);
  return out;
}

// `deduction` is a deduction taken in arriving at net income (line 22215: a working spouse's
// enhanced CPP and CPP2 contributions [N50]); 0 otherwise. The clawback is measured on net
// income before itself.
export function incomeTotals(inc, ctx, deduction = 0) {
  const grossDiv = inc.eligibleDividends * (1 + ctx.plain('federal.dividend.eligible.gross_up'));
  const total =
    inc.pensionEligible +
    inc.oas +
    inc.cpp +
    inc.otherOrdinary +
    grossDiv +
    inc.foreignDividends +
    inc.capitalGains * ctx.plain('federal.capital_gains.inclusion_rate') +
    (inc.gis ?? 0);
  const netBefore = total - deduction;
  const clawback = Math.min(
    inc.oas,
    ctx.plain('federal.oas.recovery.rate') *
      Math.max(0, netBefore - ctx.num('federal.oas.recovery.threshold')),
  );
  const net = netBefore - clawback;
  // Line 25000 (Stage G): GIS is deducted from net income to reach taxable income [N67].
  return { total, grossDiv, clawback, net, taxable: net - (inc.gis ?? 0) };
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

export function federalTax(inc, age, ctx, payroll = NO_PAYROLL) {
  const t = incomeTotals(inc, ctx, payroll.deduction);
  const rows = ctx.brackets('federal.tax.brackets');
  const taxable = t.taxable;
  const basic = ctx.num('federal.credits.basic');
  const basicMin = ctx.num('federal.credits.basic_min');
  const b4 = rows[3].from;
  const b5 = rows[4].from;
  let bpa;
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
  // (line 31260, federal only; amended 2026-12-11) [N65].
  const credits =
    (bpa + ageAmt + pension + payroll.payrollCredit + (payroll.employmentAmount ?? 0)) *
    rows[0].rate;
  const divCredit = ctx.plain('federal.dividend.eligible.credit_rate') * t.grossDiv;
  const tax = Math.max(0, bracketTax(rows, taxable) - credits - divCredit);
  return { tax, clawback: t.clawback, totals: t };
}

export function ontarioTax(inc, age, ctx, payroll = NO_PAYROLL) {
  const t = incomeTotals(inc, ctx, payroll.deduction);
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
  // The basic, age and pension amounts (Tax scope, step 2), plus a working spouse's base CPP
  // contributions and EI premiums at the lowest Ontario rate (CRA T4127, factor K2P) [N50].
  const credits =
    (ctx.num('ontario.credits.basic') + ageAmt + pension + payroll.payrollCredit) * rows[0].rate;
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

export function personalTax(inc, age, ctx, payroll = NO_PAYROLL) {
  const f = federalTax(inc, age, ctx, payroll);
  const provincial = ontarioTax(inc, age, ctx, payroll);
  return {
    federal: f.tax,
    provincial,
    clawback: f.clawback,
    total: f.tax + provincial + f.clawback,
    taxableIncome: f.totals.taxable,
    totalIncome: f.totals.total, // line 15000 (Stage G: the base of the income for GIS)
  };
}

// ---------------------------------------------------------------- payroll (Stage A)

// Employee payroll contributions on a year's gross pay [N50]. Base CPP (the base rate on
// pensionable earnings between the basic exemption and the YMPE) and EI premiums are federal
// and Ontario non-refundable credits, each at its lowest rate (federal lines 30800, 31200;
// Ontario factor K2P in CRA's T4127); the first additional CPP (the rest of the CPP rate) and CPP2 (on earnings between the YMPE and the CPP2 ceiling) are deducted in arriving at
// net income (line 22215). Design, Known gaps B5-3.
export function payrollContributions(gross, ctx) {
  const ympe = ctx.num('federal.payroll.cpp.ympe');
  const pensionable = Math.max(
    0,
    Math.min(gross, ympe) - ctx.num('federal.payroll.cpp.basic_exemption'),
  );
  const cppAll = ctx.plain('federal.payroll.cpp.rate') * pensionable;
  const cppBase = ctx.plain('federal.payroll.cpp.base_rate') * pensionable;
  const cpp2 =
    ctx.plain('federal.payroll.cpp2.rate') *
    Math.max(0, Math.min(gross, ctx.num('federal.payroll.cpp2.ceiling')) - ympe);
  const ei =
    ctx.plain('federal.payroll.ei.rate') *
    Math.min(Math.max(0, gross), ctx.num('federal.payroll.ei.max_insurable'));
  return {
    total: cppAll + cpp2 + ei,
    deduction: cppAll - cppBase + cpp2,
    payrollCredit: cppBase + ei,
  };
}

// The design's `incomeTax` (tax/payroll.ts): the return's tax on `inc` plus gross pay, which is
// employment income (counted with otherOrdinary: no pension credit), with the payroll
// deductions and credits [N50].
//
// Amended 2026-12-11 (goldfish review E12) [N65, N66]: `payDeduction` is the spouse's own
// contributions from pay to an unconverted RRSP (line 20800) or DC pension (line 20700), deducted
// with line 22215 before net income (so before the clawback base); it is limited to what is left
// of total income after line 22215, so net income never goes below 0. The pay also earns the
// federal Canada employment amount: min(gross pay, federal.credits.employment.amount).
export function incomeTax(inc, grossPay, age, ctx, payDeduction = 0) {
  const full = addIncome(inc, { otherOrdinary: grossPay });
  const payroll = payrollContributions(grossPay, ctx);
  const room = Math.max(0, incomeTotals(full, ctx).total - payroll.deduction);
  return personalTax(full, age, ctx, {
    deduction: payroll.deduction + Math.min(Math.max(0, payDeduction), room),
    payrollCredit: payroll.payrollCredit,
    employmentAmount: Math.min(Math.max(0, grossPay), ctx.num('federal.credits.employment.amount')),
  });
}
