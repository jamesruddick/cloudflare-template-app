import { test as base, expect, type Page } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(
      url => url.hostname !== 'localhost',
      route => route.abort(),
    );
    await use(page);
  },
});

export { expect };

export async function openSettled(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.locator('#main').waitFor();
  await page.evaluate(() => document.fonts.ready);
}
