import { expect, openSettled, test } from './fixtures';

const PAGES = ['/', '/no-such-page'];

for (const width of [375, 1440]) {
  test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await openSettled(page, path);
      expect([path, await page.evaluate(() => document.documentElement.scrollWidth)]).toEqual([path, width]);
    }
  });
}
