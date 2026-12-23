import { test, expect } from './support/lab.js';
import { experiments } from './support/manifest.js';

test.describe('gallery', () => {
  test('lists exactly the experiments in the manifest', async ({ page, lab }) => {
    await lab.open('/');
    await expect(page).toHaveTitle(/Motionsite Experiments/);
    await expect(page.locator('h1')).toHaveCount(1);
    const cards = page.locator('#grid > li.card');
    await expect(cards).toHaveCount(experiments.length);

    const hrefs = await cards.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs.sort()).toEqual(experiments.map((e) => e.path).sort());

    for (const exp of experiments) {
      const card = cards.filter({ has: page.locator(`a[href="${exp.path}"]`) });
      await expect(card.locator('h2')).toHaveText(exp.title);
    }
  });

  test('does not load three.js or create a canvas', async ({ page, lab }) => {
    await lab.open('/');
    expect(await page.evaluate(() => '__THREE__' in window)).toBe(false);
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('every card link opens its experiment', async ({ page, lab }) => {
    for (const exp of experiments) {
      await lab.open('/');
      await page.locator(`a[href="${exp.path}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${exp.path}$`));
      await lab.waitReady(['1']);
    }
  });
});

test.describe('manifest', () => {
  for (const exp of experiments) {
    test(`${exp.folder}: meta.json is valid`, () => {
      expect(exp.slug, `${exp.file}: slug must equal the folder name`).toBe(exp.folder);
      for (const key of ['title', 'summary', 'date']) {
        expect(typeof exp[key] === 'string' && exp[key].length > 0, `${exp.file}: "${key}" required`).toBe(true);
      }
      expect(exp.date, `${exp.file}: date is YYYY-MM-DD`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Array.isArray(exp.tags), `${exp.file}: tags is an array`).toBe(true);
      if (exp.qa.skip.length) expect(exp.qa.reason, `${exp.file}: qa.skip needs qa.reason`).not.toBe('');
    });
  }
});
