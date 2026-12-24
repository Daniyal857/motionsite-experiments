// Determinism contract (hooks contract 1):
//  1. the same ?webgl&freeze&t=T URL, loaded twice in fresh pages, gives identical pixels;
//  2. __lab.seek(T) after visiting another time gives the same pixels as a fresh ?t=T
//     (seek is "the same as ?t= without a reload").
// Screenshots use animations:'disabled' so wall-clock CSS transitions are finished, not sampled.
import { test, expect } from './support/lab.js';
import { experiments, skips } from './support/manifest.js';

const SHOT = { animations: 'disabled', caret: 'hide' };

async function render(browser, path, t) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(`${path}?webgl&freeze&t=${t}`);
  await page.waitForSelector('html[data-lab-ready="1"]', { state: 'attached', timeout: 90_000 });
  const png = await page.screenshot(SHOT);
  return { page, png };
}

/** Number of differing pixels between two PNGs (decoded in the browser). */
async function diffPixels(page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const load = async (s) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
      c.drawImage(bmp, 0, 0);
      return c.getImageData(0, 0, bmp.width, bmp.height).data;
    };
    const [x, y] = await Promise.all([load(a), load(b)]);
    if (x.length !== y.length) return Infinity;
    let n = 0;
    for (let i = 0; i < x.length; i += 4) {
      if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2]) n++;
    }
    return n;
  }, [a.toString('base64'), b.toString('base64')]);
}

for (const exp of experiments) {
  test.describe(exp.slug, () => {
    test.skip(skips(exp, 'determinism'), exp.qa.reason);

    for (const t of exp.qa.times) {
      test(`?webgl&freeze&t=${t} renders identically twice`, async ({ browser, lab }, info) => {
        const first = await render(browser, exp.path, t);
        const second = await render(browser, exp.path, t);
        const n = await diffPixels(first.page, first.png, second.png);
        if (n) {
          await info.attach('first.png', { body: first.png, contentType: 'image/png' });
          await info.attach('second.png', { body: second.png, contentType: 'image/png' });
        }
        await first.page.close();
        await second.page.close();
        expect(n, `pixels that differ between two fresh renders at t=${t}`).toBe(0);
      });

      test(`seek(${t}) after seek(${t + 3}) equals a fresh ?t=${t}`, async ({ browser, page, lab }, info) => {
        const fresh = await render(browser, exp.path, t);
        await lab.open(exp.path, `webgl&freeze&t=${t}`);
        await page.evaluate(async ([a, b]) => { await __lab.seek(a); await __lab.seek(b); }, [t + 3, t]);
        const sought = await page.screenshot(SHOT);
        const n = await diffPixels(fresh.page, fresh.png, sought);
        if (n) {
          await info.attach('fresh.png', { body: fresh.png, contentType: 'image/png' });
          await info.attach('after-seek.png', { body: sought, contentType: 'image/png' });
        }
        await fresh.page.close();
        expect(n, `pixels that differ between fresh ?t=${t} and seek round-trip`).toBe(0);
      });
    }
  });
}
