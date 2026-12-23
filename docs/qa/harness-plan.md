# QA harness plan (M0)

Status: plan, no code yet. Owner of this doc: QA. Written against the hooks contract the Lead is building on `claude/m0-scaffold` (not pushed yet when this was written, so details below are assumptions to confirm).

## 0. Facts measured in this container (Playwright 1.63, Chromium 159, headless)

| Launch flags | WebGL 2 | `navigator.gpu` | WebGPU adapter |
|---|---|---|---|
| none (default) | yes, SwiftShader via ANGLE/Vulkan | yes (on http://localhost) | **no**, so three.js falls back to WebGL 2 by itself |
| `--enable-unsafe-webgpu` | yes | yes | yes (but device is lost on first present, so screenshots are blank) |
| `--disable-gpu --disable-software-rasterizer` | **no** | n/a | no |

Consequences:
- Every pixel test uses `?webgl` (explicit, rather than relying on "no adapter").
- One test project launches with `--enable-unsafe-webgpu` to exercise WebGPU *initialisation* only (no pixels).
- One test project launches with `--disable-gpu --disable-software-rasterizer` to check the **real** no-WebGL path, as a cross-check of the `?nogl` simulation.
- On `about:blank` `navigator.gpu` is undefined (insecure context): always test over `http://localhost`, never `setContent`.

## 1. Layout

```
playwright.config.ts            # projects below; BASE_URL switches local vs Vercel preview
tests/e2e/
  support/
    manifest.ts                 # loads the gallery manifest (sync, at collection time)
    lab.ts                      # fixture: open(slug, params), waitReady(), collects console/page errors
    console-allowlist.ts        # known-harmless messages, each with a reason + link
    urls.ts                     # builds ?webgl&freeze&t=… URLs
  gallery.spec.ts               # gallery renders, every manifest entry has a working link
  smoke.spec.ts                 # per experiment: loads, ready, no errors (WebGL 2)
  webgpu.spec.ts                # per experiment: WebGPU init path, no pixels
  visual.spec.ts                # per experiment: screenshots (serial)
  determinism.spec.ts           # per experiment: same frame rendered twice is identical
  fallback.spec.ts              # ?nogl + real no-GL launch
  reduced-motion.spec.ts        # per experiment + gallery
  a11y.spec.ts                  # axe-core + keyboard, per page
  perf.spec.ts                  # headless-honest runtime metrics (see §6)
  __screenshots__/              # baselines, committed, Linux/CI-generated only
scripts/check-bundle-size.mjs   # reads dist/.vite/manifest.json, gzip sizes vs budgets
qa/bundle-budget.json           # budgets (QA owns; changes need Lead OK in the PR)
```

Playwright projects (`playwright.config.ts`):

| Project | Specs | Launch | Workers | Timeout |
|---|---|---|---|---|
| `smoke` | gallery, smoke, fallback(`?nogl`), reduced-motion, a11y | default | 2 | 60 s |
| `webgpu` | webgpu | `--enable-unsafe-webgpu` | 1 | 60 s |
| `nogl-real` | fallback (real) | `--disable-gpu --disable-software-rasterizer` | 2 | 30 s |
| `visual` | visual, determinism | default | **1 (serial)** | 180 s, `expect` 30 s |
| `perf` | perf | default | 1 | 120 s |

All projects: viewport 1280×720, `deviceScaleFactor: 1`, `colorScheme: 'dark'` (confirm with Designer), `locale: 'en-US'`, `timezoneId: 'UTC'`, `trace: 'off'` (`retain-on-failure` only when debugging), `retries: 0` locally / `1` in CI for smoke only (never for visual: a flaky screenshot is a bug in determinism, not noise).

## 2. Auto-discovery from the gallery manifest

Playwright needs the list of experiments synchronously when it collects tests, so the manifest must be a **static JSON file readable from Node** (not only a JS module that Vite transforms). Each experiment becomes one `test.describe(slug)` in every per-experiment spec, so adding an experiment adds its checks with no test edits.

Proposed manifest entry (see hook request H1):

```json
{
  "slug": "hello-tsl",
  "title": "Hello TSL",
  "path": "/experiments/hello-tsl/",
  "qa": {
    "times": [2],                 // seconds to screenshot at (default [2])
    "maxDiffPixelRatio": 0.01,    // override only with a reason
    "skip": [],                   // e.g. ["visual"] — needs a reason string next to it
    "reason": ""
  }
}
```

`gallery.spec.ts` also asserts the gallery page and the manifest agree (every manifest entry has a card linking to `path`, no card without an entry), so the manifest can't silently drift from the UI.

## 3. Console, shader and page-error capture

The `lab` fixture attaches before navigation and fails the test at teardown if anything unexpected was seen:

- `page.on('console')` — all `error`s, plus `warning`s matching `/THREE\.|WebGL|GL_|shader|WGSL|TSL|GPUValidationError|GPU device lost/i`. three.js `WebGLRenderer` logs shader compile/link failures via `console.error('THREE.WebGLProgram: Shader Error …')`; the WebGPU backend logs validation errors as warnings/errors too.
- `page.on('pageerror')` — uncaught exceptions and unhandled rejections.
- `page.on('requestfailed')` and responses ≥ 400 for same-origin requests (missing textures, chunks).
- `window.__lab.errors` (hook H2) — read at teardown, to catch errors three.js reports through callbacks rather than the console (`renderer.debug.onShaderError`, `GPUDevice` `uncapturederror`, `device.lost`).
- Allowlist: exact message substrings in `console-allowlist.ts`, each with the reason and a link. Expected entries: SwiftShader's `GPU stall due to ReadPixels` perf warning, the "WebGPU unavailable, falling back" info line. An allowlist entry is reviewed like code; no regexes broader than one message.

The test also waits ~10 extra frames after ready (`__lab.frame(10)`) before teardown, so errors from lazily compiled materials are caught.

## 4. Visual regression

- URL: `<path>?webgl&freeze&t=2` (per manifest `times`). Wait for `documentElement[data-lab-ready="1"]`, then `await __lab.frame(2)` so the paused frame has definitely been presented, then `document.fonts.ready`.
- `expect(page).toHaveScreenshot(\`${slug}-t${t}.png\`, { animations: 'disabled', caret: 'hide', scale: 'css', maxDiffPixelRatio: 0.01, threshold: 0.2 })`, full viewport (DOM text overlays are part of the experiment). Elements marked `[data-lab-volatile]` (fps counters, dev HUD) are masked.
- Two screenshots per experiment max at first; more `times` only where the motion is the point.
- Thresholds: `threshold 0.2` per pixel (YIQ) absorbs SwiftShader anti-aliasing jitter; `maxDiffPixelRatio 0.01` (1 % of pixels) catches real changes. Tune after the first 10 CI runs using the observed diff on unchanged code; record the numbers here.
- **Determinism check** (`determinism.spec.ts`): load the same `?webgl&freeze&t=2` URL in two fresh pages and require the canvas pixels to be identical (`maxDiffPixels: 0`, compared via `canvas.toDataURL` or screenshot buffers). This catches unseeded `Math.random`, wall-clock time leaking into uniforms, and GSAP not pausing — the usual causes of flaky screenshots — with a clearer error message than a baseline diff.
- Baselines are platform-specific (fonts, SwiftShader version). They are generated **only** in the CI Linux image (pinned Playwright Docker image `mcr.microsoft.com/playwright:v1.63.0-noble`, matching the installed version). A `workflow_dispatch` job "update visual baselines" runs `--update-snapshots` on a given branch and commits the PNGs to that branch; the PR then shows the image diff for the Lead to approve. Local runs in cloud sessions are for debugging; their PNGs are not committed (paths are suffixed by platform so they don't collide).
- Serial (`workers: 1`) with long timeouts: SwiftShader compiles shaders slowly and parallel pages starve each other.

## 5. `?nogl` and reduced motion

`fallback.spec.ts`, for the gallery and each experiment:
- `?nogl` (project `smoke`) and a real no-GL launch (project `nogl-real`, no query param) must both:
  - set `__lab.backend === 'none'` and still resolve readiness (hook H3), so the test never waits for a timeout;
  - show a visible fallback message element `[data-lab-fallback]` with non-empty text (and the page's real HTML content still readable);
  - throw no page errors and log no `error`s (the fallback is a designed path, not a crash);
  - pass the axe checks below.

`reduced-motion.spec.ts` (`reducedMotion: 'reduce'` emulation):
- `__lab.reducedMotion === true` (hook H6).
- Without `?freeze`: capture the canvas, wait 1 s (real time), capture again; the difference must be below the threshold, i.e. no autoplaying large motion — unless the manifest declares a reduced-motion behaviour with a reason (e.g. "slow ambient drift ≤ X px/s", numbers from the Designer).
- GSAP/ScrollTrigger: scrolling must still reach all content; scrubbed animations may jump to end states.
- Gallery: no autoplaying previews under reduced motion.

## 6. Performance budget — what headless can and can't tell us

**Honest limits.** Headless Chromium here renders with SwiftShader (CPU). Frame time there measures a software rasteriser, so it says nothing about "60 fps on a mid-range laptop" and must never be used as a pass/fail fps gate. `__lab.fps()` is recorded in the report as information only.

**Gated headless (deterministic, meaningful):**
1. **JS bundle size** (`scripts/check-bundle-size.mjs`, runs after `vite build`, no browser): gzip size of the initial JS graph of each page (entry + its static imports, from `dist/.vite/manifest.json`; dynamic imports reported separately).
   - Gallery page: ≤ 30 KB gz and **must not include three.js**.
   - Each experiment page: ≤ 350 KB gz initial JS to start; final number set after M0 measures `three/webgpu` + TSL + GSAP, then budget = measured + 10 %.
   - Any PR growing a page by > 25 KB gz must say why in the PR.
2. **Renderer work per frame** via `__lab.stats()` (hook H4) at `?webgl&freeze&t=2`: draw calls, triangles, programs, textures, geometries. Stored per experiment in `qa/perf-baseline.json`; fail on > 20 % increase or any increase in shader programs, unless the PR updates the baseline with a reason. These numbers are identical on SwiftShader and a real GPU.
3. **Load and main thread**: time to `data-lab-ready` (warn only, SwiftShader-inflated), long tasks > 200 ms after ready via `PerformanceObserver('longtask')` (fail: a hitch on the CPU side is real on any device), JS heap after 300 frames vs after 60 frames (fail on > 20 % growth: leak check).
4. **CPU cost of `update()`**: `__lab.frame(n)` timings with the render excluded if the Lead can expose it (hook H4); informational at first.

**Needs a real GPU (manual, per experiment before merge to main):** open the Vercel preview on the owner's/a mid-range laptop with `?perf` (hook H8: on-screen fps + frame-time p95 over 10 s, no other change), record device, browser, backend, fps and p95 in `docs/qa/perf-log.md`. Lighthouse (LCP, TBT) against the preview for the gallery, informational, later milestone.

## 7. Accessibility

- `@axe-core/playwright` (new dev dependency) on the gallery and each experiment, in three states: default (`?webgl&freeze`), `?nogl`, and reduced motion. Tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`. Fail on `serious`/`critical`; `moderate`/`minor` are attached to the report and listed in the PR review.
- Explicit checks axe doesn't cover well:
  - page has `<html lang>`, a meaningful `<title>`, exactly one `<h1>`, landmarks (`main`);
  - canvas is either `aria-hidden="true"` (decorative) or has `role="img"` + `aria-label`; text content is real DOM text, not baked into the canvas;
  - keyboard: Tab from the top reaches every gallery card and every control in an experiment, focus is visible (computed outline/box-shadow not `none`), no keyboard trap (Tab eventually leaves the canvas), Escape closes overlays;
  - contrast of DOM text over the canvas is checked by axe only against CSS backgrounds; for text over WebGL, a screenshot-based contrast check at the frozen frame is a follow-up.

## 8. CI (GitHub Actions) — `.github/workflows/e2e.yml`

Triggers: `pull_request`, `push` to `main`, `workflow_dispatch` (with `update_baselines` input). `concurrency` cancels superseded runs per branch.

1. **build** (ubuntu-latest, Node 22): `npm ci`, `npm run build`, `node scripts/check-bundle-size.mjs` (writes a size table to the job summary), upload `dist/` as an artifact.
2. **e2e** (needs build; container `mcr.microsoft.com/playwright:v1.63.0-noble`): download `dist/`, `webServer` = `vite preview --port 4173 --strictPort`, run projects `smoke`, `nogl-real`, `webgpu`, `perf`, then `visual` (serial). Upload the HTML report + diffs as an artifact on failure. Job timeout 30 min.
3. **update-baselines** (dispatch only): same container, `--project=visual --update-snapshots`, commits `tests/e2e/__screenshots__/**` to the dispatched branch.

Playwright version in `package.json` is pinned exactly to the version preinstalled in our cloud containers (1.63.0) so local and CI agree. In cloud sessions we **never** run `playwright install`; CI uses the Docker image, which already contains the browsers.

## 9. Against Vercel previews

- `BASE_URL=https://<preview>.vercel.app npx playwright test --project=smoke --project=nogl-real` — when `BASE_URL` is set the config skips `webServer`.
- Deployment Protection: send `x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET` and `x-vercel-set-bypass-cookie: samesitenone` through `use.extraHTTPHeaders`, read from the environment only. The owner creates the "Protection Bypass for Automation" secret in Vercel and stores it as a GitHub Actions secret; it never goes in the repo, chat or logs.
- Workflow `e2e-preview.yml` on `deployment_status` (state `success`, environment `Preview`), using `github.event.deployment_status.target_url` as `BASE_URL`. Runs smoke, fallback and a11y only — visual stays on the CI build to keep one source of baselines.
- Not set up yet: bypass secret, and whether Vercel posts `deployment_status` to this repo (needs the Vercel GitHub integration). Until then QA checks previews manually and says so in reviews.

## 10. Code review checklist (every PR)

Console clean on both backends; `?webgl&freeze&t=2` deterministic; `?nogl` and reduced-motion paths exist; resources disposed on page hide/unload (geometries, materials, render targets, ScrollTriggers killed); no per-frame allocations in the render loop; bundle delta stated; baseline PNG changes explained; manifest entry added; evidence (screenshots/test output + checked preview link) present per TEAM.md rule 7.

## 11. Hook changes requested from the Lead

| # | Request | Why |
|---|---|---|
| H1 | Gallery manifest as a static JSON file (e.g. `experiments/manifest.json`) with `slug`, `title`, `path`, optional `qa` block (§2); the gallery reads the same file | sync auto-discovery in Playwright; single source of truth |
| H2 | `__lab.errors: string[]` fed by `renderer.debug.onShaderError` (WebGL), `device` `uncapturederror` + `device.lost` (WebGPU), and `window` `error`/`unhandledrejection` | shader errors reported via callbacks don't always reach the console |
| H3 | Readiness in **every** outcome: `data-lab-ready="1"` (drew a frame), `"fallback"` (no GL, message shown), `"error"` (init failed, with `__lab.errors` filled); `__lab.ready` resolves for fallback, rejects for error | tests must never wait for a timeout to learn something failed |
| H4 | `__lab.stats()` → `renderer.info` snapshot `{ calls, triangles, points, lines, programs, geometries, textures }`, plus last `update()` CPU ms if cheap | headless-honest perf gates (§6) |
| H5 | `__lab.seek(t): Promise` — same as `?t=` but without reload; `__lab.frame(n)` documented as "resolves after n frames have been presented"; under `?freeze` the timestep is exactly 1/60 s | several screenshot times per page load on slow SwiftShader; unambiguous frame semantics |
| H6 | `__lab.reducedMotion: boolean` and the experiment honouring `prefers-reduced-motion` | reduced-motion tests |
| H7 | `?freeze` also covers: seeded `Math.random`/noise seeds, no `performance.now()`/`Date` in uniforms, `gsap.ticker.lagSmoothing(0)` and GSAP driven by the lab clock, smooth-scroll (Lenis) off, `document.fonts.ready` awaited before ready, pixel ratio fixed to 1 | determinism (§4) |
| H8 | `?perf` overlay (fps + frame-time p95 over a rolling 10 s), marked `data-lab-volatile`; nothing else changes | manual real-GPU protocol |
| H9 | `?webgpu` forces WebGPU and **fails** (`data-lab-ready="error"`) instead of silently falling back; `__lab.backendReason` string explaining a fallback | WebGPU init test needs to know it really ran on WebGPU |
| H10 | `?nogl` fallback: no canvas created, `[data-lab-fallback]` element with visible text, `__lab.backend === 'none'`; same code path as real no-WebGL detection | §5 |
| H11 | `__lab.contract` version number (start at 1) | the harness can fail loudly on a contract mismatch instead of mysteriously |
| H12 | Hooks stay in production builds (small) so they work on Vercel previews | preview runs (§9) |

## 12. Order of work once approved (follow-ups)

1. `playwright.config.ts`, `lab` fixture, manifest loader, smoke + gallery + fallback specs (local, `vite preview`).
2. Bundle-size script + budget file.
3. Visual + determinism, CI workflow, first baselines via the dispatch job.
4. a11y, reduced motion, perf specs.
5. Preview workflow once the bypass secret and Vercel integration exist.

Open questions: dark or light colour scheme default; whether the manifest lives in `experiments/` or `src/`; final JS budget after M0 measurement.
