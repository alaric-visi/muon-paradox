/**
 * The alternatives to relativity, as one-knob modifications of Newton's survival sum
 *   survival = exp(−distance ÷ (speed × lifetime))
 * scored against real measurements. Kept free of rendering so the claim
 * "no single fudge fits everything; relativity does, with no knob" is unit-tested.
 */
import { C, lorentzGamma, TAU0 } from './physics';

export type Fudge = 'speed' | 'distance' | 'lifetime';
export type Suspect = Fudge | 'relativity';

/** Frisch & Smith, Am. J. Phys. 31, 342 (1963): speed-selected muons counted at the top of Mount Washington and at sea level. */
export const FRISCH_SMITH = {
  top: 563,
  bottom: 408,
  /** Height difference between the two stations, km. */
  drop: 1.907,
  /** Selected speed, as a fraction of c (they quote 0.9950–0.9954). */
  beta: 0.995,
};
/** Bailey et al., Nature 268, 301 (1977): muons circulating in CERN's storage ring. */
export const CERN = { gamma: 29.33, life: 64.42 };

export const FS_RATIO = FRISCH_SMITH.bottom / FRISCH_SMITH.top;
/** One standard deviation of the measured ratio, from counting statistics. */
export const FS_SIGMA = FS_RATIO * Math.sqrt(1 / FRISCH_SMITH.bottom + 1 / FRISCH_SMITH.top);

export type CheckId = 'mountain' | 'speed' | 'height' | 'rest' | 'cern';
export const CHECK_ORDER: CheckId[] = ['mountain', 'speed', 'height', 'rest', 'cern'];

export interface Evaluation {
  /** Predicted fraction surviving the Mount Washington drop. */
  ratio: number;
  /** Predicted survivors at sea level, out of Frisch & Smith's 563. */
  survivors: number;
  /** Speed of the Frisch & Smith muons in this model, in units of c. */
  speed: number;
  /** Height of the mountain in this model, km. */
  drop: number;
  /** Lifetime of a muon at rest in this model, μs. */
  restLife: number;
  /** Lifetime of CERN's γ = 29.33 muons in this model, μs. */
  cernLife: number;
  pass: Record<CheckId, boolean>;
}

const close = (a: number, b: number, tol: number) => Math.abs(a - b) / b <= tol;

/** Evaluate one suspect. k is the fudge factor (ignored for relativity, which has none). */
export function evaluate(s: Suspect, k = 1): Evaluation {
  const fs = FRISCH_SMITH;
  const speed = s === 'speed' ? fs.beta * k : fs.beta;
  const drop = s === 'distance' ? fs.drop / k : fs.drop;
  const restLife = s === 'lifetime' ? TAU0 * k : TAU0;
  // Lifetime of a muon moving with Lorentz factor g, in this model.
  const lifeAt = (g: number) => (s === 'relativity' ? TAU0 * g : restLife);
  const travel = drop / (speed * C);
  const ratio = Math.exp(-travel / lifeAt(lorentzGamma(fs.beta)));
  const cernLife = lifeAt(CERN.gamma);
  return {
    ratio,
    survivors: fs.top * ratio,
    speed,
    drop,
    restLife,
    cernLife,
    pass: {
      mountain: Math.abs(ratio - FS_RATIO) <= 2 * FS_SIGMA,
      speed: speed < 1,
      height: close(drop, fs.drop, 0.01),
      rest: close(restLife, TAU0, 0.01),
      cern: close(cernLife, CERN.life, 0.01),
    },
  };
}

export const passesAll = (e: Evaluation): boolean => CHECK_ORDER.every((id) => e.pass[id]);

/** Slider position (0–1.6) to fudge factor (×1 to ×40), logarithmic. */
export const sliderToFudge = (x: number): number => 10 ** x;
