// `lab` fixture: opens experiment pages with test-hook params, waits for readiness,
// and fails the test at teardown on any unexpected console error, shader/GPU error
// (via __lab.errors), uncaught exception or failed same-origin request.
import { test as base, expect } from '@playwright/test';
import { isAllowed } from './console-allowlist.js';

// Warnings that point at rendering problems are treated like errors.
const SUSPICIOUS_WARNING = /THREE\.|WebGL|GL_|shader|WGSL|TSL|GPUValidationError|device lost/i;
export const CONTRACT = 1;

export const test = base.extend({
  lab: async ({ page, baseURL }, use, testInfo) => {
    const seen = [];
    const expected = [];
    const origin = new URL(baseURL).origin;
    const record = (kind, text) => {
      if (!isAllowed(text)) seen.push({ kind, text, url: page.url() });
    };

    page.on('console', (m) => {
      if (m.type() === 'error' || (m.type() === 'warning' && SUSPICIOUS_WARNING.test(m.text()))) {
        record(`console.${m.type()}`, m.text());
      }
    });
    page.on('pageerror', (e) => record('pageerror', e.message));
    page.on('requestfailed', (r) => {
      if (r.url().startsWith(origin)) record('requestfailed', `${r.url()} ${r.failure()?.errorText}`);
    });
    page.on('response', (r) => {
      if (r.url().startsWith(origin) && r.status() >= 400) record('http', `${r.status()} ${r.url()}`);
    });

    const lab = {
      /** Opens a path with hook params, e.g. open('/experiments/x/', 'webgl&freeze&t=2'). */
      async open(path, params = '', { ready = ['1'] } = {}) {
        await page.goto(params ? `${path}?${params}` : path);
        return lab.waitReady(ready);
      },
      /** Waits for <html data-lab-ready> to be one of `states`; fails fast on any other final state. */
      async waitReady(states = ['1']) {
        const sel = ['1', 'fallback', 'error'].map((s) => `html[data-lab-ready="${s}"]`).join(',');
        await page.waitForSelector(sel, { state: 'attached', timeout: 60_000 });
        const state = await page.evaluate(() => document.documentElement.dataset.labReady);
        const info = await page.evaluate(() =>
          window.__lab ? { backend: __lab.backend, backendReason: __lab.backendReason, errors: __lab.errors } : {},
        );
        expect(states, `data-lab-ready="${state}" (${JSON.stringify(info)})`).toContain(state);
        return state;
      },
      /** Snapshot of the public hook state. */
      state: () =>
        page.evaluate(() => ({
          contract: __lab.contract,
          backend: __lab.backend,
          backendReason: __lab.backendReason,
          reducedMotion: __lab.reducedMotion,
          errors: [...__lab.errors],
          stats: __lab.stats(),
        })),
      /** Declares an error this test provokes on purpose (substring or RegExp). */
      expectError(pattern) {
        expected.push(pattern);
      },
      /**
       * Pixel statistics of the canvas, from a real screenshot (what the user sees).
       * Not read through the canvas itself: three r188's WebGL backend ignores
       * preserveDrawingBuffer, so drawImage/readPixels after present return black.
       */
      async canvasStats() {
        const canvas = page.locator('canvas[data-lab-canvas]');
        if (!(await canvas.count())) return null;
        const png = (await canvas.screenshot({ animations: 'disabled', caret: 'hide' })).toString('base64');
        return page.evaluate(async ([b64, cw, ch]) => {
          const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
          const w = 64, h = 36;
          const c = new OffscreenCanvas(w, h).getContext('2d');
          c.drawImage(bmp, 0, 0, w, h);
          const d = c.getImageData(0, 0, w, h).data;
          const colours = new Set();
          let sum = 0, sum2 = 0, n = 0;
          for (let i = 0; i < d.length; i += 4) {
            colours.add(((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3));
            const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            sum += l; sum2 += l * l; n++;
          }
          const mean = sum / n;
          return { width: cw, height: ch, mean, std: Math.sqrt(sum2 / n - mean * mean), colours: colours.size };
        }, [png, ...(await canvas.evaluate((el) => [el.width, el.height]))]);
      },
    };

    await use(lab);

    // Errors reported through hooks rather than the console (shader callbacks, GPU validation).
    const hookErrors = await page
      .evaluate(() => (window.__lab ? [...__lab.errors] : []))
      .catch(() => []);
    for (const text of hookErrors) {
      if (!isAllowed(text) && !seen.some((s) => s.text.includes(text.slice(0, 200)))) {
        seen.push({ kind: '__lab.errors', text, url: page.url() });
      }
    }
    const matches = (s) => expected.some((p) => (p instanceof RegExp ? p.test(s.text) : s.text.includes(p)));
    const unexpected = seen.filter((s) => !matches(s));
    if (seen.length) {
      await testInfo.attach('browser-errors.json', { body: JSON.stringify(seen, null, 2), contentType: 'application/json' });
    }
    expect(unexpected, 'unexpected console/page/shader errors').toEqual([]);
  },
});

export { expect };
