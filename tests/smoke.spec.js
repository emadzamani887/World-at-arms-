const { test, expect } = require('@playwright/test');

test('main game page loads with Persian right-to-left document settings', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

  await expect(page).toHaveTitle('WorldInWar 1936');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('body')).toBeVisible();
});

test('admin page is served by the project', async ({ request }) => {
  const response = await request.get('/admin.html');
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('text/html');
});
