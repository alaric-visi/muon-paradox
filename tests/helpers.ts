import { expect, type Page } from '@playwright/test';

/** Open a URL, collect console errors, and wait until fonts and the first frames are ready. */
export async function open(page: Page, url = '/'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true, null, { timeout: 90_000 });
  return errors;
}

export const text = (page: Page, sel: string) => page.locator(sel).first().innerText();

export async function noErrors(errors: string[]): Promise<void> {
  expect(errors, errors.join('\n')).toEqual([]);
}
