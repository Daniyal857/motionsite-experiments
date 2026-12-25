// Light Harp: strumming, tapping, keyboard, the Play button, readable words, calm version.
import { test, expect } from './support/lab.js';

const URL = '/experiments/light-harp/';
const HELD = 'webgl&freeze&t=5';
const rung = (page, since) => page.evaluate((t) => __lab.strings().filter((s) => s.last >= t).length, since);
/** Light behind the words, as the brightest 1 % of relative luminance. */
const behindWords = async (page) => {
  const png = (await page.screenshot({ clip: await page.locator('#words').boundingBox() })).toString('base64');
  return page.evaluate(async (data) => {
    const im = new Image();
    im.src = `data:image/png;base64,${data}`;
    await im.decode();
    const g = new OffscreenCanvas(im.width, im.height).getContext('2d');
    g.drawImage(im, 0, 0);
    const px = g.getImageData(0, 0, im.width, im.height).data;
    const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const lum = [];
    for (let i = 0; i < px.length; i += 20) lum.push(0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]));
    return lum.sort((a, b) => a - b)[Math.floor(lum.length * 0.99)];
  }, png);
};
const sweep = async (page, y, from, to, steps = 12) => {
  await page.mouse.move(from, y);
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(from + ((to - from) * i) / steps, y);
    await page.evaluate(() => __lab.frame(1));
  }
};

test('moving across the strings rings each one, even over the words', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  const s = await page.evaluate(() => __lab.strings());
  expect(s.length % 2).toBe(1);
  expect(await rung(page, 5)).toBe(0);
  const inside = s.filter((q) => q.x * 720 > 345 && q.x * 720 < 935).length;
  await sweep(page, 360, 340, 940); // straight through the headline
  expect(inside).toBeGreaterThan(2);
  expect(await rung(page, 5)).toBe(inside);
});

test('strings reach past both sides at every size', async ({ page, lab }) => {
  for (const [width, height] of [[1440, 900], [390, 664], [844, 390], [2560, 1080]]) {
    await page.setViewportSize({ width, height });
    await lab.open(URL, HELD);
    const x = await page.evaluate(() => __lab.strings().map((s) => s.x));
    expect(x[0], `${width}×${height} left`).toBeLessThan(0);
    expect(x.at(-1), `${width}×${height} right`).toBeGreaterThan(width / height);
  }
});

test('a tap plays the blade under the finger', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  const { i, x } = await page.evaluate(() => {
    const s = __lab.strings();
    const i = (s.length - 1) / 2 - 2;
    return { i, x: (s[i].x + s[i + 1].x) / 2 };
  });
  await page.mouse.click(x * 720, 360);
  const last = await page.evaluate(() => __lab.strings().map((q) => q.last));
  expect(last[i]).toBeGreaterThanOrEqual(5);
  expect(last.filter((t) => t >= 5)).toHaveLength(1);
});

test('keyboard: choose, pluck and strum', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.getByRole('button', { name: 'Play it' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('group', { name: /Light harp, \d+ strings/ })).toBeFocused();
  const mid = (await page.evaluate(() => __lab.harp())).chosen;
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  expect(await page.evaluate((i) => __lab.strings()[i].last, mid + 1)).toBeGreaterThanOrEqual(5);
  await page.keyboard.press('Shift+ArrowRight');
  await page.evaluate(() => __lab.frame(60));
  const n = await page.evaluate(() => __lab.strings().length);
  expect(await rung(page, 5)).toBe(n - mid - 1);
  await page.keyboard.press('Home');
  expect((await page.evaluate(() => __lab.harp())).chosen).toBe(0);
});

test('the words stay readable during a hard, fast sweep', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.addStyleTag({ content: '.words > * { opacity: 0 !important }' });
  for (let k = 0; k < 4; k++) {
    await sweep(page, 330, k % 2 ? 1150 : 130, k % 2 ? 130 : 1150, 8);
    // White needs the light behind it at or below 0.183 for 4.5:1.
    expect(await behindWords(page)).toBeLessThan(0.183);
  }
});

test('"Play it" strums every string and turns sound on, but respects a visitor who turned it off', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&motion=full');
  const play = page.getByRole('button', { name: 'Play it' });
  const sound = page.getByRole('button', { name: 'Sound', exact: true });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await play.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => __lab.sound.count), { timeout: 15_000 }).toBeGreaterThan(6);
  await sound.click();
  await play.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('idle demo: a light strums by itself, and never again once someone has played', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&freeze&t=6');
  await page.evaluate(() => __lab.frame(120));
  expect((await page.evaluate(() => __lab.harp())).ghost).toBe(true);
  expect(await rung(page, 6.2)).toBeGreaterThan(1);
  await page.mouse.click(300, 600);
  await page.evaluate(() => __lab.frame(1));
  expect((await page.evaluate(() => __lab.harp())).ghost).toBe(false);
  await page.evaluate(() => __lab.frame(60 * 21));
  expect((await page.evaluate(() => __lab.harp())).ghost).toBe(false);
});

test('reduced motion: nothing moves until it is played, then strings only light up', async ({ page, lab }) => {
  const canvas = page.locator('canvas[data-lab-canvas]');
  await lab.open(URL, 'webgl&freeze&t=1&motion=reduce');
  const a = await canvas.screenshot();
  await page.evaluate(() => __lab.seek(8));
  expect((await canvas.screenshot()).equals(a)).toBe(true);
  await page.evaluate(() => (__lab.pluck(3, 0.05), __lab.frame(8)));
  expect((await canvas.screenshot()).equals(a)).toBe(false);
});

test('touch: sideways strums; up and down is left to the page', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(`${URL}?webgl&freeze&t=3`);
  await page.waitForSelector('html[data-lab-ready="1"]', { state: 'attached' });
  await expect(page.locator('#harp')).toHaveCSS('touch-action', 'pan-y');
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 60, 560);
  for (let x = 80; x <= 340; x += 20) await touch('touchMove', x, 560);
  await touch('touchEnd');
  expect(await rung(page, 3)).toBeGreaterThan(1);
  await ctx.close();
});

test('the Theory panel changes the colours and the angle; the words stay readable in every one', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.keyboard.press('t');
  await expect(page.getByRole('radio', { name: 'Cobalt' })).toBeChecked();
  for (const angle of ['Upright', 'Leaning']) await page.getByRole('radio', { name: angle }).check();
  await page.getByRole('radio', { name: 'Upright' }).check();
  expect(await page.evaluate(() => __lab.harp().angle)).toBe('upright');
  await page.addStyleTag({ content: '.words > *, .lab-scrim, .lab-theory { opacity: 0 !important }' });
  for (const colour of ['Ember', 'Violet', 'Jade']) {
    await page.getByRole('radio', { name: colour }).check({ force: true });
    await page.evaluate(() => (__lab.strum(0.05, 0.02), __lab.frame(20)));
    expect(await behindWords(page), colour).toBeLessThan(0.183);
  }
});

test('a string chosen on a wide page still works after shrinking to a phone', async ({ page, lab }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await lab.open(URL, HELD);
  await page.locator('#harp').focus();
  await page.keyboard.press('End');
  const before = await page.evaluate(() => __lab.strings().length);
  await page.setViewportSize({ width: 390, height: 664 });
  await expect.poll(() => page.evaluate(() => __lab.strings().length)).toBeLessThan(before);
  await page.keyboard.press('Space');
  expect(await rung(page, 5)).toBe(1);
});

test('a new keyboard strum replaces the one still playing', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.locator('#harp').focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press(i % 2 ? 'Shift+ArrowLeft' : 'Shift+ArrowRight');
  const { queued, n } = await page.evaluate(() => ({ queued: __lab.harp().queued, n: __lab.strings().length }));
  expect(queued).toBeLessThanOrEqual(n);
});

test('no WebGL on a small sideways phone: the headline never covers the notice', async ({ page, lab }) => {
  for (const [width, height] of [[667, 375], [1280, 720], [390, 664]]) {
    await page.setViewportSize({ width, height });
    await lab.open(URL, 'nogl', { ready: ['fallback'] });
    const head = await page.locator('.hero h2').boundingBox();
    const card = await page.locator('.lab-nogl-banner').boundingBox();
    if (head) expect(head.y + head.height, `${width}×${height}`).toBeLessThanOrEqual(card.y);
  }
});
