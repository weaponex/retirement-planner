// Random yearly returns for the range of outcomes (Stage R; design: Range of
// outcomes, R2, R9, R10). Each class's log return is normal with mean
// ln(1 + g), so the draws compound to the main plan's return g over many
// years; the classes move together through the Cholesky factor of the
// correlation table.
import { ASSET_CLASSES, type AssetClass } from '../config/keys';
import type { Config } from '../config/load';
import { planObject, planValue } from '../config/read';
import { planFee, type ClassReturns } from '../invest/returns';
import type { InvestingInputs } from '../types';
import type { Rng } from './rng';

/** The lower-triangular L with L·Lᵀ = m. Throws if m is not positive definite. */
export function cholesky(m: number[][]): number[][] {
  const n = m.length;
  const l = m.map(() => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = m[i]![j]!;
      for (let k = 0; k < j; k++) sum -= l[i]![k]! * l[j]![k]!;
      if (i === j) {
        if (sum <= 0) throw new Error('planning.random.correlation is not positive definite');
        l[i]![i] = Math.sqrt(sum);
      } else {
        l[i]![j] = sum / l[j]![j]!;
      }
    }
  }
  return l;
}

export interface ReturnModel {
  /** ln(1 + g) per class, in ASSET_CLASSES order. */
  logMean: number[];
  /** The log-scale volatility per class. */
  logSigma: number[];
  chol: number[][];
  fee: number;
}

/**
 * The plan's return model: g is each class's gross return in the main plan
 * (the user's override, else FP Canada's), v its yearly volatility, and the
 * log-scale volatility is sqrt(ln(1 + (v / (1 + g))²)).
 */
export function returnModel(cfg: Config, investing: InvestingInputs): ReturnModel {
  const vol = planObject<Record<AssetClass, number>>(cfg, 'planning.random.volatility');
  const corr = planObject<Record<AssetClass, Record<AssetClass, number>>>(
    cfg,
    'planning.random.correlation',
  );
  const gross = ASSET_CLASSES.map(
    (c) => investing.returnOverride?.[c] ?? planValue(cfg, `market.${c}.geometric_return`),
  );
  return {
    logMean: gross.map((g) => Math.log(1 + g)),
    logSigma: ASSET_CLASSES.map((c, i) => Math.sqrt(Math.log(1 + (vol[c] / (1 + gross[i]!)) ** 2))),
    chol: cholesky(ASSET_CLASSES.map((a) => ASSET_CLASSES.map((b) => corr[a][b]))),
    fee: planFee(cfg, investing),
  };
}

/** One year's correlated draws: each class's gross return less the plan's fee. */
export function drawReturns(model: ReturnModel, rng: Rng): ClassReturns {
  const z = ASSET_CLASSES.map(() => rng.normal());
  const out = {} as ClassReturns;
  ASSET_CLASSES.forEach((c, i) => {
    let x = 0;
    for (let k = 0; k <= i; k++) x += model.chol[i]![k]! * z[k]!;
    const gross = Math.exp(model.logMean[i]! + model.logSigma[i]! * x) - 1;
    out[c] = { total: gross - model.fee };
  });
  return out;
}
