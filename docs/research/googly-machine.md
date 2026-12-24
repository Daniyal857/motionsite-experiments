# googly-machine: research notes

_Researcher · timebox 35 min · for the Lead and Designer._

**Goal:** an **original** cartoon office machine (printer/copier-ish) whose googly eyes follow the pointer and which prints paper on interaction, with a dithered/ASCII retro look. The inspiration is the dovetail.com hero. We study its techniques only: **no code, art, copy or branding is copied.** Nothing from their site is committed here; the screenshots and chunks I inspected stayed in my scratchpad.

> **Link verification.** dovetail.com was fetched directly (HTML, JS chunks and two images) on 2026-12-23. Every other link below was **confirmed through web-search results** (URL, title and snippet), because this session cannot open most reference hosts. Re-open before quoting specifics.

---

## 1. Reference teardown: how dovetail.com does it

**Summary: there is no 3D, no WebGL, no Rive and no image sequence in the hero.** It is a pre-dithered still image, two DOM "eyes" and Canvas 2D text effects. It is very cheap, and the charm comes almost entirely from the art direction.

### 1.1 The machine: a pre-dithered still

- It is an `<img>` inline *inside the H1*, between words ("Feed [machine] the facts…"). Its asset is `/media/home-hero-fax.png`.
- Despite the `.png` name, the server returns **WebP** (564×600 RGBA, about 65 KB) with a responsive `srcSet` at 120/240/376/564 w. It is loaded `lazy` and `fetchPriority="low"`, so the machine is decoration and the text is the LCP.
- The image is a **photo-real multifunction printer, already dithered offline**. It uses a fine error-diffusion-style pattern with RGB colour noise in the greys (a "retro scanned" texture, not a clean Bayer grid), and a sheet of paper is **baked into** the output tray. In the code I inspected, nothing animates the paper.
- Sizing uses a CSS custom property for the machine width (188 px desktop, 150 px on short viewports, 113 px tablet, and tied to the H1 line height on mobile), with a fixed 188:200 aspect ratio and a small translate so the machine overlaps the text baseline.

### 1.2 The eyes: two DOM spans, about 40 lines of JS

- Two absolutely positioned `<span>` elements sit at fixed percentage coordinates over the image. Each **sclera** is a circle about 17 % of the image width with a light radial gradient and a drop shadow. The **pupil** is a child at 47 % of the sclera, with a dark radial gradient and a highlight offset up-left (a fake specular).
- Motion (component class prefix `e29d7dt`), described rather than pasted:
  - A single **`pointermove`** listener on `window` (passive) stores the last pointer position, and a rAF loop runs **only while the eyes are still settling** (it stops when the change drops below a small epsilon).
  - For each eye, the direction is the vector from the sclera's on-screen centre (`getBoundingClientRect`) to the pointer, **normalised**. Its magnitude is `min(1, distance / 240 px)`, so the pupil reaches the rim only when the pointer is ≥240 px away, which gives a soft "focus" near the face.
  - The pupil is moved with a CSS `translate` of up to **42 % of its own size** along that vector, so it is **clamped to a circle**, not an ellipse.
  - Smoothing is a **fixed per-frame lerp of 0.25** toward the target. That is frame-rate *dependent*, and we can do better (§3.1).
  - Rest pose: both pupils look slightly down-right (a "reading" pose).
  - It is **disabled** under `prefers-reduced-motion: reduce` **and** when `(hover: hover)` does not match. So on phones the eyes are static: no gyro and no wander.
  - There is no blinking, no saccades and no googly physics. Both eyes use the same target, so there is no vergence.

### 1.3 The glyph field: Canvas 2D `fillText`, not a shader

These are four bare `<canvas>` elements in a wrapper with class `eb40r890`. The hero instance is non-interactive.

- **Grid:** one glyph per **15 px** cell, drawn with `fillText` in an **11 px system monospace** font. The canvas is sized to its box × DPR (capped at 2).
- **Alphabet:** 16 "data-ish" characters: digits 0–2 plus punctuation and operators such as `+ = - . : / * < > | %`. Each cell gets a random glyph index and a random **per-cell threshold**.
- **Density field:** the sum of four sines over **domain-warped** UV, including one radial term, plus a linear bias that is denser toward the bottom-left. Time advances it slowly.
- **Visibility:** a cell draws only if field > its own random threshold, a **stochastic (white-noise) dither** of a smooth field. Alpha ramps with how far it clears the threshold, through a **pre-built 101-entry `rgba()` string LUT**, which avoids string building per glyph.
- **Interaction (interactive instances):**
  - **Hover reveal:** a radius of about 230 px with quadratic falloff raises density and alpha near the cursor.
  - **Push:** glyphs are displaced away from the cursor by up to about 16 px. Each glyph has a per-axis **spring–damper** offset (stiffness about 0.18 and damping about 0.45 per tick), so they ripple back.
- **Shimmer:** about 0.4 % of cells swap to a random glyph each tick.
- **Budget hygiene:**
  - It runs at about 30 fps (frames are skipped if less than 1/30 s has passed).
  - It **pauses** off-screen (`IntersectionObserver`) and on hidden tabs (`visibilitychange`).
  - Setup is deferred with `requestIdleCallback` (timeout 1.5 s).
  - It re-grids on `ResizeObserver`.
  - Under reduced motion it renders a single static frame.

### 1.4 The other ~14 `<canvas aria-hidden>`: the "PixelDissolve" overlay

These have class `e1llmsau0` and the component's display name is `PixelDissolve`. They sit on the stat cards and customer-story cards.

- The card is divided into **16 px blocks**, and the block indices are **Fisher–Yates shuffled** once per resize.
- On hover, an `active` flag tweens a 0→1 fraction over **300 ms**. The first N shuffled blocks are filled with a solid colour (`fillRect`), giving a random-order pixel wipe in or out.
- It is cheap: it redraws only during the 300 ms tween.

### 1.5 Other evidence

- **Stack:** Next.js with the Turbopack runtime, Emotion CSS-in-JS (hashed classes), React 19-style hooks, and GSAP (used for a `HeroDecorations` component that fades in a set of inline-SVG pixel sparkles with a short stagger).
- A **Lottie** player (`@LottieFiles/lottie-react`) is lazy-loaded for other sections. In the chunks I pulled, the only canvas contexts were `getContext("2d")` (in the glyph field, PixelDissolve and the Lottie canvas renderer). I found **no WebGL or WebGPU context and no `.riv` or Rive runtime**.
- The background "app screenshot" is a large WebP (2528×1140) that fades to black. It is not relevant to us.

### 1.6 Takeaways

1. The "wow" comes from **art direction plus two tiny tricks**: pupils that follow the cursor, and a living glyph field. Our version can beat it by adding *character* (blinks, saccades, googly wobble, printing) and *real dimensionality* (3D lighting under the dither).
2. Their pupils are clamped to a circle with a **distance-scaled magnitude**, which we should keep: it avoids cross-eyed snapping when the cursor is near the face.
3. Their budget discipline is worth copying wholesale: pause off-screen, cap at 30 fps for ambient layers, idle-time init, a static frame under reduced motion, and a LUT for colours.

---

## 2. Technique options for our version

| | (a) three.js procedural | (b) Blender → glTF | (c) 2D image + DOM/SVG/canvas eyes | (d) Rive state machine |
|---|---|---|---|---|
| **Effort** | M (2–3 d). Modelling in code is slow for organic shapes but fine for a boxy machine. | M–L. Needs modelling and rigging skills and an export pipeline. | S (½–1 d). The look depends entirely on the illustration. | M. Needs the Rive editor, and the asset becomes an opaque binary. |
| **Look** | Clean, toy-like (rounded boxes, bevels). Real light and shadow **before** dithering gives believable form. | Best ceiling: bevels, details, baked AO, hand-tuned silhouettes. | Matches the reference (a flat sprite). Parallax and shading are fake. | Excellent 2D cartoon squash and stretch. It does not combine naturally with a 3D dither post-process. |
| **Perf** | Very good: ~10–30 draw calls, no download. | Good if ≤300 KB (meshopt plus WebP/KTX2 textures). Decoders add JS or WASM. | Best. | Good, but adds a WASM runtime of a few hundred KB. |
| **Learning value** | High: TSL materials, post-processing (dither and ASCII), look-at maths, vertex deformation. | High for the asset pipeline (glTF, compression, skinning). | Low (we already understand it after §1). | Medium, but tool-specific; little transfers to our shader track. |
| **WebGL 2 fallback** | Yes, no compute needed. | Yes. | n/a | n/a |

**Recommendation: (a) now, structured so that (b) is a drop-in upgrade.**
- Build the machine as a **scene graph with named nodes** that a Blender export would also have: `body`, `lid`, `slot_out`, `eye_L`/`eye_R` (sclera pivots), `pupil_L`/`pupil_R`, `paper_anchor`. All behaviour code addresses nodes by name, so swapping the procedural group for a `GLTFLoader` scene is a one-line change.
- **Eyes stay separate meshes** (sclera sphere or squashed sphere, pupil disc or cap), even in (b). They need per-frame procedural transforms and their own material (specular highlight). Bones buy nothing here.
- **For the (b) budget:**
  - ≤300 KB total;
  - geometry with **meshopt** (smaller decoder than Draco; it also compresses animation);
  - one **baked AO** plus colour atlas at 1 K as WebP (or KTX2 if we add the transcoder);
  - use `gltf-transform optimize` as the pipeline.
- **The paper is a procedural mesh** in both (a) and (b) (§3.3), not a modelled asset.
- (c) is our **static poster** for reduced motion and no-WebGL (one render of our own machine, dithered offline). (d) is not recommended: it is the wrong tool for a 3D-under-dither look.

References: [glTF Transform CLI quickstart](https://gltf-transform.dev/cli) · [@gltf-transform/cli on npm](https://www.npmjs.com/package/@gltf-transform/cli) · [three.js WebGPURenderer manual (WebGL 2 fallback)](https://threejs.org/manual/en/webgpurenderer.html) · [Rive listeners docs](https://rive.app/docs/editor/state-machine/listeners) (read only for comparison).

---

## 3. Theory notes

### 3.1 Eye look-at

**Pointer to a 3D target.**
1. Convert the pointer to NDC: `x = 2·u/w − 1` and `y = 1 − 2·v/h`.
2. Unproject through the camera to get a ray.
3. Intersect the ray with a **"gaze plane"** parallel to the screen, set slightly in front of the machine's face (about 1–2 head-widths). This gives a world target **T**.
4. Use one shared T for both eyes, so each eye computes its own direction and you get natural **vergence**: the eyes converge when the cursor is close.

The reference's 240 px "distance-scaled magnitude" is the 2D analogue of this: a near target only needs a small rotation.

**Eye-space angles.** Transform T into each eye pivot's local frame to get the direction `d`. Then `yaw = atan2(d.x, d.z)` and `pitch = atan2(d.y, hypot(d.x, d.z))`. Either rotate the eyeball (a sphere with the pupil on its surface) by yaw/pitch, or, for flat googly eyes, slide the pupil in the eye plane by `p = (tan yaw, tan pitch) · k`.

**Clamp to the eye ellipse.** For an eye with semi-axes `(a, b)` reduced by the pupil radius `r`, the allowed region is `(x/(a−r))² + (y/(b−r))² ≤ 1`. Normalise `q = (x/(a−r), y/(b−r))`; if `|q| > 1`, set `q /= |q|`, then map back. This is a radial projection, which is good enough for a cartoon. The exact closest point on an ellipse needs an iterative solve, which is not worth it here. Add a **soft clamp** (`q · tanh(|q|)/|q|`) so the pupil decelerates into the rim instead of hitting it.

**Smoothing.**
- Never use a fixed per-frame lerp (that is the reference's 0.25). Use a frame-rate-independent exponential, `x += (target − x)·(1 − exp(−λ·dt))`, for simple following.
- Use a **critically damped spring** (ζ = 1, natural frequency ω ≈ 20–30 rad/s for eyes) when we want velocity continuity. It settles fastest with no overshoot. For the googly feel, drop to ζ ≈ 0.4–0.6 so the pupil overshoots and wobbles.
- Integrate with semi-implicit Euler at a fixed sub-step (e.g. 120 Hz accumulator).

**Saccades** (what makes eyes look alive; human-ish numbers, tune by eye):
- Real eyes **jump** between fixations in ~20–60 ms, then hold for ~150–500 ms. They do not glide.
- Model: hold the current target until the pointer has moved more than X° from it or a hold timer expires, then **snap** the spring target (high ω for 1–2 frames).
- Add tiny **micro-saccades** (±1–2 % of the eye radius) every 0.5–2 s while idle.
- When the pointer is still for more than 3 s, start **idle glances**: random targets that sometimes look back at the "user" (straight out of the screen).

**Blinks.**
- Use Poisson-ish timing: an interval from `−ln(U)·μ` with μ ≈ 3–4 s, clamped to 1.5–8 s, plus a forced blink after a large saccade (eyes often blink when gaze moves a lot).
- The lid closes in ~60–80 ms, holds closed ~30 ms and opens in ~100–150 ms (asymmetric, so opening is slower). Occasional double blinks add character.
- Implement as a lid mesh scaled on Y, or a sclera clip plane in TSL.

Links: [Freya Holmér, *Lerp smoothing is broken* (talk)](https://www.youtube.com/watch?v=LSNQuFEDOyQ) · [Lembcke, *Improved Lerp Smoothing*](https://howlingmoonsoftware.com/improved-lerp-smoothing/) · [Josh W. Comeau, springs](https://joshwcomeau.com/animation/a-friendly-introduction-to-spring-physics/) · [Gaffer on Games, *Integration Basics*](https://gafferongames.com/post/integration_basics/) · [three.js manual (renderer)](https://threejs.org/manual/en/webgpurenderer.html).

### 3.2 "Googly" pupil physics

A googly eye is a **loose disc rattling inside a clear dome**. Model the pupil as a 2D particle in the eye plane, constrained to a disc of radius `R − r`:

- **Forces, in the eye's (accelerating) frame:** `a = g_plane − A_eye + k_look·(target − p) − c·v`.
  - `g_plane` is gravity projected onto the eye plane, so the pupil sags to the bottom when idle (the classic googly look).
  - `−A_eye` is the **pseudo-force** from the head's own acceleration. Compute `A_eye` by finite differences of the eye's world position, `(x_t − 2x_{t−1} + x_{t−2})/dt²`. When the machine **jolts** while printing, the pupils fling.
  - `k_look·(target − p)` is a weak spring toward the look-at target, so it is still "looking", just sloppily. Blend `k_look` up for alert and down for goofy.
  - `−c·v` is light damping (air or friction).
- **Collision with the rim:** if `|p| > R − r`, project back onto the rim. Split `v` into normal and tangential parts, reflect the normal part with restitution `e ≈ 0.3–0.5`, and scale the tangential part by `(1 − μ)` for rim friction. Optionally add a tiny random spin on hard hits.
- **Integrate** with semi-implicit Euler or Verlet at a fixed 120–240 Hz sub-step. Collisions are stiff, and large `dt` tunnels.
- **Two pupils, independent states:** slight parameter jitter (mass or restitution ±10 %) makes them desync after a jolt, which is half the comedy.
- **Tuning dial:** one "googliness" scalar interpolates between "precise eye" (critically damped spring, no gravity) and "googly" (low `k_look`, gravity on, restitution 0.5).

Links: [MIT Media Lab, *Eye Roller* (physics-based googly eyes)](https://www.media.mit.edu/projects/eye-roller/overview/) · [Teague Labs, *Googly Eyes for VR Masks* (spring and bounding-circle model)](https://medium.com/teague-labs/googley-eyes-for-vr-masks-5a1aa6ed422b) · [Adafruit, *HalloWing Googly Eye* (microcontroller implementation)](https://learn.adafruit.com/hallowing-googly-eye.md?view=all) · [Verlet integration (Wikipedia)](https://www.wikipedia.org/wiki/Verlet_integration).

### 3.3 Paper print-out

**Recommended: an arc-length-preserving bend in the vertex shader (TSL `positionNode`).**
- The sheet is a `PlaneGeometry(w, L, 1, 64)`, with segments along its length. Each vertex has an arc-length coordinate `s ∈ [0, L]` from the leading edge.
- The paper follows a **path**: flat inside the machine up to the slot, then straight out for `s₀`, then **wraps around a cylinder of radius ρ** (curling down toward the desk).
  - For `s' = feed − s`: if `s' < s₀`, position = slot + `s'`·forward.
  - Otherwise `θ = (s' − s₀)/ρ` and position = bend point + ρ·(sin θ·forward + (1 − cos θ)·down). Rotate the normal by θ as well.
- Because it is arc-length parameterised, the paper **never stretches**. Animating one uniform, `feed`, slides the whole sheet out with the curl travelling correctly.
- Add a low-amplitude noise **flutter** on the free end, and a sideways **skew** for character.

**Alternative: a bone chain** (`SkinnedMesh`, 8–12 bones) with a damped spring per joint. Use it when we move to (b) or want the sheet to flop when the machine jolts. The vertex-shader version can fake the flop by springing `ρ`.

**Feed motion and print content:**
- Print in **stepped feeds** (e.g. 8 px "lines" at 30–60 ms each, with a tiny pause every N lines), like a thermal or dot-matrix printer, plus a body vibration (`A_eye` goes into the googly pupils, §3.2).
- The printed image is a `CanvasTexture` that we draw **line by line** in sync with `feed`: our own glyphs, a tiny dithered doodle, or the user's cursor trail.
- When the sheet completes, detach it and let it fall (spring, rotation, fade) or stack it.

Links: [XBPageCurl (cylinder page-curl in a vertex shader; see its README)](https://github.com/jetmc/XBPageCurl) · [turngl (three.js cylinder page bend)](https://github.com/oguzhanT/turngl) · [Microsoft, *Project Austin* page-curl geometry article](https://msdn.microsoft.com/en-us/magazine/ebf6cd3a-98c0-475f-82b0-18fd17b047b6) · [three.js TSL docs](https://threejs.org/docs/pages/TSL.html).

### 3.4 Retro look: Bayer dither, ASCII glyphs and halftone as TSL post-processing

**Pipeline:** render the scene with real lighting (`pass(scene, camera)`) at a **reduced internal resolution** (e.g. ½ or ⅓ of DPR-scaled size, a "fat pixel" of 2–3 CSS px), then run one full-screen TSL `Fn` and upscale with nearest filtering. Lighting under the dither is what will make ours read as *3D* where the reference reads as a sticker.

- **Ordered (Bayer) dither:**
  - Compute luminance `l = dot(rgb, (0.2126, 0.7152, 0.0722))` (in linear space; tone-map first). The threshold is `t = (B_n[i mod n][j mod n] + 0.5)/n²`; output `l > t ? ink : paper`.
  - Use n = 4 or 8. The Bayer matrix can be built **in-shader without a texture** via its recursive bit-interleave definition.
  - For more than two tones, quantise per channel or to a palette: `q = floor(l·(k−1) + t)/(k−1)`.
  - Bayer shows a crosshatch texture (the retro look we want). **Blue-noise** thresholds look more organic, but need a texture.
  - **Stability:** screen-space thresholds "swim" on moving objects. With our mostly static camera it is fine, and only the moving parts (pupils, paper) shimmer, which reads as charm. Pope's Obra Dinn notes are the reference if it bothers us.
  - **Accessibility:** keep the text in the DOM, not in the dithered canvas.
- **ASCII / glyph atlas:**
  - Cell size is 8–12 px. Downsample the scene to **one texel per cell** (or sample the cell centre), and take luminance `l`.
  - Pick glyph `g = floor(l·(N−1))` from an atlas of N glyphs **sorted by ink coverage**. Inside the cell, `uv_cell = fract(screenUV·cells)` samples atlas tile `g`. Colour comes from the cell colour or a 2-tone palette.
  - Build the atlas **at runtime** with Canvas 2D `fillText` into a `CanvasTexture`: no font files committed, any charset, and the coverage sort is computed by counting pixels.
  - For edges, the Codrops "shape-aware" approach picks glyphs by local gradient direction (`/ \ | -`) as an upgrade.
- **Halftone:**
  - Rotate the screen grid by an angle per ink (15°/75°/0°/45° for CMYK, or one angle for mono).
  - In each cell, draw a dot whose **radius ∝ √darkness**, so that dot area ∝ darkness. Anti-alias with `fwidth` (`smoothstep(r − aa, r + aa, dist)`).
  - Good as an alternative skin for the paper printouts.
- **Background glyph field:** port the reference *idea* (§1.3) to a TSL full-screen pass: a domain-warped sine or fbm field, a per-cell hash threshold and a glyph atlas lookup.
  - Pointer push becomes a displacement of cell UVs by a radial falloff (no per-glyph springs; or a tiny ping-pong velocity texture if we want ripples).
  - Run it on the same 30 fps ambient budget, or keep it as Canvas 2D if TSL text quality disappoints at 11 px.

Links: [Ordered dithering (Wikipedia)](https://en.wikipedia.org/wiki/Ordered_dithering) · [Maxime Heckel, *The Art of Dithering and Retro Shading for the Web*](https://blog.maximeheckel.com/posts/the-art-of-dithering-and-retro-shading-web) · [Maxime Heckel, *Shades of Halftone*](https://blog.maximeheckel.com/posts/shades-of-halftone/) · [Codrops, *Building a Real-Time Dithering Shader*](https://tympanus.net/codrops/2025/06/04/building-a-real-time-dithering-shader/) · [Codrops, *Creating an ASCII Shader Using OGL*](https://tympanus.net/codrops/2024/11/13/creating-an-ascii-shader-using-ogl/) · [react-postprocessing ASCII effect (canvas glyph-atlas approach)](https://react-postprocessing.docs.pmnd.rs/effects/ascii) · [Alan Zucconi on Obra Dinn's dithering](https://www.alanzucconi.com/?p=10365) · [three.js TSL docs](https://threejs.org/docs/pages/TSL.html).

### 3.5 Mobile, without a cursor

The reference simply turns off. We can do better:

- **Detect** with `matchMedia('(hover: hover) and (pointer: fine)')`. Otherwise use touch mode.
- **Tap:**
  - A tap is a look target, and the eyes **saccade** to it and hold for ~1.5 s.
  - A tap on the machine prints.
  - Drag means the eyes track the finger (pointer events work the same).
- **Tilt (optional, opt-in):**
  - Read `deviceorientation`, using `beta`/`gamma` as a look offset and, more fun, **as the gravity vector for the googly pupils**.
  - iOS needs `DeviceOrientationEvent.requestPermission()` from a **user gesture** over HTTPS. Show a tiny "wake it up" button and never prompt on load.
  - Low-pass the sensor (exponential, about 100 ms).
- **Idle wander:** with no input for 2–3 s, look targets come from smoothed 2D noise plus occasional "look at the viewer" holds and blinks. This also serves desktop when the pointer leaves the window.
- **Reduced motion:** no wander or googly physics. The eyes look at the viewer and blink rarely (or never), the paper appears without a feed animation, and the background is static.

Links: [MDN, `DeviceOrientationEvent.requestPermission()`](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static) · [caniuse for the same](https://caniuse.com/mdn-api_deviceorientationevent_requestpermission_static).

---

## 4. What to steal, and the build order

### What to steal (techniques, not assets)
1. **Distance-scaled pupil magnitude** (`min(1, d/D)`), so the eyes don't snap at close range (§1.2).
2. **Pause discipline:** `IntersectionObserver`, `visibilitychange`, a 30 fps cap for ambient layers, idle-time init, and a static frame under reduced motion (§1.3).
3. **Stochastic per-cell threshold over a smooth animated field:** a cheap, organic "living data" texture (§1.3).
4. **Per-glyph spring push** for pointer interaction, or a UV-displacement approximation in TSL (§1.3, §3.4).
5. **Shuffled-block pixel dissolve** as the transition for UI panels and for the printed sheet "materialising" (§1.4).
6. **A CSS custom property for the hero object's size** tied to the H1 line height, so the object scales with type (§1.1).
7. **Fake specular on the pupil** (an offset highlight), which still reads after dithering.

### Recommended build order (each step is demoable)
1. **Blockout scene (a):** a rounded-box body, slot, lid and two sclera, with **named nodes** (§2). Use a static camera and a three-point light. *QA: renders on WebGPU and `forceWebGL`.*
2. **Look-at core:** gaze-plane target, per-eye yaw/pitch, ellipse soft clamp and a frame-rate-independent critically damped spring. *Designer gives ω and rest pose.*
3. **Life layer:** saccade hold/snap, micro-saccades, blinks and idle wander. This also covers mobile tap and touch.
4. **Retro post:** a TSL Bayer dither at reduced internal resolution with a 2–4 tone palette, plus a palette/cell-size debug panel. *Perf check: target <2 ms GPU on a mid laptop.*
5. **Paper:** the arc-length bend vertex shader with a `feed` uniform, stepped feed timing driven by a GSAP timeline, a `CanvasTexture` drawn line by line, and body vibration.
6. **Googly physics:** the pupil particle in a disc, with gravity, the head-acceleration pseudo-force and restitution, plus a "googliness" dial. Print jolts now fling the pupils.
7. **Background glyph field** (TSL pass or Canvas 2D), plus an optional ASCII and halftone skin toggle.
8. **Polish and fallbacks:** reduced motion, an opt-in tilt button on iOS, a static dithered poster of *our own* render for the no-WebGL case, and a theory panel.
9. **Upgrade path (b):** model in Blender to the same node names, bake AO, run `gltf-transform` with meshopt and WebP (≤300 KB), and swap the loader.

### Open questions for the Lead and Designer
- **Palette:** monochrome ink-on-paper, or a 3–4 tone retro palette? (This changes the dither quantiser.)
- **Print content:** what does the machine print? Random glyph "receipts", a dithered doodle of the cursor path, or a short message?
- **Personality:** is the googly dial default "alert" (precise eyes) or "goofy" (gravity-sag pupils)?
