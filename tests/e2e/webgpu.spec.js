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
    // Shaders are compiled after the first frame: give them time, then look for real mistakes
    // (a reserved word in WGSL once left visitors with no plants at all). Losing the device is
    // this headless browser's own problem, not ours.
    await page.waitForTimeout(1500);
    const mistakes = await page.evaluate(() => __lab.errors.filter((e) => /WGSL|[Vv]alidation|ShaderModule|[Pp]ipeline/.test(e)).map((e) => e.slice(0, 300)));
    expect(mistakes).toEqual([]);
  });
}
