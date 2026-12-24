# Roadmap

Status: ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked

## M0: scaffold, gallery, test harness, preview pipeline
| Item | Owner | Status |
|------|-------|--------|
| Vite multi-page site; experiments auto-discovered from `experiments/<slug>/index.html` | Lead | ✅ |
| Gallery index built from each experiment's `meta.json` | Lead | ✅ |
| Shared lab kit (`src/lab/`): renderer (WebGPU → WebGL 2 → graceful message), clock, chrome (back link, Theory drawer, reduced-motion note) | Lead | ✅ |
| Test hooks: `?webgl`, `?webgpu`, `?nogl`, `?freeze`, `?t=`, `?seed=`, `?motion=reduce`, `window.__lab` contract 1 (QA requests H2–H6, H9–H11 done) | Lead | ✅ |
| QA hook requests still open: H7 rest (Lenis off, lagSmoothing), H8 `?perf` overlay | Lead | ⬜ |
| Demo experiment `hello-tsl` (cosine palettes, TSL + GSAP) | Lead | ✅ |
| Smoke test (`npm run smoke`) | Lead | ✅ |
| Playwright harness, part 1: smoke, fallbacks, WebGPU init, bundle budget (`npm run test:e2e`, `npm run size`) | QA | ✅ |
| Harness, part 2: visual regression + determinism, a11y (axe), CI workflow, preview runs | QA | 🟡 |
| Lab visual language (gallery + experiment chrome) | Designer | ✅ (auto-hide bar and Inter font deferred) |
| Vercel project linked to the repo, preview per branch | Lead (owner approved) | ✅ |
| Preview-check tool (`npm run preview:check`) + Protection Bypass for Automation (owner approved) | Lead | ✅ |

## Next up (owner request, 2026-12-24): a hero section of light, `light-harp` (working title)
Reference: the raycast.com hero, for inspiration only. What it does: large diagonal bars of light swell and slide behind a centred headline; their edges dissolve into film grain with a thin blue fringe, on near-black.

Our version must be original: no copied layout, headline, colours or code. Proposed idea: the bars become the strings of a harp of light. Moving across them bends and strums them, each one flares and rings (with sound on), and the headline stays readable on top.

| Item | Owner | Status |
|------|-------|--------|
| Teardown: grain dissolve, colour fringe, bar motion, contrast behind text | Researcher | ⬜ |
| Original concept: arrangement, palette, headline, storyboard, phone layout | Designer | ⬜ |
| Build: one TSL fragment shader plus DOM text; reuses `src/lab/sound.js` | Lead | ⬜ |
| Checks: text contrast over moving light, reduced motion, phone frame rate | QA | ⬜ |

## Live: https://daniyal857.github.io/motionsite-experiments/
Published 2026-12-24, reviewed by QA and the Designer.

| Item | Status |
|------|--------|
| Public site on GitHub Pages with credit; holiday layer switches off after Jan 2, 2027 | ✅ |
| Sound in all four games (`src/lab/sound.js`) | ✅ PR #8 |
| Tikk: draw a ticket | ✅ PR #9, #13, #14 |
| Gus: shell stickers and puddle drums | ✅ PR #10 |
| Dibble: sky garden | ✅ PR #11 |
| Liquid: jelly drum, shape stamps, phone framing | ✅ PR #12 |

Follow-ups: Dibble's sign touches the pause button on phones; Dibble wakes without climbing out of the burrow; a slow double-tap on Tikk's pencil (over 0.5 s) leaves a dot; lighter lip on the frost-bells; liquid frame rate not yet measured on a real phone.

Play ideas saved for later (`docs/research/play-features.md` on `claude/research-play-features`): drop-and-merge liquid blobs, a gust of wind on Dibble's planet, feeding tickets back to Tikk, a sticker shelf in the gallery.

## Owner request: googly eyes → `mind-the-snail` (v1 "Tikk" replaced for originality)
| Item | Owner | Status |
|------|-------|--------|
| Reference teardown + theory notes | Researcher | ✅ `docs/research/googly-machine.md` |
| Character "Tikk", storyboard, motion numbers, copy | Designer | ✅ `docs/design/googly-machine-concept.md` |
| v1 build: look-at, googly physics, print, dither post, glyph field, theory drawer | Lead | ✅ PR #2 |
| Look sign-off on the preview | Designer | ✅ round 2, conditions applied (`docs/design/googly-machine-signoff.md`) |
| Code review + determinism check | QA | ✅ |
| No-WebGL poster (`thumb.webp`, also the gallery card) | Lead | ✅ |
| Owner: "make it so nobody says it looks similar" → distinctiveness redesign (Designer `docs/design/googly-v2-concept.md`, Researcher `docs/research/googly-tropes.md`) | Designer + Researcher | ✅ |
| `mind-the-snail` (Gus): spring-chain eye-stalks, split attention, paper-cutout shader, poke, dew drops, moods | Lead | ✅ PR #2 |
| Keep Tikk (`googly-machine`) as its own page in the gallery (owner request) | Lead | ✅ PR #2 |
| Gus refinements for play (owner request): food, rain | Lead + Designer | ✅ |
| Gus follow-ups: scroll-out pop-up book, foot ripple, crease lines, half-res shadows | Lead | ⬜ |
| References from motionsites.ai (public pages only) → experiment ideas | Researcher | ✅ `docs/research/motionsites-references.md` |

## M1: first experiment (TSL shader study + theory write-up)
| Item | Owner | Status |
|------|-------|--------|
| Pick the experiment: **`sdf-liquid`**, a raymarched smooth-union SDF sculpture (Researcher's #1) | Lead | ✅ |
| Concept, storyboard, motion targets in numbers | Designer | ✅ `docs/design/sdf-liquid-concept.md` |
| Build in `experiments/sdf-liquid/` (PR #3) | Lead | ✅ |
| Theory write-up (README + Theory drawer with SVG diagrams and live controls) | Lead | ✅ |
| QA pass: harness green, reduced motion, `?nogl` (60 fps not measured on real hardware) | QA | ✅ |

## Backlog (experiment ideas)
From `docs/research/ideas-shortlist.md` (Researcher, ranked) — full theory and references there.

| # | Idea | Kind | WebGL 2 fallback | Size | Note |
|---|------|------|------------------|------|------|
| 1 | SDF liquid sculpture | TSL fragment | yes | M | ✅ **M1** |
| 2 | Springs vs easing (interactive explainer) | theory / JS + SVG | n/a | S–M | parallel track; Designer concept in progress |
| 3 | Curl-noise particles (1M, TSL compute) | compute | partial | M | M2 candidate |
| 4 | Reaction–diffusion skin, scroll-steered | compute / RTT | yes | S–M | M3 candidate |
| 5 | Stable-fluids cursor ink | compute | yes (RTT) | L | |
| 6 | FLIP layout morph (GSAP Flip) | animation | n/a | S | |
| 7 | Pinned scroll storyboard (ScrollTrigger) | animation | n/a | S–M | |
| 8 | GPU boids ribbons | compute | naive only | M–L | |
| + | Domain-warped fBm backdrop | TSL fragment | yes | S | filler / shared background |
| 9 | Pocket planet buddy: original toy character on a glowing planet (Fresnel atmosphere, bloom, spring parallax, googly eyes) | three.js + TSL | yes | M | ✅ built as `pocket-planet` (PR #4) |
| 10 | Starfield with shooting stars (reusable background) | TSL / points | yes | S | from motionsites refs |
| 11 | "Type sandwich": giant headline layered behind the 3D subject | DOM + three.js | yes | S | from motionsites refs |
| 12 | Instanced bioluminescent glass garden | TSL, instancing | yes | M | from motionsites refs |
| 13 | Explainer: video hero vs real-time hero (cost, control, interactivity) | theory | n/a | S | from motionsites refs |

Policy for compute-only experiments: WebGPU-only with a static poster and the theory text on WebGL 2 is acceptable when a reduced fallback is not cheap.

## Quality bar (every experiment)
- 60 fps on a mid-range laptop; JS budget 300 kB gzip per page.
- `prefers-reduced-motion` path (still or slowed), works with WebGL off (graceful message, theory still readable).
- Deterministic hooks (`?freeze`, `?t=`) so screenshots are reproducible.
- A README with the theory, references, and hooks.
