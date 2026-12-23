# Experiment ideas: shortlist

_Researcher, first pass. Each idea fits one small, self-contained page._

> **How the links were checked.** This session's network blocks direct fetches of most reference hosts (iquilezles.org, threejs.org, gsap.com, github.com pages and others returned proxy 403 or DNS failure). So every link below was **confirmed to exist through web-search results** (URL, title and snippet), not opened and read in full. Re-open them before quoting specifics. Links I could not confirm at all were left out. The most notable gap is the individual threejs.org example pages: search confirms the examples exist, but not their exact URLs, so I cite the TSL docs and manual instead.

Legend. **Stack:** TSL = three.js `WebGPURenderer` + TSL nodes; "WebGL 2 fallback" = the same code running on the renderer's WebGL 2 backend (`forceWebGL: true` to test). **Difficulty:** S ≈ ≤1 day, M ≈ 2–3 days, L ≈ a week or more. **Perf risk:** how likely it is to miss 60 fps on a mid-range laptop or phone.

---

## 1. SDF "liquid sculpture": a raymarched smooth-union morph (TSL)

**Pitch.** A few primitives (sphere, torus, rounded box) melt into one another in a full-screen fragment shader, with iridescent shading and soft shadows. What makes it interesting: the shapes are *continuous* in shape-space, so blends look like liquid, not cross-fades, and every parameter (blend radius `k`, positions) can be animated by GSAP or the pointer.

**Theory.** Each shape is a signed distance function f(p): the distance from p to the surface, negative inside. Raymarching ("sphere tracing") advances a ray by f(p) at each step; that step size is safe because nothing can be closer than f(p). Union is `min(a,b)`. *Smooth* union replaces `min` with a polynomial smooth-min `smin(a,b,k)`, which rounds the crease over a width k. Quilez notes it never exceeds the true min, so marching does not overshoot. Normals come from the SDF gradient (central differences or the tetrahedron trick), and ambient occlusion and soft shadows come almost free by sampling f along the normal or light ray. The only subtle part is keeping f close to a true distance (Lipschitz ≤ 1) after domain distortions; otherwise the march overshoots and you get holes.

**Stack fit.** TSL fragment-only (`Fn`, `Loop`, `If`/`Break`). No compute, so it **runs on the WebGL 2 fallback** unchanged. GSAP can drive the uniforms.

**Difficulty / perf.** M / medium. Cost is pixels × steps: cap steps (~64–96), render at 0.5–0.75× DPR and upscale, and early-out on a bounding sphere.

**References**
- Inigo Quilez, *Distance functions*: https://iquilezles.org/articles/distfunctions
- Inigo Quilez, *Smooth minimum*: https://iquilezles.org/articles/smin
- Jamie Wong, *Ray Marching and Signed Distance Functions*: https://jamie-wong.com/2016/07/15/ray-marching-signed-distance-functions
- three.js TSL docs: https://threejs.org/docs/pages/TSL.html

**What to steal.** IQ's `smin` (the polynomial variant) and his primitive catalogue; Wong's step-by-step build order (sphere → lighting → combine → transform) as the page's teaching outline.

---

## 2. Curl-noise particle field: 1M GPU particles via TSL compute

**Pitch.** A million points drift in a smoke-like, divergence-free flow that swirls around the cursor or an invisible SDF obstacle. What makes it interesting: it reads as fluid but has no simulation cost beyond one noise evaluation per particle.

**Theory.** Take a smooth potential ψ (3D: three noise channels) and use its curl, v = ∇×ψ, as the velocity field. The divergence of a curl is identically zero, so the flow is incompressible: particles never bunch into sinks or tear apart, which is exactly what makes it look like fluid. Obstacles are handled by ramping ψ to zero near a boundary (Bridson et al. use the distance field for that). Particles live in storage buffers and are advanced each frame by a compute kernel (`p += v(p)·dt`), then drawn as instanced points or sprites. Noise derivatives can be analytic or done by finite differences (6 extra samples).

**Stack fit.** TSL compute (`instancedArray`, `Fn().compute(n)`) is the natural fit. **WebGL 2 fallback: partial.** Simple TSL compute is emulated on the WebGL backend, but WebGPU-only features (atomics, indirect draws) are not. Plan a reduced-count fallback and test it early with `forceWebGL`.

**Difficulty / perf.** M / medium. Bandwidth-bound: keep particle state to vec4 (pos + age), use half-res additive blending, and scale the count by device.

**References**
- Bridson, Hourihan, Nordenstam, *Curl-Noise for Procedural Fluid Flow* (SIGGRAPH 2007), PDF: https://www.dneg.com/wp-content/uploads/2022/11/2007.pdf
- three.js manual, WebGPURenderer (fallback and `forceWebGL`): https://threejs.org/manual/en/webgpurenderer.html
- Maxime Heckel, *Field Guide to TSL and WebGPU*: https://blog.maximeheckel.com/posts/field-guide-to-tsl-and-webgpu/

**What to steal.** Bridson §2–3 (boundary ramp); Heckel's compute-buffer setup pattern.

---

## 3. Reaction–diffusion skin (Gray–Scott), steered by scroll

**Pitch.** Coral, fingerprint and spot patterns grow live across the page. Scrolling moves the (feed, kill) parameters through the pattern map, so the texture "evolves" as you read. What makes it interesting: tiny parameter changes cause dramatic, organic morphology changes, which are perfect for scroll scrubbing.

**Theory.** Two chemicals A and B on a grid. Each step: A' = A + (D_A∇²A − AB² + f(1−A))Δt, and B' = B + (D_B∇²B + AB² − (k+f)B)Δt. ∇² is a 3×3 Laplacian convolution. The AB² term is autocatalysis; feed f replenishes A, and kill k removes B. Different (f, k) regions give spots, stripes, mazes and "mitosis". Because each cell only reads neighbours, it maps perfectly to a ping-pong texture or storage buffer, with many (8–20) sub-steps per frame. Render by mapping B through a colour ramp, optionally using ∇B as a normal for fake lighting.

**Stack fit.** TSL compute on WebGPU; a render-to-texture ping-pong version **runs on WebGL 2**. GSAP ScrollTrigger maps progress to (f, k).

**Difficulty / perf.** S–M / low–medium. A 512² grid × 16 steps is cheap; keep the grid resolution independent of DPR.

**References**
- Karl Sims, *Reaction-Diffusion Tutorial*: https://karlsims.com/rd.html
- Robert Munafo, *Xmorphia* (the f/k parameter map): https://mrob.com/pub/comp/xmorphia/index.html
- Red Blob Games, *Turing patterns*: https://www.redblobgames.com/x/2202-turing-patterns/

**What to steal.** Sims's starting constants (D_A=1.0, D_B=0.5, f=0.055, k=0.062) and Munafo's map, which works as a "scroll path" through parameter space. Note Red Blob's warning that formulations differ in how kill is defined; pick one and stick to it.

---

## 4. Cursor ink: stable-fluids smoke on a grid (TSL compute)

**Pitch.** A dark page where the cursor drags glowing ink that swirls, curls and dissipates realistically. What makes it interesting: the most "alive" response to input you can get on the web; it is the classic showpiece.

**Theory.** Jos Stam's stable fluids as presented by Harris in GPU Gems ch. 38. The velocity field u on a grid is advected semi-Lagrangianly (trace back along u and sample), then forces (the cursor splat) are added, then u is made divergence-free: solve the Poisson equation ∇²p = ∇·u with ~20–40 Jacobi iterations and subtract ∇p. Dye is advected through u. Vorticity confinement adds back the small swirls that numerical diffusion kills. Each step is a full-grid pass, which makes it an ideal compute or ping-pong workload.

**Stack fit.** TSL compute is cleanest; a render-target version **runs on WebGL 2** (Dobryakov's well-known demo is pure WebGL).

**Difficulty / perf.** L / medium–high. The pressure solve dominates. Simulate at 128–256² and render dye at higher resolution.

**References**
- Mark Harris, *Fast Fluid Dynamics Simulation on the GPU* (GPU Gems ch. 38): https://developer.nvidia.com/gpugems/GPUGems/gpugems_ch38.html
- Pavel Dobryakov, WebGL Fluid Simulation (MIT): https://github.com/PavelDoGreat/WebGL-Fluid-Simulation

**What to steal.** Harris's pass order and boundary handling; Dobryakov's tuning (dissipation, splat radius, bloom) is a good look target. Read his code but don't copy it wholesale: it is MIT-licensed, so keep attribution if anything is ported.

---

## 5. FLIP layout morph: grid ↔ list ↔ detail with GSAP Flip

**Pitch.** A gallery of cards reflows between grid, list and a full-bleed detail view. Every card glides to its new place, with staggered easing and shared-element zoom. What makes it interesting: DOM layout changes (normally instant jumps) become continuous motion, at compositor cost.

**Theory.** FLIP = **F**irst (measure the bounding box), **L**ast (apply the new layout and measure again), **I**nvert (apply a transform that puts the element visually back at First), **P**lay (animate the transform to identity). Only `transform` and `opacity` animate, so there is no layout thrash per frame. All the expensive measuring happens once, within the ~100 ms after input that users do not perceive. GSAP Flip automates getState/from, handles nested transforms and scale correction, and returns a timeline you can stagger or scrub. Compare with the native View Transition API (snapshots instead of live elements) as a sidebar.

**Stack fit.** Plain GSAP + DOM/CSS. No GPU code; works everywhere.

**Difficulty / perf.** S / low. Watch out for text distortion under scale (counter-scale children or crossfade) and use `absolute: true` for flex and grid.

**References**
- Paul Lewis, *FLIP Your Animations*: https://aerotwist.com/blog/flip-your-animations/
- GSAP Flip plugin docs: https://gsap.com/docs/v3/Plugins/Flip
- MDN, View Transition API: https://developer.mozilla.org/docs/Web/API/View_Transition_API

**What to steal.** Lewis's 100 ms budget argument for the write-up; GSAP's `Flip.from(state, {absolute, nested, stagger})` pattern.

---

## 6. Scroll-choreographed scene: a pinned storyboard with ScrollTrigger

**Pitch.** A pinned section where scrolling plays a designed sequence (type splits in, an object assembles, the camera dollies through a three.js scene), then releases. What makes it interesting: it tests choreography craft (overlap, anticipation, settle) rather than tech, and it is the reusable backbone for every other experiment's landing section.

**Theory.** ScrollTrigger maps scroll position into a timeline's progress (`scrub: true` gives a direct mapping; `scrub: 1` adds a 1 s low-pass lag that hides wheel jitter). `pin` fixes the section and inserts a spacer so layout doesn't collapse. The real theory is in timing: treat the timeline as a function progress → state and design it with overlapping tweens and labelled beats, not chained delays. Make it reversible (scrolling up must look intentional) and respect `prefers-reduced-motion`. For three.js, drive camera and uniform values from the same timeline, so DOM and WebGL stay in sync.

**Stack fit.** GSAP + ScrollTrigger (+ optional three.js canvas). Works with either renderer backend.

**Difficulty / perf.** S–M / low–medium. Avoid animating the pinned element itself (animate its children), and never trigger layout in onUpdate.

**References**
- GSAP ScrollTrigger docs: https://gsap.com/docs/v3/Plugins/ScrollTrigger
- GreenSock's ScrollTrigger demo pen: https://codepen.io/GreenSock/pen/RwPXQOQ

**What to steal.** The `start/end/"+=N"` pin pattern; numeric scrub as a free smoothing filter. Ask the Designer for beat timings in numbers.

---

## 7. Theory explainer: "Springs vs. easing curves", an interactive diagram

**Pitch.** An interactive page that drags a box with a spring next to the same move with a cubic-bezier ease. Live plots show x(t), v(t) and the damping ratio ζ on a slider sweeping under-, critically- and over-damped. A second panel shows a mid-flight retarget: easing jumps, the spring stays continuous. What makes it interesting: it *teaches* why springs feel physical, and the diagram itself is a motion piece.

**Theory.** A damped spring is m·x'' + c·x' + k·(x − target) = 0. With ω₀ = √(k/m) and ζ = c / (2√(mk)): for ζ < 1 it oscillates (overshoot); ζ = 1 is *critically damped*, which returns fastest with no overshoot, x(t) = (C₁ + C₂t)e^(−ω₀t); for ζ > 1 it creeps. Unlike a bezier ease, the state is (x, v), so changing the target mid-motion preserves velocity: that is why springs handle interruption gracefully. Integration matters: explicit Euler gains energy and explodes at large dt, semi-implicit Euler is stable enough for UI, and the closed-form solution is exact for any frame time. The page can show all three side by side at a slider-controlled dt. Duration is not a parameter, which is the usual designer objection; show the "settle time ≈ 4/(ζω₀)" relationship as the answer.

**Stack fit.** Plain JS + SVG/Canvas 2D for the plots, GSAP for page transitions. No GPU needed; runs everywhere.

**Difficulty / perf.** S–M / low. Most of the effort is the diagram design and copy.

**References**
- Josh W. Comeau, *A Friendly Introduction to Spring Physics*: https://joshwcomeau.com/animation/a-friendly-introduction-to-spring-physics/
- MathWorks, *Damped harmonic oscillator* (derivation including the critical limit): https://www.mathworks.com/help/symbolic/physics-damped-harmonic-oscillator.html
- Brown University EN4 notes, *Damped vibrations*: https://www.brown.edu/Departments/Engineering/Courses/En4/notes_old/Dampedvibes/Dampedvibes.html

**What to steal.** Comeau's sandbox-first teaching style; the ζ/ω₀ parameterization (more designer-friendly than raw stiffness and damping).

---

## 8. Flocking ribbons: boids on the GPU (TSL compute)

**Pitch.** Thousands of birds or fish rendered as short ribbons that flock, split around the cursor and re-form. What makes it interesting: emergent group motion from three local rules. Every frame is unscripted.

**Theory.** Reynolds' boids: each agent steers by the sum of separation (avoid crowding), alignment (match the neighbours' heading) and cohesion (move toward the neighbours' centre), limited to a perception radius, plus a speed clamp. The naive version is O(n²) neighbour checks, which is fine on the GPU up to ~4–8k agents. Beyond that, use a uniform-grid spatial hash (counting sort by cell, using atomics), which is a good compute-shader lesson in itself. Ribbon trails come from storing the last N positions per agent in a ring buffer.

**Stack fit.** TSL compute. **WebGL 2 fallback: only the naive O(n²) version at a low count.** The spatial hash needs atomics (WebGPU-only per the three.js forum).

**Difficulty / perf.** M–L / medium–high (O(n²) scaling).

**References**
- Craig Reynolds, *Flocks, Herds, and Schools: A Distributed Behavioral Model* (SIGGRAPH 1987), PDF: https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/reynolds87.pdf
- WebKit, *Compute Shader Flocking* (WebGPU demo): https://webkit.org/demos/webgpu/compute-boids.html
- three.js manual, WebGPURenderer: https://threejs.org/manual/en/webgpurenderer.html

**What to steal.** Reynolds' weighting and perception-radius discussion; the WebKit demo's buffer layout as a minimal WGSL reference.

---

### Bonus (cheap filler or background): domain-warped fBm backdrop

f(p) = fbm(p + 4·fbm(p + 4·fbm(p))): a marbled, flowing gradient in ~30 lines of TSL. It runs on WebGL 2 and costs S / low. It makes a good shared background for the site shell. Refs: https://iquilezles.org/articles/warp, https://iquilezles.org/articles/fbm, https://thebookofshaders.com/13/

---

## Coverage check

| # | Idea | Kind | Stack | WebGL 2 fallback | Diff. | Perf risk |
|---|------|------|-------|------------------|-------|-----------|
| 1 | SDF liquid sculpture | shader | TSL fragment | yes | M | med |
| 2 | Curl-noise particles | compute | TSL compute | partial | M | med |
| 3 | Reaction–diffusion | compute/shader | TSL compute or RTT | yes (RTT) | S–M | low–med |
| 4 | Stable-fluids ink | compute | TSL compute | yes (RTT) | L | med–high |
| 5 | FLIP layout morph | animation | GSAP Flip | n/a (DOM) | S | low |
| 6 | Scroll storyboard | animation | GSAP ScrollTrigger | n/a | S–M | low–med |
| 7 | Springs vs easing | theory explainer | JS + SVG | n/a | S–M | low |
| 8 | GPU boids | compute | TSL compute | naive only | M–L | med–high |

That gives 2 pure-animation ideas (5, 6), 5 TSL/WebGPU ideas (1–4, 8) and 1 explainer (7). Note that 1 and 3 each carry an explainer layer too.

## Ranked top 3

1. **#1 SDF liquid sculpture. Recommended as M1.** It is the best "TSL shader study": it exercises TSL control flow (`Loop`, `Break`, `Fn`), uniforms and GSAP-driven parameters without compute. It works identically on the WebGL 2 fallback, so QA can test both backends from day one. The theory (distance fields, sphere tracing, smooth-min, gradient normals) fits a short, honest write-up with live sliders. Visual payoff per line of code is high, and the perf knobs (step cap, DPR scale) are easy to expose for QA's budget.
2. **#7 Springs vs easing explainer.** Low risk, no GPU, and it produces reusable spring utilities plus a vocabulary (ζ, ω₀) that the Designer and Lead can use for every later motion spec. A good parallel track while M1 is in review.
3. **#2 Curl-noise particles.** The natural M2: it introduces TSL compute and storage buffers on top of M1's noise and SDF code (the SDF from #1 can be the obstacle). It also forces an early answer on the compute-on-fallback question.

Close runner-up: #3 reaction–diffusion (cheap, striking, scroll-friendly), which is a good M3 candidate.

## Open questions for the Lead

1. **Fallback policy for compute experiments:** is "WebGPU only, with a static poster on WebGL 2" acceptable, or must every page animate on WebGL 2? This changes #2, #4 and #8.
2. **Network access:** the research session can't open threejs.org, iquilezles.org, gsap.com or github.com directly. If those hosts are allowed, I can re-verify links by reading them and pull exact example file names.
3. **GSAP plugins:** confirm we're fine depending on Flip and ScrollTrigger (and SplitText for #6) from the `gsap` npm package.
