# Concept: SDF liquid sculpture (`sdf-liquid`)

Source idea: Researcher shortlist #1 (ranked top). Shared chrome, palette and tokens: [lab-visual-language.md](lab-visual-language.md).

## Concept (3 lines)
Three raymarched primitives (sphere, torus, rounded box) float in a dark void and melt into one another through a smooth-min blend, like mercury finding its shape.
The surface is a thin-film iridescent skin over near-black, so colour appears only on curvature and at rims; the background stays `--bg`.
The pointer pulls the blend radius and the cluster, so the viewer feels the "liquid" in shape-space rather than watching a cross-fade.

## Scene and look
- Camera: perspective, FOV 35°, at (0, 0, 6) looking at origin. Slow orbit ±12° yaw driven by pointer (see Interaction).
- Background: `#0B0D10` flat, plus a radial vignette to `#06070A` at the corners (fragment-side, cheap).
- Primitives (world units): sphere r 0.9; torus R 0.85 / r 0.28; rounded box half-extents 0.65, corner radius 0.18. Cluster bounding sphere r 2.2 (early-out).
- Shading:
  - Base albedo `#15181D`.
  - Thin-film iridescence: hue from `fresnel = pow(1 - dot(n, v), 3.0)`, mapped through a 3-stop ramp `#7CF2C8` (0.0) → `#B69CFF` (0.5) → `#FFB86B` (1.0), intensity 0.85 × fresnel.
  - Key light direction normalize(-0.4, 0.8, 0.5), colour `#E8EAED`, intensity 1.0; Blinn-Phong spec exponent 64, strength 0.6.
  - Soft shadow k = 8, 24 steps max. AO: 5 samples along n, step 0.08, strength 0.6.
  - Tone: ACES filmic, exposure 1.0, output sRGB.
- Raymarch budget: hit epsilon 0.001 × t, far 12, early-out on the r 2.2 bounding sphere.
- **Perf knob plan** (two uniforms, `uSteps`, `uRenderScale`; DPR capped at 2, bilinear upscale). The page starts at tier 1 and moves down a tier when the median frame time over 60 frames is > 20 ms. It moves up one tier only after 5 s at < 12 ms, and at most once per 10 s to avoid flapping.

  | Tier | uSteps | uRenderScale (× DPR) | Soft-shadow steps | AO samples |
  |---|---|---|---|---|
  | 0 (high, desktop dGPU) | 96 | 0.75 | 24 | 5 |
  | 1 (default) | 80 | 0.75 | 16 | 5 |
  | 2 | 64 | 0.6 | 12 | 3 |
  | 3 (floor) | 64 | 0.5 | 0 (off) | 3 |

  Tier changes are instant (no tween): a resolution change mid-tween looks worse than a step. `?tier=N` forces a tier for QA.

## Storyboard (time-based loop, 24 s, seamless)

Blend radius `k` (smin) and primitive centres over time. Loop is a GSAP timeline, `repeat: -1`; all eases named.

| t (s) | Beat | Sphere pos | Torus pos / rot | Box pos / rot | k | Ease into beat |
|---|---|---|---|---|---|---|
| 0.0 | **Apart**: three separate forms, slight hover | (-1.6, 0, 0) | (0, 0, 0), rotX 0° | (1.6, 0, 0), rotY 0° | 0.10 | — |
| 0.0–4.0 | hold + idle bob (y ±0.06, 3.2 s period, `sine.inOut`) | | | | 0.10 | |
| 4.0–8.0 | **Approach**: outer forms move in | (-0.9, 0.1, 0) | (0, 0, 0), rotX 0→90° | (0.9, -0.1, 0), rotY 0→45° | 0.10→0.45 | `power2.inOut` |
| 8.0–12.0 | **Melt**: full merge, one blob | (-0.3, 0.2, 0.1) | (0, 0, 0), rotX 90→180° | (0.3, -0.2, -0.1), rotY 45→90° | 0.45→0.90 | `sine.inOut` |
| 12.0–15.0 | **Hold liquid**: surface breathes | ± 0.05 noise wobble | rot continues 15°/s | rot continues 10°/s | 0.90 (±0.05, 2.4 s `sine.inOut` yoyo) | |
| 15.0–19.0 | **Pinch off**: box separates first, sphere second, leaving a neck that thins | → (-1.2, 0, 0) | → rotX 270° | → (1.6, 0, 0) at 17.5 s | 0.90→0.25 | `power3.out` |
| 19.0–22.0 | **Settle**: forms overshoot 4 % and come to rest | (-1.6, 0, 0) | rotX 270→360° | (1.6, 0, 0) | 0.25→0.10 | `back.out(1.4)` on x, `power2.out` on k |
| 22.0–24.0 | hold = state at 0.0 | | | | 0.10 | |

Iridescence ramp offset also cycles 0 → 1 over 24 s (`none`), so colour drifts with the loop.

Key frames for QA/visual regression: t = 2 s (apart), 10 s (mid-melt), 13.5 s (liquid hold), 17 s (neck), each with pointer centred.

## Motion targets
- 60 fps on a 2020 integrated-GPU laptop at 1× DPR (render scale 0.75). Frame budget 16.7 ms; shader target ≤ 10 ms GPU.
- Pointer response: uniform follows target with critically-damped smoothing, settle to 2 % ≈ 350 ms (spring ζ = 1, ω₀ = 16.5 rad/s; critical 2 % settle ≈ 5.8/ω₀), or `gsap.quickTo(…, {duration: 0.35, ease: "power3.out"})`.
- Intro on page load: opacity 0 → 1 and k 0.0 → 0.10 over 900 ms `power2.out`, starting 150 ms after first frame is ready (no flash of empty canvas: canvas starts `--bg`).
- Theory drawer open: timeline `timeScale` eases 1 → 0.35 over 400 ms `power2.out` (scene slows but keeps living); restores on close.

## Interaction
- **Pointer move** (over canvas): normalized x ∈ [-1, 1] → camera yaw ±12°; y → pitch ±6°. Pointer distance from centre (0 → 1) adds up to +0.25 to k ("closer to the edge = more liquid"). Cluster centre is pulled toward the pointer by up to 0.3 units.
- **Pointer down / hold** (press ≥ 120 ms): `squeeze` 0 → 1 over 600 ms `power2.out` (adds +0.3 to k); release returns `squeeze` to 0 over 900 ms `elastic.out(1, 0.5)`.
- **Touch**: same as pointer; one-finger drag = pointer move; no pinch zoom (pass to page).
- **Keys**: `←/→` yaw 6° per press (300 ms `power2.out`); `↑/↓` k ± 0.1; `Space`/`P` pause; `T` Theory drawer; `R` reset to t = 0.
- **Theory sliders** (inside the drawer, live): k 0–1.5 (step 0.01, default follows timeline), steps 16–96 (step 8; below 48 the holes and banding are the lesson), render scale 0.5–0.75 (step 0.05), toggle "show step count" heatmap (steps 0 → max mapped `#14171C` → `#FFB86B`). Sliders pause the timeline while dragged and resume on release.

## prefers-reduced-motion
- No autoplay loop. Scene renders the **"Hold liquid" frame (t = 13.5 s)** as a still, with camera orbit disabled.
- Pointer still affects k only (no camera motion, no cluster pull), smoothed over 200 ms `power1.out`; no wobble, no bob, no squeeze elastic (release returns in 200 ms `power1.out`).
- Pause control hidden (nothing to pause). "Play full version" link from the chrome note opts in.
- Theory sliders still work: they are user-initiated changes.

## WebGL off / unsupported
- Show `thumb.webp` (still from t = 13.5 s, 2400×1500 source, displayed `object-fit: cover`) in place of the canvas, plus the lab's standard banner.
- Theory drawer fully works; its diagrams fall back to static SVGs: (1) sphere-tracing steps along a ray, (2) min vs smin curve plot with k = 0.1/0.5/1.0.
- If the shader compiles but runs slowly (< 30 fps after the 0.5× fallback for 3 s), keep rendering at 0.5× and show a small note: "Running at reduced quality."

## GSAP-drivable parameters (uniform contract)

One plain object, tweened by GSAP and copied to TSL uniforms once per frame:

| Param | Type | Range | Default (t = 0) | Notes |
|---|---|---|---|---|
| `k` | float | 0.0–1.5 | 0.10 | smin blend radius; timeline + pointer add-on, clamp result to 1.5 |
| `sphere` | vec3 | each axis −2.0…2.0 | (−1.6, 0, 0) | |
| `torus` | vec3 + `torusRotX` deg | — / 0–360 | (0, 0, 0) / 0 | |
| `box` | vec3 + `boxRotY` deg | — / 0–360 | (1.6, 0, 0) / 0 | |
| `pull` | vec2 | −0.3…0.3 | (0, 0) | cluster offset toward pointer |
| `iriOffset` | float | 0–1 (wraps) | 0 | iridescence ramp phase |
| `yaw`, `pitch` | deg | ±12 / ±6 | 0 | camera |
| `squeeze` | float | 0–1 | 0 | pointer-hold, adds up to +0.3 to k |

Final k in the shader = clamp(timeline k + pointer-edge term (0–0.25) + 0.3 × squeeze, 0, 1.5).

## Open questions
- TSL on the WebGL 2 backend: confirm the 80-step `Loop` with `Break` compiles there (Researcher says yes; QA to verify).
- Whether to ship the step-count heatmap toggle in v1 or as a follow-up.
