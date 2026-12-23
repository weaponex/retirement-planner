// The text of the "How this works" page (decisions HW1 to HW11), from the
// approved mockup (docs/designs/mockups/ux/how-it-works.html). This file owns
// each full explanation; other screens keep a short line and a link. A change
// to a decision listed on an entry updates that entry in the same commit
// (AGENTS.md). Every "why" is the author's own reason, never invented (HW2).
//
// "{key}" in a text is a rule value, shown with the plan's own changes, so no
// dollar amount or percentage is typed here.

import type { StressTestId, WarningCode } from '../../engine/types';

/** What the reader would likely have left over in real life, next to what the planner shows (HW3). */
export type Direction = 'more' | 'less' | 'either' | 'rule';

export const DIRECTIONS: Record<Direction, string> = {
  more: 'Likely more than shown',
  less: 'Likely less than shown',
  either: 'Could go either way',
  rule: 'A scoring rule, not a forecast',
};

export type EntryId =
  | 'steady_returns'
  | 'set_deaths'
  | 'spending_steps'
  | 'cpp_entered'
  | 'one_order'
  | 'tax_at_death'
  | 'taxed_when_sold'
  | 'working_years'
  | 'borrowing_covers'
  | 'invest_loan_kept'
  | 'all_or_nothing'
  | 'property_tax'
  | 'harsh_tests'
  | 'insurance_pays';

/** Where a link can open the page: an entry, or the part on what happens at a death (UX20). */
export type HowTarget = EntryId | 'at_death';

export interface EntryText {
  title: string;
  /** What the tool does. */
  what: string;
  /** The author's reason. */
  why: string;
  /** How real life could differ. */
  life: string;
}

export interface Entry extends EntryText {
  id: EntryId;
  direction: Direction;
  /** The texts that differ for one person (Stage S). */
  single?: Partial<EntryText>;
  /** The design decisions it describes; not shown. */
  decisions: string[];
  /** A test that proves the behaviour, by file and name; not shown (HW9). */
  proof: { file: string; name: string };
}

/** The entries that affect every plan. */
export const EVERY_PLAN: Entry[] = [
  {
    id: 'steady_returns',
    direction: 'either',
    title: 'Returns and inflation are the same every year',
    what: 'Each kind of investment earns one steady return every year, less fees, and prices rise at one steady rate.',
    why: 'Random markets need extra numbers that are hard to find and check, and then it’s tough to say why you got the answer you did.',
    life: 'Less if bad years come early in retirement. More if markets do better.',
    decisions: ['O3', 'O1'],
    proof: {
      file: 'tests/unit/returns.test.ts',
      name: 'has one row per class with the fee subtracted, all of it growth (A29)',
    },
  },
  {
    id: 'set_deaths',
    direction: 'either',
    title: 'You die at the ages you set',
    what: 'Each of you dies at the end of the year you reach your target age, and the plan stops at the last death.',
    why: 'A plan with an end date is easier to follow and check than a pile of odds. The starting age is one that about 1 in 4 people reach, and you can change it.',
    life: 'Less if you live longer, which costs more. More if you don’t.',
    single: {
      title: 'You die at the age you set',
      what: 'You die at the end of the year you reach your target age, and the plan stops there.',
    },
    decisions: ['O2', 'EV20'],
    proof: {
      file: 'tests/unit/runPath.test.ts',
      name: 'spans the start year to the second death year',
    },
  },
  {
    id: 'spending_steps',
    direction: 'either',
    title: 'Spending changes only in set steps',
    what: 'Spending drops twice after you retire, and again when one of you dies. Long-term care is there only if you add it.',
    why: 'I assumed people slow down as they age: travel and activities tend to fall off, so flat spending would overstate what most need. The starting percentages are my own estimate, and you can change them. After a death, one person needs roughly {planning.survivor_spending} of what a couple spends to live the same way.',
    life: 'Less if your spending doesn’t slow down, or if you need care you didn’t enter. More if it slows down further.',
    single: {
      what: 'Spending drops twice after you retire. Long-term care is there only if you add it.',
      why: 'I assumed people slow down as they age: travel and activities tend to fall off, so flat spending would overstate what most need. The starting percentages are my own estimate, and you can change them.',
    },
    decisions: ['O27', 'C1', 'C2'],
    proof: {
      file: 'tests/unit/spendingNeed.test.ts',
      name: 'phases count from the first retirement',
    },
  },
  {
    id: 'cpp_entered',
    direction: 'either',
    title: 'CPP is the figure you enter',
    what: 'The plan uses your estimate, or the average if you leave it blank, and adjusts it for your start age. It doesn’t lower it for stopping work early.',
    why: 'CPP depends on what you earned in every working year. Asking for all of that would make the planner much harder to fill in.',
    life: 'Less if you stop work well before 65 and your estimate assumes you work until then. More if you leave it blank and your CPP is above average.',
    decisions: ['O10'],
    proof: {
      file: 'tests/unit/planState.test.ts',
      name: 'uses the average CPP at 65 for an empty estimate, and drops empty group amounts',
    },
  },
  {
    id: 'one_order',
    direction: 'more',
    title: 'Withdrawals follow one order every year',
    what: 'The order you choose is used every year. It isn’t adjusted to save tax in a particular year.',
    why: 'Let people build their own order and there are too many combinations to check, and the odd ones cost you tax without telling you.',
    life: 'Slightly more: a plan adjusted each year can pay less tax.',
    decisions: ['O7'],
    proof: {
      file: 'tests/unit/registeredLast.test.ts',
      name: 'then registered accounts pro rata across both spouses, never a LIRA',
    },
  },
  {
    id: 'tax_at_death',
    direction: 'less',
    title: 'Tax and probate come mostly at the last death',
    what: 'At the first death everything passes to the survivor with no tax or probate. At the last, RRSPs and RRIFs are taxed as income in one year, and other assets, except the home you live in, as if sold.',
    why: 'The tax side follows the law. Getting probate right at the first death would mean asking how each asset is held and who each account names.',
    life: 'Less if an account names no beneficiary, or something one of you owns alone goes through probate.',
    single: {
      title: 'Tax and probate come at your death',
      what: 'RRSPs and RRIFs are taxed as income in one year, and other assets, except the home you live in, as if sold. RRSPs, RRIFs and TFSAs are assumed to name a beneficiary, so they skip probate.',
      why: 'The tax side follows the law. Getting probate exactly right would mean asking who each account names.',
      life: 'Less if an account names no beneficiary, so it goes through probate.',
    },
    decisions: ['O23', 'A12', 'BA-3'],
    proof: {
      file: 'tests/unit/death.test.ts',
      name: 'same-year deaths: the first rollover, then one final return covering every account',
    },
  },
];

/** The entries that matter when a plan has what they describe. */
export const SOME_PLANS: Entry[] = [
  {
    id: 'taxed_when_sold',
    direction: 'less',
    title: 'Taxable investments are taxed only when sold',
    what: 'Outside an RRSP or TFSA, no yearly interest or dividends are paid or taxed. All growth is taxed as a capital gain when sold.',
    why: 'One growth rate for each investment is easier to follow than tracking dividends, interest and foreign tax separately.',
    life: 'Probably less, most of all for bonds and cash, where interest is taxed every year.',
    decisions: ['A29'],
    proof: {
      file: 'tests/unit/growthOnly.test.ts',
      name: 'taxes no investment income while working and nothing is sold',
    },
  },
  {
    id: 'working_years',
    direction: 'rule',
    title: 'While you both work, savings don’t pay living costs',
    what: 'Until the first retirement, living costs come only from that year’s income. A gap counts as short, even with savings in the bank.',
    why: 'An early version saved money and drew it straight back out in the same year.',
    life: 'People would use their savings, so more years would be covered, with somewhat less left later.',
    single: {
      title: 'While you work, savings don’t pay living costs',
      what: 'Until you retire, living costs come only from that year’s income. A gap counts as short, even with savings in the bank.',
    },
    decisions: ['A26', 'A28'],
    proof: {
      file: 'tests/unit/workingYearsNoDraws.test.ts',
      name: 'leaves a working year’s gap not covered instead of drawing savings',
    },
  },
  {
    id: 'borrowing_covers',
    direction: 'rule',
    title: 'A year paid for by borrowing counts as covered',
    what: 'When savings run out, the plan borrows on a HELOC, then a reverse mortgage, if you set one up. Property is never sold to fill a gap.',
    why: 'A HELOC goes first because spare money can repay it, while a reverse mortgage only grows. Many people have most of their wealth in their home and expect to lean on it late in life. Failing those years would ignore that.',
    life: 'Less if a lender says no, or raises its rate.',
    decisions: ['D1', 'D3', 'D4', 'D11'],
    proof: {
      file: 'tests/unit/yearSolve.test.ts',
      name: 'a reverse mortgage covers the years savings cannot, and the legacy pays it back',
    },
  },
  {
    id: 'invest_loan_kept',
    direction: 'either',
    title: 'Money borrowed to invest is never paid down',
    what: 'On a HELOC, the amount owed for investments stays the same. The plan pays the interest and deducts it from income. A sale or downsize repays it, or else the estate does. In today’s dollars, the amount owed looks smaller over time because prices rise.',
    why: 'I assumed that people borrow to invest because they expect the investments to earn more than the interest costs after the tax deduction. If they do, paying the loan down early leaves less money in the end.',
    life: 'Paying it down is money in the bank. Returns aren’t. Paying it down leaves more if returns are low, interest rates rise, or a lower income makes the deduction worth less, and less if the investments do well.',
    decisions: ['D20', 'D21', 'D22', 'D23'],
    proof: {
      file: 'tests/unit/yearSolve.test.ts',
      name: 'is interest only: what is owed stays the same and money left over never repays it',
    },
  },
  {
    id: 'all_or_nothing',
    direction: 'either',
    title: 'Future costs are paid in full or left out',
    what: 'A property, a renovation or an extra cost that savings and a HELOC can’t fully pay is left out, and that year counts as short. A downsize that can’t be paid is left out too, so you stay in your home. You also stay, and don’t rent your home out, if the plan can’t pay for the next one.',
    why: 'Paying part of it would show you a nicer home on money you don’t have. Dropping it quietly would hide a cost you can’t afford.',
    life: 'People might buy something cheaper, do a smaller job, or wait. Less if you still pay a cost the plan left out. More if you’d have sold a property it left out for a gain.',
    decisions: ['EV6', 'EV8', 'PU1', 'PU2', 'PU3', 'PU4', 'PU5', 'HC4'],
    proof: {
      file: 'tests/unit/purchases.test.ts',
      name: 'is left out, its year short, with what was missing',
    },
  },
  {
    id: 'property_tax',
    direction: 'either',
    title: 'Tax on property is simplified',
    what: 'Your home is tax-free for as long as you live in it, and a cottage is always taxed. If you rent your home out, its growth after you move out is taxed. Rent is taxed after costs and mortgage interest, with no depreciation. Buying and selling costs count only if you enter them.',
    why: 'Depreciation moves tax between years more than it changes the total. A home-or-cottage switch could be used on a property that doesn’t qualify.',
    life: 'More if the cottage could be the tax-free one. Less if selling costs are left blank, or if the interest on your home’s mortgage can’t be deducted once it’s rented out. The plan assumes it can.',
    decisions: ['A11', 'A30', 'BA-1', 'BA-2', 'HC2', 'HC7'],
    proof: {
      file: 'tests/unit/homeChanges.test.ts',
      name: 'is taxed at its sale only on the growth since the move',
    },
  },
  {
    id: 'harsh_tests',
    direction: 'rule',
    title: 'The stress tests are harsh on purpose',
    what: 'Each test runs your plan again with worse conditions. A market fall hits every investment, bonds and cash included, which is harsher than real life for a cautious mix.',
    why: 'Bad things tend to come together, so each test pairs them the way they might happen. The sizes are my own judgement, and you can change them in Settings. Only the last survivor lives longer, so a life insurance payout the survivor needs isn’t delayed.',
    life: 'They show what your plan can take, not how likely any of it is.',
    single: {
      why: 'Bad things tend to come together, so each test pairs them the way they might happen. The sizes are my own judgement, and you can change them in Settings.',
    },
    decisions: ['WI3', 'WI11', 'EV12', 'EV20'],
    proof: {
      file: 'tests/unit/stressTests.test.ts',
      name: 'runs bad timing five years longer, with savings cut in the decline year',
    },
  },
  {
    id: 'insurance_pays',
    direction: 'either',
    title: 'When life insurance pays',
    what: 'A policy pays a fixed amount, tax-free, only if it is still in force at the death. In two stress tests the last of you lives longer, so a policy that pays at the last death can end first.',
    why: 'Most policies name a beneficiary, so the payout skips probate.',
    life: 'More if the policy has a cash value, which isn’t counted. Less if a claim is delayed or refused.',
    single: {
      what: 'A policy pays a fixed amount, tax-free, only if it is still in force at your death. In two stress tests you live longer, so a policy can end first.',
    },
    decisions: ['EV9', 'EV10', 'EV20'],
    proof: {
      file: 'tests/unit/lifeInsurance.test.ts',
      name: 'stop in the year the insured reaches the end age, and a term ending first pays nothing',
    },
  },
];

export const ENTRIES: Entry[] = [...EVERY_PLAN, ...SOME_PLANS];

/** An entry's texts, for one person or a couple. */
export function entryText(e: Entry, single: boolean): EntryText {
  const { title, what, why, life } = e;
  return { title, what, why, life, ...(single && e.single) };
}

/** The entry a "Why?" link opens, or `none` where the screen's own words are enough. */
export type EntryLink = EntryId | 'none';

/**
 * Which results link to which entry (HW6). Every stress test and warning is
 * listed, so a new one does not compile until someone chooses.
 */
export const LINKS: {
  goals: Record<'spending' | 'legacy' | 'stress', EntryLink>;
  tests: Record<Exclude<StressTestId, 'plan'>, EntryLink>;
  /** The Estate chart, while money borrowed to invest is owed at the end. */
  estateInvestLoan: EntryLink;
  warnings: Record<WarningCode, EntryLink>;
} = {
  goals: { spending: 'borrowing_covers', legacy: 'tax_at_death', stress: 'harsh_tests' },
  tests: {
    stagflation: 'harsh_tests',
    bad_timing: 'harsh_tests',
    lifestyle_creep: 'harsh_tests',
    early_death: 'harsh_tests',
  },
  estateInvestLoan: 'invest_loan_kept',
  warnings: {
    borrows_against_property: 'borrowing_covers',
    event_left_out: 'all_or_nothing',
    event_interest_borrowed: 'all_or_nothing',
    no_home_after_sale: 'all_or_nothing',
    large_registered_at_second_death: 'tax_at_death',
    rrif_forced_income: 'one_order',
    money_locked_in_lira: 'one_order',
    term_ends_before_death: 'insurance_pays',
    early_death_skipped: 'insurance_pays',
    money_runs_out: 'none',
    oas_clawback: 'none',
    legacy_missed: 'none',
    bridge_years: 'none',
    survivor_tax_jump: 'none',
    optimistic_returns: 'none',
    gis_lost_to_oas_deferral: 'none',
    event_no_year: 'none',
    no_home: 'none',
  },
};

/**
 * What a link to an entry says where "Why?" wouldn't fit (UX21): the topic it
 * opens. The stress tests keep "Why?", which reads as a question about them.
 */
export const LINK_NAMES: Partial<Record<EntryId, { name: string; single?: string }>> = {
  borrowing_covers: { name: 'If savings run out' },
  tax_at_death: { name: 'Tax at the last death', single: 'Tax at your death' },
  one_order: { name: 'How withdrawals are ordered' },
  all_or_nothing: { name: 'When a future cost can’t be paid' },
  insurance_pays: { name: 'When life insurance pays' },
};

/** The rest of the page. */
export const HOW = {
  name: 'How this works',
  title: 'This is a sketch, not a full plan',
  lead: 'What the planner does with your numbers, the calls I made building it, and how far off they could be.',
  closelyTitle: 'What it works out closely',
  closely: [
    'Federal and Ontario income tax, CPP, OAS and GIS, year by year',
    'Required RRIF and LIF withdrawals',
    'What happens to each account at a death',
  ],
  sketchTitle: 'What makes it a sketch',
  sketch: [
    'Nobody knows future markets, prices, tax rules or lifespans; the plan picks one of each',
    'It covers Ontario only',
    'It isn’t financial, tax or legal advice, and isn’t precise enough for urgent or critical decisions',
    'It’s one take on your options, and others may not agree',
  ],
  privacy:
    'What you enter stays in this browser. The app can’t send it over the network; Export saves a copy as a file.',
  planTitle: 'In your plan',
  planNote:
    'A mark shows what is in your plan today. The others can matter too, if your plan changes.',
  yearTitle: 'How a year is worked out',
  yearSub: 'The plan repeats these steps for every year, up to the last death.',
  yearSubSingle: 'The plan repeats these steps for every year, up to your death.',
  steps: [
    'Add up the year’s fixed income: pay, pensions, CPP, OAS and rent.',
    'Take the withdrawals the rules require from RRIFs and LIFs.',
    'Work out the tax, and how much more to withdraw to pay for the year.',
    'If savings can’t cover it, borrow against property if you set that up. If that isn’t enough, the year is short.',
    'If money is left over, repay a HELOC, then save the rest, TFSA first.',
    'Grow what is left, and start the next year.',
  ],
  deathTitle: 'What happens at a death',
  deathFirstTitle: 'At the first death',
  deathFirst: [
    'RRSP, RRIF, LIF, TFSA and non-registered accounts pass to the survivor without tax.',
    'The deceased’s OAS stops. Their CPP becomes a survivor benefit, capped at the combined maximum.',
    'Workplace pensions continue at their survivor share, set on the Savings tab.',
    'The survivor files as a single person, so tax often rises.',
  ],
  deathLastTitle: 'At the last death',
  deathLastTitleSingle: 'At your death',
  deathLast: [
    'Whatever is left in RRSP, RRIF and LIF is taxed as income, and non-registered investments are taxed as if sold.',
    'RRSP, RRIF, LIF and TFSA are assumed to name a beneficiary, so they skip probate.',
    'Non-registered accounts and property go through the estate; mortgages on real property are deducted for probate.',
    'Ontario probate is {ontario.probate.rate} of the estate’s value above {ontario.probate.threshold}.',
  ],
  everyTitle: 'Choices that affect every plan',
  everySub:
    '“More” and “less” compare what you’d likely be left with in real life to what the planner shows. They can’t be added up.',
  someTitle: 'Choices that depend on your plan',
  someSub: 'These matter when a plan has the account, property or event they describe.',
  labels: { what: 'What the tool does', why: 'Why', life: 'In real life' },
  notTitle: 'Not in the planner',
  notSub: 'The larger things it leaves out. This isn’t a complete list.',
  not: [
    'Other provinces, and property outside Ontario',
    'Alternative minimum tax and several smaller credits',
    'The CPP death benefit and CPP sharing',
    'RRIF minimums based on a younger spouse’s age',
    'The GIS Allowance for ages 60 to 64',
    'Depreciation on rentals, and repairs deducted in the year',
    'Choosing to delay tax when your home becomes a rental (the 45(2) election)',
    'Land transfer tax worked out for you',
    'Annuities, or a lump sum instead of a pension',
    'Disability and critical illness insurance',
    'Inheriting an RRSP or TFSA as an account',
    'Gifts made during your life',
    'Future changes to tax and benefit rules',
  ],
} as const;
