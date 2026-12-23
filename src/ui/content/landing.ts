// The landing page's text, the About text and the button lines (UX4), from the
// approved mockup (docs/designs/mockups/ux/landing.html). Conditional wording,
// never "you should" (AGENTS.md).
export const LANDING = {
  kicker: 'Ontario · free · stays in your browser',
  greeting: 'Hi there',
  title: 'Sketch your retirement, year by year.',
  lead: 'Tell the planner about your savings, home and spending. It works out, for each year, what to draw from which account, the tax, and what’s left. Then try a different choice and see what changes, so you can ask an advisor better questions.',
  startNew: 'Start a new plan',
  lookAround: 'Look around with a sample',
  accept: 'By starting, you agree this is a learning tool, not advice.',
  chartCaption: 'Sample plan',
  tiles: [
    {
      title: 'Compare',
      sub: 'Up to 3 scenarios',
      text: 'Sell the cottage or keep it, retire at 62 or 65, side by side.',
    },
    {
      title: 'Stress test',
      sub: 'Up to four bad-luck tests',
      text: 'Lower returns with inflation, a fall at retirement, higher spending, an early death.',
    },
    {
      title: 'See the levers',
      sub: 'Tax, CPP, OAS, RRIF',
      text: 'Withdrawal order, start ages, pension splitting and the estate.',
    },
  ],
  coversTitle: 'What it covers',
  covers: [
    'Household',
    'Savings and pensions',
    'Home and other assets',
    'Spending in stages',
    'CPP, OAS and GIS',
    'Withdrawal order',
    'Taxes',
    'Estate and legacy',
  ],
  actions: {
    sample: { title: 'Look around', text: 'A made-up couple, Alex and Sam, already filled in.' },
    new: { title: 'Start your own', text: 'Just you, or the two of you? Then your names.' },
    import: { title: 'Back again?', text: 'Open a plan file you exported earlier.' },
  },
  notTitle: 'What it’s not',
  notText:
    'Not financial advice, and not precise enough for urgent or critical decisions. Use it alongside other views of your options. Ontario only; it assumes the same return every year.',
} as const;

/** The About dialog: what the planner is and isn't (UX4). */
export const ABOUT = {
  title: 'About this planner',
  is: [
    'A simple calculator to sketch a Canadian retirement plan, year by year, with more detail than most free tools.',
    'It compares up to 3 scenarios and stress tests each plan.',
    'It shows the effect of the levers you have, so you can read up on them or ask an advisor better questions.',
  ],
  isNot: [
    'It is not financial, tax or legal advice, and not precise enough for urgent or critical decisions.',
    'It is one view among several; other views of your options may disagree.',
    'Ontario only. Each investment earns the same return every year; real markets go up and down.',
  ],
  privacy:
    'What you enter stays in this browser. The app cannot send it over the network; Export saves a copy as a file.',
} as const;
