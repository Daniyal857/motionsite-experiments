// Every <canvas> must be either decorative (aria-hidden="true") or an image with a name
// (role="img" + aria-label/labelledby). Covers extra 2D canvases, not only the WebGL one.
import { test, expect } from './support/lab.js';
import { experiments } from './support/manifest.js';

async function canvasProblems(page) {
  return page.locator('canvas').evaluateAll((els) =>
    els
      .map((c, i) => {
        const hidden = c.closest('[aria-hidden="true"]') !== null;
        const named = c.getAttribute('role') === 'img' &&
          !!(c.getAttribute('aria-label')?.trim() || c.getAttribute('aria-labelledby'));
        return hidden || named ? null : `canvas #${i} (${c.className || 'no class'}${c.dataset.labCanvas !== undefined ? ', data-lab-canvas' : ''})`;
      })
      .filter(Boolean),
  );
}

test('gallery: every canvas is aria-hidden or a named image', async ({ page, lab }) => {
  await lab.open('/');
  expect(await canvasProblems(page)).toEqual([]);
});

for (const exp of experiments) {
  for (const [params, ready] of [['webgl&freeze&t=2', '1'], ['nogl', 'fallback']]) {
    test(`${exp.slug} ?${params}: every canvas is aria-hidden or a named image`, async ({ page, lab }) => {
      await lab.open(exp.path, params, { ready: [ready] });
      expect(await canvasProblems(page)).toEqual([]);
    });
  }
}
