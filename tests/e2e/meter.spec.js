// The frame-rate graph is for us: on previews, never on the public site unless asked for.
import { test, expect } from './support/lab.js';

const PATH = '/experiments/light-harp/';
const chip = (page) => page.getByRole('button', { name: 'Frame rate' });

test('on a preview, a chip beside Theory opens the graph', async ({ page, lab }) => {
  await lab.open(PATH, 'webgl');
  await expect(chip(page)).toHaveText(/^\d+ fps$/);
  await chip(page).click();
  const panel = page.getByRole('region', { name: 'Frame rate details' });
  await expect(panel).toContainText(/\d+ fps, slowest moments \d+ fps/);
  await expect(panel).toContainText('WebGL 2');
  await chip(page).click();
  await expect(panel).toBeHidden();
});

test('visitors of the public site never see it, unless the address asks', async ({ page, baseURL }) => {
  await page.route('https://someone.github.io/**', async (route) => {
    const u = new globalThis.URL(route.request().url());
    const r = await fetch(new globalThis.URL(u.pathname, baseURL));
    await route.fulfill({ status: r.status, contentType: r.headers.get('content-type') ?? undefined, body: Buffer.from(await r.arrayBuffer()) });
  });
  for (const [query, count] of [['?webgl', 0], ['?webgl&fps', 1]]) {
    await page.goto(`https://someone.github.io${PATH}${query}`);
    await page.waitForSelector('html[data-lab-ready]', { state: 'attached', timeout: 40000 });
    await expect(chip(page)).toHaveCount(count);
  }
});
