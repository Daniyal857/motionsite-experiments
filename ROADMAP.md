# Roadmap

Status: ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked

## M0: scaffold, gallery, test harness, preview pipeline
| Item | Owner | Status |
|------|-------|--------|
| Vite multi-page site; experiments auto-discovered from `experiments/<slug>/index.html` | Lead | 🟡 PR open |
| Gallery index built from each experiment's `meta.json` | Lead | 🟡 PR open |
| Shared lab kit (`src/lab/`): renderer (WebGPU → WebGL 2 → graceful message), clock, chrome (back link, Theory drawer, reduced-motion note) | Lead | 🟡 PR open |
| Test hooks: `?webgl`, `?webgpu`, `?nogl`, `?freeze`, `?t=`, `?seed=`, `?motion=reduce`, `window.__lab` contract 1 (QA requests H2–H6, H9–H11 done) | Lead | 🟡 PR open |
| QA hook requests still open: H7 rest (Lenis off, lagSmoothing), H8 `?perf` overlay | Lead | ⬜ |
| Demo experiment `hello-tsl` (cosine palettes, TSL + GSAP) | Lead | 🟡 PR open |
| Smoke test (`npm run smoke`) | Lead | 🟡 PR open |
| Full Playwright harness: console/shader errors, visual regression, perf + bundle budget, a11y, CI (plan: `docs/qa/harness-plan.md` on `claude/qa-harness-plan`) | QA | ⬜ plan done, build next |
| Lab visual language (gallery + experiment chrome) | Designer | 🟡 in progress |
| Vercel project linked to the repo, preview per branch | Owner → Lead | ⛔ owner must import the repo into Vercel |
| Preview-check tool (Vercel API `readyState`) + Protection Bypass for Automation | Lead | ⬜ after import; secret needs the owner's OK |

## M1: first experiment (TSL shader study + theory write-up)
| Item | Owner | Status |
|------|-------|--------|
| Pick the experiment: **`sdf-liquid`**, a raymarched smooth-union SDF sculpture (Researcher's #1) | Lead | ✅ |
| Concept, storyboard, motion targets in numbers | Designer | ✅ `docs/design/sdf-liquid-concept.md` |
| Build in `experiments/sdf-liquid/` (PR #3) | Lead | 🟡 |
| Theory write-up (README + Theory drawer with SVG diagrams and live controls) | Lead | ✅ |
| QA pass: harness green, 60 fps target, reduced motion, `?nogl` | QA | 🟡 |

## Backlog (experiment ideas)
From `docs/research/ideas-shortlist.md` (Researcher, ranked) — full theory and references there.

| # | Idea | Kind | WebGL 2 fallback | Size | Note |
|---|------|------|------------------|------|------|
| 1 | SDF liquid sculpture | TSL fragment | yes | M | **M1** |
| 2 | Springs vs easing (interactive explainer) | theory / JS + SVG | n/a | S–M | parallel track; Designer concept in progress |
| 3 | Curl-noise particles (1M, TSL compute) | compute | partial | M | M2 candidate |
| 4 | Reaction–diffusion skin, scroll-steered | compute / RTT | yes | S–M | M3 candidate |
| 5 | Stable-fluids cursor ink | compute | yes (RTT) | L | |
| 6 | FLIP layout morph (GSAP Flip) | animation | n/a | S | |
| 7 | Pinned scroll storyboard (ScrollTrigger) | animation | n/a | S–M | |
| 8 | GPU boids ribbons | compute | naive only | M–L | |
| + | Domain-warped fBm backdrop | TSL fragment | yes | S | filler / shared background |

Policy for compute-only experiments: WebGPU-only with a static poster and the theory text on WebGL 2 is acceptable when a reduced fallback is not cheap.

## Quality bar (every experiment)
- 60 fps on a mid-range laptop; JS budget 300 kB gzip per page.
- `prefers-reduced-motion` path (still or slowed), works with WebGL off (graceful message, theory still readable).
- Deterministic hooks (`?freeze`, `?t=`) so screenshots are reproducible.
- A README with the theory, references, and hooks.
