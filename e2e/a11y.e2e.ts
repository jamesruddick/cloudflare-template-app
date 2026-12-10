import AxeBuilder from '@axe-core/playwright';
import { expect, openSettled, test } from './fixtures';

const PAGES = ['/', '/no-such-page'];
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [320, 1440]) {
    test(`every page passes WCAG 2.2 AA checks, ${colorScheme} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 900 });
      for (const path of PAGES) {
        await openSettled(page, path);
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
        expect(
          violations.map(v => `${path} ${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`),
          path,
        ).toEqual([]);
      }
    });
  }
}
