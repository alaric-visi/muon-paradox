import { expect, test } from '@playwright/test';
import { noErrors, open, text } from './helpers';

test("Earth's frame: 1.44 lifetimes, 15 km of atmosphere", async ({ page }) => {
  const errors = await open(page, '/');
  expect(await text(page, '#invN')).toBe('1.44');
  expect(await text(page, '#gD')).toBe('15.0 km');
  await expect(page.locator('#frames [data-f="0"]')).toHaveAttribute('aria-pressed', 'true');
  await noErrors(errors);
});

test("Muons' frame: same 1.44 lifetimes, 948 m of atmosphere, Earth 805 km thick", async ({ page }) => {
  const errors = await open(page, '/?frame=1&still');
  expect(await text(page, '#invN')).toBe('1.44');
  expect(await text(page, '#gD')).toBe('948 m');
  expect(await text(page, '#fD')).toContain('805 km thick');
  await noErrors(errors);
});

test('Relativity off: 22.8 lifetimes, Newton', async ({ page }) => {
  const errors = await open(page, '/?rel=0');
  expect(await text(page, '#invN')).toBe('22.8');
  await expect(page.locator('#inv')).toHaveClass(/newton/);
  await noErrors(errors);
});

test('Compare, 1 TeV, muon’s eye and the whole planet all render', async ({ page }) => {
  for (const url of ['/?frame=2', '/?energy=1000&frame=1', '/?cam=seen', '/?frame=1&cam=planet&energy=1000']) {
    const errors = await open(page, url);
    await noErrors(errors);
  }
  await open(page, '/?cam=seen');
  await expect(page.locator('#seenCap')).toBeVisible();
  expect(await text(page, '#seenTxt')).toContain('Penrose–Terrell');
});

test('Every tour step opens, and the tour exits cleanly', async ({ page }) => {
  const errors = await open(page, '/#tour-1');
  for (let i = 1; i <= 10; i++) {
    await expect(page.locator('#tourN')).toHaveText(`Step ${i} of 10`);
    if (i < 10) await page.keyboard.press('ArrowRight');
  }
  await expect(page.locator('#tourH')).toHaveText('The fine print');
  await page.locator('#tourF').click(); // Explore
  await expect(page.locator('#tour')).toBeHidden();
  await noErrors(errors);
});

test('Suspects board: every fudge breaks something; relativity fits everything', async ({ page }) => {
  const errors = await open(page, '/');
  await page.keyboard.press('s');
  for (const s of ['speed', 'distance', 'lifetime']) {
    await page.locator(`#susTabs [data-s="${s}"]`).click();
    await page.locator('#susK').evaluate((e: HTMLInputElement) => {
      e.value = '0.954'; // ×9: fits the mountain
      e.dispatchEvent(new Event('input'));
    });
    await expect(page.locator('#susVerdict')).toContainText('Fits the mountain, but breaks');
  }
  await page.locator('#susTabs [data-s="relativity"]').click();
  await expect(page.locator('#susVerdict')).toContainText('Fits every measurement');
  await expect(page.locator('#susChecks .bad')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#board')).toBeHidden();
  await expect(page.locator('#rel')).toHaveText('Relativity on');
  await noErrors(errors);
});

test('Spacetime diagram, help, clean view and certificate', async ({ page }) => {
  const errors = await open(page, '/?energy=1000');
  await page.keyboard.press('d');
  await expect(page.locator('#st')).toBeVisible();
  await page.keyboard.press('?');
  await expect(page.locator('#help')).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await page.keyboard.press('h');
  await expect(page.locator('#stage')).toHaveClass(/clean/);
  await page.keyboard.press('h');
  await page.keyboard.press('g');
  await expect(page.locator('#cert')).toHaveAttribute('open', '');
  await expect(page.locator('#certImg')).toHaveAttribute('src', /^data:image\/png/);
  await expect(page.locator('#certImg')).toHaveAttribute('alt', /1\.35 km thick/);
  await noErrors(errors);
});

test('Scrubbing pauses the run and reports both clocks', async ({ page }) => {
  const errors = await open(page, '/?seed=1');
  await page.locator('#scrub').evaluate((e: HTMLInputElement) => {
    e.value = '700';
    e.dispatchEvent(new Event('input'));
    e.dispatchEvent(new Event('change'));
  });
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play');
  await expect(page.locator('#scrub')).toHaveAttribute('aria-valuetext', /Earth time .* muon time/);
  await noErrors(errors);
});
