import { expect, openSettled, test } from './fixtures';

test('the skip link is the first tab stop and lands on the main content', async ({ page }) => {
  await openSettled(page, '/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to Content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('the home page reaches the API through the RPC client', async ({ page }) => {
  await openSettled(page, '/');
  await expect(page.getByRole('heading', { name: 'API Health' })).toBeVisible();
  await expect(page.getByText('Hello from Cloudflare Workers edge!')).toBeVisible();
});

test('an unknown URL renders the not-found page and links home', async ({ page }) => {
  await openSettled(page, '/no-such-page');
  await expect(page.getByRole('heading', { level: 1, name: 'Page Not Found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back Home' }).click();
  await expect(page).toHaveURL(/\/$/);
});
