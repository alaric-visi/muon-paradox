/**
 * Coordinates for the spacetime diagram, kept free of drawing so they can be tested.
 *
 * Earth-frame coordinates, in km: x is height measured from the muons' birth point
 * (so the ground is at x = −H), and t is time × c (so light moves at 45°).
 * The muons' worldline is x = −βt.
 */

/** A frame to draw in: a boost of the Earth frame by blend k (0 Earth, 1 muons). */
export interface DiagramFrame {
  relativistic: boolean;
  /** Velocity of this frame relative to Earth, downwards, as a fraction of c. */
  b: number;
  /** Its Lorentz factor (1 for Galilean). */
  g: number;
}

/**
 * Blend between Earth (k = 0) and the muons (k = 1). With relativity, blend the rapidity,
 * so every intermediate picture is itself a genuine inertial frame.
 */
export function frameAt(k: number, beta: number, relativistic: boolean): DiagramFrame {
  if (!relativistic) return { relativistic, b: k * beta, g: 1 };
  const eta = k * Math.atanh(beta);
  return { relativistic, b: Math.tanh(eta), g: Math.cosh(eta) };
}

/** Earth-frame event (x, t) in frame f. */
export function toFrame(f: DiagramFrame, x: number, t: number): [number, number] {
  if (!f.relativistic) return [x + f.b * t, t];
  return [f.g * (x + f.b * t), f.g * (t + f.b * x)];
}

/** Frame-f event (x′, t′) back in Earth's frame. */
export function fromFrame(f: DiagramFrame, x: number, t: number): [number, number] {
  if (!f.relativistic) return [x - f.b * t, t];
  return [f.g * (x - f.b * t), f.g * (t - f.b * x)];
}

/** The muons land: Earth-frame event. */
export const landing = (H: number, beta: number): [number, number] => [-H, H / beta];

/**
 * Earth-frame time (× c, km) on the ground clock at the event frame f calls simultaneous
 * with the muons' birth. 0 for Earth's frame; βH for the muons' (relativity of simultaneity).
 */
export const groundTimeAtBirth = (f: DiagramFrame, H: number): number => (f.relativistic ? f.b * H : 0);

/** The ground's Earth-frame time at which frame f says its "now" line through t′ crosses the ground. */
export function groundTimeAt(f: DiagramFrame, H: number, tPrime: number): number {
  if (!f.relativistic) return tPrime;
  // t′ = g (t + b x) with x = −H
  return tPrime / f.g + f.b * H;
}

/** Bounds that keep the birth, the landing and the ground at the moment of birth in view. */
export function fitBox(f: DiagramFrame, H: number, beta: number) {
  const pts = [toFrame(f, 0, 0), toFrame(f, ...landing(H, beta)), toFrame(f, -H, groundTimeAtBirth(f, H))];
  const xs = pts.map((p) => p[0]);
  const ts = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), t0: Math.min(...ts), t1: Math.max(...ts) };
}

/** A "nice" axis step (1, 2 or 5 × 10ⁿ) giving about `count` ticks across `range`. */
export function niceStep(range: number, count = 4): number {
  const raw = range / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
