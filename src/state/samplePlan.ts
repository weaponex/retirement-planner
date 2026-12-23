// The sample plan (design file 44; Persistence, O15): a made-up Ontario
// couple, Alex and Sam, for "Load sample plan" and the end-to-end tests. No
// real household's numbers. Ages and years count from the plan's start year,
// so the sample stays the same household whatever year it is loaded in.
import type { Config } from '../engine/config/load';
import { defaultLifeExpectancy, emptyPlan, newFutureEvent, newOwnedAsset } from './defaults';
import { setAt, type PlanDraft } from './draft';

/** Alex's and Sam's ages in the start year, and the years until each retires. */
const ALEX_AGE = 61;
const SAM_AGE = 58;
const ALEX_RETIRES_IN = 1;
/** Sam retires two years after Alex (design file 44). */
const SAM_RETIRES_IN = 3;

/** Monthly spending by category, today's dollars; the auto payment ends in the slower years. */
const SPENDING: Record<string, number> = {
  hydro: 140,
  internet: 90,
  mobile_phone: 110,
  auto_payment: 450,
  auto_gas: 220,
  bank_fees: 15,
  groceries: 1_300,
  restaurants: 450,
  travel_transport: 700,
  travel_accommodation: 700,
  travel_activities: 300,
  shopping: 450,
  pharmacy: 80,
  gifts_donations: 300,
  other: 350,
};

const BALANCES: Record<string, number> = {
  'rrsp-0-1': 380_000,
  'tfsa-0-1': 95_000,
  'nonreg-0-1': 60_000,
  'rrsp-1-1': 240_000,
  'tfsa-1-1': 88_000,
  'lira-1-1': 125_000,
  'nonreg-1-1': 35_000,
};

export function samplePlan(cfg: Config, today: Date = new Date()): PlanDraft {
  let d = emptyPlan(cfg, today);
  const start = d.planStartYear!;
  const set = (path: string, value: unknown) => (d = setAt(d, path, value));

  set('spouses.0.name', 'Alex');
  set('spouses.0.birthYear', start - ALEX_AGE);
  set('spouses.0.birthMonth', 4);
  set('spouses.0.sexAtBirth', 'M');
  set('spouses.0.retirementYear', start + ALEX_RETIRES_IN);
  set('spouses.0.lifeExpectancyTarget', defaultLifeExpectancy('M', ALEX_AGE, cfg));
  set('spouses.0.grossPayToday', 98_000);
  set('spouses.1.name', 'Sam');
  set('spouses.1.birthYear', start - SAM_AGE);
  set('spouses.1.birthMonth', 9);
  set('spouses.1.sexAtBirth', 'F');
  set('spouses.1.retirementYear', start + SAM_RETIRES_IN);
  set('spouses.1.lifeExpectancyTarget', defaultLifeExpectancy('F', SAM_AGE, cfg));
  set('spouses.1.grossPayToday', 84_000);

  d = {
    ...d,
    accounts: d.accounts.map((a) => ({
      ...a,
      balanceToday: BALANCES[a.id] ?? 0,
      ...(a.type === 'tfsa' && { annualContributionToday: 7_000 }),
    })),
  };

  // Alex's workplace pension, with a bridge to 65.
  set('dbPensions', [
    {
      id: 'db-0-1',
      owner: 0,
      lifetimeAnnualToday: 24_000,
      startAge: 62,
      bridgeAnnualToday: 7_200,
      bridgeEndAge: 65,
      indexing: 'full',
      survivorPct: 60,
    },
  ]);

  // The home, owned jointly, with a mortgage.
  set('ownedAssets', [
    {
      ...newOwnedAsset('home', 'home-1'),
      name: 'Home',
      valueToday: 850_000,
      costs: {
        propertyTaxYearToday: 5_400,
        insuranceYearToday: 1_800,
        maintenanceYearToday: 4_200,
        utilitiesYearToday: 3_000,
      },
      mortgage: { balanceNom: 165_000, rate: 0.048, paymentMonthlyNom: 1_850 },
    },
  ]);

  // Future plans (Stage EV): a term life policy on Alex (once $60 a month of spending, EV13),
  // a kitchen in three years, and an inheritance for Sam.
  set('futureEvents', [
    {
      ...newFutureEvent('life_insurance', 'ev-3', { year: null }),
      insured: 0,
      amount: 250_000,
      premiumYear: 720,
      endAge: 75,
    },
    {
      ...newFutureEvent('renovation', 'ev-1', { year: start + 3, assetId: 'home-1' }),
      costToday: 45_000,
      addsToValueToday: 20_000,
    },
    {
      ...newFutureEvent('inheritance_cash', 'ev-2', { year: start + 6 }),
      amountToday: 100_000,
      recipient: 1,
    },
  ]);

  set('spending.mode', 'by_category');
  for (const [id, monthly] of Object.entries(SPENDING)) {
    set(`spending.categories.${id}.monthlyToday`, monthly);
  }
  set('spending.categories.auto_payment.laterOverrideToday', [0, 0]);
  // The home's costs are on the Assets tab, so the categories leave them out (A4).
  set('spending.assetCostsExcluded', true);
  set('spending.workingMonthlyToday', 6_500);
  set('estate.legacyGoalToday', 250_000);
  return d;
}
