// @vitest-environment happy-dom
// The "How this works" page (HW1 to HW11): every entry is complete, names real
// decisions and a real test, and types no figure; the page opens over the app
// and closes back to the same place.
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ORDER } from '../../src/engine/warnings/definitions';
import { setAt } from '../../src/state/draft';
import { DIRECTIONS, ENTRIES, entryText, HOW, LINKS } from '../../src/ui/content/howItWorks';
import { defaultsByKey } from '../../src/ui/config';
import { ALWAYS, markFor } from '../../src/ui/howItWorks/marks';
import { samplePlan } from '../../src/state/samplePlan';
import { emptyPlan } from '../../src/state/defaults';
import { bundledConfig } from '../../src/ui/config';
import type { PlanDraft } from '../../src/state/draft';
import { TODAY } from './helpers/draftPlan';
import { completePlan } from './helpers/draftPlan';
import { renderApp } from './helpers/renderApp';

beforeEach(() => {
  vi.useFakeTimers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

const design = readFileSync('docs/designs/retirement-planner.md', 'utf8');
const texts = ENTRIES.flatMap((e) =>
  [false, true].flatMap((single) => Object.values(entryText(e, single))),
);
const page = () => within(screen.getByRole('dialog', { name: 'How this works' }));
const open = () =>
  fireEvent.click(
    within(screen.getByRole('contentinfo')).getByRole('button', { name: 'How this works' }),
  );

describe('the entries', () => {
  it('are 14, each with its own id and every text', () => {
    expect(ENTRIES.length).toBe(14);
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(14);
    for (const t of texts) expect(t.trim()).not.toBe('');
  });

  it.each(ENTRIES.map((e) => [e.id, e] as const))(
    '%s names decisions in the design and a test that exists (HW9)',
    (_, e) => {
      expect(e.decisions.length).toBeGreaterThan(0);
      for (const id of e.decisions) {
        expect(design, id).toMatch(new RegExp(`^\\| \\**${id}\\** `, 'm'));
      }
      expect(readFileSync(e.proof.file, 'utf8')).toContain(e.proof.name);
    },
  );

  it('type no dollar amount or percentage, and give no advice', () => {
    for (const t of [...texts, ...JSON.stringify(HOW).split('","')]) {
      expect(t).not.toMatch(/\$|%|you should/i);
    }
  });

  it('read rule values that exist', () => {
    for (const t of texts) {
      for (const [, key] of t.matchAll(/\{([\w.]+)\}/g)) expect(defaultsByKey()[key!]).toBeTruthy();
    }
  });

  it('say what would push an "either" each way (HW3)', () => {
    for (const e of ENTRIES.filter((x) => x.direction === 'either')) {
      for (const single of [false, true]) {
        const { life } = entryText(e, single);
        expect(life, e.id).toMatch(/\bmore\b/i);
        expect(life, e.id).toMatch(/\bless\b/i);
      }
    }
  });
});

describe('the page', () => {
  it('shows every entry with its direction, and no unfilled value', () => {
    renderApp(completePlan());
    open();
    for (const e of ENTRIES) {
      const card = within(page().getByRole('article', { name: e.title }));
      expect(card.getByText(DIRECTIONS[e.direction])).toBeTruthy();
    }
    expect(document.querySelector('.how')!.textContent).not.toMatch(/[{}]|not set/);
  });

  it('shows a rule value the plan has changed', () => {
    const d = setAt(completePlan(), 'ruleOverrides', {
      'planning.survivor_spending': { value: 0.65, taxYear: 2026 },
    });
    renderApp(d);
    open();
    expect(page().getByText(/roughly 65% of what a couple spends/)).toBeTruthy();
  });

  it('has its own words for one person', () => {
    const d = completePlan();
    renderApp({
      ...d,
      spouses: [d.spouses[0]!],
      accounts: d.accounts.filter((a) => a.owner === 0),
    });
    open();
    const text = document.querySelector('.how')!.textContent!;
    expect(text).toContain('You die at the age you set');
    expect(text).not.toMatch(/both work|one of you|each of you|the last of you|first death/i);
  });

  it('covers the app, takes focus, and gives it back on Close', () => {
    renderApp(completePlan());
    const link = within(screen.getByRole('contentinfo')).getByRole('button', {
      name: 'How this works',
    });
    link.focus();
    fireEvent.click(link);
    expect(document.querySelector('.app')!.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(page().getByRole('heading', { name: HOW.title }));
    fireEvent.click(page().getByRole('button', { name: 'Close' }));
    expect(document.querySelector('.app')!.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(link);
  });

  it('closes with Escape and with Back', () => {
    renderApp(completePlan());
    open();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    open();
    act(() => void vi.advanceTimersByTime(10));
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens from Results, and keeps the chosen chart and an unapplied slider move', () => {
    const { store } = renderApp(completePlan());
    act(() => store.getState().setView('results'));
    act(() => void vi.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole('tab', { name: 'Tax by spouse' }));
    const slider = screen.getAllByRole('slider')[0] as HTMLInputElement;
    const moved = String(Number(slider.value) + Number(slider.step || 1));
    fireEvent.change(slider, { target: { value: moved } });
    fireEvent.click(
      within(document.querySelector<HTMLElement>('.assumptions')!).getByRole('button', {
        name: 'How this works',
      }),
    );
    fireEvent.click(page().getByRole('button', { name: 'Close' }));
    expect((screen.getAllByRole('slider')[0] as HTMLInputElement).value).toBe(moved);
    expect(screen.getByRole('tab', { name: 'Tax by spouse' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });
});

describe('the "Why?" links (HW6)', () => {
  const results = (plan = completePlan()) => {
    const app = renderApp(plan, { stressTests: true });
    act(() => app.store.getState().setView('results'));
    act(() => void vi.advanceTimersByTime(1000));
    return app;
  };
  const why = (scope: HTMLElement) => scope.querySelector<HTMLElement>('.why-link')!;
  const title = (id: string) => ENTRIES.find((e) => e.id === id)!.title;
  /** Follows a link: the page opens with that entry marked and its heading focused. */
  const follow = (link: HTMLElement, id: string) => {
    // "Why?", or the topic's own name (UX21); the label says both what shows and the entry.
    const label = link.getAttribute('aria-label')!;
    expect(label.startsWith(link.textContent!)).toBe(true);
    expect(label.endsWith(title(id))).toBe(true);
    fireEvent.click(link);
    expect(document.activeElement).toBe(page().getByRole('heading', { name: title(id) }));
    expect(document.querySelector('.how-entry.here')!.textContent).toContain(title(id));
    fireEvent.click(page().getByRole('button', { name: 'Close' }));
  };

  it('cover every warning code, and name entries that exist', () => {
    expect(Object.keys(LINKS.warnings).sort()).toEqual([...ORDER].sort());
    const ids = new Set<string>(['none', ...ENTRIES.map((e) => e.id)]);
    for (const to of [
      ...Object.values(LINKS.goals),
      ...Object.values(LINKS.tests),
      ...Object.values(LINKS.warnings),
      LINKS.estateInvestLoan,
    ]) {
      expect(ids.has(to)).toBe(true);
    }
  });

  it('open the entry from each goal and from a stress test', () => {
    results();
    const goals = [...document.querySelectorAll<HTMLElement>('.goal-card')];
    expect(goals.map((g) => why(g).textContent)).toEqual([
      'If savings run out',
      'Tax at the last death',
      'Why?',
    ]);
    follow(why(goals[0]!), 'borrowing_covers');
    follow(why(goals[1]!), 'tax_at_death');
    follow(why(goals[2]!), 'harsh_tests');
    fireEvent.click(screen.getByRole('tab', { name: 'Bad timing' }));
    follow(why(screen.getByRole('tabpanel')), 'harsh_tests');
    // Back on the same chart.
    expect(screen.getByRole('tab', { name: 'Bad timing' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('show on a warning only when an entry answers it', () => {
    const { store } = results();
    const warnings = store.getState().result!.warnings;
    expect(warnings.length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Warnings/ }));
    for (const w of warnings) {
      const item = document.querySelector<HTMLElement>(`[data-warning="${w.id}"]`)!;
      const to = LINKS.warnings[w.code];
      const link = item.querySelector<HTMLElement>('.why-link');
      if (link) expect(link.textContent).not.toBe('Why?');
      if (to === 'none') expect(link).toBeNull();
      else follow(link!, to);
    }
  });

  it('show on the Estate chart only while money borrowed to invest is owed', () => {
    const home = (investNom?: number) =>
      setAt(completePlan(), 'ownedAssets', [
        {
          id: 'home-1',
          kind: 'home',
          name: 'Home',
          owner: 'joint',
          owned: 'now',
          valueToday: 900_000,
          growth: { mode: 'inflation' },
          borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06, ...(investNom && { investNom }) },
        },
      ]);
    results(home());
    fireEvent.click(screen.getByRole('tab', { name: 'Estate' }));
    expect(within(screen.getByRole('tabpanel')).queryByRole('button', { name: /^Why/ })).toBeNull();
    cleanup();
    results(home(50_000));
    fireEvent.click(screen.getByRole('tab', { name: 'Estate' }));
    follow(why(screen.getByRole('tabpanel')), 'invest_loan_kept');
  });
});

describe('what happens at a death (UX20)', () => {
  const openFromEstate = (plan: PlanDraft) => {
    const app = renderApp(plan);
    act(() => app.store.getState().setView('estate'));
    fireEvent.click(screen.getByRole('button', { name: /^How tax, benefits and probate work/ }));
  };

  it('opens from Estate at its own part, with the probate rule from the config', () => {
    openFromEstate(completePlan());
    expect(document.activeElement!.textContent).toBe(HOW.deathFirstTitle);
    const part = document.querySelector('.how-entry.here')!.textContent!;
    expect(part).toContain(HOW.deathLastTitle);
    expect(part).toMatch(/Ontario probate is [\d.]+% of the estate’s value above \$[\d,]+\./);
    expect(part).not.toMatch(/[{}]/);
  });

  it('has only "At your death" for one person', () => {
    const d = completePlan();
    openFromEstate({
      ...d,
      spouses: [d.spouses[0]!],
      accounts: d.accounts.filter((a) => a.owner === 0),
    });
    expect(document.activeElement!.textContent).toBe(HOW.deathLastTitleSingle);
    expect(page().queryByText(HOW.deathFirstTitle)).toBeNull();
  });
});

describe('"In your plan" (HW8)', () => {
  const bare = (): PlanDraft => ({
    ...completePlan(),
    ownedAssets: [],
    futureEvents: [],
    accounts: completePlan().accounts.filter((a) => a.type !== 'nonreg'),
  });
  const alone = (d: PlanDraft): PlanDraft => ({
    ...d,
    spouses: [d.spouses[0]!],
    accounts: d.accounts.filter((a) => a.owner === 0),
  });
  const set = (d: PlanDraft, edits: [string, unknown][]) =>
    edits.reduce((x, [path, value]) => setAt(x, path, value), d);
  const home = {
    id: 'home-1',
    kind: 'home',
    name: 'Home',
    owner: 'joint',
    owned: 'now',
    valueToday: 900_000,
    growth: { mode: 'inflation' },
  };

  it('is off when the plan has nothing an entry describes', () => {
    const d = set(bare(), [
      ['spouses.0.retirementYear', 2026],
      ['spouses.1.retirementYear', 2028],
      ['spouses.0.cppAt65Today', 1000],
      ['spouses.1.cppAt65Today', 900],
    ]);
    expect(d.spouses.map((s) => s.retirementYear! - s.birthYear!)).toEqual([65, 65]);
    for (const e of ENTRIES.filter((x) => !ALWAYS.has(x.id))) {
      expect(markFor(e.id, d), e.id).toBeNull();
    }
    for (const id of ALWAYS) expect(markFor(id, d), id).toBeTruthy();
  });

  it.each<[string, Parameters<typeof markFor>[0], [string, unknown][], string]>([
    [
      'early retirement',
      'cpp_entered',
      [['spouses.0.retirementYear', 2021]],
      'Alex stops work at 60 and Sam stops work at ',
    ],
    [
      'a blank CPP',
      'cpp_entered',
      [
        ['spouses.0.cppAt65Today', null],
        ['spouses.0.cppAtStartToday', null],
      ],
      'Alex’s CPP is blank, so the plan uses the average.',
    ],
    [
      'both working',
      'working_years',
      [
        ['spouses.0.retirementYear', 2030],
        ['spouses.1.retirementYear', 2029],
      ],
      'You both work until 2029.',
    ],
    [
      'care',
      'spending_steps',
      [['spouses.1.care', { years: 3, monthlyToday: 5000 }]],
      'Care costs are entered for ',
    ],
    ['a home', 'property_tax', [['ownedAssets', [home]]], 'A home.'],
    [
      'a HELOC',
      'borrowing_covers',
      [['ownedAssets', [{ ...home, borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06 } }]]],
      'A HELOC on Home.',
    ],
    [
      'a loan to invest',
      'invest_loan_kept',
      [
        [
          'ownedAssets',
          [{ ...home, borrowing: { kind: 'heloc', limitPct: 0.5, rate: 0.06, investNom: 50_000 } }],
        ],
      ],
      'You owe $50,000 that was borrowed to invest.',
    ],
    [
      'future costs, earliest first',
      'all_or_nothing',
      [
        [
          'ownedAssets',
          [
            home,
            {
              ...home,
              id: 'cottage-1',
              kind: 'cottage',
              name: 'Lake place',
              owned: { purchaseWhen: { age: 75, spouse: 0 }, priceToday: 300_000 },
              valueToday: undefined,
            },
          ],
        ],
        [
          'futureEvents',
          [
            {
              id: 'ev-1',
              kind: 'renovation',
              assetId: 'home-1',
              when: { year: 2030 },
              costToday: 1,
              addsToValueToday: 0,
            },
          ],
        ],
      ],
      'Renovating Home in 2030, and 1 more after it.',
    ],
    [
      'a policy that ends first',
      'insurance_pays',
      [
        [
          'futureEvents',
          [
            {
              id: 'ev-1',
              kind: 'life_insurance',
              insured: 0,
              amount: 1,
              premiumYear: 1,
              endAge: 75,
            },
          ],
        ],
      ],
      'Alex’s policy ends at 75, before the age set for Alex’s death.',
    ],
    [
      'a policy for life',
      'insurance_pays',
      [
        [
          'futureEvents',
          [{ id: 'ev-1', kind: 'life_insurance', insured: 0, amount: 1, premiumYear: 1 }],
        ],
      ],
      'A life insurance policy.',
    ],
    [
      'the Early death test',
      'harsh_tests',
      [
        [
          'futureEvents',
          [{ id: 'ev-1', kind: 'life_insurance', insured: 0, amount: 1, premiumYear: 1 }],
        ],
      ],
      '4 tests run.',
    ],
    ['three tests', 'harsh_tests', [], '3 tests run.'],
  ])('names %s', (_, id, edits, text) => {
    expect(markFor(id, set(bare(), edits))).toContain(text);
  });

  it('speaks to one person with no name', () => {
    const d = set(alone(bare()), [
      ['spouses.0.name', ''],
      ['spouses.0.retirementYear', 2030],
      ['spouses.0.birthYear', 1970],
      ['spouses.0.care', { years: 2, monthlyToday: 5000 }],
    ]);
    expect(markFor('cpp_entered', d)).toContain('You stop work at 60.');
    expect(markFor('working_years', d)).toBe('You work until 2030.');
    expect(markFor('spending_steps', d)).toBe('Care costs are entered for you.');
  });

  it('works on a plan still being filled in', () => {
    const d = emptyPlan(bundledConfig(), TODAY);
    for (const e of ENTRIES) expect(() => markFor(e.id, d)).not.toThrow();
  });

  it('lists the marked entries at the top, and each goes to its entry', () => {
    renderApp(samplePlan(bundledConfig(), TODAY));
    open();
    const box = within(page().getByRole('region', { name: 'In your plan' }));
    const links = box.getAllByRole('button');
    expect(links.length).toBeGreaterThan(2);
    expect(box.queryByRole('button', { name: /Returns and inflation/ })).toBeNull();
    fireEvent.click(links[1]!);
    expect(document.activeElement!.textContent).toBe(links[1]!.textContent);
    expect(document.querySelectorAll('.how-entry.here').length).toBe(1);
  });

  it('shows no marks with no plan', () => {
    renderApp(undefined, { firstRun: true });
    open();
    expect(page().queryByRole('region', { name: /In your plan/ })).toBeNull();
    expect(document.querySelector('.how-mark')).toBeNull();
  });

  it('names the open scenario when there are two or more', () => {
    const { store } = renderApp(samplePlan(bundledConfig(), TODAY));
    act(() => void store.getState().newScenario());
    const s = store.getState();
    expect(s.scenarios.length).toBe(2);
    open();
    const name = s.scenarios.find((e) => e.id === s.openScenarioId)!.name;
    expect(page().getByRole('region', { name: `In your plan: ${name}` })).toBeTruthy();
  });
});
