// Minimal M0 smoke test (QA replaces it with the full Playwright harness).
// Builds nothing: run `npm run build` first. Serves dist/ with `vite preview`.
// Checks every gallery entry: no console errors, ready flag, backend, ?nogl message,
// and saves a screenshot per experiment to test-results/.
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';

const server = await preview({ preview: { port: 4317, strictPort: true } });
const base = 'http://localhost:4317';
mkdirSync('test-results', { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} :: ${m.text()}`));
page.on('pageerror', (e) => errors.push(`${page.url()} :: ${e.message}`));
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) failed++; };

await page.goto(base + '/');
await page.waitForSelector('html[data-lab-ready="1"]', { state: 'attached', timeout: 60_000 });
const manifest = await page.evaluate(() => window.__labManifest);
check(manifest.length > 0, `gallery lists ${manifest.length} experiment(s)`);

for (const { slug, path } of manifest) {
  await page.goto(`${base}${path}?webgl&freeze&t=2`);
  await page.waitForSelector('html[data-lab-ready="1"]', { state: 'attached', timeout: 60_000 });
  const backend = await page.evaluate(() => window.__lab.backend);
  check(backend === 'webgl2', `${slug}: backend ${backend}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `test-results/${slug}.png` });

  const lab = await page.evaluate(() => ({ contract: __lab.contract, errors: __lab.errors, stats: __lab.stats() }));
  check(lab.contract === 1 && lab.errors.length === 0, `${slug}: contract ${lab.contract}, __lab.errors ${JSON.stringify(lab.errors)}, stats ${JSON.stringify(lab.stats)}`);

  await page.goto(`${base}${path}?nogl`);
  await page.waitForSelector('html[data-lab-ready="fallback"]', { state: 'attached', timeout: 60_000 });
  check(await page.isVisible('[data-lab-fallback]'), `${slug}: ?nogl shows fallback message`);

  await page.goto(`${base}${path}?webgpu`);
  await page.waitForSelector('html[data-lab-ready="error"], html[data-lab-ready="1"]', { state: 'attached', timeout: 60_000 });
  const r = await page.evaluate(() => [document.documentElement.dataset.labReady, __lab.backend, __lab.backendReason]);
  check(r[0] === 'error' || r[1] === 'webgpu', `${slug}: ?webgpu never falls back silently (${r.join(', ')})`);
}

check(errors.length === 0, `no console errors${errors.length ? ':\n  ' + errors.join('\n  ') : ''}`);
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
