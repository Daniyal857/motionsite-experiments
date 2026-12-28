// Sound (src/lab/sound.js): off by default, one button per game, remembered for the visit,
// never under ?freeze, and every voice audible, below clipping and silent at its end.
import { test, expect } from './support/lab.js';

const GAMES = {
  'mind-the-snail': () => __lab.poke(),
  'pocket-planet': () => __lab.spin(0, 2, 0),
  'googly-machine': () => __lab.print(),
  'light-harp': () => __lab.pluck(6),
  overgrown: () => __lab.bloom(),
  'break-the-ice': () => __lab.breathe(),
  'sdf-liquid': () => dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })),
};
const url = (slug) => `/experiments/${slug}/`;
const button = (page) => page.getByRole('button', { name: 'Sound', exact: true });

for (const [slug, act] of Object.entries(GAMES)) {
  test(`${slug}: off by default, on after a press, plays on an action, off again`, async ({ page, lab }) => {
    await lab.open(url(slug), 'webgl&motion=full');
    await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(act);
    await page.evaluate(() => __lab.frame(5));
    expect(await page.evaluate(() => [__lab.sound.count, __lab.sound.state()])).toEqual([0, 'none']);

    await button(page).click();
    await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => __lab.sound.state())).toBe('running');
    await expect.poll(() => page.evaluate(() => __lab.sound.count)).toBeGreaterThan(0); // hello
    const before = await page.evaluate(() => __lab.sound.count);
    await page.waitForTimeout(300);
    await page.evaluate(act);
    await expect.poll(() => page.evaluate(() => __lab.sound.count)).toBeGreaterThan(before);

    await button(page).click();
    await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => page.evaluate(() => __lab.sound.state())).toBe('suspended');
  });

  test(`${slug}: every voice is audible, not clipping, and ends in silence`, async ({ page, lab }) => {
    await lab.open(url(slug), 'webgl&freeze&t=1');
    const r = await page.evaluate(async () => {
      const out = {};
      for (const v of __lab.sound.voices) out[v] = await __lab.sound.measure(v, { seconds: 6, kind: 'lettuce' });
      return out;
    });
    for (const [name, m] of Object.entries(r)) {
      expect(m.peak, `${name} peak`).toBeGreaterThan(0.01);
      expect(m.peak, `${name} peak`).toBeLessThan(0.5);
      expect(m.tail, `${name} tail`).toBeLessThan(0.001);
    }
  });

  test(`${slug}: no button under ?freeze; bar fits a phone`, async ({ page, lab }) => {
    await lab.open(url(slug), 'webgl&freeze&t=1');
    await expect(button(page)).toHaveCount(0);
    await page.setViewportSize({ width: 360, height: 640 });
    await lab.open(url(slug), 'webgl');
    const box = await button(page).boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    const theory = await page.getByRole('button', { name: 'Theory' }).boundingBox();
    expect(theory.x + theory.width).toBeLessThanOrEqual(360);
    expect(box.x + box.width).toBeLessThanOrEqual(theory.x + 4);
    await expect(page.getByRole('link', { name: 'Gallery' })).toBeVisible();
  });
}

test('the choice carries over to the next game in the same visit', async ({ page, lab }) => {
  await lab.open(url('mind-the-snail'), 'webgl');
  await button(page).click();
  await lab.open(url('googly-machine'), 'webgl');
  await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.click(300, 400); // the first tap unlocks audio
  await expect.poll(() => page.evaluate(() => __lab.sound.state())).toBe('running');
});
