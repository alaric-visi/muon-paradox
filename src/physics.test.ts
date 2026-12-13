import { describe, expect, it } from 'vitest';
import {
  aberrate,
  dopplerK,
  earthAngularRadius,
  accounts,
  betaDeficit,
  betaFromGamma,
  C,
  gammaFromEnergy,
  groundClockInMuonFrame,
  HKM,
  lorentzGamma,
  TAU0,
  TEXTBOOK_ENERGY,
} from './physics';

describe('physics', () => {
  it('γ at 0.998c is about 15.8, and the textbook energy reproduces it', () => {
    expect(lorentzGamma(0.998)).toBeCloseTo(15.82, 2);
    expect(betaFromGamma(gammaFromEnergy(TEXTBOOK_ENERGY))).toBeCloseTo(0.998, 12);
  });

  it('1 − β stays accurate at TeV energies', () => {
    const g = gammaFromEnergy(1000);
    expect(g).toBeCloseTo(9464.5, 0);
    expect(betaDeficit(g)).toBeCloseTo(1 / (2 * g * g), 15);
  });

  it('both frames count the same number of lifetimes and predict the same survival', () => {
    for (const E of [1, TEXTBOOK_ENERGY, 4, 100, 1000]) {
      const a = accounts(gammaFromEnergy(E));
      expect(a.earthTrip / a.dilatedLife).toBeCloseTo(a.lifetimes, 12);
      expect(Math.exp(-a.muonTrip / TAU0)).toBeCloseTo(a.survival, 12);
      expect(a.contractedDepth * a.gamma).toBeCloseTo(HKM, 12);
      // The reach bar keeps its proportion to the atmosphere in both frames.
      expect(HKM / a.reachEarth).toBeCloseTo(a.contractedDepth / a.reachMuon, 12);
    }
  });

  it('the textbook numbers', () => {
    const a = accounts(lorentzGamma(0.998));
    expect(a.lifetimes).toBeCloseTo(1.44, 2);
    expect(a.newtonLifetimes).toBeCloseTo(22.8, 1);
    expect(a.reachEarth).toBeCloseTo(10.4, 1);
    expect(a.reachMuon * 1000).toBeCloseTo(657, 0);
    expect(a.earthThickness).toBeCloseTo(805, 0);
    expect(a.deficitKmS).toBeCloseTo(600, -1);
    expect(a.newtonSurvival).toBeLessThan(1e-9);
  });

  it("Earth's ground clock agrees on the landing event in both frames", () => {
    for (const E of [1, TEXTBOOK_ENERGY, 1000]) {
      const a = accounts(gammaFromEnergy(E));
      expect(groundClockInMuonFrame(a, a.muonTrip)).toBeCloseTo(a.earthTrip, 9);
      expect(a.groundClockLead).toBeCloseTo((a.beta * C * HKM) / C ** 2, 12);
    }
  });

  it('aberration: forward objects shrink by the Doppler factor, sideways ones swing forward', () => {
    const k = dopplerK(lorentzGamma(0.998));
    expect(k).toBeCloseTo(Math.sqrt(1.998 / 0.002), 6);
    expect(aberrate(0.001, k)).toBeCloseTo(0.001 / k, 8); // small angles scale by 1/k
    // 90° in Earth's frame appears at cos θ′ = β (the classic result)
    expect(Math.cos(aberrate(Math.PI / 2, k))).toBeCloseTo(0.998, 9);
    // 15 km up, the Earth fills about 172° at rest, but a 0.998c muon sees a disc about 6.8° across
    const a = earthAngularRadius(15);
    expect((2 * a * 180) / Math.PI).toBeCloseTo(172.4, 0);
    expect((2 * aberrate(a, k) * 180) / Math.PI).toBeCloseTo(6.8, 1);
    // Stable at 1 TeV
    expect(Number.isFinite(aberrate(a, dopplerK(gammaFromEnergy(1000))))).toBe(true);
  });
});
