/**
 * Physics of the muon paradox, kept free of rendering so it can be tested.
 * Units throughout: kilometres, microseconds and GeV, so c ≈ 0.3 km/μs.
 */

/** Speed of light in km/μs. */
export const C = 0.299792458;
/** Muon mean lifetime at rest, μs. */
export const TAU0 = 2.1969811;
/** Muon rest energy mc², GeV. */
export const MUON_MC2 = 0.1056583755;
/** Altitude where the muons are made, km. */
export const HKM = 15;
/** Earth's mean diameter, km. */
export const EARTH_D = 12742;

/** The energy slider is log10(E / GeV): 0 is 1 GeV, 3 is 1 TeV. */
export const sliderToEnergy = (s: number): number => 10 ** s;
export const energyToSlider = (gev: number): number => Math.log10(gev);

export const lorentzGamma = (beta: number): number => 1 / Math.sqrt(1 - beta * beta);
/** γ = E / mc² (E is the total energy). */
export const gammaFromEnergy = (gev: number): number => Math.max(1, gev / MUON_MC2);
export const betaFromGamma = (gamma: number): number => Math.sqrt(1 - 1 / (gamma * gamma));
/** 1 − β, computed without cancellation so it stays accurate at TeV energies. */
export const betaDeficit = (gamma: number): number => 1 / (gamma * gamma) / (1 + betaFromGamma(gamma));

/** The textbook example: v = 0.998c. */
export const TEXTBOOK_ENERGY = lorentzGamma(0.998) * MUON_MC2;

/** Both frames' bookkeeping for one muon energy. */
export interface Accounts {
  energy: number;
  gamma: number;
  beta: number;
  /** How far below c the muons are, km/s. */
  deficitKmS: number;
  /** Trip time on Earth's clocks, μs. */
  earthTrip: number;
  /** The muon lifetime as Earth measures it (γτ), μs. */
  dilatedLife: number;
  /** Atmosphere depth as the muons measure it (H/γ), km. */
  contractedDepth: number;
  /** Trip time on the muon's own clock, μs. */
  muonTrip: number;
  /** The trip measured in muon lifetimes. The same in both frames. */
  lifetimes: number;
  /** The same, if there were no relativity. */
  newtonLifetimes: number;
  /** Distance covered in one mean lifetime, Earth's frame (γβcτ), km. */
  reachEarth: number;
  /** Distance the Earth moves in one mean lifetime, muons' frame (βcτ), km. Also Newton's reach. */
  reachMuon: number;
  /**
   * Relativity of simultaneity: at the moment a muon is born at the top of the atmosphere,
   * the muons' frame says the ground clock already reads βH/c, μs.
   */
  groundClockLead: number;
  /** Earth's thickness along the motion in the muons' frame, km. */
  earthThickness: number;
  /** Fraction expected to reach the ground with relativity: e^−lifetimes. */
  survival: number;
  /** Fraction expected without relativity. */
  newtonSurvival: number;
}

export function accounts(gamma: number): Accounts {
  const beta = betaFromGamma(gamma);
  const v = beta * C;
  const earthTrip = HKM / v;
  const dilatedLife = gamma * TAU0;
  const contractedDepth = HKM / gamma;
  const muonTrip = contractedDepth / v;
  const lifetimes = muonTrip / TAU0;
  const newtonLifetimes = earthTrip / TAU0;
  return {
    energy: gamma * MUON_MC2,
    gamma,
    beta,
    deficitKmS: betaDeficit(gamma) * C * 1e6,
    earthTrip,
    dilatedLife,
    contractedDepth,
    muonTrip,
    lifetimes,
    newtonLifetimes,
    reachEarth: gamma * v * TAU0,
    reachMuon: v * TAU0,
    groundClockLead: (beta * HKM) / C,
    earthThickness: EARTH_D / gamma,
    survival: Math.exp(-lifetimes),
    newtonSurvival: Math.exp(-newtonLifetimes),
  };
}

/**
 * Reading of Earth's ground clock as the muons' frame describes it, after the muons'
 * own clocks have advanced by tau μs: it starts ahead by βH/c and then runs slow by γ.
 */
export const groundClockInMuonFrame = (a: Accounts, tau: number): number => a.groundClockLead + tau / a.gamma;

/** Draw a random decay time (μs, in the muon's own frame) from the exponential distribution. */
export const sampleDecayTime = (rand: () => number = Math.random): number => -TAU0 * Math.log(1 - rand());

/** Earth's mean radius, km. */
export const EARTH_R = EARTH_D / 2;

/**
 * Relativistic aberration for an observer moving straight towards a source region.
 * k = √((1+β)/(1−β)) is the Doppler factor. A direction at angle θ from the line of
 * motion (in Earth's frame) is seen at θ′ with tan(θ′/2) = tan(θ/2) / k.
 * The half-angle form stays accurate even when 1 − β is ~10⁻⁹.
 */
export const dopplerK = (gamma: number): number => Math.sqrt((1 + betaFromGamma(gamma)) / betaDeficit(gamma));
export const aberrate = (theta: number, k: number): number => 2 * Math.atan(Math.tan(theta / 2) / k);

/** Angular radius of the real Earth seen from altitude h km, at rest. */
export const earthAngularRadius = (hKm: number): number => Math.asin(EARTH_R / (EARTH_R + Math.max(hKm, 1e-3)));
