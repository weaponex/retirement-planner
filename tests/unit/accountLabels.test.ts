// Each account's year row carries its type and owner for that year, and the
// money moved in or out on January 1, so the charts and the audit workbook
// label an account by what it is, not by the id it was made with (E13).
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import { balanceRows, drawdownRows } from '../../src/ui/charts/data';
import type { YearRow } from '../../src/engine/types';
import { couplePlan } from './helpers/couplePlan';

const options = { revision: 1, appVersion: 't', today: new Date(2026, 5, 1) };

/** Alex's LIRA becomes a LIF at 66 with the 50% unlock; Alex dies first. */
function rows(): YearRow[] {
  const p = couplePlan();
  p.accounts = p.accounts.map((a) => (a.id === 'lira-0-1' ? { ...a, lifUnlock50: true } : a));
  return runPlan(p, options).plan.rows;
}

describe('account labels (E13)', () => {
  const r = rows();
  const at = (year: number) => r.find((x) => x.year === year)!;

  it('moves the unlocked half on January 1, out of the LIF and into the RRSP', () => {
    const unlock = at(2027);
    expect(unlock.accounts['lira-0-1']!.type).toBe('lif');
    const out = unlock.accounts['lira-0-1']!.movedInNom;
    expect(out).toBeLessThan(0);
    expect(unlock.accounts['rrsp-0-1']!.movedInNom).toBeCloseTo(-out, 6);
  });

  it("rolls every account forward: last year's end plus the move is January 1", () => {
    for (let i = 1; i < r.length; i++) {
      for (const [id, a] of Object.entries(r[i]!.accounts)) {
        const prevEnd = r[i - 1]!.accounts[id]?.endNom ?? 0;
        expect(prevEnd + a.movedInNom).toBeCloseTo(a.startNom, 4);
      }
      const moved = Object.values(r[i]!.accounts).reduce((s, a) => s + a.movedInNom, 0);
      expect(moved).toBeCloseTo(0, 4);
    }
  });

  it("labels the deceased's LIF as the survivor's RRIF after the first death", () => {
    const death = r.find((x) => !x.spouse[0].alive)!.year;
    const lif = at(death).accounts['lira-0-1']!;
    expect([lif.type, lif.owner]).toEqual(['rrif', 1]);
    expect(at(2030).accounts['lira-0-1']!.owner).toBe(0);
  });
});

describe('chart groups follow the year’s type (E13)', () => {
  // Alex's LIRA is a DC pension; after his death it is Sam's RRIF.
  const p = couplePlan();
  p.accounts = p.accounts.map((a) => (a.id === 'lira-0-1' ? { ...a, dcPension: true } : a));
  const r = runPlan(p, options).plan.rows;
  const pensionIds = new Set(['lira-0-1']);
  const same = (v: number) => v;
  const death = r.find((x) => !x.spouse[0].alive)!.year;

  it('counts the pension in its own band while it is locked, and as RRSP/RRIF after', () => {
    const before = drawdownRows(r, same, pensionIds).find((x) => x.year === death - 1)!;
    const after = drawdownRows(r, same, pensionIds).find((x) => x.year === death)!;
    const lif = (y: number) => r.find((x) => x.year === y)!.accounts['lira-0-1']!;
    expect(before.groups.pension.start).toBeCloseTo(lif(death - 1).startNom, 4);
    expect(after.groups.pension.start).toBe(0);
    expect(after.groups.locked.start).toBe(0);
    const balances = balanceRows(r, same, pensionIds).find((x) => x.year === death)!;
    expect(balances.pension).toBe(0);
    expect(balances.registered).toBeGreaterThan(lif(death).endNom - 1);
  });
});
