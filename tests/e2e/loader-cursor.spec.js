// The shared loader (src/lab/loader.js) and the custom cursors (src/lab/cursor.js).
import { test, expect } from './support/lab.js';
import { experiments } from './support/manifest.js';

const slow = (page, ms) =>
  page.route('**/assets/*.js', async (route) => {
    await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });

for (const exp of experiments) {
  test(`${exp.slug}: a slow load shows the loader, which leaves by itself`, async ({ page }) => {
    await slow(page, 900);
    await page.goto(`${exp.path}?webgl`);
    await expect(page.locator('.lab-loader')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-lab-ready', /.+/, { timeout: 60_000 });
    await expect(page.locator('.lab-loader')).toHaveCount(0, { timeout: 15_000 });
  });
}

test('test pages (?freeze, ?t) never show the loader', async ({ page }) => {
  await slow(page, 700);
  await page.goto(`${experiments[0].path}?webgl&freeze&t=1`);
  await page.waitForTimeout(500);
  await expect(page.locator('.lab-loader')).toHaveCount(0);
});

const OWN = { 'break-the-ice': '#pane', overgrown: '#plot', 'light-harp': '#harp' };
for (const [slug, area] of Object.entries(OWN)) {
  test(`${slug}: own cursor over the scene, the usual one over buttons and the bar`, async ({ page, lab }) => {
    await lab.open(`/experiments/${slug}/`, 'webgl&motion=full');
    const on = page.locator('.lab-cursor.on');
    await expect(on).toHaveCount(0);
    await page.mouse.move(200, 400);
    await page.mouse.move(230, 420);
    await expect(on).toHaveCount(1);
    await expect(page.locator(area)).toHaveCSS('cursor', 'none');
    // The point is exact.
    expect(await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.lab-cursor')).transform).e)).toBeCloseTo(230, 0);
    await page.getByRole('button', { name: 'Theory' }).hover();
    await expect(on).toHaveCount(0);
  });

  test(`${slug}: no custom cursor on touch screens`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(`/experiments/${slug}/?webgl`);
    await page.waitForSelector('html[data-lab-ready]', { state: 'attached' });
    await expect(page.locator('.lab-cursor')).toHaveCount(0);
    await ctx.close();
  });
}
