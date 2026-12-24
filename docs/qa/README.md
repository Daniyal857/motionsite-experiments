# QA harness

Plan and rationale: `docs/qa/harness-plan.md` (branch `claude/qa-harness-plan`).

- `npm run test:e2e`: runs `vite build`, then every Playwright project against `vite preview` (port 4173).
- `npm run test:e2e:only`: the same without rebuilding. Use `npx playwright test --project=smoke` to run one project.
- `npm run size`: checks bundle sizes against `qa/bundle-budget.json` (run it after a build).
- `BASE_URL=https://… npm run test:e2e:only -- --project=smoke`: runs against a deployed URL. It sends the Vercel bypass header when `VERCEL_AUTOMATION_BYPASS_SECRET` is set.
- Never run `playwright install` in cloud sessions: Chromium is preinstalled. `@playwright/test` is pinned to 1.63.0 to match.

Projects: `smoke` (gallery, manifest, per-experiment WebGL 2 smoke, `?nogl`); `nogl-real` (Chromium with GPU and SwiftShader disabled); `webgpu` (`--enable-unsafe-webgpu`, initialisation only, no pixels).

Each experiment is found from `experiments/*/meta.json`. An optional `qa` block (`times`, `maxDiffPixelRatio`, `skip` + `reason`) tunes its checks.

Known: three r188's WebGL backend ignores `preserveDrawingBuffer`, so reading canvas pixels from JS after a frame is presented returns black. `lab.canvasStats()` measures pixels from real screenshots instead.
