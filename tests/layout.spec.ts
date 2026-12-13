import { expect, test } from '@playwright/test';
import { open } from './helpers';

const SIZES: [number, number, boolean][] = [
  [1920, 1080, false],
  [1440, 900, false],
  [1366, 768, false],
  [1280, 720, false],
  [1200, 800, false],
  [1024, 768, false],
  [860, 1024, true],
  [390, 844, true],
];

for (const [w, h, touch] of SIZES) {
  test(`no HUD panels overlap at ${w}×${h}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    const page = await ctx.newPage();
    await open(page, '/?still');
    const overlaps = await page.evaluate(() => {
      const ids = ['titleCard', 'inv', 'frames', 'cams', 'gauge', 'flat', 'clocks', 'counts'];
      const boxes: [string, DOMRect][] = [];
      for (const id of ids) {
        const el = document.getElementById(id)!;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none') boxes.push([id, r]);
      }
      boxes.push(['dock', document.querySelector('.dock')!.getBoundingClientRect()]);
      const out: string[] = [];
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const [a, A] = boxes[i];
          const [b, B] = boxes[j];
          const ix = Math.min(A.right, B.right) - Math.max(A.left, B.left);
          const iy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
          if (ix > 4 && iy > 4) out.push(`${a} × ${b}`);
        }
      return out;
    });
    expect(overlaps).toEqual([]);
    await ctx.close();
  });
}
