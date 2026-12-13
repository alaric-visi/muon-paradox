/**
 * URL parameters, mainly for testing and profiling:
 *
 *   ?seed=7        deterministic randomness (muon decay times, stars, …)
 *   &t=0.6         pause at this fraction of the 15 km descent
 *   &frame=1       0 Earth, 1 muons, 2 compare
 *   &cam=side      wide | side | rider | ground | planet | seen
 *   &energy=4      muon energy in GeV
 *   &rel=0         relativity off
 *   &still         freeze for screenshots: no grain, no animation, fixed resolution
 *   &fps           show a frame-rate and resolution overlay
 */
const q = new URLSearchParams(location.search);
const num = (k: string): number | null => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);

export const params = {
  seed: num('seed'),
  t: num('t'),
  frame: num('frame'),
  cam: q.get('cam'),
  energy: num('energy'),
  relOff: q.get('rel') === '0',
  still: q.has('still'),
  fps: q.has('fps'),
};

/** Replace Math.random with a seeded generator (mulberry32), so every load is identical. */
export function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
