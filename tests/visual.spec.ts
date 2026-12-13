import { expect, test } from '@playwright/test';
import { open } from './helpers';

/**
 * Screenshot comparisons of frozen scenes (?seed, ?t, ?still make them deterministic).
 * Baselines depend on the GPU and fonts, so each machine records its own on the first run
 * (updateSnapshots: 'missing'); later runs compare against them.
 */
const STATES: [string, string][] = [
  ['earth-side', '/?seed=7&t=0.45&cam=side&still'],
  ['muons-side', '/?seed=7&t=0.45&frame=1&cam=side&still'],
  ['compare', '/?seed=7&t=0.45&frame=2&still'],
  ['newton', '/?seed=7&t=0.45&rel=0&cam=side&still'],
  ['muon-eye', '/?seed=7&t=0.3&cam=seen&still'],
  ['pancake-1tev', '/?seed=7&t=0.2&frame=1&cam=planet&energy=1000&still'],
];

for (const [name, url] of STATES) {
  test(`looks right: ${name}`, async ({ page }) => {
    await open(page, url);
    await page.waitForTimeout(500);
    await expect(page.locator('#stage')).toHaveScreenshot(`${name}.png`);
  });
}
