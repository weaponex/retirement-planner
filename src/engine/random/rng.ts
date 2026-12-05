// A small seeded random number generator for the range of outcomes (Stage R,
// R5): mulberry32 for uniform draws and Box–Muller for standard normal ones.
// The same seed always gives the same sequence. The numbers below are the
// published constants of mulberry32 and splitmix32.

export interface Rng {
  /** A uniform draw in [0, 1). */
  next(): number;
  /** A standard normal draw. */
  normal(): number;
}

const UINT32 = 0x100000000;
const GOLDEN = 0x9e3779b9;
const MIX_A = 0x85ebca6b;
const MIX_B = 0xc2b2ae35;
const SHIFT_16 = 16;
const SHIFT_13 = 13;
const MULBERRY_STEP = 0x6d2b79f5;
const SHIFT_15 = 15;
const SHIFT_7 = 7;
const OR_61 = 61;
const SHIFT_14 = 14;
/** Box–Muller: r = sqrt(−2 ln u). */
const MINUS_TWO = -2;

/** Mixes a seed and a run number into a new 32-bit seed (splitmix32), so runs are independent. */
export function runSeed(seed: number, run: number): number {
  let z = (seed + Math.imul(run + 1, GOLDEN)) >>> 0;
  z = Math.imul(z ^ (z >>> SHIFT_16), MIX_A) >>> 0;
  z = Math.imul(z ^ (z >>> SHIFT_13), MIX_B) >>> 0;
  return (z ^ (z >>> SHIFT_16)) >>> 0;
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  let spare: number | undefined;
  const next = () => {
    a = (a + MULBERRY_STEP) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> SHIFT_15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> SHIFT_7), t | OR_61);
    return ((t ^ (t >>> SHIFT_14)) >>> 0) / UINT32;
  };
  const normal = () => {
    if (spare !== undefined) {
      const s = spare;
      spare = undefined;
      return s;
    }
    // 1 − next() is in (0, 1], so the log is finite.
    const u = 1 - next();
    const v = next();
    const r = Math.sqrt(MINUS_TWO * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
  return { next, normal };
}
