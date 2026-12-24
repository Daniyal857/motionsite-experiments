// Runs in the `webgpu` project (--enable-unsafe-webgpu): checks WebGPU initialisation only.
// Headless WebGPU loses its device on first present, so no pixel checks here.
import { test, expect } from './support/lab.js';
import { experiments, skips } from './support/manifest.js';

for (const exp of experiments) {
  test(`${exp.slug}: ?webgpu initialises the WebGPU backend`, async ({ page, lab }) => {
    test.skip(skips(exp, 'webgpu'), exp.qa.reason);
    const hasAdapter = await page.goto('/').then(() => page.evaluate(async () => !!(await navigator.gpu?.requestAdapter())));
    test.skip(!hasAdapter, 'no WebGPU adapter in this browser');
    await lab.open(exp.path, 'webgpu&freeze&t=2');
    const s = await lab.state();
    expect(s.backend).toBe('webgpu');
    expect(s.stats.calls).toBeGreaterThan(0);
  });
}
