// Liquid: jelly drum and shape stamps (docs/design/play-features.md §4.8).
import { test, expect } from './support/lab.js';

const URL = '/experiments/sdf-liquid/';
const F = 'webgl&freeze&t=11';
const liquid = (page) => page.evaluate(() => __lab.liquid());
const frame = (page, n) => page.evaluate((k) => __lab.frame(k), n);
const stamp = (page, name) => page.evaluate((s) => __lab.stamp(s), name);

test('tapping the liquid ripples (at most four at once); tapping beside it does nothing', async ({ page, lab }) => {
  await lab.open(URL, F);
  expect(await page.evaluate(() => __lab.tapLiquid(20, 300))).toBe(false);
  expect((await liquid(page)).ripples).toBe(0);
  expect(await page.evaluate(() => [0, 1, 2, 3, 4, 5].every((i) => __lab.tapLiquid(600 + i * 15, 340)))).toBe(true);
  await frame(page, 10);
  expect((await liquid(page)).ripples).toBe(4);
  await frame(page, 120);
  expect((await liquid(page)).ripples).toBe(0);
});

test('a stamp pours, holds 3 s and melts back; a second one morphs without going back to the blob', async ({ page, lab }) => {
  await lab.open(URL, F);
  await stamp(page, 'star');
  await expect(page.locator('#live')).toHaveText('Poured into a star.');
  await frame(page, 90);
  expect(await liquid(page)).toMatchObject({ s: 1, cur: 0 });
  await expect(page.getByRole('button', { name: 'Pour into a star' })).toHaveAttribute('aria-pressed', 'true');
  await stamp(page, 'heart');
  let low = 1;
  for (let i = 0; i < 12; i++) (await frame(page, 5), (low = Math.min(low, (await liquid(page)).s)));
  expect(low).toBe(1);
  expect(await liquid(page)).toMatchObject({ cur: 1, m: 1 });
  await frame(page, 60 * 6);
  expect(await liquid(page)).toMatchObject({ active: false, s: 0 });
  await expect(page.getByRole('button', { name: 'Pour into a heart' })).toHaveAttribute('aria-pressed', 'false');
});

test('by hand: a short tap drums, a hold squeezes and does not drum', async ({ page, lab }) => {
  await lab.open(URL, 'webgl');
  await page.waitForTimeout(500);
  await page.mouse.move(640, 370);
  await page.mouse.down();
  await expect.poll(async () => (await liquid(page)).k).toBeGreaterThan(0.35);
  const squash = (await liquid(page)).ripples;
  await page.mouse.up();
  expect(squash).toBeLessThanOrEqual(1); // at most the demo tap at 3.2 s
  await page.waitForTimeout(5000);
  expect((await liquid(page)).ripples).toBe(0);
  await expect(async () => {
    await page.mouse.click(640, 370);
    expect((await liquid(page)).ripples).toBeGreaterThan(0);
  }).toPass({ timeout: 10000 });
});

test('keyboard: 1–4 pour, J and Space drum, brackets select with a visible ring', async ({ page, lab }) => {
  await lab.open(URL, F);
  await page.keyboard.press(']');
  await frame(page, 1);
  await expect(page.locator('#sel')).toBeVisible();
  await expect(page.locator('#live')).toHaveText('Ring selected.');
  await page.keyboard.press('j');
  await page.keyboard.press('Space');
  await frame(page, 2);
  expect((await liquid(page)).ripples).toBe(2);
  await page.keyboard.press('3');
  await frame(page, 100);
  expect(await liquid(page)).toMatchObject({ s: 1, cur: 2 });
  await page.keyboard.press('Space');
  await frame(page, 2);
  expect((await liquid(page)).ripples).toBeGreaterThan(0);
});

test('left alone for 30 s it pours itself into a star; jumping there shows the same picture', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&freeze&t=32');
  expect(await liquid(page)).toMatchObject({ s: 1, cur: 0 });
  // The sculpture only: the CSS timer ring on the button may differ by a shade when redrawn.
  const clip = { x: 0, y: 56, width: 1280, height: 590 };
  const fresh = await page.screenshot({ clip });
  await page.evaluate(() => __lab.seek(40));
  await page.evaluate(() => __lab.seek(32));
  expect((await page.screenshot({ clip })).equals(fresh)).toBe(true);
});

test('reduced motion: no ripples, shapes still pour', async ({ page, lab }) => {
  await lab.open(URL, `${F}&motion=reduce`);
  await page.evaluate(() => __lab.tapLiquid(640, 340));
  await frame(page, 3);
  expect((await liquid(page)).ripples).toBe(0);
  await stamp(page, 'ring');
  await frame(page, 30);
  expect(await liquid(page)).toMatchObject({ s: 1, cur: 3, h: 0 });
});

for (const [w, h] of [[390, 664], [360, 640], [844, 390], [768, 1024], [1280, 720]]) {
  test(`${w}x${h}: the sculpture and the buttons fit`, async ({ page, lab }) => {
    await page.setViewportSize({ width: w, height: h });
    await lab.open(URL, 'webgl');
    const pause = await page.locator('.lab-pause').boundingBox();
    const boxes = await Promise.all((await page.locator('#stamps button').all()).map((b) => b.boundingBox()));
    for (const b of boxes) expect(b.width >= 48 && b.x >= 0 && b.x + b.width <= pause.x).toBe(true);
    // Any lit pixel in the outer 12 px (below the bar) would mean a cropped shape.
    for (const t of [0.9, 3, 10, 17, 21]) {
      await lab.open(URL, `webgl&freeze&t=${t}`);
      const png = (await page.locator('canvas[data-lab-canvas]').screenshot()).toString('base64');
      const lit = await page.evaluate(async (b64) => {
        const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
        const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
        c.drawImage(bmp, 0, 0);
        const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
        let n = 0;
        for (let y = 62; y < bmp.height; y++) for (const x of [2, 7, 12, bmp.width - 13, bmp.width - 8, bmp.width - 3]) {
          const i = (y * bmp.width + x) * 4;
          if (d[i] + d[i + 1] + d[i + 2] > 110) n++;
        }
        return n;
      }, png);
      expect(lit, `t=${t}`).toBe(0);
    }
  });
}
