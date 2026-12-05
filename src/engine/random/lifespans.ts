// Random death ages for the range of outcomes (Stage R; design: Range of
// outcomes, R3, R4): CPM2014 pensioner mortality, improved year by year with
// the CPM Improvement Scale B (generational), the 2030 rates applying to every
// later year. FP Canada's survival table rests on the same basis.
import type { Config } from '../config/load';
import { planObject } from '../config/read';
import type { Rng } from './rng';

/** The table's base year: its rates are for the start of 2014. */
const BASE_YEAR = 2014;

interface Scale {
  fromYear: number;
  toYear: number;
  male: Record<string, number[]>;
  female: Record<string, number[]>;
}

export type Sex = 'F' | 'M';

/** q(sex, age, year): the chance of dying within `year` at `age`. */
export type Mortality = (sex: Sex, age: number, year: number) => number;

export function mortality(cfg: Config): Mortality {
  const base = {
    M: planObject<Record<string, number>>(cfg, 'planning.mortality.cpm2014.male'),
    F: planObject<Record<string, number>>(cfg, 'planning.mortality.cpm2014.female'),
  };
  const scale = planObject<Scale>(cfg, 'planning.mortality.cpm_b');
  const ages = Object.keys(base.M).map(Number);
  const first = Math.min(...ages);
  const last = Math.max(...ages);
  const cache = new Map<string, number>();
  return (sex, age, year) => {
    if (age >= last) return 1;
    const a = Math.max(first, Math.floor(age));
    const key = `${sex}${a}:${year}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const rates = (sex === 'M' ? scale.male : scale.female)[String(a)] ?? [];
    let q = (sex === 'M' ? base.M : base.F)[String(a)] ?? 1;
    for (let y = BASE_YEAR + 1; y <= year; y++) {
      const i = Math.min(y, scale.toYear) - scale.fromYear;
      q *= 1 - (rates[i] ?? 0);
    }
    const out = Math.min(1, Math.max(0, q));
    cache.set(key, out);
    return out;
  };
}

/**
 * A death age drawn from `q` for someone born in `birthYear`, alive at the
 * start of `fromYear`: each year a uniform draw below q ends the life that
 * year (alive through it, like the plan's death year).
 */
export function drawDeathAge(
  q: Mortality,
  rng: Rng,
  sex: Sex,
  birthYear: number,
  fromYear: number,
): number {
  for (let year = fromYear; ; year++) {
    const age = year - birthYear;
    if (rng.next() < q(sex, age, year)) return age;
  }
}

/**
 * The age by which the chance of still being alive has fallen to `share`
 * or below, for someone `age` at the start of `year` (used to check the
 * tables against FP Canada's 25% ages).
 */
export function survivalAge(q: Mortality, sex: Sex, age: number, year: number, share: number) {
  let alive = 1;
  for (let k = 0; ; k++) {
    alive *= 1 - q(sex, age + k, year + k);
    if (alive <= share) return age + k;
  }
}
