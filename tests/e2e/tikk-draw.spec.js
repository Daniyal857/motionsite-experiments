// Tikk's drawing pad (docs/design/play-features.md §1.9).
import { test, expect } from './support/lab.js';

const URL = '/experiments/googly-machine/';
const live = (page) => page.locator('#live');

for (const [name, viewport, min] of [['desktop', { width: 1280, height: 720 }, 280], ['phone', { width: 390, height: 664 }, 280], ['small phone', { width: 360, height: 640 }, 260], ['landscape', { width: 844, height: 390 }, 240]]) {
  test(`${name}: draw with the pointer and print`, async ({ page, lab }) => {
    await page.setViewportSize(viewport);
    await lab.open(URL, 'webgl');
    await page.getByRole('button', { name: 'Draw a ticket' }).click();
    const pad = await page.locator('.pad-area').boundingBox();
    expect(pad.width).toBeGreaterThanOrEqual(min);
    expect(Math.abs(pad.width - pad.height)).toBeLessThan(1);
    for (const b of await page.locator('.pad button').all()) {
      const r = await b.boundingBox();
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
      expect(r.x >= 0 && r.y >= 56 && r.x + r.width <= viewport.width && r.y + r.height <= viewport.height, await b.getAttribute('aria-label')).toBe(true);
    }
    await page.mouse.move(pad.x + 60, pad.y + 60);
    await page.mouse.down();
    await page.mouse.move(pad.x + 200, pad.y + 180, { steps: 5 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Print your drawing' }).click();
    await expect(page.getByRole('dialog', { name: 'Drawing pad' })).toBeHidden();
    await expect(live(page)).toHaveText(/Tikk says: (MINIMALIST|ONE LINE|LESS IS MORE)/);
  });
}

for (const [name, viewport] of [['desktop', { width: 1280, height: 720 }], ['phone', { width: 390, height: 664 }], ['small phone', { width: 360, height: 640 }], ['landscape', { width: 844, height: 390 }]])
test(`${name}: double-tapping Print keeps the drawing and does not pause`, async ({ page, lab }) => {
  await page.setViewportSize(viewport);
  await lab.open(URL, 'webgl');
  await page.waitForTimeout(4500); // the hello ticket has gone
  await page.getByRole('button', { name: 'Draw a ticket' }).click();
  const pad = await page.locator('.pad-area').boundingBox();
  await page.mouse.click(pad.x + 100, pad.y + 100);
  const print = await page.getByRole('button', { name: 'Print your drawing' }).boundingBox();
  const at = [print.x + print.width / 2, print.y + print.height / 2];
  await page.mouse.click(...at);
  await page.mouse.click(...at); // the pad is gone: this one lands on whatever is underneath
  await expect(live(page)).toHaveText(/Tikk says: (MINIMALIST|ONE LINE|LESS IS MORE)/);
  await expect(page.locator('html')).toHaveClass(/tikk-showing/);
  expect(await page.evaluate(() => __lab.paused)).toBeFalsy();
  // And pausing works again afterwards.
  await page.waitForTimeout(1200);
  await page.locator('.lab-pause').click();
  expect(await page.evaluate(() => __lab.paused)).toBe(true);
});

test('keyboard only: open, stamp, print; focus returns; Esc closes; P and T do nothing in the pad', async ({ page, lab }) => {
  await lab.open(URL, 'webgl');
  const draw = page.getByRole('button', { name: 'Draw a ticket' });
  await draw.focus();
  await page.keyboard.press('Enter');
  for (const k of ['p', 't', 'ArrowLeft', 'Space', 's', 'ArrowUp', 'Space', '2', 'ArrowRight', 'Space', 'Backspace']) await page.keyboard.press(k);
  await expect(page.locator('html')).not.toHaveClass(/lab-open/);
  expect(await page.evaluate(() => __lab.paused)).toBeFalsy();
  await page.keyboard.press('Enter');
  await expect(live(page)).toHaveText(/Tikk says/);
  await expect(draw).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Drawing pad' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Drawing pad' })).toBeHidden();
});

test('a second drawing waits while one is printing; an empty pad still prints', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&freeze&t=5');
  expect(await page.evaluate(() => __lab.drawTicket([]))).toBe('BLANK. BOLD.');
  expect(await page.evaluate(() => __lab.drawTicket())).toBeNull();
});

test('the printed drawing keeps its colours: peach and rust survive the dither', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&freeze&t=5');
  const count = async (rgb) => {
    const png = (await page.locator('canvas[data-lab-canvas]').screenshot()).toString('base64');
    return page.evaluate(async ([b64, [r, g, b]]) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
      c.drawImage(bmp, 0, 0);
      // The lower part of the ticket, below the machine.
      const d = c.getImageData(560, 480, 160, 200).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b) < 24) n++;
      return n;
    }, [png, rgb]);
  };
  await page.evaluate(() => {
    const fill = (c, y) => ({ c, pts: Array.from({ length: 12 }, (_, i) => [i % 2 ? 0.95 : 0.05, y + i * 0.03]) });
    __lab.drawTicket([fill(2, 0.1), fill(1, 0.55)]);
    return __lab.frame(150);
  });
  expect(await count([255, 138, 91]), 'peach').toBeGreaterThan(2000);
  expect(await count([200, 80, 46]), 'rust').toBeGreaterThan(2000);
});

test('left alone, Tikk prints a demo drawing and points at the pencil', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&freeze&t=20');
  await expect(page.locator('#draw')).not.toHaveClass(/wiggle/);
  // Chrome sometimes sends a phantom move at (0, 0) after load: it must not count as a visitor.
  await page.evaluate(() => dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 0 })));
  await page.evaluate(() => __lab.seek(27));
  await expect(page.locator('#draw')).toHaveClass(/wiggle/);
  await expect(page.locator('html')).toHaveClass(/tikk-showing/);
});

test('reduced motion: prints without the flight', async ({ page, lab }) => {
  await lab.open(URL, 'webgl&motion=reduce');
  await page.getByRole('button', { name: 'Draw a ticket' }).click();
  await page.getByRole('button', { name: 'Print your drawing' }).click();
  await expect(page.locator('.pad-fly')).toHaveCount(0);
  await expect(live(page)).toHaveText(/BLANK/);
});

for (const [name, viewport] of [['desktop', { width: 1280, height: 720 }], ['phone', { width: 390, height: 664 }], ['landscape', { width: 844, height: 390 }]]) {
  test(`${name}: double-tapping the pencil opens a clean pad that stays open`, async ({ page, lab }) => {
    await page.setViewportSize(viewport);
    await lab.open(URL, 'webgl');
    await page.waitForTimeout(4500); // the hello ticket has gone
    const b = await page.locator('#draw').boundingBox();
    const at = [b.x + b.width / 2, b.y + b.height / 2];
    await page.mouse.click(...at);
    await page.mouse.click(...at); // lands on whatever just opened
    await page.waitForTimeout(600);
    await expect(page.getByRole('dialog', { name: 'Drawing pad' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Black crayon' })).toHaveAttribute('aria-pressed', 'true');
    // Nothing drawn: Print says so.
    await page.getByRole('button', { name: 'Print your drawing' }).click();
    await expect(live(page)).toHaveText(/BLANK\. BOLD\./);
  });
}
