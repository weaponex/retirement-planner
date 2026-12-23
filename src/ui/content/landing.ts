// The landing page's text and the button lines (UX4), from the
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
