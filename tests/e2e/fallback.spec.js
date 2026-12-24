import { test, expect } from './support/lab.js';
import { experiments, skips } from './support/manifest.js';

for (const exp of experiments) {
  test.describe(exp.slug, () => {
    test.skip(skips(exp, 'fallback'), exp.qa.reason);

    test('?nogl shows the graceful message, no canvas, no errors', async ({ page, lab }) => {
      await lab.open(exp.path, 'nogl', { ready: ['fallback'] });
      const s = await lab.state();
      expect(s.backend).toBe('none');
      expect(s.backendReason).toBe('?nogl');
      const msg = page.locator('[data-lab-fallback]');
      await expect(msg).toBeVisible();
      await expect(msg).toHaveText(/\S{10,}/);
      await expect(msg.getByRole('status')).toHaveText(/\S{10,}/);
      await expect(page.locator('canvas[data-lab-canvas]')).toHaveCount(0);
      await expect(page.locator('.lab-pause'), 'no pause button without animation').toBeHidden();
      // The write-up must stay reachable without graphics.
      await page.getByRole('button', { name: 'Theory' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    });
  });
}
