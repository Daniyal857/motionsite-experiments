# SDF liquid sculpture (`sdf-liquid`)

M1: a TSL shader study. Three raymarched primitives (sphere, torus, rounded box) melt into one another through a smooth-min blend, on a 24 s loop. Concept and numbers: [docs/design/sdf-liquid-concept.md](../../docs/design/sdf-liquid-concept.md) (Designer); idea and references: Researcher's shortlist #1.

## Theory
- **Signed distance functions.** `f(p)` = distance from `p` to the nearest surface, negative inside. Sphere `|p| − r`; torus `|(|p.xz| − R, p.y)| − r`; rounded box via `abs(p) − b`. Transforming a shape means transforming `p` first.
- **Sphere tracing.** March a ray by `f(p)`: nothing can be closer, so the step is safe. A hit is when `f < 0.001·t`. Grazing rays near silhouettes take many steps (see the heatmap toggle).
- **Smooth union.** `smin(a, b, k) = min(a, b) − h²k/4`, `h = max(k − |a − b|, 0)/k` (Inigo Quilez). It rounds the crease over width `k` and never exceeds `min`, so marching can't overshoot. Animating `k` is the "melt".
- **Shading from the field.** Normal = gradient by the tetrahedron trick (4 samples). Soft shadow: march toward the light, keep `min(8h/t)`. AO: 5 samples along the normal. Colour: a Fresnel term through a 3-stop ramp, so it lives on rims and curvature.
- **Bounding sphere early-out** (r 3.2) skips the march for most background pixels.

## Perf
Tiers (steps / render scale / shadow steps / AO): 96/0.75/24/5, 80/0.75/16/5 (default), 64/0.6/12/3, 64/0.5/0/3. Drops a tier when the median frame time over 60 frames is > 20 ms; climbs only after 5 s < 12 ms, at most once per 10 s. `?tier=N` forces one. Render scale lowers the drawing-buffer resolution; the browser upscales.

## Interaction
Pointer tilts the camera (±12° / ±6°), pulls the cluster (0.3) and adds up to 0.25 to `k` toward the edges; hold (≥ 120 ms) squeezes (+0.3 `k`, elastic release). Keys: ←/→ orbit, ↑/↓ blend, R restart, P pause, T theory. The Theory drawer slows the scene to 0.35× and has live controls: `k`, steps, render scale, step-count heatmap.

## Deviations from the concept
- Apart positions ±2.1 (not ±1.6, where the torus already touched) and bounding sphere r 3.2 (r 2.2 clipped the box).
- Under `?freeze` the pixel ratio stays 1 (lab test rule), so render scale only applies live or with `?tier`.

## Notes for TSL
`If(cond, () => Break())` emits `break;` twice (the arrow returns the node); use a block body `() => { Break(); }`. WebGPU flags it as unreachable code; WebGL doesn't.

Reduced motion: a still of the liquid hold (t = 13.5 s); the pointer changes only `k`. No WebGL: the poster (`thumb.webp`, t = 13.5 s) with the banner; the theory and its SVG diagrams still work.
