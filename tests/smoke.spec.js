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

test('main inline game script parses and exposes shared state', async ({ page }) => {
  const syntaxErrors = [];
  page.on('pageerror', error => {
    if (error.name === 'SyntaxError') syntaxErrors.push(error.message);
  });

  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

  expect(await page.evaluate(() => Boolean(window.state && typeof window.state === 'object'))).toBeTruthy();
  expect(syntaxErrors).toEqual([]);
});

test('market UI does not use an undeclared bare state binding', async ({ request }) => {
  const response = await request.get('/market-ui.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();

  expect(source).toContain('window.state');
  expect(source).not.toMatch(/(^|[^.\\w$])state\\s*\\./m);
});
