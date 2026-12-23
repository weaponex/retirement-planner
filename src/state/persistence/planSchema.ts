// The plan's schema (design file 43; Data contracts): the input ranges a plan
// must meet before it runs, and, from stage 7, before a saved or imported plan
// is accepted. Input ranges, not rule values.
import { z } from 'zod';
import { ASSET_CLASSES } from '../../engine/config/keys';
import { loanMonthlyRate } from '../../engine/assets/mortgage';
import { MAX_FEE, MAX_FUTURE_EVENTS, MAX_OWNED_ASSETS } from '../../engine/constants';
import type { PlanInputs } from '../../engine/types';
import {
  downsizeTiming,
  nobodyHomeYear,
  purchaseTiming,
  resolveWhen,
  type TimingContext,
} from '../../engine/units';
import { CATEGORY_IDS, GROUP_IDS } from '../categories';

/** At most this many accounts, and DB pensions, per spouse (design: Data contracts). */
export const MAX_ACCOUNTS_PER_SPOUSE = 8;
export const MAX_DB_PER_SPOUSE = 2;

/** The birth years a plan accepts. */
export const BIRTH_YEAR_MIN = 1930;
/**
 * The youngest age a plan takes (A25): the first row of FP Canada's
 * life-expectancy tables (`planning.life_expectancy.*`), which set the default
 * target. A test keeps the two the same.
 */
export const MIN_PLAN_AGE = 20;
/** The latest birth year a plan starting in `planStartYear` takes. */
export const latestBirthYear = (planStartYear: number) => planStartYear - MIN_PLAN_AGE;

/** The message for a birth year after `latestBirthYear`, else undefined. */
export function birthYearIssue(birthYear: number, planStartYear: number): string | undefined {
  const latest = latestBirthYear(planStartYear);
  return birthYear > latest ? `Use ${latest} or earlier (age ${MIN_PLAN_AGE} or older)` : undefined;
}

const money = z.number().finite().min(0);
const int = (min: number, max: number) => z.number().int().min(min).max(max);
const owner = z.union([z.literal(0), z.literal(1)]);

const spouse = z
  .object({
    name: z.string().max(40),
    // The latest year depends on the plan's start year: checked below (A25).
    birthYear: int(BIRTH_YEAR_MIN, 2100),
    birthMonth: int(1, 12),
    sexAtBirth: z.enum(['F', 'M']),
    retirementYear: int(1980, 2100),
    lifeExpectancyTarget: int(60, 105),
    cppAt65Today: money.optional(),
    cppAtStartToday: money.optional(),
    cppStartAge: int(60, 70),
    oasStartAge: int(65, 70),
    yearsInCanadaAt65: int(0, 47).optional(),
    arrivedInCanadaYear: int(1930, 2100).optional(),
    grossPayToday: money.optional(),
    // One-person plans only (S1, S3): checked below.
    survivorIncome: z
      .object({
        cppMonthlyToday: money.optional(),
        dbAnnualToday: money.optional(),
        dbIndexing: z.enum(['full', 'fixed', 'none']).optional(),
        dbIndexRate: z.number().min(0).max(0.1).optional(),
      })
      .strict()
      .optional(),
    // Long-term care before death (Stage C, C1).
    care: z
      .object({ years: int(1, 15), monthlyToday: money })
      .strict()
      .optional(),
  })
  .strict();

const position = z.object({ valueToday: money, originalCostToday: money }).strict();

const account = z
  .object({
    id: z.string().regex(/^(rrsp|lira|tfsa|nonreg)-[01]-\d+$/),
    owner,
    type: z.enum(['rrsp', 'lira', 'tfsa', 'nonreg']),
    balanceToday: money,
    annualContributionToday: money,
    positions: z.record(z.enum(ASSET_CLASSES), position).optional(),
    tfsaRoomToday: money.optional(),
    conversionAge: int(55, 71).optional(),
    lifUnlock50: z.boolean().optional(),
    originalCostToday: money.optional(),
    mixId: z.enum(['conservative', 'balanced', 'growth', 'custom']).optional(),
    mix: z
      .object(Object.fromEntries(ASSET_CLASSES.map((c) => [c, int(0, 100)])))
      .strict()
      .optional(),
    dcPension: z.boolean().optional(),
    employerContributionToday: money.optional(),
  })
  .strict()
  .refine((a) => a.id.startsWith(`${a.type}-${a.owner}-`), {
    message: 'the account id must match its type and owner',
  })
  .refine((a) => a.employerContributionToday === undefined || a.dcPension === true, {
    message: 'only a DC pension has employer contributions',
    path: ['employerContributionToday'],
  });

const dbPension = z
  .object({
    id: z.string().optional(),
    owner,
    lifetimeAnnualToday: money,
    startAge: int(50, 75),
    bridgeAnnualToday: money.optional(),
    bridgeEndAge: int(50, 75).optional(),
    indexing: z.enum(['full', 'fixed', 'none']),
    indexRate: z.number().min(0).max(0.1).optional(),
    survivorPct: z.number().min(0).max(100),
  })
  .strict();

// ------------------------------------------------------------- owned assets
// (Stage A; design: Assets data contracts, "Fields by kind").

const assetRate = z.number().min(-0.5).max(0.5);
/** The largest selling or buying cost, as a share of the price (A30). */
export const MAX_TRANSACTION_COST = 0.2;
const mortgageRate = z.number().min(0).max(0.25);
/** A mortgage's renewals: a year and a new rate each (Stage D, D6). */
const MAX_RENEWALS = 10;
const renewals = z
  .array(z.object({ year: int(2000, 2150), rate: mortgageRate }).strict())
  .max(MAX_RENEWALS)
  .optional();
const newMortgage = z
  .object({ balanceToday: money, rate: mortgageRate, paymentMonthlyToday: money, renewals })
  .strict();
/**
 * A HELOC or reverse mortgage (Stage D, D2 to D5, D18), with a HELOC's part
 * borrowed to invest and who owns the investments (D20, D22). The age range
 * only checks typing: the lender's minimum is what the user enters.
 */
const borrowing = z
  .object({
    kind: z.enum(['heloc', 'reverse_mortgage']),
    limitPct: z.number().min(0).max(1),
    rate: mortgageRate,
    fromAge: int(18, 110).optional(),
    balanceNom: money.optional(),
    investNom: money.optional(),
    investOwner: z.union([z.literal(0), z.literal(1), z.literal('joint')]).optional(),
  })
  .strict();

/** A year, or a spouse's age (Stage EV, EV4). */
const eventWhen = z.union([
  z.object({ year: int(2000, 2150) }).strict(),
  z.object({ age: int(0, 120), spouse: z.union([z.literal(0), z.literal(1)]) }).strict(),
]);

const ownedAsset = z
  .object({
    id: z.string().regex(/^(home|cottage|rental|vehicle|other)-\d+$/),
    kind: z.enum(['home', 'cottage', 'rental', 'vehicle', 'other']),
    name: z.string().max(40),
    owner: z.union([z.literal(0), z.literal(1), z.literal('joint')]),
    owned: z.union([
      z.literal('now'),
      z
        .object({
          purchaseYear: int(2000, 2150),
          priceToday: money,
          mortgage: newMortgage.optional(),
        })
        .strict(),
      z
        .object({ purchaseWhen: eventWhen, priceToday: money, mortgage: newMortgage.optional() })
        .strict(),
      // Inherited later (Stage EV, EV3): its value then is its tax cost.
      z.object({ inherited: eventWhen, valueToday: money }).strict(),
    ]),
    valueToday: money.optional(),
    originalCostPaidNom: money.optional(),
    growth: z
      .object({
        mode: z.enum(['inflation', 'inflation_plus', 'fixed']),
        rate: assetRate.optional(),
      })
      .strict(),
    costs: z
      .object({
        propertyTaxYearToday: money.optional(),
        insuranceYearToday: money.optional(),
        maintenanceYearToday: money.optional(),
        utilitiesYearToday: money.optional(),
      })
      .strict()
      .optional(),
    mortgage: z
      .object({ balanceNom: money, rate: mortgageRate, paymentMonthlyNom: money, renewals })
      .strict()
      .optional(),
    borrowing: borrowing.optional(),
    rent: z
      .object({ monthlyToday: money, otherExpensesYearToday: money.optional() })
      .strict()
      .optional(),
    sale: z
      .union([
        ...eventWhen.options,
        z.object({ atFirstDeath: z.literal(true) }).strict(),
        z.object({ whenCareStarts: z.literal(true) }).strict(),
      ])
      .optional(),
    // Exactly one of `year` and `when` (EV4), checked in assetIssues.
    downsize: z
      .object({
        year: int(2000, 2150).optional(),
        when: eventWhen.optional(),
        toPriceToday: money,
        mortgage: newMortgage.optional(),
      })
      .strict()
      .optional(),
    // Stage HC: the home rented out, the sale after a downsize, and where the household lives next.
    rentOut: z
      .object({
        when: eventWhen,
        rentMonthlyToday: money,
        otherExpensesYearToday: money.optional(),
      })
      .strict()
      .optional(),
    laterSellingCostPct: z.number().min(0).max(MAX_TRANSACTION_COST).optional(),
    housingAfter: z
      .union([
        z.object({ rentMonthlyToday: money }).strict(),
        z.object({ none: z.literal(true) }).strict(),
      ])
      .optional(),
    replacement: z
      .object({ priceToday: money, everyYears: int(1, 30) })
      .strict()
      .optional(),
    otherUse: z.enum(['personal', 'investment']).optional(),
    sellingCostPct: z.number().min(0).max(MAX_TRANSACTION_COST).optional(),
    buyingCostPct: z.number().min(0).max(MAX_TRANSACTION_COST).optional(),
  })
  .strict();

type OwnedAssetPlan = z.infer<typeof ownedAsset>;
interface Issue {
  path: (string | number)[];
  message: string;
}

/** The kind rules for one asset: the fields it needs and the ones it can't have. */
export function assetIssues(
  a: OwnedAssetPlan,
  i: number,
  planStartYear: number,
  lastYear: number,
  ctx: TimingContext,
): Issue[] {
  const out: Issue[] = [];
  const at = (field: (string | number)[], message: string) =>
    out.push({ path: ['ownedAssets', i, ...field], message });
  const now = a.owned === 'now';
  if (!a.id.startsWith(`${a.kind}-`)) at(['id'], 'the asset id must match its kind');
  if (now && a.valueToday === undefined) at(['valueToday'], 'Enter the value today');
  const needsCost = a.kind === 'cottage' || a.kind === 'rental' || a.kind === 'other';
  if (now && needsCost && a.originalCostPaidNom === undefined) {
    at(['originalCostPaidNom'], 'Enter what was paid for it');
  }
  if (a.growth.mode !== 'inflation' && a.growth.rate === undefined) {
    at(
      ['growth', 'rate'],
      a.kind === 'vehicle' ? 'Enter how much it loses each year' : 'Enter the growth rate',
    );
  }
  if (a.kind === 'vehicle') {
    if (!now) at(['owned'], 'A vehicle is entered as owned now');
    if (a.growth.mode !== 'fixed')
      at(['growth', 'mode'], 'A vehicle changes in value at a fixed rate');
    // Kept as a negative yearly change; a positive one would make it gain value (A19).
    if (a.growth.rate !== undefined && a.growth.rate > 0)
      at(['growth', 'rate'], 'Enter how much it loses each year as a positive percent');
    if (!a.replacement) at(['replacement', 'priceToday'], 'Enter the replacement price');
    if (a.costs) at(['costs'], 'A vehicle has no costs here');
    if (a.sale) at(['sale'], 'A vehicle is not sold here');
    if (a.sellingCostPct !== undefined || a.buyingCostPct !== undefined)
      at(['sellingCostPct'], 'A vehicle has no selling or buying costs here');
  } else if (a.replacement) {
    at(['replacement'], 'Only a vehicle has a replacement');
  }
  const mortgageKind = a.kind !== 'other';
  if (a.mortgage && !mortgageKind)
    at(['mortgage'], 'Only a home, cottage, rental or vehicle has a mortgage or loan');
  if (a.mortgage && !now) at(['mortgage'], 'A mortgage held today needs the asset owned now');
  if (a.mortgage && a.mortgage.balanceNom > 0) {
    const interest = a.mortgage.balanceNom * loanMonthlyRate(a.mortgage.rate, a.kind);
    if (a.mortgage.paymentMonthlyNom <= interest) {
      at(
        ['mortgage', 'paymentMonthlyNom'],
        "The payment must be more than the first month's interest",
      );
    }
  }
  if (a.kind === 'rental' && !a.rent) at(['rent', 'monthlyToday'], 'Enter the monthly rent');
  if (a.kind !== 'rental' && a.rent) at(['rent'], 'Only a rental has rent');
  if (a.kind === 'other' && !a.otherUse) at(['otherUse'], 'Choose personal use or investment');
  if (a.kind !== 'other' && a.otherUse) at(['otherUse'], 'Only an other asset has a use');
  if (a.downsize && a.kind !== 'home') at(['downsize'], 'Only a home can be downsized');
  // Stage HC: one step first (a downsize or renting it out), then an optional sale.
  if (a.rentOut) {
    if (a.kind !== 'home') at(['rentOut'], 'Only a home can be rented out');
    if (a.downsize) at(['rentOut'], 'Choose a downsize or renting it out, not both');
    if (a.borrowing?.kind === 'reverse_mortgage') {
      at(
        ['rentOut'],
        'A reverse mortgage has to be repaid when you move out, so this home can’t be rented out',
      );
    }
  }
  if (a.laterSellingCostPct !== undefined && !(a.downsize && a.sale)) {
    at(['laterSellingCostPct'], 'Only a sale after a downsize has these costs');
  }
  if (a.housingAfter && (a.kind !== 'home' || !(a.sale || a.rentOut))) {
    at(['housingAfter'], 'Only a home that is sold or rented out needs somewhere to live next');
  }
  // Owned now: a sale or downsize from the start year; bought later: after the purchase year.
  const purchaseYear = a.owned === 'now' ? undefined : resolveWhen(purchaseTiming(a.owned), ctx);
  const earliest = purchaseYear === undefined ? planStartYear : purchaseYear + 1;
  if (a.owned !== 'now') {
    const field =
      'purchaseYear' in a.owned
        ? 'purchaseYear'
        : 'inherited' in a.owned
          ? 'inherited'
          : 'purchaseWhen';
    if (purchaseYear !== undefined && (purchaseYear < planStartYear || purchaseYear > lastYear)) {
      at(['owned', field], "The purchase year must be in the plan's years");
    }
    if (
      'mortgage' in a.owned &&
      a.owned.mortgage &&
      a.owned.mortgage.balanceToday > a.owned.priceToday
    ) {
      at(['owned', 'mortgage', 'balanceToday'], "The mortgage can't be more than the price");
    }
  }
  if (a.sale && ('year' in a.sale || 'age' in a.sale)) {
    const saleYear = resolveWhen(a.sale, ctx);
    const step = a.downsize
      ? resolveWhen(downsizeTiming(a.downsize), ctx)
      : resolveWhen(a.rentOut?.when, ctx);
    const field = ['sale', 'year' in a.sale ? 'year' : 'age'];
    if (saleYear !== undefined && (saleYear < earliest || saleYear > lastYear)) {
      at(field, "The sale year must be after the purchase and in the plan's years");
    } else if (saleYear !== undefined && step !== undefined && saleYear <= step) {
      at(
        field,
        a.downsize
          ? 'The sale must be in a later year than the downsize'
          : 'The sale must be in a later year than renting it out',
      );
    }
  }
  if (a.rentOut) {
    const rentYear = resolveWhen(a.rentOut.when, ctx);
    if (rentYear !== undefined && (rentYear < earliest || rentYear > lastYear)) {
      at(
        ['rentOut', 'when', 'year' in a.rentOut.when ? 'year' : 'age'],
        "The year must be after the purchase and in the plan's years",
      );
    }
  }
  if (a.downsize) {
    if ((a.downsize.year === undefined) === (a.downsize.when === undefined)) {
      at(['downsize', 'year'], 'Give the downsize a year or an age, not both');
    }
    const downsizeYear = resolveWhen(downsizeTiming(a.downsize), ctx);
    if (downsizeYear !== undefined && (downsizeYear < earliest || downsizeYear > lastYear)) {
      at(
        ['downsize', a.downsize.when ? 'when' : 'year'],
        "The downsize year must be after the purchase and in the plan's years",
      );
    }
    if (a.downsize.mortgage && a.downsize.mortgage.balanceToday > a.downsize.toPriceToday) {
      at(['downsize', 'mortgage', 'balanceToday'], "The mortgage can't be more than the price");
    }
  }
  // Stage D: renewals after the mortgage starts, one per year (D6).
  const renewalChecks: [(string | number)[], { year: number }[] | undefined, number][] = [
    [['mortgage'], a.mortgage?.renewals, planStartYear],
    [
      ['owned', 'mortgage'],
      a.owned !== 'now' && 'mortgage' in a.owned ? a.owned.mortgage?.renewals : undefined,
      purchaseYear ?? planStartYear,
    ],
    [
      ['downsize', 'mortgage'],
      a.downsize?.mortgage?.renewals,
      (a.downsize && resolveWhen(downsizeTiming(a.downsize), ctx)) ?? planStartYear,
    ],
  ];
  for (const [base, list, starts] of renewalChecks) {
    const seen = new Set<number>();
    (list ?? []).forEach((r, k) => {
      if (r.year <= starts || r.year > lastYear) {
        at(
          [...base, 'renewals', k, 'year'],
          "A renewal must be after the mortgage starts and in the plan's years",
        );
      }
      if (seen.has(r.year)) at([...base, 'renewals', k, 'year'], "Two renewals can't share a year");
      seen.add(r.year);
    });
  }
  // Stage D: a HELOC or reverse mortgage on real estate (D4, D5, D10, D18).
  if (a.borrowing) {
    if (a.kind !== 'home' && a.kind !== 'cottage' && a.kind !== 'rental') {
      at(['borrowing'], 'Only a home, cottage or rental can carry a HELOC or reverse mortgage');
    }
    if (a.borrowing.kind === 'reverse_mortgage' && a.borrowing.fromAge === undefined) {
      at(['borrowing', 'fromAge'], 'Enter the age the reverse mortgage opens from');
    }
    if ((a.borrowing.balanceNom ?? 0) > 0 && !now) {
      at(['borrowing', 'balanceNom'], 'A balance owed today needs the property owned now');
    }
    // An investment loan is a HELOC already owing on a property owned now (D20).
    if ((a.borrowing.investNom ?? 0) > 0) {
      if (a.borrowing.kind !== 'heloc') {
        at(['borrowing', 'investNom'], 'Only a HELOC can carry money borrowed to invest');
      } else if (!now) {
        at(['borrowing', 'investNom'], 'Money borrowed to invest needs the property owned now');
      }
    }
  }
  return out;
}

/**
 * One person or a couple (Stage S, S1, S2): survivor income only for one
 * person; in a one-person plan nothing is owned by spouse 2 or jointly, and no
 * asset is sold at a first death.
 */
function oneOrTwoIssues(
  plan: z.infer<typeof planShape>,
): { path: (string | number)[]; message: string }[] {
  const out: { path: (string | number)[]; message: string }[] = [];
  if (plan.spouses.length === 2) {
    plan.spouses.forEach((s, i) => {
      if (s.survivorIncome) {
        out.push({
          path: ['spouses', i, 'survivorIncome'],
          message: 'Survivor income is only for a plan for one person',
        });
      }
    });
    return out;
  }
  const spouse2 = 'A plan for one person has no spouse 2';
  plan.accounts.forEach((a, i) => {
    if (a.owner === 1) out.push({ path: ['accounts', i, 'owner'], message: spouse2 });
  });
  plan.dbPensions.forEach((d, i) => {
    if (d.owner === 1) out.push({ path: ['dbPensions', i, 'owner'], message: spouse2 });
  });
  plan.ownedAssets.forEach((a, i) => {
    if (a.owner !== 0) {
      out.push({
        path: ['ownedAssets', i, 'owner'],
        message: 'In a plan for one person, you own it',
      });
    }
    if (a.borrowing?.investOwner !== undefined && a.borrowing.investOwner !== 0) {
      out.push({
        path: ['ownedAssets', i, 'borrowing', 'investOwner'],
        message: 'In a plan for one person, you own the investments',
      });
    }
    if (a.sale && 'atFirstDeath' in a.sale) {
      out.push({
        path: ['ownedAssets', i, 'sale'],
        message: 'A plan for one person has no first death',
      });
    }
    const timings: [string[], unknown][] = [
      [['sale'], a.sale],
      [['downsize', 'when'], a.downsize?.when],
      [['rentOut', 'when'], a.rentOut?.when],
      [
        ['owned', 'purchaseWhen'],
        a.owned !== 'now' && 'purchaseWhen' in a.owned ? a.owned.purchaseWhen : undefined,
      ],
      [
        ['owned', 'inherited'],
        a.owned !== 'now' && 'inherited' in a.owned ? a.owned.inherited : undefined,
      ],
    ];
    for (const [field, t] of timings) {
      if (t && typeof t === 'object' && 'spouse' in t && t.spouse === 1) {
        out.push({ path: ['ownedAssets', i, ...field], message: spouse2 });
      }
    }
  });
  (plan.futureEvents ?? []).forEach((e, i) => {
    const at = (field: string, message: string) =>
      out.push({ path: ['futureEvents', i, field], message });
    if ('recipient' in e && e.recipient === 1) at('recipient', spouse2);
    if (e.kind === 'life_insurance' && e.insured !== 0) {
      at('insured', 'In a plan for one person, the policy is on you');
    }
    if ('when' in e && 'spouse' in e.when && e.when.spouse === 1) at('when', spouse2);
    if ('repeat' in e && e.repeat && 'spouse' in e.repeat.until && e.repeat.until.spouse === 1) {
      at('repeat', spouse2);
    }
  });
  return out;
}

/** The years [from, to) a home is lived in; `to` is the year it is sold or rented out (January 1). */
function heldYears(a: OwnedAssetPlan, ctx: TimingContext, planStartYear: number): [number, number] {
  const from =
    a.owned === 'now' ? planStartYear : (resolveWhen(purchaseTiming(a.owned), ctx) ?? Infinity);
  const to = Math.min(
    resolveWhen(a.sale, ctx) ?? Infinity,
    resolveWhen(a.rentOut?.when, ctx) ?? Infinity,
  );
  return [from, to];
}

const phase = z.object({ fromYear: int(1, 60), keepPct: z.number().min(0).max(100) }).strict();

const category = z
  .object({
    monthlyToday: money,
    laterOverrideToday: z.tuple([money.nullable(), money.nullable()]).optional(),
  })
  .strict();

const mixShare = int(0, 100);

/** A repeat of an extra cost or money in, up to and including `until` (EV4). */
const repeat = z.object({ everyYears: int(1, 50), until: eventWhen }).strict();

/** A Future plans event (Stage EV; design: Future plans data contracts). */
const futureEvent = z.discriminatedUnion('kind', [
  z
    .object({
      id: z.string(),
      kind: z.literal('renovation'),
      assetId: z.string(),
      when: eventWhen,
      costToday: money,
      addsToValueToday: money,
    })
    .strict(),
  z
    .object({
      id: z.string(),
      kind: z.literal('inheritance_cash'),
      when: eventWhen,
      amountToday: money,
      recipient: z.union([z.literal(0), z.literal(1)]),
    })
    .strict(),
  z
    .object({
      id: z.string(),
      kind: z.literal('life_insurance'),
      insured: z.union([
        z.literal(0),
        z.literal(1),
        z.literal('joint_first'),
        z.literal('joint_second'),
      ]),
      amount: money,
      premiumYear: money,
      endAge: int(18, 120).optional(),
    })
    .strict(),
  z
    .object({
      id: z.string(),
      kind: z.literal('extra_cost'),
      name: z.string().max(40),
      when: eventWhen,
      amountToday: money,
      repeat: repeat.optional(),
      assetId: z.string().optional(),
      winters: z.literal(true).optional(),
    })
    .strict(),
  z
    .object({
      id: z.string(),
      kind: z.literal('extra_money_in'),
      name: z.string().max(40),
      when: eventWhen,
      amountToday: money,
      recipient: z.union([z.literal(0), z.literal(1)]),
      taxable: z.boolean(),
      repeat: repeat.optional(),
      growsWithInflation: z.boolean().optional(),
    })
    .strict(),
]);

const planShape = z
  .object({
    schemaVersion: z.literal(1),
    planStartYear: int(2000, 2100),
    spouses: z.array(spouse).min(1).max(2), // one person or a couple (S2)
    accounts: z.array(account),
    dbPensions: z.array(dbPension),
    ownedAssets: z.array(ownedAsset),
    futureEvents: z.array(futureEvent).optional(),
    spending: z
      .object({
        mode: z.enum(['by_category', 'one_total']),
        monthlyTotalToday: money,
        categories: z.record(z.enum(CATEGORY_IDS as [string, ...string[]]), category),
        groupsMonthlyToday: z.record(z.enum(GROUP_IDS as [string, ...string[]]), money).optional(),
        phases: z.tuple([phase, phase]),
        workingMonthlyToday: money.optional(),
        assetCostsExcluded: z.boolean().optional(),
      })
      .strict(),
    estate: z
      .object({
        survivorPct: z.number().min(40).max(100),
        legacyGoalToday: money,
      })
      .strict(),
    investing: z
      .object({
        mixId: z.enum(['conservative', 'balanced', 'growth', 'custom']),
        mix: z.object(Object.fromEntries(ASSET_CLASSES.map((c) => [c, mixShare]))).strict(),
        shapeId: z.enum(['steady', 'gradual_shift', 'safety_first_regrow']),
        presetId: z.enum(['bonds_sheltered_first', 'growth_tax_free_first', 'own_mix']),
        rebalance: z.boolean(),
        returnOverride: z.record(z.enum(ASSET_CLASSES), z.number().min(-0.5).max(0.5)).optional(),
        feeLevel: z.enum(['index_etf', 'robo', 'advisor', 'custom']),
        customFee: z.number().min(0).max(MAX_FEE).optional(),
        mixFromAccount: z.string().optional(),
      })
      .strict(),
    withdrawal: z
      .object({
        strategyId: z.enum(['registered_last', 'fill_brackets', 'early_rrsp']),
        bracketLevel: z.enum(['first_bracket', 'oas_threshold']),
      })
      .strict(),
    ruleOverrides: z
      .record(z.string(), z.object({ value: z.unknown(), defaultTaxYear: z.number().int() }))
      .optional(),
  })
  .strict();

export const planSchema = planShape.superRefine((plan, ctx) => {
  const sum = Object.values(plan.investing.mix).reduce((a, b) => a + b, 0);
  if (sum !== 100) {
    ctx.addIssue({
      code: 'custom',
      path: ['investing', 'mix'],
      message: `The mix adds up to ${sum}%. Make it 100%`,
    });
  }
  const [slower, later] = plan.spending.phases;
  if (slower.fromYear >= later.fromYear) {
    ctx.addIssue({
      code: 'custom',
      path: ['spending', 'phases', 1, 'fromYear'],
      message: 'The later years must start after the slower years',
    });
  }
  plan.accounts.forEach((a, i) => {
    if (!a.mix) return;
    const total = Object.values(a.mix).reduce((x, y) => x + y, 0);
    if (total !== 100) {
      ctx.addIssue({
        code: 'custom',
        path: ['accounts', i, 'mix'],
        message: `The mix adds up to ${total}%. Make it 100%`,
      });
    }
  });
  plan.spouses.forEach((s, i) => {
    const tooYoung = birthYearIssue(s.birthYear, plan.planStartYear);
    if (tooYoung) {
      ctx.addIssue({ code: 'custom', path: ['spouses', i, 'birthYear'], message: tooYoung });
    }
    if (s.cppAt65Today === undefined && s.cppAtStartToday === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['spouses', i, 'cppAtStartToday'],
        message: 'Enter the CPP estimate',
      });
    }
    const working = s.retirementYear > plan.planStartYear;
    if (working && s.grossPayToday === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['spouses', i, 'grossPayToday'],
        message: 'Enter the gross yearly pay while working',
      });
    }
    if (s.birthYear + s.lifeExpectancyTarget <= plan.planStartYear) {
      ctx.addIssue({
        code: 'custom',
        path: ['spouses', i, 'lifeExpectancyTarget'],
        message: 'Use an age above the age today',
      });
    }
  });
  const firstRetirement = Math.min(...plan.spouses.map((s) => s.retirementYear));
  if (firstRetirement > plan.planStartYear && plan.spending.workingMonthlyToday === undefined) {
    ctx.addIssue({
      code: 'custom',
      path: ['spending', 'workingMonthlyToday'],
      message: 'Enter the living costs while working',
    });
  }
  const deathYears = plan.spouses.map((s) => s.birthYear + s.lifeExpectancyTarget);
  const lastYear = Math.max(...deathYears);
  if (plan.ownedAssets.length > MAX_OWNED_ASSETS) {
    ctx.addIssue({
      code: 'custom',
      path: ['ownedAssets'],
      message: `At most ${MAX_OWNED_ASSETS} assets`,
    });
  }
  const ids = new Set<string>();
  plan.ownedAssets.forEach((a, i) => {
    if (ids.has(a.id)) {
      ctx.addIssue({ code: 'custom', path: ['ownedAssets', i, 'id'], message: 'Duplicate id' });
    }
    ids.add(a.id);
    for (const issue of assetIssues(a, i, plan.planStartYear, lastYear, plan)) {
      ctx.addIssue({ code: 'custom', ...issue });
    }
  });
  // Selling when care starts (C3): real estate only, and only with a care period.
  const careYear = nobodyHomeYear(plan as PlanInputs);
  const anyCare = plan.spouses.some((s) => s.care !== undefined);
  plan.ownedAssets.forEach((a, i) => {
    if (!a.sale || !('whenCareStarts' in a.sale)) return;
    const path = ['ownedAssets', i, 'sale'];
    if (!['home', 'cottage', 'rental'].includes(a.kind)) {
      ctx.addIssue({ code: 'custom', path, message: 'Only real estate is sold when care starts' });
    } else if (!anyCare) {
      ctx.addIssue({
        code: 'custom',
        path,
        message: 'Selling when care starts needs a care period on the Spending tab',
      });
    } else if (
      careYear !== undefined &&
      a.owned !== 'now' &&
      careYear <= (resolveWhen(purchaseTiming(a.owned), plan) ?? -Infinity)
    ) {
      ctx.addIssue({ code: 'custom', path, message: 'Care starts before this is bought' });
    }
  });
  // At most one home held in any year (a downsize's sale and purchase share the year).
  const homes = plan.ownedAssets.flatMap((a, i) =>
    a.kind === 'home' ? [{ i, years: heldYears(a, plan, plan.planStartYear) }] : [],
  );
  homes.forEach((h, k) => {
    for (const other of homes.slice(0, k)) {
      if (h.years[0] < other.years[1] && other.years[0] < h.years[1]) {
        ctx.addIssue({
          code: 'custom',
          path: ['ownedAssets', h.i, 'owned'],
          message: 'Only one home can be held in any year',
        });
      }
    }
  });
  const events = plan.futureEvents ?? [];
  if (events.length > MAX_FUTURE_EVENTS) {
    ctx.addIssue({
      code: 'custom',
      path: ['futureEvents'],
      message: `At most ${MAX_FUTURE_EVENTS} future plans`,
    });
  }
  const eventIds = new Set<string>();
  events.forEach((e, i) => {
    if (!/^ev-\d+$/.test(e.id) || eventIds.has(e.id)) {
      ctx.addIssue({ code: 'custom', path: ['futureEvents', i, 'id'], message: 'Duplicate id' });
    }
    eventIds.add(e.id);
    if ('assetId' in e && e.assetId !== undefined && !ids.has(e.assetId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['futureEvents', i, 'assetId'],
        message: 'Choose a property in the plan',
      });
    }
    if ('repeat' in e && e.repeat) {
      const first = resolveWhen(e.when, plan);
      const until = resolveWhen(e.repeat.until, plan);
      if (first !== undefined && until !== undefined && until < first) {
        ctx.addIssue({
          code: 'custom',
          path: ['futureEvents', i, 'repeat', 'until'],
          message: 'The repeat must end in or after its first year',
        });
      }
    }
  });
  oneOrTwoIssues(plan).forEach((issue) => ctx.addIssue({ code: 'custom', ...issue }));
  for (const o of [0, 1] as const) {
    if (plan.accounts.filter((a) => a.owner === o).length > MAX_ACCOUNTS_PER_SPOUSE) {
      ctx.addIssue({
        code: 'custom',
        path: ['accounts'],
        message: `At most ${MAX_ACCOUNTS_PER_SPOUSE} accounts per spouse`,
      });
    }
    if (plan.dbPensions.filter((d) => d.owner === o).length > MAX_DB_PER_SPOUSE) {
      ctx.addIssue({
        code: 'custom',
        path: ['dbPensions'],
        message: `At most ${MAX_DB_PER_SPOUSE} workplace pensions per spouse`,
      });
    }
  }
});

// ------------------------------------------------------------- the draft shape
// What a saved or imported plan must look like before the screens can show it
// (moved from exportImport.ts in Stage SC).

const num = z.number().nullable();
const obj = z.object({}).passthrough();

/** The shape every screen relies on; values may still be empty (null). */
const draftShapeOnly = z
  .object({
    schemaVersion: z.literal(1),
    planStartYear: num,
    spouses: z.array(obj).min(1).max(2),
    accounts: z.array(
      z
        .object({
          id: z.string(),
          owner: z.union([z.literal(0), z.literal(1)]),
          type: z.enum(['rrsp', 'tfsa', 'lira', 'nonreg']),
        })
        .passthrough(),
    ),
    dbPensions: z.array(obj),
    futureEvents: z.array(z.object({ id: z.string(), kind: z.string() }).passthrough()).optional(),
    ownedAssets: z.array(
      z
        .object({
          id: z.string(),
          kind: z.enum(['home', 'cottage', 'rental', 'vehicle', 'other']),
          owner: z.union([z.literal(0), z.literal(1), z.literal('joint')]),
        })
        .passthrough(),
    ),
    spending: z
      .object({
        mode: z.enum(['by_category', 'one_total']),
        categories: z.record(z.string(), obj),
        phases: z.tuple([obj, obj]),
      })
      .passthrough(),
    estate: obj,
    investing: z
      .object({ mix: z.record(z.string(), num), mixId: z.string(), shapeId: z.string() })
      .passthrough(),
    withdrawal: z.object({ strategyId: z.string(), bracketLevel: z.string() }).passthrough(),
  })
  .passthrough();

/** A plan saved before the Assets stage: no `ownedAssets`, or the old home field (A7). */
export function isPreRelease(raw: unknown): boolean {
  if (raw === null || typeof raw !== 'object') return true;
  const r = raw as { ownedAssets?: unknown; estate?: { homeValueToday?: unknown } };
  return (
    !('ownedAssets' in r) ||
    (r.estate !== null && typeof r.estate === 'object' && 'homeValueToday' in r.estate)
  );
}

/** One scenario's plan draft, shape only: no range or readiness rules (SC7). */
export const draftSchema = draftShapeOnly.superRefine((d, ctx) => {
  if (isPreRelease(d)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'saved by an earlier pre-release version',
    });
  }
});
