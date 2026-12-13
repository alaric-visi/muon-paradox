import { describe, expect, it } from 'vitest';
import { accounts, C, gammaFromEnergy, HKM, TEXTBOOK_ENERGY } from './physics';
import { fitBox, frameAt, groundTimeAt, groundTimeAtBirth, landing, niceStep, toFrame } from './spacetime';

const a = accounts(gammaFromEnergy(TEXTBOOK_ENERGY));
const H = HKM;

describe('spacetime diagram', () => {
  it('in the muons’ frame their worldline is vertical', () => {
    const f = frameAt(1, a.beta, true);
    for (const t of [1, 5, 15]) expect(toFrame(f, -a.beta * t, t)[0]).toBeCloseTo(0, 9);
    expect(f.g).toBeCloseTo(a.gamma, 9);
  });

  it('the interval (ct)² − x² is the same in every frame', () => {
    for (const k of [0, 0.3, 0.7, 1]) {
      const f = frameAt(k, a.beta, true);
      for (const [x, t] of [[-3, 7], [-15, 15.03], [2, 1], [-0.4, 0.66]]) {
        const [x2, t2] = toFrame(f, x, t);
        expect(t2 * t2 - x2 * x2).toBeCloseTo(t * t - x * x, 8);
      }
    }
  });

  it('the landing comes H/(γβ) after birth in the muons’ frame: the contracted trip', () => {
    const f = frameAt(1, a.beta, true);
    const [x, t] = toFrame(f, ...landing(H, a.beta));
    expect(x).toBeCloseTo(0, 9);
    expect(t / C).toBeCloseTo(a.muonTrip, 9);
  });

  it('the ground is H/γ away at the moment of birth, in the muons’ frame', () => {
    const f = frameAt(1, a.beta, true);
    const [x, t] = toFrame(f, -H, groundTimeAtBirth(f, H));
    expect(t).toBeCloseTo(0, 9);
    expect(-x).toBeCloseTo(a.contractedDepth, 9);
  });

  it('simultaneity: the muons’ "now" at birth meets the ground clock at βH/c', () => {
    expect(groundTimeAtBirth(frameAt(0, a.beta, true), H)).toBe(0);
    expect(groundTimeAtBirth(frameAt(1, a.beta, true), H) / C).toBeCloseTo(a.groundClockLead, 9);
    // …and when the muons land, every frame agrees the ground clock reads the Earth trip time.
    const f = frameAt(1, a.beta, true);
    const tL = toFrame(f, ...landing(H, a.beta))[1];
    expect(groundTimeAt(f, H, tL) / C).toBeCloseTo(a.earthTrip, 9);
  });

  it('without relativity, the flip is a Galilean shear: time untouched', () => {
    const f = frameAt(1, a.beta, false);
    expect(toFrame(f, -5, 7)).toEqual([-5 + a.beta * 7, 7]);
    expect(groundTimeAtBirth(f, H)).toBe(0);
  });

  it('the view box is about H across in Earth’s frame and H/γ in the muons’', () => {
    const e = fitBox(frameAt(0, a.beta, true), H, a.beta);
    expect(e.x1 - e.x0).toBeCloseTo(H, 6);
    const m = fitBox(frameAt(1, a.beta, true), H, a.beta);
    expect(m.x1 - m.x0).toBeCloseTo(a.contractedDepth, 6);
    expect(m.t1 - m.t0).toBeCloseTo(a.muonTrip * C, 6);
  });

  it('nice steps', () => {
    expect(niceStep(15)).toBe(5);
    expect(niceStep(0.95)).toBe(0.2);
    expect(niceStep(0.0016)).toBeCloseTo(0.0005, 12);
  });
});
