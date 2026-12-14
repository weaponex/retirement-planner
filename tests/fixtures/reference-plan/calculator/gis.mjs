// GIS and Ontario GAINS (Stage G), written 2026-12-14 from the design only: "GIS and GAINS
// (Stage G)", decisions GS1 to GS5, the YearRow contract and config/2026 (federal.gis.*,
// ontario.gains.*, federal.oas.base_at_65). No engine code was read. Readings: ../NOTES.md
// [N67] to [N69].
//
// `ctx` comes from config.mjs makeCtx: it has already turned the CAD_per_month values (the GIS
// maximums, GAINS, OAS) into yearly amounts, and indexes only the values marked indexed (the
// maximums and the top-up cut-offs).

const MONTHS = 12;

// Income for GIS (OAS Act s. 2), for one spouse, from one year's return [N67]:
//   totalIncome: line 15000 of the return (after the pension split; GIS included, OAS gross),
//   payDeduction: the E12 contribution deduction actually taken (capped as in incomeTax),
//   payrollTotal: all employee CPP, CPP2 and EI contributions on the pay,
//   oas, gis: the OAS and GIS in totalIncome, grossPay: the year's gross pay.
// GAINS is not in total income, so there is nothing to take off for it.
export function incomeForGis({ totalIncome, payDeduction, payrollTotal, oas, gis, grossPay }, ctx) {
  const first = ctx.num('federal.gis.employment_exemption.first');
  const payLeft = Math.max(0, grossPay - payrollTotal);
  const exemption =
    Math.min(payLeft, first) +
    Math.min(
      ctx.num('federal.gis.employment_exemption.next_cap'),
      ctx.plain('federal.gis.employment_exemption.next_rate') * Math.max(0, payLeft - first),
    );
  return Math.max(0, totalIncome - payDeduction - oas - gis - payrollTotal - exemption);
}

// The case for a spouse whose OAS is paid this year (GS1): 'single' (no living spouse),
// 'both_oas' (the spouse's OAS is paid in some month), 'spouse_no_oas' (it is not).
export function gisCase(otherAlive, otherOasPaid) {
  if (!otherAlive) return 'single';
  return otherOasPaid ? 'both_oas' : 'spouse_no_oas';
}

// GIS and GAINS for one spouse for one year: `months` is the number of months their OAS is paid,
// `own` their income for GIS (last year's), `combined` own + the living spouse's (own when single).
export function gisAndGains(kase, months, own, combined, ctx) {
  if (months <= 0) return { gis: 0, gains: 0 };
  const single = kase === 'single';
  const n = single ? 1 : 2;
  const comb = single ? own : combined;
  const M = ctx.num(`federal.gis.max.${kase}`) / MONTHS; // monthly, top-up included
  const K = ctx.num(`federal.gis.topup_cutoff.${kase}`); // yearly
  const X = ctx.num(`federal.gis.topup.exemption.${single ? 'single' : 'couple'}`);
  const r = ctx.plain('federal.gis.reduction_rate');
  const t = ctx.plain('federal.gis.topup.reduction_rate');
  const halfOasMonthly = ctx.num('federal.oas.base_at_65') / MONTHS / 2;
  // Monthly base income D (s. 12(6)); the Act's rounding of D is not applied.
  const D = single
    ? comb / 12
    : kase === 'both_oas'
      ? comb / 24
      : Math.max(0, comb / 24 - halfOasMonthly);
  const A = (t * (K - X)) / (MONTHS * n); // the top-up at its highest (s. 12.1)
  const topUp = Math.max(0, A - (t * Math.max(0, comb - X)) / (MONTHS * n));
  const base = Math.max(0, M - A - r * D); // s. 12(2)
  const gis = (base + topUp) * months;
  if (gis <= 0) return { gis: 0, gains: 0 };
  // GAINS: yearly max(0, 12G − 12G × I / L), paid for the same months.
  const G = ctx.num('ontario.gains.max'); // yearly (12 × the monthly maximum)
  const L = ctx.num(`ontario.gains.cutoff.${single ? 'single' : 'couple'}`);
  const I = single ? 12 * D : 24 * D;
  const gains = (Math.max(0, G - (G * I) / L) * months) / MONTHS;
  return { gis, gains };
}
