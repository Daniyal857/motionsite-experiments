// Break the Ice: melting, freezing again, breath, keyboard, touch, readable words, calm version.
import { test, expect } from './support/lab.js';
import { createGlass } from '../../experiments/break-the-ice/glass.js';

const URL = '/experiments/break-the-ice/';
const HELD = 'webgl&freeze&t=5';
const ice = (page, x, y) => page.evaluate(([a, b]) => __lab.ice(a, b), [x, y]);
const behindWords = async (page) => {
  const boxes = await page.evaluate(() => [...document.querySelectorAll('.hero h2, .hero p')].map((e) => e.getBoundingClientRect().toJSON()));
  const worst = [];
  for (const { x, y, width, height } of boxes) {
    const png = (await page.screenshot({ clip: { x, y, width, height } })).toString('base64');
    worst.push(
      await page.evaluate(async (data) => {
        const im = new Image();
        im.src = `data:image/png;base64,${data}`;
        await im.decode();
        const g = new OffscreenCanvas(im.width, im.height).getContext('2d');
        g.drawImage(im, 0, 0);
        const px = g.getImageData(0, 0, im.width, im.height).data;
        const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        const lum = [];
        for (let i = 0; i < px.length; i += 12) lum.push(0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]));
        return lum.sort((a, b) => a - b)[Math.floor(lum.length * 0.99)];
      }, png),
    );
  }
  return Math.max(...worst);
};

test('a hand melts the ice where it passes, and only there; the ice grows back', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  const [w, h] = [1280, 720];
  const before = await ice(page, 0.5, 0.82);
  const far = await ice(page, 1.5, 0.12);
  expect(before).toBeGreaterThan(0.5);
  await page.mouse.move(0.3 * h, 0.18 * h);
  for (let i = 1; i <= 16; i++) {
    await page.mouse.move((0.3 + i * 0.025) * h, 0.18 * h);
    await page.evaluate(() => __lab.frame(1));
  }
  await page.evaluate(() => __lab.frame(20));
  expect(await ice(page, 0.5, 0.82)).toBeLessThan(0.15);
  expect(await ice(page, 1.5, 0.12)).toBeGreaterThanOrEqual(far - 0.02);
  await page.mouse.move(w - 2, h - 2);
  await page.evaluate(() => __lab.frame(60 * 20));
  expect(await ice(page, 0.5, 0.82)).toBeGreaterThan(before * 0.8);
});

test('the opening wipes a hint once, and not after someone has touched the glass', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&freeze&t=1.5');
  const spot = [0.35, 0.21];
  const before = await ice(page, ...spot);
  await page.evaluate(() => __lab.seek(2.6));
  expect(await ice(page, ...spot)).toBeLessThan(before * 0.5);
  await lab.open(URL, 'webgl&freeze&t=1.5');
  await page.mouse.click(1200, 80);
  await page.evaluate(() => __lab.frame(66));
  expect(await ice(page, ...spot)).toBeGreaterThan(before * 0.8);
});

test('the words stay clear and readable, frozen or melted, at every size', async ({ page, lab }) => {
  for (const [width, height] of [[1440, 900], [390, 664], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await lab.open(URL, HELD);
    await page.addStyleTag({ content: '.words > * { opacity: 0 !important }' });
    expect(await behindWords(page), `${width}×${height} frozen`).toBeLessThan(0.183);
    await page.evaluate(() => (__lab.breathe(), __lab.frame(60)));
    expect(await behindWords(page), `${width}×${height} melted`).toBeLessThan(0.183);
  }
});

test('"Breathe on it" clears a big patch and turns sound on', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&motion=full');
  await expect.poll(() => page.evaluate(() => __lab.ice()), { timeout: 20_000 }).toBeGreaterThan(0.56); // frozen over
  const before = await page.evaluate(() => __lab.ice());
  await page.getByRole('button', { name: 'Breathe on it' }).click();
  await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => __lab.ice()), { timeout: 20_000 }).toBeLessThan(before * 0.8);
});

test('keyboard: arrows move a warm hand, Space breathes', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.getByRole('button', { name: 'Breathe on it' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('group', { name: /Frosted window/ })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.evaluate(() => __lab.frame(30));
  const m = (await page.evaluate(() => __lab.window())).marker;
  expect(await ice(page, m.x, m.y)).toBeLessThan(0.3);
  const before = await page.evaluate(() => __lab.ice());
  await page.keyboard.press('Space');
  await page.evaluate(() => __lab.frame(140)); // in, out, then it melts
  expect(await page.evaluate(() => __lab.ice())).toBeLessThan(before * 0.9);
});

test('touch: a sideways swipe melts; up and down is left to the page', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(`${URL}?webgl&freeze&t=5`);
  await page.waitForSelector('html[data-lab-ready="1"]', { state: 'attached' });
  await expect(page.locator('#pane')).toHaveCSS('touch-action', 'pan-y');
  const before = await ice(page, 0.3, 0.85);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 80, 100);
  for (let x = 100; x <= 320; x += 20) {
    await touch('touchMove', x, 100);
    await page.evaluate(() => __lab.frame(2));
  }
  await touch('touchEnd');
  await page.evaluate(() => __lab.frame(15));
  expect(await ice(page, 0.3, 0.85)).toBeLessThan(before * 0.4);
  await ctx.close();
});

test('reduced motion: a still window that still melts, without drops', async ({ page, lab }) => {
  const canvas = page.locator('canvas[data-lab-canvas]');
  await lab.open(URL, 'webgl&freeze&t=1&motion=reduce');
  expect(await page.evaluate(() => __lab.ice())).toBeGreaterThan(0.4);
  const a = await canvas.screenshot();
  await page.evaluate(() => __lab.seek(8));
  expect((await canvas.screenshot()).equals(a)).toBe(true);
  await page.evaluate(() => (__lab.melt(0.5, 0.85, 0.2), __lab.frame(40)));
  expect(await ice(page, 0.5, 0.85)).toBeLessThan(0.3);
  expect((await page.evaluate(() => __lab.window())).drops).toBe(0);
});

test('after a breath the glass fogs; a finger writes a thin line in it, without melting', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  expect(await page.evaluate(() => __lab.fog())).toBe(0);
  await page.evaluate(() => (__lab.breathe(), __lab.frame(150)));
  const fog = (x, y) => page.evaluate(([a, b]) => __lab.fog(a, b), [x, y]);
  const y = 0.8; // above the words
  const line = [0.8, y];
  const beside = [0.8, y - 0.05];
  expect(await fog(...line)).toBeGreaterThan(0.3);
  await page.mouse.move(0.7 * 720, (1 - y) * 720);
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move((0.7 + i * 0.02) * 720, (1 - y) * 720);
    await page.evaluate(() => __lab.frame(1));
  }
  expect(await fog(...line)).toBeLessThan(0.1);
  expect(await fog(...beside)).toBeGreaterThan(0.25);
});

test('a double tap knocks frost off the glass', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  const spot = [0.3, 0.7];
  expect(await ice(page, ...spot)).toBeGreaterThan(0.5);
  await page.mouse.dblclick(0.3 * 720, 0.3 * 720);
  await page.evaluate(() => __lab.frame(1));
  expect(await ice(page, ...spot)).toBeLessThan(0.1);
  expect((await page.evaluate(() => __lab.window())).flakes).toBeGreaterThan(5);
  await page.evaluate(() => __lab.frame(150));
  expect((await page.evaluate(() => __lab.window())).flakes).toBe(0);
});

test('a quick sweep along the bottom hails a car, and its light never flashes', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  expect((await page.evaluate(() => __lab.window())).car).toBe(false);
  await page.mouse.move(150, 650);
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(150 + i * 120, 650);
    await page.evaluate(() => __lab.frame(1));
  }
  expect((await page.evaluate(() => __lab.window())).car).toBe(true);
  // Brightness of the lower right corner over the whole pass (4.4 s). Three opposing changes a second
  // for that long would be 26; a car should cause one rise and one fall, plus whatever the hand did.
  const values = [];
  for (let i = 0; i < 22; i++) {
    const png = (await page.screenshot({ clip: { x: 900, y: 420, width: 340, height: 260 } })).toString('base64');
    values.push(
      await page.evaluate(async (d) => {
        const im = new Image();
        im.src = `data:image/png;base64,${d}`;
        await im.decode();
        const g = new OffscreenCanvas(1, 1).getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, 0, 0, 1, 1);
        const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
        return (0.2126 * r + 0.7152 * gr + 0.0722 * b) / 255;
      }, png),
    );
    await page.evaluate(() => __lab.frame(12));
  }
  let turns = 0;
  let from = values[0];
  let dir = 0;
  for (const v of values) {
    if (Math.abs(v - from) > 0.05) {
      const d = Math.sign(v - from);
      if (d !== dir) turns++;
      dir = d;
      from = v;
    } else if (Math.sign(v - from) === dir) from = v;
  }
  expect(turns).toBeLessThanOrEqual(4);
});

test('no WebGL: the top bar has its own background, so its text stays readable', async ({ page, lab }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await lab.open(URL, 'nogl', { ready: ['fallback'] });
  expect(await page.locator('.lab-bar').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toMatch(/, 0\)$|transparent/);
});

test('holding still breathes on that spot', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.mouse.move(250, 200);
  await page.mouse.down();
  await page.evaluate(() => __lab.frame(130));
  await page.mouse.up();
  expect(await page.evaluate(() => __lab.fog())).toBeGreaterThan(0.02);
});

test('water: beads form where ice melts, grow, and some let go and run', async ({ page, lab }) => {
  await lab.open('/experiments/break-the-ice/', 'webgl&freeze&t=5');
  const seen = { running: 0, largest: 0 };
  for (let i = 0; i < 24; i++) {
    await page.mouse.move(900 + i * 12, 220 + Math.sin(i / 4) * 60);
    await page.evaluate(() => __lab.frame(4));
    const w = await page.evaluate(() => __lab.window());
    seen.running = Math.max(seen.running, w.running);
    seen.largest = Math.max(seen.largest, w.largest);
  }
  const { drops } = await page.evaluate(() => __lab.window());
  expect(drops).toBeGreaterThan(25);
  expect(drops).toBeLessThanOrEqual(220);
  expect(seen.running).toBeGreaterThan(0);
  expect(seen.running).toBeLessThan(drops / 2); // most of them hold on
  expect(seen.largest).toBeLessThan(0.025);
});

test('a breath costs about as much as a quiet moment, so the frame rate holds', () => {
  const glass = createGlass();
  glass.resize(2.1, [{ x: 1.05, y: 0.55, w: 0.4, h: 0.05 }]);
  glass.reset();
  const time = (act) => {
    const each = [];
    for (let i = 0; i < 80; i++) {
      const t = performance.now();
      act();
      glass.step(1 / 60, 0.085, 1, Math.random, false);
      each.push(performance.now() - t);
    }
    return each.sort((a, b) => a - b)[40];
  };
  time(() => {}); // warm up
  const quiet = time(() => {});
  const mist = time(() => glass.mist({ x: 1.05, y: 0.5 }, 0.95, 0.03));
  const thaw = time(() => glass.thaw({ x: 1.05, y: 0.5 }, 0.65, 0.95));
  expect(Math.max(mist, thaw) / quiet).toBeLessThan(6); // was 13 when the fog's edge was worked out every time
});
