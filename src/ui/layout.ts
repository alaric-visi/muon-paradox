import { state } from '../state';

/** Right-hand cards that can cover the stage (one at a time: tour, or spacetime diagram). */
const RIGHT_CARDS = ['tour', 'st'];

/**
 * Work out how much of the stage's right edge is covered, so Compare can keep
 * the muons' half clear. Call after any card opens, closes or resizes.
 */
export function measureOcclusion(): void {
  let occ = 0;
  for (const id of RIGHT_CARDS) {
    const el = document.getElementById(id);
    if (!el || el.hidden) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.position !== 'absolute') continue;
    occ = Math.max(occ, el.offsetWidth + 32);
  }
  state.occludeRight = occ;
}
