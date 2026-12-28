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
  await page.mouse.move(250, 290);
  for (let i = 1; i <= 14; i++) {
    await page.mouse.move(250 + i * 14, 290 + (i % 2) * 40);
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
  await page.evaluate(() => __lab.frame(200));
  const g = await garden(page);
  expect(g.open).toBeGreaterThan(g.flowers * 0.95);
  // Pressing it again folds the flowers and opens them once more.
  await page.getByRole('button', { name: 'Bloom' }).click();
  await page.evaluate(() => __lab.frame(6));
  expect((await garden(page)).open).toBeLessThan(g.flowers * 0.5);
  await page.evaluate(() => __lab.frame(200));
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
  await touch('touchStart', 40, 215);
  for (let x = 60; x <= 350; x += 15) {
    await touch('touchMove', x, 215);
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
  await page.evaluate(() => __lab.frame(200));
  const g = await garden(page);
  expect(g.word).toBe('Rose');
  expect(g.open).toBeGreaterThan(g.flowers * 0.9);
});
