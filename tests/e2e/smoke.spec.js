import { test, expect, CONTRACT } from './support/lab.js';
import { experiments, skips } from './support/manifest.js';

for (const exp of experiments) {
  test.describe(exp.slug, () => {
    test.skip(skips(exp, 'smoke'), exp.qa.reason);

    test('default URL: falls back to WebGL 2 headless and renders without errors', async ({ page, lab }) => {
      await lab.open(exp.path);
      await page.evaluate(() => __lab.frame(10));
      const s = await lab.state();
      expect(s.contract, 'hook contract version').toBe(CONTRACT);
      // Headless Chromium has no WebGPU adapter: the automatic fallback must kick in.
      expect(s.backend).toBe('webgl2');
      expect(s.backendReason).toMatch(/no WebGPU adapter/);
      expect(s.stats.calls, 'draw calls in the last frame').toBeGreaterThan(0);
      await expect(page.locator('canvas[data-lab-canvas]')).toHaveCount(1);
      await expect(page.locator('canvas[data-lab-canvas]')).toHaveAttribute('aria-hidden', 'true');
    });

    test('?webgl&freeze&t=2: hooks work and the canvas is not blank', async ({ page, lab }) => {
      await lab.open(exp.path, 'webgl&freeze&t=2');
      const s = await lab.state();
      expect(s.backend).toBe('webgl2');
      expect(s.backendReason).toBe('?webgl');

      const canvas = await lab.canvasStats();
      expect(canvas.width, 'pixel ratio fixed to 1 under ?freeze').toBe(1280);
      expect(canvas.std, `canvas looks blank: ${JSON.stringify(canvas)}`).toBeGreaterThan(2);

      // seek and frame resolve (the visual task checks they are deterministic).
      await page.evaluate(() => __lab.seek(3));
      await page.evaluate(() => __lab.frame(10));
      expect((await lab.state()).stats.calls).toBeGreaterThan(0);
    });

    test('?webgpu without an adapter fails loudly instead of falling back', async ({ lab }) => {
      lab.expectError('?webgpu: no WebGPU adapter');
      await lab.open(exp.path, 'webgpu', { ready: ['error'] });
      const s = await lab.state();
      expect(s.backend).not.toBe('webgl2');
      expect(s.errors.join('\n')).toContain('?webgpu');
    });

    test('page basics: title, lang, one h1, canvas hidden from assistive tech', async ({ page, lab }) => {
      await lab.open(exp.path, 'webgl&freeze&t=2');
      await expect(page).toHaveTitle(new RegExp(exp.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      await expect(page.locator('html')).toHaveAttribute('lang', /.+/);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('canvas[data-lab-canvas]')).toHaveAttribute('aria-hidden', 'true');
    });

    test('Theory dialog: opens by button and T, traps focus, Esc closes and returns focus', async ({ page, lab }) => {
      await lab.open(exp.path, 'webgl&freeze&t=2');
      const btn = page.getByRole('button', { name: 'Theory' });
      const dialog = page.getByRole('dialog');
      await expect(btn).toHaveAttribute('aria-haspopup', 'dialog');

      await btn.click();
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('aria-modal', 'true');
      await expect(dialog).toHaveAccessibleName(/\S/);
      // Focus starts inside and stays inside for a full Tab cycle in both directions.
      for (const key of ['Tab', 'Shift+Tab']) {
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press(key);
          expect(await dialog.evaluate((d) => d.contains(document.activeElement)), `focus left the dialog on ${key} #${i + 1}`).toBe(true);
        }
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(btn).toBeFocused();

      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press('t');
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });

    test('pause button: P toggles it, labelled, present only when running', async ({ page, lab }) => {
      await lab.open(exp.path, 'webgl');
      const pause = page.locator('.lab-pause');
      await expect(pause).toBeVisible();
      await expect(pause).toHaveAccessibleName(/pause|play/i);
      const before = await pause.getAttribute('aria-label');
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press('p');
      await expect(pause).not.toHaveAttribute('aria-label', before);
      await page.keyboard.press('p');
      await expect(pause).toHaveAttribute('aria-label', before);
    });
  });
}
