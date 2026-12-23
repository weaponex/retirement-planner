// Random complete plans for the random household tests: two spouses of any age
// the schema allows, working or retired, any mix of accounts, pensions, owned
// assets, spending, strategies and investing choices, including the edges
// (zero balances, no CPP, no OAS residence, death next year, huge spending).
// Made-up households only. Not a test file.
import fc from 'fast-check';
import { downsizeLimits, firstYearBudget } from '../../../src/engine/index';
import type {
  AccountInput,
  AssetClass,
  DbPensionInput,
  OwnedAssetInput,
  PlanInputs,
  SpouseInput,
} from '../../../src/engine/types';
import { couplePlan, START_YEAR } from '../../unit/helpers/couplePlan';

const money = (max: number) =>
  fc.oneof(
    { weight: 1, arbitrary: fc.constant(0) },
    { weight: 6, arbitrary: fc.integer({ min: 1, max }) },
  );

const spouse = (name: string): fc.Arbitrary<SpouseInput> =>
  fc
    .record({
      birthYear: fc.integer({ min: 1936, max: 1995 }),
      birthMonth: fc.integer({ min: 1, max: 12 }),
      sexAtBirth: fc.constantFrom<'F' | 'M'>('F', 'M'),
      // Years until retirement (negative: retired that many years ago).
      retireIn: fc.integer({ min: -15, max: 25 }),
      // Years beyond the current age (1: the last year is next year).
      livesMore: fc.integer({ min: 1, max: 45 }),
      cppAt65Today: money(1_450),
      cppStartAge: fc.integer({ min: 60, max: 70 }),
      oasStartAge: fc.integer({ min: 65, max: 70 }),
      yearsInCanadaAt65: fc.integer({ min: 0, max: 40 }),
      grossPayToday: money(350_000),
    })
    .map((r) => {
      const age = START_YEAR - r.birthYear;
      const retirementYear = Math.min(START_YEAR + r.retireIn, r.birthYear + 80);
      const s: SpouseInput = {
        name,
        birthYear: r.birthYear,
        birthMonth: r.birthMonth,
        sexAtBirth: r.sexAtBirth,
        retirementYear: Math.max(retirementYear, r.birthYear + 18),
        lifeExpectancyTarget: Math.max(60, Math.min(105, age + r.livesMore)),
        cppAt65Today: r.cppAt65Today,
        cppStartAge: r.cppStartAge,
        oasStartAge: r.oasStartAge,
        yearsInCanadaAt65: r.yearsInCanadaAt65,
      };
      if (s.retirementYear > START_YEAR) s.grossPayToday = r.grossPayToday;
      return s;
    });

const account = (n: number): fc.Arbitrary<AccountInput> =>
  fc
    .record({
      type: fc.constantFrom(...(['rrsp', 'lira', 'tfsa', 'nonreg'] as const)),
      owner: fc.constantFrom<0 | 1>(0, 1),
      balanceToday: money(2_500_000),
      annualContributionToday: money(40_000),
      tfsaRoomToday: money(120_000),
      conversionAge: fc.integer({ min: 55, max: 71 }),
      lifUnlock50: fc.boolean(),
      costShare: fc.double({ min: 0, max: 2, noNaN: true }),
      dcPension: fc.boolean(),
      employer: money(30_000),
    })
    .map((r) => {
      const a: AccountInput = {
        id: `${r.type}-${r.owner}-${n}`,
        owner: r.owner,
        type: r.type,
        balanceToday: r.balanceToday,
        // A plain LIRA takes no contributions; a DC pension (held as a LIRA) does,
        // with the employer's too (A27).
        annualContributionToday: r.type === 'lira' && !r.dcPension ? 0 : r.annualContributionToday,
      };
      if (r.type === 'lira' && r.dcPension) {
        a.dcPension = true;
        a.employerContributionToday = r.employer;
      }
      if (r.type === 'tfsa') a.tfsaRoomToday = r.tfsaRoomToday;
      if (r.type === 'rrsp' || r.type === 'lira') a.conversionAge = r.conversionAge;
      if (r.type === 'lira') a.lifUnlock50 = r.lifUnlock50;
      if (r.type === 'nonreg') a.originalCostToday = Math.round(r.balanceToday * r.costShare);
      return a;
    });

const dbPension: fc.Arbitrary<DbPensionInput> = fc
  .record({
    owner: fc.constantFrom<0 | 1>(0, 1),
    lifetimeAnnualToday: money(120_000),
    startAge: fc.integer({ min: 50, max: 71 }),
    indexing: fc.constantFrom(...(['full', 'fixed', 'none'] as const)),
    survivorPct: fc.constantFrom(0, 50, 60, 66, 100),
    bridge: fc.option(fc.integer({ min: 1, max: 15_000 }), { nil: undefined }),
  })
  .map((r) => {
    const p: DbPensionInput = {
      owner: r.owner,
      lifetimeAnnualToday: r.lifetimeAnnualToday,
      startAge: r.startAge,
      indexing: r.indexing,
      survivorPct: r.survivorPct,
    };
    if (r.indexing === 'fixed') p.indexRate = 0.02;
    if (r.bridge !== undefined && r.startAge < 65) {
      p.bridgeAnnualToday = r.bridge;
      p.bridgeEndAge = 65;
    }
    return p;
  });

/** An asset of each kind with its kind's own fields; `n` keeps ids unique. */
const asset = (n: number, lastYear: number): fc.Arbitrary<OwnedAssetInput> =>
  fc
    .record({
      kind: fc.constantFrom(...(['home', 'cottage', 'rental', 'vehicle', 'other'] as const)),
      owner: fc.constantFrom<0 | 1 | 'joint'>(0, 1, 'joint'),
      value: fc.integer({ min: 5_000, max: 3_000_000 }),
      later: fc.boolean(),
      yearIn: fc.integer({ min: 0, max: 40 }),
      mortgage: fc.option(fc.integer({ min: 1_000, max: 900_000 }), { nil: undefined }),
      rate: fc.double({ min: 0, max: 0.09, noNaN: true }),
      growth: fc.constantFrom(...(['inflation', 'inflation_plus', 'fixed'] as const)),
      growthRate: fc.double({ min: -0.05, max: 0.06, noNaN: true }),
      sale: fc.constantFrom(...(['none', 'year', 'first_death', 'downsize'] as const)),
      saleIn: fc.integer({ min: 0, max: 40 }),
      costs: money(30_000),
      rent: fc.integer({ min: 0, max: 6_000 }),
      lose: fc.double({ min: 0, max: 0.3, noNaN: true }),
      everyYears: fc.integer({ min: 1, max: 20 }),
      use: fc.constantFrom(...(['personal', 'investment'] as const)),
      sellingCost: fc.option(fc.double({ min: 0, max: 0.2, noNaN: true }), { nil: undefined }),
      buyingCost: fc.option(fc.double({ min: 0, max: 0.2, noNaN: true }), { nil: undefined }),
    })
    .map((r) => {
      const kind = r.kind;
      const span = Math.max(0, lastYear - START_YEAR);
      const later = r.later && kind !== 'vehicle' && span > 0;
      const purchaseYear = START_YEAR + (r.yearIn % (span + 1));
      const a: OwnedAssetInput = {
        id: `${kind}-${n}`,
        kind,
        name: `${kind} ${n}`,
        owner: r.owner,
        owned: later ? { purchaseYear, priceToday: r.value } : 'now',
        growth:
          kind === 'vehicle'
            ? { mode: 'fixed', rate: -r.lose }
            : r.growth === 'inflation'
              ? { mode: 'inflation' }
              : { mode: r.growth, rate: r.growthRate },
      };
      if (!later) a.valueToday = r.value;
      if (!later && kind !== 'home' && kind !== 'vehicle') a.originalCostPaidNom = r.value * 0.6;
      if (kind === 'vehicle') {
        a.replacement = { priceToday: r.value, everyYears: r.everyYears };
      } else {
        a.costs = { propertyTaxYearToday: r.costs };
      }
      if (r.mortgage !== undefined && kind !== 'other') {
        if (later) {
          (a.owned as { mortgage?: unknown }).mortgage = {
            balanceToday: Math.min(r.mortgage, r.value),
            rate: r.rate,
            paymentMonthlyToday: Math.ceil(Math.min(r.mortgage, r.value) * 0.012) + 10,
          };
        } else {
          // A payment well above the first month's interest.
          a.mortgage = {
            balanceNom: r.mortgage,
            rate: r.rate,
            paymentMonthlyNom: Math.ceil(r.mortgage * 0.012) + 10,
          };
        }
      }
      if (kind === 'rental') a.rent = { monthlyToday: r.rent };
      // Selling and buying costs (A30), on anything but a vehicle.
      if (kind !== 'vehicle' && r.sellingCost !== undefined) a.sellingCostPct = r.sellingCost;
      if (kind !== 'vehicle' && r.buyingCost !== undefined) a.buyingCostPct = r.buyingCost;
      if (kind === 'other') a.otherUse = r.use;
      if (kind !== 'vehicle') {
        const earliest = later ? purchaseYear + 1 : START_YEAR;
        const year = earliest + (r.saleIn % Math.max(1, lastYear - earliest + 1));
        if (earliest <= lastYear) {
          if (r.sale === 'year') a.sale = { year };
          if (r.sale === 'first_death') a.sale = { atFirstDeath: true };
          if (r.sale === 'downsize' && kind === 'home') {
            a.downsize = { year, toPriceToday: Math.round(r.value / 2) };
          }
        } else if (r.sale === 'first_death') {
          a.sale = { atFirstDeath: true };
        }
      }
      return a;
    });

const MIXES: Record<AssetClass, number>[] = [
  { cad_equity: 20, us_equity: 25, intl_equity: 10, em_equity: 5, bonds: 35, cash: 5 },
  { cad_equity: 0, us_equity: 0, intl_equity: 0, em_equity: 0, bonds: 0, cash: 100 },
  { cad_equity: 100, us_equity: 0, intl_equity: 0, em_equity: 0, bonds: 0, cash: 0 },
  { cad_equity: 0, us_equity: 0, intl_equity: 0, em_equity: 0, bonds: 100, cash: 0 },
];

/** A complete plan the schema accepts. */
/** Any generated plan, including one whose working years spend more than their income (A26). */
export const anyPlan: fc.Arbitrary<PlanInputs> = fc
  .tuple(spouse('Alex'), spouse('Sam'))
  .chain(([a, b]) => {
    const lastYear = Math.max(
      a.birthYear + a.lifeExpectancyTarget,
      b.birthYear + b.lifeExpectancyTarget,
    );
    return fc.record({
      spouses: fc.constant<[SpouseInput, SpouseInput]>([a, b]),
      accounts: fc
        .array(fc.nat(), { maxLength: 8 })
        .chain((xs) => fc.tuple(...xs.map((_, i) => account(i + 1)))),
      dbPensions: fc.array(dbPension, { maxLength: 2 }),
      ownedAssets: fc
        .array(fc.nat(), { maxLength: 6 })
        .chain((xs) => fc.tuple(...xs.map((_, i) => asset(i + 1, lastYear)))),
      monthly: money(30_000),
      working: money(20_000),
      slower: fc.integer({ min: 1, max: 20 }),
      laterGap: fc.integer({ min: 1, max: 20 }),
      keep: fc.tuple(fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 })),
      survivorPct: fc.integer({ min: 40, max: 100 }),
      legacyGoalToday: money(3_000_000),
      excluded: fc.boolean(),
      mix: fc.constantFrom(...MIXES),
      shapeId: fc.constantFrom(...(['steady', 'gradual_shift', 'safety_first_regrow'] as const)),
      presetId: fc.constantFrom(...(['bonds_sheltered_first', 'growth_tax_free_first'] as const)),
      rebalance: fc.boolean(),
      feeLevel: fc.constantFrom(...(['index_etf', 'robo', 'advisor'] as const)),
      strategyId: fc.constantFrom(...(['registered_last', 'fill_brackets', 'early_rrsp'] as const)),
      bracketLevel: fc.constantFrom(...(['first_bracket', 'oas_threshold'] as const)),
    });
  })
  .map((r) => {
    const base = couplePlan();
    const accounts = dedupeTfsaRoom(r.accounts);
    const anyoneWorks = r.spouses.some((s) => s.retirementYear > START_YEAR);
    return {
      ...base,
      spouses: r.spouses,
      accounts,
      dbPensions: r.dbPensions,
      ownedAssets: oneHome(r.ownedAssets),
      spending: {
        mode: 'one_total',
        monthlyTotalToday: r.monthly,
        categories: {},
        phases: [
          { fromYear: r.slower, keepPct: r.keep[0] },
          { fromYear: r.slower + r.laterGap, keepPct: r.keep[1] },
        ],
        ...(anyoneWorks && { workingMonthlyToday: r.working }),
        assetCostsExcluded: r.excluded,
      },
      estate: { survivorPct: r.survivorPct, legacyGoalToday: r.legacyGoalToday },
      investing: {
        ...base.investing,
        mixId: 'custom',
        mix: r.mix,
        shapeId: r.shapeId,
        presetId: r.presetId,
        rebalance: r.rebalance,
        feeLevel: r.feeLevel,
      },
      withdrawal: { strategyId: r.strategyId, bracketLevel: r.bracketLevel },
    } satisfies PlanInputs;
  });

const withinBudget = (p: PlanInputs) => (firstYearBudget(p)?.leftToday ?? 0) >= -1;

/**
 * `p` brought within its working-years budget (A26): living costs while working
 * lowered first, then contributions set to $0. Undefined when asset costs alone
 * are more than the income.
 */
function fitBudget(p: PlanInputs): PlanInputs | undefined {
  const b = firstYearBudget(p);
  if (!b || b.leftToday >= -1) return p;
  const living = p.spending.workingMonthlyToday ?? 0;
  const lower = Math.max(0, Math.floor(living + b.leftToday / 12) - 1);
  let q: PlanInputs = { ...p, spending: { ...p.spending, workingMonthlyToday: lower } };
  if (withinBudget(q)) return q;
  q = { ...q, accounts: q.accounts.map((a) => ({ ...a, annualContributionToday: 0 })) };
  return withinBudget(q) ? q : undefined;
}

/** `p` with its downsize at most what the home would be worth that year (PU4). */
function fitDownsize(p: PlanInputs): PlanInputs {
  const limits = downsizeLimits(p);
  return {
    ...p,
    ownedAssets: p.ownedAssets.map((a) => {
      const most = limits[a.id]?.mostToday;
      if (!a.downsize || most === undefined || a.downsize.toPriceToday <= most) return a;
      return { ...a, downsize: { ...a.downsize, toPriceToday: Math.floor(most) } };
    }),
  };
}

/** A plan the app will run: within its working-years budget (A26) and downsize limit (PU4). */
export const randomPlan: fc.Arbitrary<PlanInputs> = anyPlan
  .map(fitDownsize)
  .map(fitBudget)
  .filter((p): p is PlanInputs => p !== undefined);

/** A spouse's TFSA room is shared by their TFSAs: keep it on the first one. */
function dedupeTfsaRoom(accounts: AccountInput[]): AccountInput[] {
  const seen = new Set<number>();
  return accounts.map((a) => {
    if (a.type !== 'tfsa') return a;
    if (!seen.has(a.owner)) {
      seen.add(a.owner);
      return a;
    }
    return { ...a, tfsaRoomToday: 0 };
  });
}

/** At most one home is held in any year: keep the first. */
function oneHome(assets: OwnedAssetInput[]): OwnedAssetInput[] {
  const first = assets.findIndex((a) => a.kind === 'home');
  return assets.filter((a, i) => a.kind !== 'home' || i === first);
}
