# Pocket planet buddy: technique notes

_Researcher · timebox 20 min · 2026-12-24._

**What it is:** an **original** toy-like character on a small glowing planet. It is motionsites idea #1, reframed to avoid both the glossy-AI-render look and the googly tropes (`docs/research/googly-tropes.md`).

**Links** were confirmed through web-search results (URL, title and snippet), not opened and read in full. Re-check before quoting specifics.

**Target:** three.js `WebGPURenderer` + TSL. **Everything here must also run on the WebGL 2 backend** (`forceWebGL: true`): no compute shaders and no storage buffers in the core path.

---

## 1. The tiny-planet look

### 1.1 Atmosphere: a Fresnel rim shell (cheap, and it reads at a glance)

**Geometry:** a second sphere at radius `R_atm = R_planet × (1.08–1.15)`, rendered with **back faces** (`side: BackSide`), **additive blending** and `depthWrite: false`. Back faces mean you see the far inside wall of the shell, so the glow hugs the limb and does not cover the planet's face.

**Shading (TSL):**
- Start from `rim = 1 − saturate(dot(N, V))`, then `glow = pow(rim, p)` with `p ≈ 2–4`. For a back-face shell, flip N, or use `dot(−N, V)`.
- **Day/night tint:** `sun = saturate(dot(N, L) · 0.5 + 0.5)` (a half-Lambert, so the glow wraps a little past the terminator). Use `color = mix(nightTint, dayTint, sun) · glow`.
- **Edge fade:** multiply by `smoothstep(0, 0.15, dot(−N, V))`, so the outermost shell edge doesn't end in a hard line.

**Cost:** one extra draw of a ~32×32-segment sphere, so effectively free.

### 1.2 Scattering-lite gradients (no raymarching)

A real atmosphere integrates Rayleigh and Mie scattering along view rays (O'Neil, GPU Gems 2 ch. 16; Lague's *Coding Adventure: Atmosphere*). We fake the three cues that sell it:

1. **Wavelength-dependent limb colour.** Blue scatters far more than red, so the rim is bluer toward the lit side and warmer near the terminator. Lerp the rim colour along `dot(N, L)`: blue-cyan on the day side, a narrow orange-pink band near `N·L ≈ 0`, deep violet on the night side.
2. **Density falls with altitude.** In the shell shader, approximate altitude by the rim factor (the limb is "thicker" atmosphere). The exponential `exp(−k·(1 − rim))` gives a soft inner falloff instead of a hard ring.
3. **Aerial perspective on the planet surface.** Inside the planet material, mix toward the atmosphere colour by `pow(1 − N·V, 3) × 0.4`, so the ground fades into haze at the edges. This one line does a lot of the "it's a planet" work.

Optional **sky backdrop:** a full-screen gradient (deep navy to near-black), plus a faint radial glow behind the planet in screen space centred on its projected position. It is one pass and costs nothing.

### 1.3 Bloom and glow on the WebGL 2 fallback

- **Option A: three's `BloomNode`** (`three/addons/tsl/display/BloomNode.js`, used through `RenderPipeline`/`PostProcessing`). It is the standard mip-chain bloom: threshold → successive downsamples → blurs → recombine.
  - **Cost:** scales with resolution and mip count. On a mid laptop at 1080p, expect a few ms. Halve it by running the scene pass at 0.5–0.75 DPR, or by limiting the mip levels.
  - A three.js forum thread reports **visible grain** in some setups; check it before tuning.
  - **WebGL 2:** it is a plain render-target chain, so it works on the fallback.
- **Option B: cheap emissive halos, no post-processing (recommended default).** Only a few things should glow (the atmosphere, a few lamps or flowers, the character's eye-light), so give each glowing object a **camera-facing quad (sprite)** with a radial falloff texture or an analytic `exp(−r²·k)` in TSL, blended additively.
  - **Cost:** a handful of quads, nearly free, with no full-screen passes. That matters a lot on phones.
  - **Pitfall:** sprites don't occlude correctly behind the planet. Fade them using a depth test against the planet sphere (a ray–sphere check in the vertex shader), or keep halos on the camera-facing hemisphere.
- **Recommendation:** ship B by default and offer A behind a "quality: high" toggle. That way the WebGL 2 or low-end path never runs a full-screen blur.

**Links:**
- [O'Neil, *Accurate Atmospheric Scattering* (GPU Gems 2, ch. 16)](https://developer.nvidia.com/gpugems/GPUGems2/gpugems2_chapter16.html) (the physics we approximate)
- [Sebastian Lague, *Coding Adventure: Atmosphere* (video mirror page)](https://rosetta.to/u/sebastianlague/coding-adventure-atmosphere) (an intuitive explanation of wavelength scattering and density falloff)
- [three.js BloomNode docs](https://threejs.org/docs/pages/BloomNode.html)
- [three.js manual, post-processing with WebGPURenderer](https://threejs.org/manual/en/webgpu-postprocessing.html)
- [three.js forum, BloomNode grain](https://discourse.threejs.org/t/how-to-remove-webgpu-bloomnode-grain/72711)
- [three.js manual, WebGPURenderer and the WebGL 2 fallback](https://threejs.org/manual/en/webgpurenderer.html)

---

## 2. Walking on a sphere

### 2.1 Keeping the character upright

- **Local up:** `up = normalize(position − planetCenter)`. Place the feet at `planetCenter + up · (R + groundOffset)`.
- **Tangent frame:** keep a **heading vector** `f` (where the character faces). Each frame, re-orthogonalise it against the new up: `f = normalize(f − up·dot(f, up))`. Then `right = cross(up, f)` (choose the order for your handedness), and build the rotation matrix from the basis `(right, up, f)` with `Matrix4.makeBasis`, then a quaternion via `setFromRotationMatrix`.
- **Why not `lookAt` each frame:** it needs a separate up reference, loses heading information and **flips near the poles**. Carrying the heading forward and re-projecting it is stable everywhere.
- **Alternative (incremental):** each frame, `q_align = setFromUnitVectors(prevUp, up)`, then `orientation = q_align · orientation`. This is Catlike Coding's approach: rotate *from the previous alignment* rather than rebuilding, which avoids snaps.
  - **Pitfall:** `setFromUnitVectors` is unstable for nearly opposite vectors. That never happens frame to frame, but don't use it for big jumps.
- **Moving:** advance the position along the tangent, `p += f · speed · dt`, then **re-project onto the sphere** (`p = c + normalize(p − c) · R`). For a *small* planet, also rotate `f` by the change in up (parallel transport), which the re-orthogonalisation above approximates.
- **Turning:** rotate `f` about `up` by `yawRate · dt`.
- **Hop or jump:** use a radial velocity `v_r` with gravity toward the centre: `v_r −= g·dt`, `h += v_r·dt`, and land when `h ≤ 0`. A tiny planet with low gravity gives long, floaty, readable arcs, which is great for a toy.

### 2.2 Orbit camera and spring cursor parallax

- **Base camera:** orbit the planet centre at distance `D`, with azimuth and elevation `(θ, φ)`. Clamp `φ`, or better, build the camera frame from the **character's up**, so the character stays roughly upright on screen as it walks. This is a "follow-orbit": the target is the character's position, and the camera's up is the character's up, slerped slowly.
- **Cursor parallax:** map the pointer in NDC `(x, y)` to a small offset `(Δθ, Δφ) = (x·4°, y·3°)`. Drive the actual offset with a **critically damped spring** (ζ = 1, ω ≈ 6–8 rad/s for the camera: slower than eyes, so it feels heavy and calm). Integrate at a fixed sub-step, as in our googly code.
- **Depth layering for free:** the stars (far), atmosphere (mid) and character (near) all parallax correctly because it is a real camera move. No 2D layer tricks are needed.
- **Touch:** use the gyro (opt-in; iOS needs `requestPermission` from a gesture) or a slow idle drift from smoothed noise.
- **Reduced motion:** no parallax; use a static framing.

**Links:**
- [Catlike Coding, *Custom Gravity* (sphere gravity, alignment quaternion, orbit camera)](https://catlikecoding.com/unity/tutorials/movement/custom-gravity/)
- [three.js Quaternion docs (`setFromUnitVectors`, `setFromRotationMatrix`)](https://threejs.org/docs/pages/Quaternion.html)
- [three.js forum, `setFromUnitVectors` instability near opposite vectors](https://discourse.threejs.org/t/unstable-results-on-quaternion-setfromunitvectors/68710)
- [Godot forum, a sphere-gravity controller that avoids `look_at`](https://forum.godotengine.org/t/player-aligning-to-gravity/91688/2)
- [Josh W. Comeau, springs](https://joshwcomeau.com/animation/a-friendly-introduction-to-spring-physics/)

---

## 3. A stylisation that is ours: matte clay ("claymation") with felt accents

**Why:** the reference genre (AI and Spline renders) is **glossy vinyl, glass, chrome and bloom**. Going **matte, hand-made and tactile** is distinctive. It is also cheaper to render, and it matches the lab's cut-paper snail (a "crafted objects" family).

### 3.1 Clay (character and planet)

- **Diffuse:** **wrap lighting**, `diffuse = saturate((N·L + w) / (1 + w))` with `w ≈ 0.3–0.5`. This softens the terminator the way light bleeds through clay.
- **Fake subsurface tint:** near the terminator, add a warm, saturated version of the base colour, `sss = baseColor·saturationBoost · (smoothstep(0, w, N·L + w) − smoothstep(w, 2w, N·L + w))`, a narrow band like GPU Gems' red shift for skin.
  - Note: Sloan et al. point out that the normalised wrap formula **gains energy** as wrap increases. Compensate the light intensity by eye.
- **Specular:** very broad and dim (roughness ≈ 0.8–0.9), so you never get a sharp highlight. Clay should never look wet.
- **Hand-made surface:**
  - A **fingerprint/thumb-smudge normal map** at low strength. Generate it procedurally (a few warped `sin` ridges in local patches) instead of committing scanned textures.
  - Plus **vertex jitter**: tiny low-frequency noise displacement on the vertices, so silhouettes aren't perfect CG spheres.
- **Stop-motion feel:**
  - **Step the animation at 12 fps** ("on twos") for the character only, sampling transforms on a 1/12 s clock, while the camera stays smooth.
  - Add **per-step "boil"**: re-randomise the vertex jitter seed every step, so the surface shimmers subtly like hand-reshaped clay.
  - This is the single most identifying claymation cue, and it is free.
- **Contact shadows:** soft blob shadows (a darkened disc decal under the feet, oriented to the local up). These are cheaper and more "practical-set" than shadow maps.

### 3.2 Felt or fuzz accents (scarf, plant tufts, planet moss)

- **Cheap path:** a **sheen/velvet** term: `fuzz = pow(1 − N·V, 2) · sheenColor`, plus the darkening of the centre that real velvet has. three's `MeshPhysicalNodeMaterial` `sheen` exists for exactly this cloth look.
- **Richer path: shell texturing.**
  - Draw the mesh N times (6–12 shells) at increasing offsets along the normal, each **alpha-tested** against a noise texture, with the threshold rising per shell so strands thin toward the tips. The base layers are darker (self-shadowing).
  - Cost is N × the mesh, so use it only on small accent meshes.
  - **WebGL 2-safe** (plain instancing or repeated draws, alpha-test, no compute).
  - **Pitfall:** shells become visible at silhouettes. Fins fix this, but at toy scale a slight edge fuzz is fine.

### 3.3 Lighting setup

- One warm **key** ("sun") and a cool **rim/back light** from the atmosphere colour.
- Low **ambient** from a two-colour hemisphere (ground bounce: planet colour; sky: navy). The clay's wrap lighting does the rest.

**Links:**
- [Simon Green, *Real-Time Approximations to Subsurface Scattering* (GPU Gems ch. 16: wrap lighting and the scattering tint)](https://developer.nvidia.com/gpugems/GPUGems/gpugems_ch16.html)
- [Sloan et al., wrap shading (JGT, PDF)](https://cim.mcgill.ca/~derek/files/publication-files/jgt_wrap_final.pdf)
- [three.js MeshPhysicalMaterial docs (sheen)](https://threejs.org/docs/pages/MeshPhysicalMaterial.html)
- [NVIDIA, *Fur (Shells and Fins)* whitepaper (PDF)](https://developer.download.nvidia.com/SDK/10.5/direct3d/Source/Fur/doc/FurShellsAndFins.pdf)
- [Lengyel et al., *Real-Time Fur over Arbitrary Surfaces* (PDF)](https://people.csail.mit.edu/ericchan/bib/pdf/p227-lengyel.pdf)
- [80.lv, the classic shell-texturing trick for grass and fur](https://80.lv/articles/classic-video-games-trick-for-rendering-grass-fur/)

---

## 4. Three physical interactions (no "eyes follow the cursor")

None of these rely on eye tracking, proximity surprise, hover-only input, a blink loop or a centred mascot (see the trope list).

1. **Spin the planet (a drag with inertia and a reaction).**
   - Dragging rotates the *planet* (an arcball: the rotation axis is `cross(dragStartDir, dragDir)` on a virtual sphere). On release, it keeps spinning with angular velocity that decays exponentially (`ω *= exp(−k·dt)`).
   - The character is **not glued to the surface**. It is a separate body that feels the spin as a tangential pull, so it **stumbles, leans into it and runs to stay upright**, and if you spin hard it *hops and floats* (low-g arc) before landing. Spinning the other way makes it catch its balance.
   - **Theory:** rotating-frame pseudo-forces. Centrifugal `−ω×(ω×r)` lifts it slightly; a simplified Coriolis-like sideways drift `−2ω×v` makes the stumble curve. Plus a lean angle from a damped spring toward the apparent-gravity vector.
   - **Touch:** the same gesture works.
2. **Pluck and plant (the planet as a garden).**
   - Tap the surface to **sow a seed**: a clay bulb that grows with a squash-and-stretch spring (scale overshoot, ζ ≈ 0.4).
   - The character **walks to the newest sprout** along the great-circle path (slerp between surface points, using the sphere walking from §2) and waters or hugs it.
   - **Long-press a sprout to pluck it.** The stem stretches like a spring chain, snaps, and the sprout tumbles off into low-g orbit, briefly becoming a tiny moon (a Kepler-ish orbit with a decaying radius).
   - **Theory:**
     - Great-circle walking: slerp, plus tangent-frame re-projection.
     - The stem is a 3–5-link spring chain with a break threshold on its extension (the same spring-chain idea as the snail's eye-stalks, applied to a different object).
     - The orbit uses `a = −GM·r̂/r²` with semi-implicit Euler.
3. **Weather knob (a physical dial controlling the atmosphere).**
   - A chunky clay **dial** sits beside the planet, and dragging it turns "time of day / weather". The sun direction `L` rotates, so the Fresnel tint, terminator band and wrap lighting all update live.
   - Past dusk, the bioluminescent tufts switch on (emissive halos, §1.3). Crank it fast and a gust blows across the planet: tufts and the character's scarf bend with a travelling wave (vertex sway), and the character holds onto its hat.
   - **Theory:**
     - The dial is a rotary input with detents (a spring snapping to stops).
     - The lighting reacts in shader uniforms only, with no re-render setup.
     - The gust is a wave front `sin(k·(arc distance) − ωt)` across the sphere's surface coordinates, driving bend amplitude.
   - **Accessibility:** the dial is also a real `<input type="range">` underneath, so keyboard and screen-reader users can use it.

---

## 5. Suggested build order

1. **Planet and atmosphere:** the clay sphere, the Fresnel back-face shell, aerial-perspective haze and the gradient sky. Test on WebGPU and on `forceWebGL`.
2. **Character placeholder** (a clay capsule) walking on the sphere with the tangent frame, plus the follow-orbit camera and spring parallax.
3. **Clay look:** wrap lighting, the terminator tint, the procedural smudge normal, 12 fps stepping with boil, and blob shadows.
4. **Interaction 1** (spin the planet) as the core toy, then **3** (the weather knob, which mainly drives shader uniforms), then **2** (planting, which has the most new code).
5. **Glow:** emissive halos (default) and an optional `BloomNode` "high" tier. Then felt accents (sheen first, shells only if the budget allows).
6. **Fallbacks:** reduced motion (static framing, no boil, no auto-spin), touch (drag works natively, gyro opt-in) and a static poster of *our own* render.

## Open questions for the Designer

- **Character brief:** an original silhouette and a palette of 3–4 clay colours plus one emissive accent.
- **Personality beat:** does the buddy *enjoy* being spun (giggles, runs along) or protest it (clings to a sprout)? That decides interaction 1's animation set.
