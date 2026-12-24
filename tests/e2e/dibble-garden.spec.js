// Dibble's sky garden (docs/design/play-features.md §3.10).
import { test, expect } from './support/lab.js';

const URL = '/experiments/pocket-planet/';
const F = 'webgl&freeze&t=5';
const garden = (page) => page.evaluate(() => __lab.garden());
const frame = (page, n) => page.evaluate((k) => __lab.frame(k), n);
// Latitude/longitude in degrees → plants at once.
const sprout = (page, la, lo) => page.evaluate(([a, o]) => __lab.sprout(Math.sin(o) * Math.cos(a), Math.sin(a), Math.cos(o) * Math.cos(a)), [(la * Math.PI) / 180, (lo * Math.PI) / 180]);

test('where you plant decides what grows, on both hemispheres', async ({ page, lab }) => {
  await lab.open(URL, F);
  for (const la of [0, -20, 30, -50, 65, -80]) await sprout(page, la, 10);
  expect((await garden(page)).slice(-6).map((p) => p.species)).toEqual(['daisy', 'daisy', 'puff', 'puff', 'bell', 'bell']);
});

test('a tap waters (one stage up, never plucks); a hold plucks into a moon', async ({ page, lab }) => {
  await lab.open(URL, F);
  await sprout(page, 35, 0);
  const { id } = (await garden(page)).at(-1);
  await page.evaluate((i) => __lab.tapPlant(i), id);
  await frame(page, 60 * 8);
  expect((await garden(page)).find((p) => p.id === id).stage).toBe(2);
  expect(await page.evaluate(() => __lab.moons())).toBe(0);
  await page.evaluate((i) => __lab.holdPlant(i), id);
  await frame(page, 30);
  expect((await garden(page)).some((p) => p.id === id)).toBe(false);
  expect(await page.evaluate(() => __lab.moons())).toBe(1);
});

test('left alone, a plant blooms within 45 s, and Dibble waters one by himself', async ({ page, lab }) => {
  await lab.open(URL, F);
  await sprout(page, 5, 0);
  const { id } = (await garden(page)).at(-1);
  await frame(page, 60 * 41);
  expect((await garden(page)).find((p) => p.id === id).stage).toBe(3);
  // The first bud got water: it blooms before its second 20 s are up.
  await lab.open(URL, F);
  await frame(page, 60 * 31);
  expect((await garden(page))[0].stage).toBe(3);
});

test('night and noon: daisies close and open, everything glows only at night', async ({ page, lab }) => {
  await lab.open(URL, F);
  for (const la of [0, 40, 70]) await sprout(page, la, 0);
  await page.evaluate(() => __lab.sky(3));
  await frame(page, 240);
  let g = Object.fromEntries((await garden(page)).slice(-3).map((p) => [p.species, p]));
  expect(g.daisy.open).toBeLessThan(0.1);
  expect(g.puff.open).toBeGreaterThan(0.9);
  for (const p of Object.values(g)) expect(p.glow).toBeGreaterThan(0.9);
  await page.evaluate(() => __lab.sky(1));
  await frame(page, 240);
  g = Object.fromEntries((await garden(page)).slice(-3).map((p) => [p.species, p]));
  expect(g.daisy.open).toBeGreaterThan(0.9);
  for (const p of Object.values(g)) expect(p.glow).toBeLessThan(0.1);
});

test('never more than 12 plants; a full garden at night stays within the draw budget', async ({ page, lab }) => {
  await lab.open(URL, F);
  for (let i = 0; i < 15; i++) (await sprout(page, (i * 13) % 85, i * 24 - 180), await frame(page, 6));
  await frame(page, 90);
  expect(await garden(page)).toHaveLength(12);
  await frame(page, 60 * 41);
  await page.evaluate(() => __lab.sky(3));
  await frame(page, 240);
  expect((await garden(page)).filter((p) => p.stage === 3).length).toBeGreaterThanOrEqual(11);
  expect(await page.evaluate(() => __lab.stats().calls)).toBeLessThanOrEqual(75);
});

for (const [name, viewport] of [['desktop', { width: 1280, height: 720 }], ['phone', { width: 390, height: 664 }]]) {
  test(`${name}, by hand: tap near a plant waters it, a drag from it spins, a hold plucks`, async ({ page, lab }) => {
    await page.setViewportSize(viewport);
    await lab.open(URL, 'webgl');
    await page.waitForTimeout(3500);
    await sprout(page, 30, -10);
    const find = async () => (await garden(page)).at(-1);
    const { id, at } = await find();
    // 18 px off centre is still inside the 44 px target.
    await page.mouse.click(at.x + 18, at.y);
    await expect(page.locator('#live')).toHaveText(/^Watered the puff-ball; it's budding/, { timeout: 20000 });
    const count = (await garden(page)).length;
    const from = (await find()).at;
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 60, from.y + 10, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await find()).at.x).toBeLessThan(from.x - 25);
    expect((await garden(page)).length).toBeGreaterThanOrEqual(count); // spun, not plucked
    // Hold: fresh plants all round, so one always faces us wherever the spin ended.
    await page.waitForTimeout(3000);
    for (const lo of [0, 90, 180, 270]) await sprout(page, 5, lo);
    await page.waitForTimeout(600);
    const now = (await garden(page)).slice(-4).map((p) => p.at).filter((a) => a.front).sort((a, b) => Math.abs(a.x - viewport.width / 2) - Math.abs(b.x - viewport.width / 2))[0];
    await page.mouse.move(now.x, now.y);
    await page.mouse.down();
    // Holds in scene time, which runs slow on a loaded test machine: release once it has plucked.
    await expect(page.locator('#live')).toHaveText('Plucked a daisy-cup into a moon.', { timeout: 8000 });
    await page.mouse.up();
  });
}

test('keyboard: choose a zone, plant, water, pluck', async ({ page, lab }) => {
  await lab.open(URL, 'webgl');
  await page.waitForTimeout(3000);
  const live = page.locator('#live');
  await page.getByLabel('Planting zone').selectOption('pole');
  await page.getByRole('button', { name: 'Plant a seed' }).focus();
  await page.keyboard.press('Enter');
  await expect(live).toHaveText('Planted a frost-bell near the pole.', { timeout: 20000 });
  await page.getByRole('button', { name: 'Water a plant' }).focus();
  await page.keyboard.press('Enter');
  await expect(live).toHaveText(/^Watered the/, { timeout: 20000 });
  await page.getByRole('button', { name: 'Pluck a plant' }).focus();
  await page.keyboard.press('Enter');
  await expect(live).toHaveText(/^Plucked a/);
});

test('reduced motion: watering and growing still work', async ({ page, lab }) => {
  await lab.open(URL, `${F}&motion=reduce`);
  await sprout(page, 35, 0);
  const { id } = (await garden(page)).at(-1);
  await page.evaluate((i) => __lab.tapPlant(i), id);
  await frame(page, 60 * 8);
  expect((await garden(page)).find((p) => p.id === id).stage).toBe(2);
});

test('nothing invisible covers the planet', async ({ page, lab }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await lab.open(URL, F);
  for (const y of [84, 100, 124, 160]) for (const x of [60, 130, 195, 260, 330]) expect(await page.evaluate(([a, b]) => document.elementFromPoint(a, b).tagName, [x, y]), `${x},${y}`).toBe('CANVAS');
});

test('left alone he goes to bed: 45 s by day, 20 s at night; a tap wakes him', async ({ page, lab }) => {
  await lab.open(URL, F);
  await frame(page, 60 * 70);
  expect(await page.evaluate(() => __lab.mode())).toBe('sleep');
  await page.evaluate(() => __lab.tapPlant(__lab.garden()[0].id));
  await frame(page, 30);
  expect(await page.evaluate(() => __lab.mode())).not.toBe('sleep');
  await lab.open(URL, F);
  await page.evaluate(() => __lab.sky(3));
  await frame(page, 60 * 35);
  expect(await page.evaluate(() => __lab.mode())).toBe('sleep');
});

test('plucking the plant he is walking to calls him off', async ({ page, lab }) => {
  await lab.open(URL, F);
  await sprout(page, 10, -30);
  const { id } = (await garden(page)).at(-1);
  await page.evaluate((i) => __lab.tapPlant(i), id);
  await frame(page, 20);
  expect(await page.evaluate(() => __lab.mode())).toBe('walk');
  await page.evaluate((i) => __lab.holdPlant(i), id);
  let poured = false;
  for (let i = 0; i < 40; i++) (await frame(page, 12), (poured ||= (await page.evaluate(() => __lab.mode())) === 'water'));
  expect(await page.evaluate(() => __lab.moons())).toBe(1);
  expect(poured).toBe(false);
});
