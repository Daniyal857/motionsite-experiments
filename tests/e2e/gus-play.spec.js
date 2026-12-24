// Gus: shell stickers and puddle drums (docs/design/play-features.md §2.4).
import { test, expect } from './support/lab.js';

const URL = '/experiments/mind-the-snail/';
const gus = (page) => page.evaluate(() => __lab.gus());
const frame = (page, n) => page.evaluate((k) => __lab.frame(k), n);
const F = 'webgl&freeze&t=5';

test('stickers: a held sticker sticks without a poke; bare hands poke', async ({ page, lab }) => {
  await lab.open(URL, F);
  await page.evaluate(() => (__lab.sticker('star'), __lab.tapShell()));
  await frame(page, 40);
  let g = await gus(page);
  expect(g).toMatchObject({ hiding: false, admiring: true });
  expect(g.stickers).toHaveLength(1);
  for (const b of g.bend) expect(b, 'both stalks fold back over the shell').toBeLessThan(-140);
  await frame(page, 120);
  g = await gus(page);
  expect(g.admiring).toBe(false);
  await page.evaluate(() => (__lab.sticker(null), __lab.tapShell()));
  expect((await gus(page)).hiding).toBe(true);
});

test('stickers: a ninth replaces the oldest; peel removes the newest', async ({ page, lab }) => {
  await lab.open(URL, F);
  for (let i = 0; i < 8; i++) await page.evaluate((k) => (__lab.sticker(k), __lab.tapShell(), __lab.frame(30)), ['dot', 'star', 'stripe', 'leaf'][i % 4]);
  let g = await gus(page);
  expect(new Set(g.stickers.map((s) => s.slot)).size).toBe(8);
  const oldest = g.stickers[0].slot;
  await page.evaluate(() => (__lab.sticker('leaf'), __lab.tapShell(), __lab.frame(30)));
  g = await gus(page);
  expect(g.stickers).toHaveLength(8);
  expect(g.stickers.at(-1)).toEqual({ slot: oldest, kind: 'leaf' });
  await page.evaluate(() => (__lab.peel(), __lab.frame(30)));
  expect((await gus(page)).stickers).toHaveLength(7);
});

test('stickers by hand: tray, tap the shell, long-press peels, short press pokes; saved for the next visit', async ({ page, lab }) => {
  await lab.open(URL, 'webgl');
  await page.waitForTimeout(3500); // intro
  await page.getByRole('button', { name: 'Stickers', exact: true }).click();
  await page.getByRole('radio', { name: 'Star' }).click();
  const shell = [955, 330];
  await page.mouse.click(...shell);
  await expect.poll(async () => (await gus(page)).stickers.length).toBe(1);
  expect((await gus(page)).hiding).toBe(false);
  await page.getByRole('button', { name: 'Stickers', exact: true }).click(); // put it away
  await lab.open(URL, 'webgl');
  await page.waitForTimeout(3000);
  expect((await gus(page)).stickers).toHaveLength(1);
  // Find the sticker on screen by its cream colour, then hold it.
  const at = await page.evaluate(() => __lab.stickerAt(0));
  await page.mouse.move(...at);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(async () => (await gus(page)).hiding).toBe(true);
  expect((await gus(page)).stickers).toHaveLength(1);
  await expect.poll(async () => (await gus(page)).hiding, { timeout: 15000 }).toBe(false);
  await page.waitForTimeout(600);
  const now = await page.evaluate(() => __lab.stickerAt(0));
  await page.mouse.move(...now);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  await expect.poll(async () => (await gus(page)).stickers.length).toBe(0);
});

test('stickers by keyboard', async ({ page, lab }) => {
  await lab.open(URL, 'webgl');
  await page.getByRole('button', { name: 'Stickers', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: 'Dot' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Star' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#live')).toHaveText('Star sticker added. 1 of 8.');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#live')).toHaveText('Star sticker peeled off. 0 of 8.');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Stickers', exact: true })).toBeFocused();
});

const rain = (page) => page.evaluate(async () => (__lab.rain(), await __lab.frame(60 * 10)));
const tapAt = (page, gaps) => page.evaluate(async (g) => {
  __lab.tapPuddle(0);
  for (const ms of g) (await __lab.frame(Math.round((ms / 1000) * 60)), __lab.tapPuddle(2));
  await __lab.frame(20);
}, gaps);

test('puddles: five after rain; an even beat makes him dance, an uneven one does not; they dry up', async ({ page, lab }) => {
  await lab.open(URL, F);
  expect((await gus(page)).puddles).toBe(0);
  await rain(page);
  expect((await gus(page)).puddles).toBe(5);
  await tapAt(page, [300, 700, 400]);
  expect((await gus(page)).dancing).toBe(false);
  await tapAt(page, [500, 500, 500]);
  expect((await gus(page)).dancing).toBe(true);
  await frame(page, 60 * 45);
  expect((await gus(page)).puddles).toBe(0);
});

test('puddles: number keys and buttons play them', async ({ page, lab }) => {
  await lab.open(URL, F);
  const group = page.locator('#puddles');
  await expect(group).toBeHidden();
  await rain(page);
  await expect(page.getByRole('button', { name: 'Puddle 1, low note' })).toBeAttached();
  for (let i = 0; i < 4; i++) (await page.keyboard.press(String(i + 1)), await frame(page, 30));
  expect((await gus(page)).dancing).toBe(true);
});

test('reduced motion: no dance', async ({ page, lab }) => {
  await lab.open(URL, `${F}&motion=reduce`);
  await rain(page);
  expect((await gus(page)).puddles).toBe(5);
  const before = await page.evaluate(() => __lab.gus().bend);
  await tapAt(page, [500, 500, 500]);
  const after = await page.evaluate(() => __lab.gus().bend);
  expect(Math.abs(after[0] - before[0])).toBeLessThan(12);
});

for (const [w, h] of [[390, 664], [360, 640]]) {
  test(`phone ${w}: one row of 48 px buttons, clear of pause; tray fits`, async ({ page, lab }) => {
    await page.setViewportSize({ width: w, height: h });
    await lab.open(URL, 'webgl');
    const boxes = await Promise.all((await page.locator('.toys button').all()).map((b) => b.boundingBox()));
    expect(boxes).toHaveLength(4);
    expect(new Set(boxes.map((b) => b.y)).size).toBe(1);
    for (const b of boxes) expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(48);
    const pause = await page.locator('.lab-pause').boundingBox();
    expect(boxes[3].x + boxes[3].width).toBeLessThanOrEqual(pause.x);
    await page.getByRole('button', { name: 'Stickers', exact: true }).click();
    const tray = await page.locator('#tray').boundingBox();
    expect(tray.x).toBeGreaterThanOrEqual(0);
    expect(tray.x + tray.width).toBeLessThanOrEqual(w);
  });
}

for (const [w, h] of [[1280, 720], [844, 390], [390, 664]]) {
  test(`${w}x${h}: every sticker in the tray can be tapped`, async ({ page, lab }) => {
    await page.setViewportSize({ width: w, height: h });
    await lab.open(URL, 'webgl');
    await page.getByRole('button', { name: 'Stickers', exact: true }).click();
    for (const name of ['Dot', 'Star', 'Stripe', 'Leaf']) {
      await page.getByRole('radio', { name }).click({ timeout: 5000 });
      await expect(page.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true');
    }
    await page.locator('.lab-pause').click({ timeout: 5000 });
  });
}

test('nothing invisible covers the scene', async ({ page, lab }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await lab.open(URL, F);
  await rain(page); // the hidden puddle buttons exist now
  for (const y of [84, 100, 124, 140]) for (const x of [60, 130, 195, 260, 330]) expect(await page.evaluate(([a, b]) => document.elementFromPoint(a, b).tagName, [x, y]), `${x},${y}`).toBe('CANVAS');
});
