import { describe, expect, it } from 'vitest';
import { CHECK_ORDER, evaluate, FS_RATIO, passesAll, type Fudge } from './suspects';

describe('suspects', () => {
  it('relativity passes every check, with no knob to turn', () => {
    const e = evaluate('relativity');
    expect(passesAll(e)).toBe(true);
    expect(e.ratio).toBeCloseTo(0.75, 2);
  });

  it('Newton alone (every fudge at ×1) fails the mountain', () => {
    for (const f of ['speed', 'distance', 'lifetime'] as Fudge[]) {
      const e = evaluate(f, 1);
      expect(e.pass.mountain).toBe(false);
      expect(e.survivors).toBeLessThan(35);
    }
  });

  it('each fudge can be tuned to fit the mountain', () => {
    for (const f of ['speed', 'distance', 'lifetime'] as Fudge[]) {
      const e = evaluate(f, 9);
      expect(e.pass.mountain).toBe(true);
      expect(Math.abs(e.ratio - FS_RATIO)).toBeLessThan(0.1);
    }
  });

  it('no single fudge factor, anywhere from ×1 to ×40, passes all five checks', () => {
    for (const f of ['speed', 'distance', 'lifetime'] as Fudge[]) {
      for (let x = 0; x <= 1.6; x += 0.0005) {
        const e = evaluate(f, 10 ** x);
        expect(passesAll(e), `${f} ×${(10 ** x).toFixed(3)}`).toBe(false);
      }
    }
  });

  it('the lifetime fudge needs ×9 for the mountain but ×29.3 for CERN: the factor depends on speed', () => {
    expect(evaluate('lifetime', 9).pass.mountain).toBe(true);
    expect(evaluate('lifetime', 9).pass.cern).toBe(false);
    expect(evaluate('lifetime', 29.33).pass.cern).toBe(true);
    expect(evaluate('lifetime', 29.33).pass.mountain).toBe(false);
  });

  it('checks are listed in a fixed order', () => {
    expect(CHECK_ORDER).toHaveLength(5);
  });
});
