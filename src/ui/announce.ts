/**
 * Screen-reader narration: one polite live region, plus a short description of the
 * 3D scene on the canvas itself (role="img").
 */
let canvas: HTMLElement | null = null;
let timer = 0;

export function setSceneElement(el: HTMLElement): void {
  canvas = el;
  el.setAttribute('role', 'img');
}

/** Say something politely, and use it as the current description of the scene. */
export function announce(text: string, describeScene = true): void {
  const region = document.getElementById('sr');
  if (!region) return;
  clearTimeout(timer);
  // Clear first so repeated identical messages are still read out.
  region.textContent = '';
  timer = window.setTimeout(() => (region.textContent = text), 60);
  if (describeScene && canvas) canvas.setAttribute('aria-label', text);
}

/** Announce after things settle (e.g. while dragging a slider). */
let debounce = 0;
export function announceLater(text: () => string, ms = 700): void {
  clearTimeout(debounce);
  debounce = window.setTimeout(() => announce(text()), ms);
}
