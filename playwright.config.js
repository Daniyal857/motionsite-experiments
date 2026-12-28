// Playwright harness (QA). See docs/qa/harness-plan.md.
// Local: `npm run test:e2e` builds, serves dist/ with `vite preview` and runs everything.
// Against a deployed URL: BASE_URL=https://… npx playwright test (no local server;
// a Vercel protection-bypass header is sent when VERCEL_AUTOMATION_BYPASS_SECRET is set).
// Never run `playwright install` in cloud sessions: Chromium is preinstalled.
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const baseURL = process.env.BASE_URL || `http://localhost:${PORT}`;
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

const desktop = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1,
  colorScheme: 'dark',
  locale: 'en-US',
  timezoneId: 'UTC',
};

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  timeout: 60_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL,
    trace: 'off',
    extraHTTPHeaders: bypass
      ? { 'x-vercel-protection-bypass': bypass, 'x-vercel-set-bypass-cookie': 'samesitenone', 'x-vercel-skip-toolbar': '1' }
      : undefined,
  },
  projects: [
    // WebGL 2 on SwiftShader; headless has no WebGPU adapter, so the default path falls back.
    { name: 'smoke', testMatch: /(gallery|smoke|fallback|canvas-a11y|sound|tikk-draw|gus-play|dibble-garden|liquid-play|light-harp|overgrown|break-the-ice|loader-cursor|meter)\.spec\.js/, use: desktop, workers: 2 },
    // Same URL rendered twice must be pixel-identical; seek(t) must equal a fresh ?t=. Serial:
    // SwiftShader is slow and parallel pages starve each other.
    { name: 'determinism', testMatch: /determinism\.spec\.js/, use: desktop, workers: 1, timeout: 180_000 },
    // Real "no WebGL": GPU and the software rasteriser disabled (cross-checks ?nogl).
    {
      name: 'nogl-real',
      testMatch: /nogl-real\.spec\.js/,
      use: { ...desktop, launchOptions: { args: ['--disable-gpu', '--disable-software-rasterizer'] } },
    },
    // WebGPU initialisation only: headless loses the device on present, so no pixel checks here.
    {
      name: 'webgpu',
      testMatch: /webgpu\.spec\.js/,
      use: { ...desktop, launchOptions: { args: ['--enable-unsafe-webgpu'] } },
      workers: 1,
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npx vite preview --port ${PORT} --strictPort`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
