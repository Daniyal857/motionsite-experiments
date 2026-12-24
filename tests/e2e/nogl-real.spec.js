// Runs in the `nogl-real` project: Chromium launched with GPU and SwiftShader disabled,
// so WebGL 2 really is unavailable (no query parameter involved).
import { test, expect } from './support/lab.js';
import { experiments, skips } from './support/manifest.js';

test('gallery still works without WebGL', async ({ page, lab }) => {
  await lab.open('/');
  await expect(page.locator('#grid > li.card')).toHaveCount(experiments.length);
});

for (const exp of experiments) {
  test(`${exp.slug}: real no-WebGL shows the fallback message`, async ({ page, lab }) => {
    test.skip(skips(exp, 'fallback'), exp.qa.reason);
    const hasGL = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
    expect(hasGL, 'this project must run without WebGL 2').toBe(false);
    await lab.open(exp.path, '', { ready: ['fallback'] });
    const s = await lab.state();
    expect(s.backend).toBe('none');
    expect(s.backendReason).toMatch(/no WebGL 2/);
    await expect(page.locator('[data-lab-fallback]')).toBeVisible();
    await expect(page.locator('[data-lab-fallback] [role="status"]')).toBeVisible();
    await expect(page.locator('.lab-pause')).toBeHidden();
    await expect(page.locator('canvas[data-lab-canvas]')).toHaveCount(0);
  });
}
