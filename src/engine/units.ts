// Dollars in and out of the engine (design: Units and conventions). Inputs are
// in today's dollars, valued at January 1 of the plan's start year; the engine
// works in future (nominal) dollars only. `normalizeInputs` converts inputs once,
// as the engine receives them; `toDisplay` converts results back for the screens.
import type { Config } from './config/load';
import { planValue } from './config/read';
import { cppAt65FromStart, residenceYears } from './benefits/residence';
import { helocMonthlyRate, loanMonthlyRate, monthlyRate } from './assets/mortgage';
import { MONTHS_PER_YEAR } from './constants';
import type {
  AssetEvent,
  CashEvent,
  EventRepeat,
  EventWhen,
  FutureEventInput,
  Owner,
  AssetOwner,
  MortgageRenewal,
  NewMortgage,
  NormalizedInputs,
  NormalizedMortgage,
  NormalizedOwnedAsset,
  NormalizedPropertyLoan,
  NormalizedRenewal,
  NormalizedSpouse,
  OwnedAssetInput,
  PlanInputs,
  PropertyLoanInput,
  SurvivorIncomeInput,
  YearRow,
} from './types';

declare const brand: unique symbol;
/** An amount in today's dollars (the plan start's dollars). Never used inside the calculation. */
export type TodayDollars = number & { readonly [brand]: 'today' };
/** An amount in future (nominal) dollars. */
export type FutureDollars = number & { readonly [brand]: 'future' };

export type Deflator = (yearIndex: number) => number;

/** The inflation factor (1 + inflation)^t for a year index t, counting from the plan start. */
export function makeDeflator(cfg: Config): Deflator {
  const inflation = planValue(cfg, 'market.inflation');
  return (yearIndex) => (1 + inflation) ** yearIndex;
}

/**
 * A one-person plan's second slot (Stage S): never alive (its death year is the
 * year before the plan start) and owning nothing, so every rule that handles a
 * spouse who has died handles it, with no first death.
 */
function padSpouses(
  planStartYear: number,
  spouses: NormalizedSpouse[],
): NormalizedInputs['spouses'] {
  if (spouses.length === 2) return spouses as NormalizedInputs['spouses'];
  const one = spouses[0]!;
  const absent: NormalizedSpouse = {
    birthYear: one.birthYear,
    birthMonth: one.birthMonth,
    sexAtBirth: one.sexAtBirth,
    retirementYear: one.retirementYear,
    lifeExpectancyTarget: planStartYear - 1 - one.birthYear,
    cppAt65Nom: 0,
    cppStartAge: one.cppStartAge,
    oasStartAge: one.oasStartAge,
    yearsInCanadaAt65: 0,
    grossPayNom: 0,
    present: false,
  };
  return [one, absent];
}

/** Survivor pensions already being paid, in plan-start dollars (S3). */
function survivorIncomeAtStart(
  si: SurvivorIncomeInput,
  ageAtStart: number,
): NonNullable<NormalizedSpouse['survivorIncome']> {
  return {
    cppAnnualNom: atPlanStart((si.cppMonthlyToday ?? 0) * MONTHS_PER_YEAR),
    ...(si.dbAnnualToday !== undefined &&
      si.dbAnnualToday > 0 && {
        db: {
          annualNom: atPlanStart(si.dbAnnualToday),
          indexing: si.dbIndexing ?? 'full',
          ...(si.dbIndexRate !== undefined && { indexRate: si.dbIndexRate }),
          fromAge: ageAtStart,
        },
      }),
  };
}

/** Today's dollars at the plan start are future dollars at year index 0. */
function atPlanStart(today: number): number {
  return today as TodayDollars as number;
}

/**
 * Converts every `…Today` field of the plan to `…Nom` at the plan start, once.
 * DB amounts with `fixed` or `none` indexing are already nominal (the statement
 * amounts at the start age) and are copied as they are. Run after
 * `applyRuleOverrides` and `rebaseConfig`; `cfg` is accepted so the conversion
 * stays in one place if the valuation date ever moves.
 */
export function normalizeInputs(inputs: PlanInputs, cfg: Config): NormalizedInputs {
  const s = inputs.spending;
  return {
    planStartYear: inputs.planStartYear,
    spouses: padSpouses(
      inputs.planStartYear,
      inputs.spouses.map((sp) => {
        const cppAt65 =
          sp.cppAtStartToday !== undefined
            ? cppAt65FromStart(sp.cppAtStartToday, sp.cppStartAge, cfg)
            : (sp.cppAt65Today ?? 0);
        return {
          birthYear: sp.birthYear,
          birthMonth: sp.birthMonth,
          sexAtBirth: sp.sexAtBirth,
          retirementYear: sp.retirementYear,
          lifeExpectancyTarget: sp.lifeExpectancyTarget,
          cppAt65Nom: atPlanStart(cppAt65),
          cppStartAge: sp.cppStartAge,
          oasStartAge: sp.oasStartAge,
          yearsInCanadaAt65:
            sp.yearsInCanadaAt65 ?? residenceYears(sp.birthYear, sp.arrivedInCanadaYear, cfg),
          grossPayNom: atPlanStart(sp.grossPayToday ?? 0),
          present: true,
          ...(sp.care && {
            care: { years: sp.care.years, monthlyNom: atPlanStart(sp.care.monthlyToday) },
          }),
          ...(sp.survivorIncome && {
            survivorIncome: survivorIncomeAtStart(
              sp.survivorIncome,
              inputs.planStartYear - sp.birthYear,
            ),
          }),
        };
      }),
    ),
    accounts: inputs.accounts.map((a) => ({
      id: a.id,
      owner: a.owner,
      type: a.type,
      balanceNom: atPlanStart(a.balanceToday),
      annualContributionNom: atPlanStart(a.annualContributionToday),
      employerContributionNom: atPlanStart(a.employerContributionToday ?? 0),
      ...(a.dcPension === true && { dcPension: true }),
      ...(a.positions && {
        positions: Object.fromEntries(
          Object.entries(a.positions).map(([cls, p]) => [
            cls,
            { valueNom: atPlanStart(p.valueToday), costNom: atPlanStart(p.originalCostToday) },
          ]),
        ),
      }),
      ...(a.originalCostToday !== undefined && {
        originalCostNom: atPlanStart(a.originalCostToday),
      }),
      ...(a.tfsaRoomToday !== undefined && { tfsaRoomNom: atPlanStart(a.tfsaRoomToday) }),
      ...(a.conversionAge !== undefined && { conversionAge: a.conversionAge }),
      ...(a.lifUnlock50 !== undefined && { lifUnlock50: a.lifUnlock50 }),
      ...(a.mixId !== undefined && { mixId: a.mixId }),
      ...(a.mix !== undefined && { mix: a.mix }),
    })),
    dbPensions: inputs.dbPensions.map((db) => {
      const convert = db.indexing === 'full' ? atPlanStart : (n: number) => n;
      return {
        owner: db.owner,
        lifetimeAnnualNom: convert(db.lifetimeAnnualToday),
        startAge: db.startAge,
        ...(db.bridgeAnnualToday !== undefined && {
          bridgeAnnualNom: convert(db.bridgeAnnualToday),
        }),
        ...(db.bridgeEndAge !== undefined && { bridgeEndAge: db.bridgeEndAge }),
        indexing: db.indexing,
        ...(db.indexRate !== undefined && { indexRate: db.indexRate }),
        survivorPct: db.survivorPct,
      };
    }),
    spending: {
      mode: s.mode,
      monthlyTotalNom: atPlanStart(s.monthlyTotalToday),
      groupsMonthlyNom: Object.values(s.groupsMonthlyToday ?? {}).map(atPlanStart),
      categories: Object.fromEntries(
        Object.entries(s.categories).map(([id, c]) => [
          id,
          {
            monthlyNom: atPlanStart(c.monthlyToday),
            ...(c.laterOverrideToday && {
              laterOverrideNom: c.laterOverrideToday.map((v) =>
                v === null ? null : atPlanStart(v),
              ) as [number | null, number | null],
            }),
          },
        ]),
      ),
      phases: s.phases,
      workingMonthlyNom: atPlanStart(s.workingMonthlyToday ?? 0),
    },
    estate: {
      survivorPct: inputs.estate.survivorPct,
      legacyGoalNom: atPlanStart(inputs.estate.legacyGoalToday),
    },
    investing: inputs.investing,
    withdrawal: inputs.withdrawal,
    ...normalizeAssets(inputs, cfg),
    cashEvents: normalizeEvents(inputs, cfg),
  };
}

// A joint asset is held 50/50 (design: OwnedAssetInput).
const SHARES: Record<AssetOwner, [number, number]> = {
  0: [1, 0],
  1: [0, 1],
  joint: [1 / 2, 1 / 2],
};

/** One nominal yearly growth rate from an asset's growth mode (design: Assets units). */
function growthRate(growth: OwnedAssetInput['growth'], inflation: number): number {
  const x = growth.rate ?? 0;
  if (growth.mode === 'inflation') return inflation;
  if (growth.mode === 'inflation_plus') return (1 + inflation) * (1 + x) - 1;
  return x;
}

/** A mortgage's renewals with their monthly rates, ascending by year (D6). */
function renewalsOf(list: MortgageRenewal[] | undefined): { renewals?: NormalizedRenewal[] } {
  if (!list || list.length === 0) return {};
  const renewals = [...list]
    .sort((a, b) => a.year - b.year)
    .map((r) => ({ year: r.year, rateMonthly: monthlyRate(r.rate) }));
  return { renewals };
}

/**
 * A HELOC or reverse mortgage in the engine's terms (Stage D): a HELOC charges
 * rate ÷ 12 and can be drawn from the plan start; a reverse mortgage compounds
 * twice a year and opens when the youngest living owner reaches `fromAge`
 * (D5, D19), which `assets.startOfYear` checks each year.
 */
function propertyLoan(b: PropertyLoanInput, owner: AssetOwner): NormalizedPropertyLoan {
  const heloc = b.kind === 'heloc';
  return {
    kind: b.kind,
    limitPct: b.limitPct,
    rateMonthly: heloc ? helocMonthlyRate(b.rate) : monthlyRate(b.rate),
    fromAge: heloc ? 0 : (b.fromAge ?? 0),
    balanceNom: b.balanceNom ?? 0,
    // Only a HELOC carries an investment segment (D20); its owner deducts (D22).
    investNom: heloc ? (b.investNom ?? 0) : 0,
    investShares: [...SHARES[b.investOwner ?? owner]] as [number, number],
  };
}

/** A new mortgage in the purchase year's dollars, at most the price. */
function newMortgage(
  m: NewMortgage | undefined,
  factor: number,
  priceNom: number,
): NormalizedMortgage | undefined {
  if (!m) return undefined;
  return {
    balanceNom: Math.min(priceNom, m.balanceToday * factor),
    rateMonthly: monthlyRate(m.rate),
    paymentMonthlyNom: m.paymentMonthlyToday * factor,
    ...renewalsOf(m.renewals),
  };
}

/** What a timing needs to become a year: a plan or a draft, whose fields may still be empty. */
export interface TimingContext {
  planStartYear?: number | null;
  spouses: readonly {
    birthYear: number | null;
    lifeExpectancyTarget: number | null;
    care?: { years: number | null } | null | undefined;
  }[];
}

/** Each spouse's death year, or undefined while a field is empty. */
function deathYearsOf(ctx: TimingContext): number[] | undefined {
  const years = ctx.spouses.map((sp) =>
    sp.birthYear === null || sp.lifeExpectancyTarget === null
      ? undefined
      : sp.birthYear + sp.lifeExpectancyTarget,
  );
  return years.every((y) => y !== undefined) ? (years as number[]) : undefined;
}

/**
 * The first plan year in which every living person is in care (C1, C3), or
 * undefined when the last death comes without care. A person is in care in the
 * `care.years` years ending with their death year.
 */
export function nobodyHomeYear(ctx: TimingContext): number | undefined {
  const deaths = deathYearsOf(ctx);
  if (!deaths || ctx.planStartYear === null || ctx.planStartYear === undefined) return undefined;
  const last = Math.max(...deaths);
  for (let y = ctx.planStartYear; y <= last; y++) {
    const alive = ctx.spouses.flatMap((sp, i) => (y <= deaths[i]! ? [i] : []));
    const allInCare = alive.every((i) => {
      const years = ctx.spouses[i]!.care?.years;
      return years !== undefined && years !== null && y > deaths[i]! - years;
    });
    if (alive.length > 0 && allInCare) return y;
  }
  return undefined;
}

/** A timing as stored, with every number allowed to be empty (a draft). */
export type TimingDraft =
  | { year: number | null }
  | { age: number | null; spouse: 0 | 1 }
  | { atFirstDeath: true }
  | { whenCareStarts: true };

/**
 * The calendar year a timing resolves to (Stage EV, EV4), or undefined while a
 * field is empty or when it never comes (care that never starts). An age is
 * the spouse's birth year plus the age, whether or not that spouse is alive
 * then (EV5); the first death is January 1 of the year after it.
 */
export function resolveWhen(
  when: TimingDraft | null | undefined,
  ctx: TimingContext,
): number | undefined {
  if (!when) return undefined;
  if ('year' in when) return when.year ?? undefined;
  if ('age' in when) {
    const birth = ctx.spouses[when.spouse]?.birthYear;
    return when.age === null || birth === null || birth === undefined
      ? undefined
      : birth + when.age;
  }
  if ('atFirstDeath' in when) {
    const deaths = deathYearsOf(ctx);
    return deaths ? Math.min(...deaths) + 1 : undefined;
  }
  return nobodyHomeYear(ctx);
}

/** When a property bought or inherited later arrives: the year form, the `When` form or an inheritance (one adapter, EV4). */
export function purchaseTiming(
  owned:
    { purchaseYear: number | null } | { purchaseWhen: TimingDraft } | { inherited: TimingDraft },
): TimingDraft {
  if ('inherited' in owned) return owned.inherited;
  return 'purchaseWhen' in owned ? owned.purchaseWhen : { year: owned.purchaseYear };
}

/** A downsize's timing, from `year` or `when` (EV4). */
export function downsizeTiming(d: {
  year?: number | null | undefined;
  when?: TimingDraft | null | undefined;
}): TimingDraft {
  return d.when ?? { year: d.year ?? null };
}

/**
 * The most each downsize can cost (PU4), by property id: the home's value on
 * January 1 of the move, as the engine grows it, with what earlier renovations
 * add, in today's dollars. A home that has not joined the plan by then has none.
 */
export function downsizeLimits(
  inputs: PlanInputs,
  cfg: Config,
): Record<string, { year: number; mostToday: number }> {
  const inflation = planValue(cfg, 'market.inflation');
  const factor = (year: number) => (1 + inflation) ** (year - inputs.planStartYear);
  const out: Record<string, { year: number; mostToday: number }> = {};
  for (const a of inputs.ownedAssets ?? []) {
    const year = a.downsize && resolveWhen(downsizeTiming(a.downsize), inputs);
    if (year === undefined) continue;
    const from =
      a.owned === 'now' ? inputs.planStartYear : resolveWhen(purchaseTiming(a.owned), inputs);
    if (from === undefined || from > year) continue;
    const startToday =
      a.owned === 'now'
        ? (a.valueToday ?? 0)
        : 'inherited' in a.owned
          ? a.owned.valueToday
          : a.owned.priceToday;
    const growth = 1 + growthRate(a.growth, inflation);
    let valueNom = startToday * factor(from) * growth ** (year - from);
    for (const e of inputs.futureEvents ?? []) {
      if (e.kind !== 'renovation' || e.assetId !== a.id) continue;
      const done = resolveWhen(e.when, inputs);
      if (done === undefined || done < from || done >= year) continue;
      valueNom += e.addsToValueToday * factor(done) * growth ** (year - done);
    }
    out[a.id] = { year, mostToday: valueNom / factor(year) };
  }
  return out;
}

/**
 * The owned assets in plan-start dollars and the year-ordered event list (A2):
 * a purchase, a sale year, "sell at the first death" (January 1 of the year
 * after it, if the plan goes on) and a downsize (a sale and a purchase in the
 * same year, keeping the id), and a home rented out (HC2). Sorted by year, then sales
 * before purchases.
 */
function normalizeAssets(
  inputs: PlanInputs,
  cfg: Config,
): Pick<NormalizedInputs, 'ownedAssets' | 'assetEvents'> {
  const inflation = planValue(cfg, 'market.inflation');
  const factor = (year: number) => (1 + inflation) ** (year - inputs.planStartYear);
  const deathYears = inputs.spouses.map((sp) => sp.birthYear + sp.lifeExpectancyTarget);
  const last = Math.max(...deathYears);
  const yearOf = (when: TimingDraft) => resolveWhen(when, inputs);
  const events: AssetEvent[] = [];
  const ownedAssets = (inputs.ownedAssets ?? []).map((a): NormalizedOwnedAsset => {
    const now = a.owned === 'now';
    const selling = a.sellingCostPct ? { costPct: a.sellingCostPct } : {};
    const buying = a.buyingCostPct ? { costPct: a.buyingCostPct } : {};
    const c = a.costs ?? {};
    const costsYear =
      (c.propertyTaxYearToday ?? 0) +
      (c.insuranceYearToday ?? 0) +
      (c.maintenanceYearToday ?? 0) +
      (c.utilitiesYearToday ?? 0);
    // An inherited property (EV3): like a purchase with no cash out; its value is its tax cost.
    if (a.owned !== 'now' && 'inherited' in a.owned) {
      const year = yearOf(a.owned.inherited);
      if (year !== undefined && year >= inputs.planStartYear && year <= last) {
        events.push({
          year,
          assetId: a.id,
          kind: 'inherit',
          valueNom: a.owned.valueToday * factor(year),
        });
      }
    }
    const purchaseYear =
      a.owned === 'now' || 'inherited' in a.owned ? undefined : yearOf(purchaseTiming(a.owned));
    if (a.owned !== 'now' && !('inherited' in a.owned) && purchaseYear !== undefined) {
      const f = factor(purchaseYear);
      const priceNom = a.owned.priceToday * f;
      const loan = newMortgage(a.owned.mortgage, f, priceNom);
      events.push({
        year: purchaseYear,
        assetId: a.id,
        kind: 'purchase',
        priceNom,
        ...(loan && { newMortgage: loan }),
        ...buying,
      });
    }
    const saleYear = a.sale ? yearOf(a.sale) : undefined;
    if (saleYear !== undefined && saleYear <= last) {
      // After a downsize, the later sale has its own costs (HC1).
      const later = a.laterSellingCostPct ? { costPct: a.laterSellingCostPct } : {};
      events.push({
        year: saleYear,
        assetId: a.id,
        kind: 'sale',
        ...(a.downsize ? later : selling),
      });
    }
    // A sale at the first death or when care starts can come first: the step then never happens.
    const beforeSale = (year: number | undefined): year is number =>
      year !== undefined && (saleYear === undefined || year < saleYear);
    const rentOutYear = a.rentOut ? yearOf(a.rentOut.when) : undefined;
    if (beforeSale(rentOutYear) && rentOutYear <= last) {
      events.push({ year: rentOutYear, assetId: a.id, kind: 'rent_out' });
    }
    const downsizeYear = a.downsize ? yearOf(downsizeTiming(a.downsize)) : undefined;
    if (a.downsize && beforeSale(downsizeYear)) {
      const f = factor(downsizeYear);
      const priceNom = a.downsize.toPriceToday * f;
      const loan = newMortgage(a.downsize.mortgage, f, priceNom);
      events.push({ year: downsizeYear, assetId: a.id, kind: 'sale', ...selling });
      events.push({
        year: downsizeYear,
        assetId: a.id,
        kind: 'purchase',
        priceNom,
        ...(loan && { newMortgage: loan }),
        ...buying,
      });
    }
    return {
      id: a.id,
      kind: a.kind,
      ownerShares: [...SHARES[a.owner]] as [number, number],
      growthRate: growthRate(a.growth, inflation),
      ...(now && {
        valueNom: atPlanStart(a.valueToday ?? 0),
        costNom: a.originalCostPaidNom ?? atPlanStart(a.valueToday ?? 0),
      }),
      ...(now &&
        a.mortgage && {
          mortgage: {
            balanceNom: a.mortgage.balanceNom,
            rateMonthly: loanMonthlyRate(a.mortgage.rate, a.kind),
            paymentMonthlyNom: a.mortgage.paymentMonthlyNom,
            ...renewalsOf(a.mortgage.renewals),
          },
        }),
      // A home's own rent counts only once it is rented out (HC2; `startOfYear`).
      rentYearNom:
        MONTHS_PER_YEAR * atPlanStart(a.rent?.monthlyToday ?? a.rentOut?.rentMonthlyToday ?? 0),
      otherExpensesYearNom: atPlanStart(
        a.rent?.otherExpensesYearToday ?? a.rentOut?.otherExpensesYearToday ?? 0,
      ),
      ...(a.housingAfter && { housingAnswered: true as const }),
      ...(a.housingAfter &&
        'rentMonthlyToday' in a.housingAfter && {
          housingRentYearNom: MONTHS_PER_YEAR * atPlanStart(a.housingAfter.rentMonthlyToday),
        }),
      costsYearNom: atPlanStart(costsYear),
      replacementYearNom: a.replacement
        ? atPlanStart(a.replacement.priceToday) / a.replacement.everyYears
        : 0,
      ...(a.otherUse !== undefined && { otherUse: a.otherUse }),
      ...(a.borrowing && { borrowing: propertyLoan(a.borrowing, a.owner) }),
    };
  });
  // Renovations (EV3): their cost is paid in the year solve, so a renovation left out of a
  // year (EV6) adds nothing; one outside the plan's years has no effect.
  (inputs.futureEvents ?? []).forEach((e, listIndex) => {
    if (e.kind !== 'renovation') return;
    const year = yearOf(e.when);
    if (year === undefined || year < inputs.planStartYear || year > last) return;
    events.push({
      year,
      assetId: e.assetId,
      kind: 'renovation',
      eventId: e.id,
      listIndex,
      costNom: e.costToday * factor(year),
      addsToValueNom: e.addsToValueToday * factor(year),
    });
  });
  // By year, then sales, then a home rented out, then purchases and inherits, then renovations
  // in list order.
  const ORDER = { sale: 0, rent_out: 1, purchase: 2, inherit: 2, renovation: 3 } as const;
  const order = (e: AssetEvent) => ORDER[e.kind];
  events.sort(
    (x, y) => x.year - y.year || order(x) - order(y) || (x.listIndex ?? 0) - (y.listIndex ?? 0),
  );
  return { ownedAssets, assetEvents: events };
}

/** What a policy's years depend on: each person's birth and planned death. */
export type PolicyLives = Pick<
  PlanInputs['spouses'][number],
  'birthYear' | 'birthMonth' | 'lifeExpectancyTarget'
>;

/**
 * When a life insurance policy is paid for and pays (EV9, EV10). Premiums are
 * due while the policy is in force: while the insured is alive (both, on a
 * joint first-death policy; either, on a second-death policy), death year
 * included, and in the years before the one in which the insured (the older
 * spouse on a joint policy) reaches the end age (`endYear`). The payout is in
 * the insured's death year if the policy is still in force then: to the
 * survivor, or else to a named beneficiary outside probate.
 */
export function policyTerm(
  e: { insured: 0 | 1 | 'joint_first' | 'joint_second'; endAge?: number | null | undefined },
  sp: readonly PolicyLives[],
): {
  lastPremiumYear: number;
  endYear: number;
  payoutYear: number;
  pays: boolean;
  recipient: Owner | 'beneficiary';
} {
  const deathYear = sp.map((s) => s.birthYear + s.lifeExpectancyTarget);
  const couple = sp.length === 2;
  const older: Owner =
    couple &&
    (sp[1]!.birthYear < sp[0]!.birthYear ||
      (sp[1]!.birthYear === sp[0]!.birthYear && sp[1]!.birthMonth < sp[0]!.birthMonth))
      ? 1
      : 0;
  const first = Math.min(...deathYear);
  const second = Math.max(...deathYear);
  const endAgeOf: Owner = typeof e.insured === 'number' ? e.insured : older;
  const endYear = sp[endAgeOf]!.birthYear + (e.endAge ?? Infinity);
  const payoutYear =
    e.insured === 'joint_first'
      ? first
      : e.insured === 'joint_second'
        ? second
        : deathYear[e.insured]!;
  let recipient: Owner | 'beneficiary' = 'beneficiary';
  if (e.insured === 'joint_first') {
    if (couple && first < second) recipient = deathYear[1]! < deathYear[0]! ? 0 : 1;
  } else if (e.insured !== 'joint_second') {
    const other: Owner = e.insured === 0 ? 1 : 0;
    if (couple && deathYear[other]! > payoutYear) recipient = other;
  }
  return {
    lastPremiumYear: Math.min(payoutYear, endYear - 1),
    endYear,
    payoutYear,
    pays: payoutYear < endYear,
    recipient,
  };
}

/** A life insurance policy's premiums, from the plan start, and its payout (EV6, EV9, EV10). */
function policyEvents(
  e: Extract<FutureEventInput, { kind: 'life_insurance' }>,
  base: { eventId: string; listIndex: number },
  inputs: PlanInputs,
): CashEvent[] {
  const t = policyTerm(e, inputs.spouses);
  const out: CashEvent[] = [];
  for (let year = inputs.planStartYear; year <= t.lastPremiumYear; year++) {
    out.push({ ...base, year, kind: 'premium', amountNom: e.premiumYear, policyId: e.id });
  }
  if (t.pays) {
    const { payoutYear: year, recipient } = t;
    out.push({ ...base, year, kind: 'payout', amountNom: e.amount, recipient });
  }
  return out;
}

/**
 * Each year an event happens: its first year, then every `everyYears` up to and
 * including `until`; one whose first year is after `until` happens once (EV4).
 */
function occurrences(
  e: { when: EventWhen; repeat?: EventRepeat | undefined },
  inputs: PlanInputs,
): number[] {
  const first = resolveWhen(e.when, inputs);
  if (first === undefined) return [];
  if (!e.repeat) return [first];
  const until = resolveWhen(e.repeat.until, inputs);
  if (until === undefined || first > until) return [first];
  const out: number[] = [];
  for (let y = first; y <= until; y += e.repeat.everyYears) out.push(y);
  return out;
}

/**
 * The plan's Future plans cash events in nominal dollars (Stage EV): money in
 * (an inheritance in cash, extra money in) and extra costs, by year then list
 * order. Today's dollars grow with inflation to each year; a repeat of money
 * in with `growsWithInflation: false` stays at its first year's amount. A
 * renovation's cost comes with its asset event; years outside the plan have no
 * effect. A life insurance policy's premiums and payout are fixed dollars (EV9).
 */
export function normalizeEvents(inputs: PlanInputs, cfg: Config): CashEvent[] {
  const inflation = planValue(cfg, 'market.inflation');
  const factor = (year: number) => (1 + inflation) ** (year - inputs.planStartYear);
  const end = Math.max(...inputs.spouses.map((sp) => sp.birthYear + sp.lifeExpectancyTarget));
  const inPlan = (y: number) => y >= inputs.planStartYear && y <= end;
  const out: CashEvent[] = [];
  (inputs.futureEvents ?? []).forEach((e, listIndex) => {
    const base = { eventId: e.id, listIndex };
    if (e.kind === 'inheritance_cash') {
      for (const year of occurrences(e, inputs).filter(inPlan)) {
        out.push({
          ...base,
          year,
          kind: 'money_in',
          amountNom: e.amountToday * factor(year),
          recipient: e.recipient,
          taxable: false,
        });
      }
    } else if (e.kind === 'extra_money_in') {
      const years = occurrences(e, inputs);
      const grows = !e.repeat || e.growsWithInflation !== false;
      for (const year of years.filter(inPlan)) {
        out.push({
          ...base,
          year,
          kind: 'money_in',
          amountNom: e.amountToday * factor(grows ? year : years[0]!),
          recipient: e.recipient,
          taxable: e.taxable,
        });
      }
    } else if (e.kind === 'life_insurance') {
      out.push(...policyEvents(e, base, inputs));
    } else if (e.kind === 'extra_cost') {
      for (const year of occurrences(e, inputs).filter(inPlan)) {
        out.push({
          ...base,
          year,
          kind: 'cost',
          amountNom: e.amountToday * factor(year),
          ...(e.assetId !== undefined && { assetId: e.assetId }),
        });
      }
    }
  });
  out.sort((x, y) => x.year - y.year || x.listIndex - y.listIndex);
  return out;
}

/** A result value converted to today's dollars: every `…Nom` field becomes `…Today`. */
export type InToday<T> = T extends number
  ? T
  : T extends readonly unknown[]
    ? { [I in keyof T]: InToday<T[I]> }
    : T extends object
      ? { [K in keyof T as K extends `${infer B}Nom` ? `${B}Today` : K]: InToday<T[K]> }
      : T;

export type DisplayRow = InToday<YearRow>;

/** Divides every money field of a row by `f`, renaming `…Nom` to `…Today`. */
function rowToday(value: unknown, f: number, isMoney: boolean): unknown {
  if (typeof value === 'number') return isMoney ? value / f : value;
  if (Array.isArray(value)) return value.map((v) => rowToday(v, f, isMoney));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => {
        const nom = k.endsWith('Nom');
        const name = nom ? `${k.slice(0, -'Nom'.length)}Today` : k;
        // Records keyed by account id (withdrawals) hold money too.
        return [name, rowToday(v, f, isMoney || nom || k === 'withdrawals')];
      }),
    );
  }
  return value;
}

/**
 * Converts rows back to today's dollars for the screens: each row's money
 * fields are divided by the deflator for its year index (row i is year index i).
 * Year-end balances are in the dollars of the next year's start, so they use
 * the deflator for index i + 1 (AR2-R1).
 */
export function toDisplay(rows: YearRow[], deflator: Deflator): DisplayRow[] {
  return rows.map((row, i) => {
    const out = rowToday(row, deflator(i), false) as DisplayRow;
    const end = deflator(i + 1);
    out.balancesEndToday = rowToday(row.balancesEndNom, end, true) as Record<string, number>;
    for (const [id, a] of Object.entries(row.accounts)) out.accounts[id]!.endToday = a.endNom / end;
    // An asset's end value and its mortgage's end balance are year-end amounts too.
    for (const [id, a] of Object.entries(row.ownedAssets ?? {})) {
      out.ownedAssets[id]!.endToday = a.endNom / end;
      out.ownedAssets[id]!.mortgageEndToday = a.mortgageEndNom / end;
    }
    return out;
  });
}
