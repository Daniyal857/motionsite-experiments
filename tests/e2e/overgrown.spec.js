// Overgrown: planting, blooming, typing a word, sharing it, keyboard, touch, calm version.
import { test, expect } from './support/lab.js';

const URL = '/experiments/overgrown/';
const HELD = 'webgl&freeze&t=5';
const garden = (page) => page.evaluate(() => __lab.garden());

test('it grows green by itself; flowers open only where a hand has been', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  const before = await garden(page);
  expect(before.life).toBeGreaterThan(0.4);
  expect(before.open).toBe(0);
  expect(before.flowers).toBeGreaterThan(80);
  await page.mouse.move(280, 330);
  for (let i = 1; i <= 14; i++) {
    await page.mouse.move(280 + i * 14, 330 + (i % 2) * 40);
    await page.evaluate(() => __lab.frame(3));
  }
  await page.evaluate(() => __lab.frame(20));
  const after = await garden(page);
  expect(after.open).toBeGreaterThan(3);
  expect(after.open).toBeLessThan(after.flowers * 0.7);
});

test('typing plants a new word, puts it in the address and in the heading', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.getByRole('textbox', { name: 'Your word' }).fill('Afiniti');
  await expect.poll(async () => (await garden(page)).word).toBe('Afiniti');
  await expect(page.locator('#grown')).toHaveText('Afiniti');
  expect(new globalThis.URL(page.url()).searchParams.get('word')).toBe('Afiniti');
  expect((await garden(page)).open).toBe(0);
  await page.getByRole('button', { name: 'Bloom' }).click();
  await page.evaluate(() => __lab.frame(330)); // a short shower, then the wave
  const g = await garden(page);
  expect(g.open).toBeGreaterThan(g.flowers * 0.95);
  // Pressing it again: rain folds the flowers, then they open once more.
  await page.getByRole('button', { name: 'Bloom' }).click();
  await page.evaluate(() => __lab.frame(60));
  expect((await garden(page)).open).toBeLessThan(g.flowers * 0.2);
  await page.evaluate(() => __lab.frame(300));
  expect((await garden(page)).open).toBeGreaterThan(g.flowers * 0.95);
});

test('a shared address opens with its word; markup and long words are tamed', async ({ page, lab }) => {
  await lab.open(URL, `${HELD}&word=${encodeURIComponent('<b>Hello</b> wonderful')}`);
  const { word, extent } = await garden(page);
  expect(word).not.toMatch(/[<>/]/);
  expect([...word].length).toBeLessThanOrEqual(12);
  expect(await page.locator('#grown b').count()).toBe(0);
  expect(extent.left).toBeGreaterThan(-1280 / 720 / 2);
  expect(extent.right).toBeLessThan(1280 / 720 / 2);
});

test('the word fits the screen at every size', async ({ page, lab }) => {
  for (const [width, height] of [[1440, 900], [390, 664], [844, 390]]) {
    for (const word of ['I', 'Grow', 'MMMMMMMMMMMM']) {
      await page.setViewportSize({ width, height });
      await lab.open(URL, `${HELD}&word=${word}`);
      const { extent } = await garden(page);
      expect(extent.left, `${word} ${width}`).toBeGreaterThan(-width / height / 2);
      expect(extent.right, `${word} ${width}`).toBeLessThan(width / height / 2);
    }
  }
});

test('keyboard: arrows move and plant', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.locator('#plot').focus();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => __lab.frame(20));
  }
  const { marker, open } = await garden(page);
  expect(await page.evaluate(([x, y]) => __lab.lifeAt(x, y), [marker.x, marker.y]) > 0.6 || open > 0).toBe(true);
});

test('touch: a sideways swipe plants; up and down is left to the page', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(`${URL}?webgl&freeze&t=5`);
  await page.waitForSelector('html[data-lab-ready="1"]', { state: 'attached' });
  await expect(page.locator('#plot')).toHaveCSS('touch-action', 'pan-y');
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 40, 265);
  for (let x = 60; x <= 350; x += 15) {
    await touch('touchMove', x, 265);
    await page.evaluate(() => __lab.frame(3));
  }
  await touch('touchEnd');
  await page.evaluate(() => __lab.frame(20));
  expect((await garden(page)).open).toBeGreaterThan(5);
  await ctx.close();
});

test('reduced motion: grown and still from the start; planting still works', async ({ page, lab }) => {
  const canvas = page.locator('canvas[data-lab-canvas]');
  await lab.open(URL, 'webgl&freeze&t=1&motion=reduce');
  const a = await canvas.screenshot();
  await page.evaluate(() => __lab.seek(6));
  expect((await canvas.screenshot()).equals(a)).toBe(true);
  await page.getByRole('button', { name: 'Bloom' }).click();
  await page.evaluate(() => __lab.frame(2));
  expect((await garden(page)).open).toBeGreaterThan(50);
});

test('Enter right after typing plants the new word and blooms it', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.getByRole('textbox', { name: 'Your word' }).click();
  await page.keyboard.type('Rose');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400); // longer than the typing pause
  await page.evaluate(() => __lab.frame(330));
  const g = await garden(page);
  expect(g.word).toBe('Rose');
  expect(g.open).toBeGreaterThan(g.flowers * 0.9);
});

test('holding still over the word brings rain; moving on brings the sun and opens the flowers', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.mouse.move(500, 330);
  await page.mouse.move(520, 340);
  await page.evaluate(() => __lab.frame(130));
  let g = await garden(page);
  expect(g.raining).toBe(true);
  expect(g.open).toBeLessThan(g.flowers * 0.2);
  await page.mouse.move(700, 120);
  await page.evaluate(() => __lab.frame(2));
  expect((await garden(page)).raining).toBe(false);
  await page.evaluate(() => __lab.frame(240));
  g = await garden(page);
  expect(g.open).toBeGreaterThan(g.flowers * 0.95);
  expect(g.rain).toBeLessThan(0.05);
});

test('a mouse left resting on the word gets one shower, not endless rain', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  await page.mouse.move(500, 330);
  await page.mouse.move(520, 340);
  let showers = 0;
  let before = false;
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => __lab.frame(30)); // 20 s in all
    const { raining } = await garden(page);
    if (raining && !before) showers++;
    before = raining;
  }
  expect(showers).toBe(1);
  expect(before).toBe(false);
});

test('the words on the wall stay readable, in sun and in rain, at every size', async ({ page, lab }) => {
  const contrast = async (sel) => {
    const el = page.locator(sel);
    const clip = await el.boundingBox();
    const ink = await el.evaluate((e) => getComputedStyle(e).color.match(/[\d.]+/g).map(Number));
    await page.addStyleTag({ content: `${sel} { color: transparent !important; caret-color: transparent !important }` });
    const png = (await page.screenshot({ clip })).toString('base64');
    return page.evaluate(
      async ([data, ink]) => {
        const im = new Image();
        im.src = `data:image/png;base64,${data}`;
        await im.decode();
        const g = new OffscreenCanvas(im.width, im.height).getContext('2d');
        g.drawImage(im, 0, 0);
        const px = g.getImageData(0, 0, im.width, im.height).data;
        const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        const all = [];
        for (let i = 0; i < px.length; i += 12) all.push(L(px[i], px[i + 1], px[i + 2]));
        all.sort((a, b) => a - b);
        return (all[Math.floor(all.length * 0.02)] + 0.05) / (L(...ink) + 0.05);
      },
      [png, ink],
    );
  };
  for (const [width, height] of [[1440, 900], [390, 664]]) {
    for (const wet of [false, true]) {
      await page.setViewportSize({ width, height });
      await lab.open(URL, HELD);
      if (wet) await page.evaluate(() => (__lab.rain(), __lab.frame(70)));
      for (const sel of ['#lead', '.foot p']) expect(await contrast(sel), `${sel} ${width} ${wet ? 'rain' : 'sun'}`).toBeGreaterThan(4.5);
    }
  }
});

test('turning the phone while typing lays the garden out again', async ({ page, lab }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await lab.open(URL, HELD);
  await page.getByRole('textbox', { name: 'Your word' }).focus();
  await page.setViewportSize({ width: 664, height: 390 });
  await expect.poll(async () => (await garden(page)).extent.right).toBeGreaterThan(0.45);
});

test('the top bar stays readable over the bright wall', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  for (const sel of ['.lab-back', '.lab-credit']) {
    const ratio = await page.locator(sel).evaluate((el) => {
      const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const nums = (c) => c.match(/[\d.]+/g).map(Number);
      const [r, g, b, a] = nums(getComputedStyle(document.querySelector('.lab-bar')).backgroundColor);
      const over = [r, g, b].map((v) => v * a + 255 * (1 - a)); // worst case: pure white behind the bar
      return (L(nums(getComputedStyle(el).color)) + 0.05) / (L(over) + 0.05);
    });
    expect(ratio, sel).toBeGreaterThan(4.5);
  }
});

test('rain wets the wall, which then dries again', async ({ page, lab }) => {
  await lab.open(URL, HELD);
  expect((await garden(page)).soak).toBe(0);
  await page.evaluate(() => __lab.rain());
  await page.evaluate(() => __lab.frame(80));
  expect((await garden(page)).soak).toBeGreaterThan(0.2);
  await page.evaluate(() => __lab.frame(400));
  expect((await garden(page)).soak).toBe(0);
});
