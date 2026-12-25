# Light harp: research notes

_Researcher · 2026-12-25._

**What it is:** a playable hero section in which bars of light behind a headline behave like harp strings. The reference (the raycast.com hero) is for inspiration only; ours must be original.

**Delivery order:** sections 1, 2 and 5 were written first for the prototype; 3, 4 and 6 follow.

**Links:** confirmed through web-search results (URL, title and snippet), not opened and read in full. Re-check before quoting specifics.

---

## 1. Grain dissolve: film-grain edges on glowing bars, in one fragment pass

### The recipe

For each pixel:
1. Compute the bar's soft **glow coverage** `g ∈ [0,1]`: a 1D distance to the string's centre line through a falloff, e.g. `exp(−(d/w)²)`, plus a wider, dimmer halo.
2. **Dissolve by stochastic threshold:** `ink = step(n(px), pow(g, γ))`, where `n` is a per-pixel threshold noise in [0,1).
   - The core (g≈1) is solid. The falloff turns into a scatter of grains whose density equals the coverage, so you get a "dissolving" film-grain edge instead of a smooth blur.
   - γ ≈ 1.2–1.6 tightens the solid core.
3. **Colour:** `out = mix(bg, barColour, ink)`, optionally plus `k·g` of smooth glow under the grains (k ≈ 0.15–0.3), so the edge doesn't look like pure 1-bit.
4. **Anti-banding dither** on the final colour (§1.3).

### 1.1 Which noise for `n`

| Noise | Cost | Look | Verdict |
|---|---|---|---|
| **White noise** (hash of the pixel) | 1 hash | Clumpy: random clusters and holes. Reads as "dirty" or "sandy". | Fine for gritty, but uneven. |
| **Interleaved gradient noise (IGN)** (Jimenez 2014) | one line: `fract(52.9829189 · fract(dot(px, vec2(0.06711056, 0.00583715))))`, no texture | More even than white; a faint diagonal structure shows in large flat areas. Designed to be scrolled per frame, so temporal re-seeding is natural. | **Best "no-asset" option.** |
| **Blue noise texture** (a 64² or 128² single-channel tile, ~4–16 kB) | 1 texture fetch | The most even, film-like grain: no clumps and no visible pattern. | **Best look.** Re-seed by offsetting the tile by a random or golden-ratio vector per tick. |

**Recommendation:**
- **Blue noise** for the threshold. Generate the tile once (void-and-cluster offline) or use a CC0 tile, e.g. Christoph Peters' free blue-noise textures; check their licence before committing.
- **IGN as the fallback** if we want zero assets.
- **Grain size:** threshold in **CSS-pixel cells**, `floor(fragCoord / (dpr · s))` with s = 1–1.5. Per-device-pixel grain on a 3× phone is so fine it reads as smooth blur, which loses the effect.

### 1.2 Static or re-seeded, and how fast

- **Static grain** (fixed to the screen): the bars move *under* a fixed grain pattern, so the grain reads as a dirty-lens or screen texture (the "shower door" effect). That is acceptable for a still hero, and wrong for vibrating strings.
- **Re-seeded every frame (60 Hz):** it boils. It looks like sensor noise rather than film, it is tiring, and it is the worst case for video encoders.
- **Recommendation:** re-seed at **12–24 Hz** (film runs at 24 fps; 12 gives a hand-made "boil"). Each tick, offset the blue-noise tile by `fract(tick · (0.7548777, 0.5698403))` (a 2D golden-ratio, R2, sequence) times the tile size. IGN can be scrolled the same way; Jimenez's per-frame offset is ~5.588 px.
- **Under reduced motion:** static grain. Under `?freeze`, the tick comes from sim time, so frames are pixel-stable.

### 1.3 Banding on dark gradients

- 8-bit output bands visibly on slow dark gradients, such as a navy-to-black backdrop or wide dim halos.
- **Fix:** add **triangular-PDF (TPDF) dither** of about **±1 LSB** (±1/255) **in the output (sRGB) space, just before write-out**. TPDF is the sum of two uniform noises, minus 1 (e.g. two IGN samples at different offsets, or blue noise in two channels).
- Gjøl's note: TPDF removes bands without "over-noising". Pure blacks and whites need clamping care (don't dither 0 into negative values).
- This is **separate from the grain dissolve**. It is invisible, but it kills banding.

### 1.4 Surviving video compression (clips posted to X)

- Platforms re-encode uploads (H.264) at modest bitrates. **Fine, per-frame-changing grain is the worst case:** the encoder spends its bits on noise, then smears flat areas and bands the gradients. Practitioner guides say the same about grain overlays on YouTube and similar.
- **For capture, add a `?capture` mode:**
  1. grain cells at **2–3 CSS px** (coarser grain survives better);
  2. re-seed at **12 Hz**, or freeze the grain during the clip;
  3. slightly *higher* TPDF dither on the background;
  4. record at a high bitrate (≥ 20 Mbps H.264 source) so the platform's re-encode starts clean.
- I found **no published measurements specific to X's encoder**. Test by uploading a 5 s private clip and comparing, before deciding.

**Links:**
- [Jimenez, *Next Generation Post Processing in Call of Duty: Advanced Warfare* (IGN)](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/)
- [Alan Wolfe (demofox), IGN as a low-discrepancy sequence](https://blog.demofox.org/2022/01/01/interleaved-gradient-noise-a-different-kind-of-low-discrepancy-sequence/)
- [demofox, *Animating Noise for Integration Over Time*](https://blog.demofox.org/2017/10/31/animating-noise-for-integration-over-time/)
- [Christoph Peters, *Free blue noise textures*](https://momentsingraphics.de/BlueNoise.html)
- [Wolfe et al., *Spatiotemporal Blue Noise Masks* (NVIDIA Research)](https://research.nvidia.com/publication/2022-07_spatiotemporal-blue-noise-masks.md)
- [Bart Wronski, *Dithering part three: real-world 2D quantization dithering*](https://bartwronski.com/2016/10/30/dithering-part-three-real-world-2d-quantization-dithering/)
- [Mikkel Gjøl, banding and TPDF dither](https://pixelmager.github.io/linelight/banding)
- [AMD GPUOpen, *VDR Follow Up: Grain and Fine Details*](https://gpuopen.com/learn/vdr-follow-up-grain-and-fine-details/)
- [FilmConvert, *Avoiding noise in your YouTube uploads*](https://filmconvert.com/blog/?p=742)

---

## 2. Plucked strings: model, slow motion, catch and release

### 2.1 The modal model (per string, CPU, trivially cheap)

The displacement of a string of length L, fixed at both ends:

`y(x, t) = Σₙ aₙ · sin(nπx/L) · cos(ωₙ t + φₙ) · e^(−σₙ t)`

- **Pluck as a triangle.** For a string pulled to height h at position x₀ and released from rest, the Fourier coefficients are `aₙ = (2h L² / (n² π² x₀ (L − x₀))) · sin(nπx₀/L)`. So amplitudes fall as **1/n²**, times a **sin(nπx₀/L)** factor that **removes every mode with a node at the pluck point**: a centre pluck has only odd modes, and a quarter pluck misses every 4th.
- **Which modes:** **n = 1…6** is plenty visually (the triangle's corner is already convincing at 6). Audio can use more (§3).
- **Frequencies:** harmonic, `ωₙ = n·ω₁`. Optionally add a tiny stiffness stretch, `ωₙ = nω₁·√(1 + Bn²)` with B ≈ 1e-4, for "realness".
- **Damping by mode:** `σₙ = σ₁·(1 + β·n²)`, with β ≈ 0.05–0.15. Higher modes die first, so the shape **rounds from a triangle to a sine within ~0.2–0.4 s** and then decays smoothly. That is exactly what real strings look like, and it is the key believability cue.
- **Cost:** 14 strings × 6 modes × ~24 sample points per string is about 2,000 `sin`s per frame on the CPU. Upload the points as a uniform array or texture, or evaluate in the vertex shader from `aₙ` uniforms.

### 2.2 Slowing the motion while the pitch stays musical

A real string vibrates at 100–1000 Hz, which your eye sees as a **blurred lens-shaped envelope**, not a moving line. Two layers sell it:
1. **Draw the envelope (what eyes really see).** The bar's glow **width** at each x is the instantaneous envelope `E(x,t) = |Σ aₙ sin(nπx/L) e^(−σₙt)|`, the amplitude without the cos term, drawn as a soft spread on both sides of the rest line. This reads as "vibrating fast" with zero aliasing, and it decays with exactly the same time constants as the audio.
2. **Add a slowed, readable wobble on top.** Use the same modes and amplitudes, but a **visual fundamental of 3–6 Hz** (`ω₁,vis = 2π·4`) with the same ratios `n`, so the shape stays correct, and with **the same σₙ in seconds**, so sound and motion end together. Scale this visible displacement to ~30–40 % of the envelope, so the line wobbles inside its blur.
   - Map the visual frequency **mildly to the pitch** (e.g. `f_vis = 3 + 3·(pitchIndex/13)`), so bass strings swing slower and treble faster. This keeps the musical ordering without real frequencies.
   - **Don't** time-stretch the audio: the pitch is set by the audio model alone, and visuals only *share* the pluck position, strength and decay.

### 2.3 How a finger catches and releases a string

- **Crossing test, not hover.** Each frame, test the pointer's **segment from its previous to its current position** against each string's rest line (2D segment intersection). This catches fast sweeps that jump over strings between frames. Use pointer events with `getCoalescedEvents()` for extra samples.
- **Two regimes by crossing speed v⊥** (the speed perpendicular to the string):
  - **Fast (v⊥ > ~0.6 px/ms): an immediate pluck** at the crossing point x₀. Height `h = clamp(k·v⊥, h_min, h_max)`, and audio gain follows h. This makes a sweep across 14 strings a glissando.
  - **Slow: catch.**
    - The string attaches to the finger. It is drawn as **two straight segments** to the finger point (the triangle), so the deflection follows the pointer.
    - The audio is silent, apart from an optional soft "creak" (a filtered noise bed) on deflection changes.
    - **Release** when (a) the deflection exceeds `h_max` (~4–6 % of the string length, or ~24 px), where it "slips off" the finger, or (b) the pointer lifts or leaves. Then compute `aₙ` from the triangle at the current (x₀, h) and start the vibration.
- **Hysteresis:** a string can re-pluck only after the pointer has left a ±6 px band around it, so jitter on a line doesn't machine-gun notes. Cap re-plucks of one string at **≤ 8/s**.
- **Muting:** a pointer *resting* on a vibrating string (slow, inside the band) multiplies its σₙ by ~8 (a "palm mute"). It is a nice expressive touch for desktop.
- **Multi-touch:** track per `pointerId`, so two fingers can pluck different strings.
- **Keyboard:** `A S D F G H J K L ; ' …` map to strings (two rows for 14). Shift-sweep (or holding Space with ←/→) plays a glissando at 25 ms per string. Each key press is a centre pluck at h = 0.7·h_max.
- **Determinism:** log each pluck and catch as `{t, string, x0, h}` in the shared input log. The modal state is analytic in t, so replay is exact.

**Links:**
- [Dan Russell (Penn State), *Plucked string: Fourier series and initial conditions* (animations)](https://www.acs.psu.edu/drussell/Demos/Pluck-Fourier/Pluck-Fourier.html)
- [CMU 15-322, plucked string chapter](https://www.cs.cmu.edu/~15322/book/ch12/01.html)
- [Sound On Sound, *Synthesizing Plucked Strings*](https://www.soundonsound.com/techniques/synthesizing-plucked-strings) (pluck position removes harmonics)
- [*Differentiable Modal Synthesis for Physical Modeling of Planar String Sound and Motion*](https://arxiv.org/html/2407.05516v2) (modal motion with per-mode damping)
- [Modal guzheng synthesis (arXiv 1910.05447)](https://arxiv.org/pdf/1910.05447)

---

## 5. Flash safety (WCAG 2.3.1) for a fast sweep across bright bars

### What WCAG 2.3.1 (Level A) says

- Content **passes** if nothing flashes **more than three times in any one-second period**, **or** the flashing is **below the general flash and red flash thresholds**.
- **A flash** is a **pair of opposing changes in relative luminance of 10 % or more** (e.g. 0.20 → 0.32 → 0.20), where the **darker state is below 0.80** relative luminance.
- **It is below threshold** if the **combined area of concurrent flashes** is **≤ 25 % of any 10° visual field**. WCAG's practical test is any **341 × 256 px rectangle on a 1024 × 768 screen** at typical viewing distance. The 0.006-steradian wording appears in the WCAG 3 draft.
- **Red flash:** any transition to or from **saturated red** counts. WCAG 2.2 refines the definition. Simplest for us: **don't use saturated red** in bars or glows at all.

### Concrete numbers for the light harp

1. **Primary rule (makes every pluck a non-flash):** the plucked-bar **brightness boost stays below Δ = 0.08 in relative luminance** at every pixel, against the bar's own rest state, *and* the rest state is dim. For example, a bar core at rest at relative luminance ≈ 0.20 may brighten to at most ≈ 0.28. The headroom for "excitement" goes into **width (the envelope), grain density and hue shift**, not brightness.
2. **If we want a brighter pluck** (Δ ≥ 0.1), treat each pluck as a flash and enforce both:
   - **Rate:** any one string, and any 341×256 px region, sees **≤ 3 flash pairs per second**. Implement this as a per-string brightness envelope that can't retrigger above Δ 0.1 within 333 ms; re-plucks inside that window move only the width.
   - **Area:** at any instant, the **total area of pixels currently above Δ 0.1** inside any 341×256 px window (scaled by `window.innerWidth/1024` for big screens) stays **≤ 21,800 px²**, which is 25 %.
   - A **14-string glissando** where every bar flashes at once will usually break the area rule. Hence rule 1 is the recommended default.
3. **Decay counts too.** A fast rise followed by any fall back of ≥ 10 % is the second half of the pair, however slow the fall. So the "slow decay" doesn't exempt bright plucks; only the rate and area limits do.
4. **Never** strobe the whole hero background, invert it, or flash the headline. Keep the background luminance constant during play.
5. **No saturated red:** keep the hue range away from pure red. If a warm string is wanted, use desaturated amber.
6. **Reduced motion:** no brightness change at all; a pluck only widens the envelope by ≤ 2 px and plays sound (if on). No grain boil.
7. **Test:** record the prototype at 60 fps (desktop and phone) and run it through **PEAT**, the Trace Center's free Photosensitive Epilepsy Analysis Tool, which is designed for web content. Add a Playwright check that samples bar luminance over a scripted 14-string sweep and asserts Δ < 0.1 per pixel.

**Links:**
- [W3C, *Understanding SC 2.3.1: Three Flashes or Below Threshold* (WCAG 2.2)](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)
- [WCAG 2.1 Understanding (10° field from the original specifications)](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold)
- [WCAG 3 draft, *No flashing over threshold* (25 % of a 10° field, 341×256 px test)](https://www.w3.org/WAI/WCAG3/informative/animation-and-movement/avoid-physical-harm/no-flashing-over-threshold/)
- [MDN, *Web accessibility for seizures and physical reactions*](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Seizure_disorders)
- [Trace Center, *PEAT user guide*](https://trace.umd.edu/?p=719)

---

## 3. Sound: a soft harp/kalimba pluck for up to 14 strings in a fast sweep

**Our kit** (`src/lab/sound.js`, read):
- games pass `voices` built from `k.tone()` / `k.noise()`, which ramp from and to silence;
- master 0.6, about −10 dBFS per unit;
- **at most 6 short voices**, after which the oldest is stopped;
- session-scoped on/off, never under `?freeze`.

A 14-string glissando at 25 ms per string means about 10–14 overlapping plucks, so **the kit needs a per-game `maxVoices`** (proposal: `createSound({ …, maxVoices: 10 })`). The stolen voice should get a 15–20 ms fade, not a cut.

### Options

| | **A. Additive oscillators** (kit `k.tone` partials) | **B. Karplus–Strong, real-time** (AudioWorklet) | **C. Karplus–Strong, pre-rendered** (AudioBuffers) |
|---|---|---|---|
| How | Per pluck: 3–4 sine partials at n·f₀, **with amplitudes from the same pluck formula `sin(nπx₀/L)/n²`** (the sound matches the visual pluck point), each with its own exponential decay σₙ; a 5 ms band-passed noise "pick" transient; and a gentle low-pass. | A delay line of length `fs/f₀` fed with a noise burst, with an averaging low-pass in the loop (Karplus–Strong), plus Jaffe–Smith extensions: a pick-position comb, a brightness filter and a tuning allpass. | The same algorithm, run **once per string in JS** (≈ 1.2 s × 48 kHz ≈ 58k samples, about 1–3 ms each), stored as an `AudioBuffer`, and played through `AudioBufferSourceNode`. |
| Quality | Clean, bell/kalimba-like, slightly synthetic. The noise transient helps a lot. | The most "string-like" (natural decay and brightness interplay). | Same as B, but fixed per buffer. Vary it with 2 variants per string (soft/bright) plus a per-voice low-pass and gain for dynamics. |
| CPU on phones | 14 plucks × ~5 nodes is about 70 short-lived nodes in 350 ms. Fine, but node creation spikes on low-end Android. | One worklet that processes all strings. Steady and cheap per sample, but needs a separate module file, more code (~2–3 kB) and worklet support. | **Near zero at play time.** Render lazily when Sound is turned on (14 × 2 buffers ≈ 30–60 ms of JS, spread over idle callbacks). Memory ≈ 14 × 2 × 58k × 4 B ≈ 6.5 MB. |
| Latency | Next render quantum (128 frames ≈ 2.7 ms) plus `baseLatency`/`outputLatency` (device; Bluetooth adds much more). | Same quantum, plus message-port hops for pluck events. | Same as A, with the fastest start. |
| Fit with our kit | Native (`k.tone`, `k.noise`). | New infrastructure. | Needs a small `k.buffer({ buf, gain, rate, lp })` block (~0.3 kB). |

**Recommendation: C (pre-rendered extended Karplus–Strong) for the harp, with A as the fallback** (used before the buffers are ready and under reduced-data hints). It is the most convincing pluck at the lowest runtime cost and latency, and it is tiny in code. Pick position: render with x₀ at about 0.2 (bright) and 0.45 (mellow), and choose the nearest variant to the visual pluck point. Pluck strength (from h) sets the gain and a low-pass cutoff (1.5–6 kHz), which is the "dynamic level" filter of the extended algorithm.

### Tuning and phone speakers

- Phone speakers barely reproduce below ~200–300 Hz. Keep the **fundamentals at about 220–1,400 Hz** (e.g. two octaves of a pentatonic scale from A3), and make sure low strings have strong 2nd and 3rd harmonics (Karplus–Strong does this naturally), so they stay audible.
- **Pentatonic tuning** makes any sweep or random strum consonant, and generative glissandi aren't tunes.
- **Sweep loudness:** scale each pluck's gain by `1/√(active voices)` so a 14-string sweep doesn't slam the limiter.
- **Timing:** schedule each crossing at its **event timestamp**, not the frame time. Map `performance.now()` to audio time once per frame using `ctx.getOutputTimestamp()`, then `start(ctx.currentTime + (eventTime − frameTime) + 0.005)`. A fast sweep within one frame then stays evenly spaced instead of firing in clumps.
- **Rate limits:** ≤ 8 re-plucks per second per string (matching §2.3); otherwise retrigger with a 10 ms fade on the old voice.

**Links:**
- [Karplus–Strong string synthesis (Wikipedia)](https://en.wikipedia.org/wiki/Karplus%E2%80%93Strong_string_synthesis)
- [Julius O. Smith, *Extended Karplus–Strong Algorithm* (CCRMA)](https://ccrma.stanford.edu/~jos/pasp/Extended_Karplus_Strong_Algorithm.html)
- [Ben Lynn, *The Karplus–Strong algorithm* (a short, readable intro)](https://crypto.stanford.edu/~blynn/sound/karplusstrong.html)
- [Jack Schaedler, *karplus-stress-tester* (AudioWorklet strings and per-node overhead)](https://github.com/jackschaedler/karplus-stress-tester)
- [MDN, *Using AudioWorklet*](https://developer.mozilla.org/docs/Web/API/Web_Audio_API/Using_AudioWorklet)
- [MDN, `AudioContext.baseLatency`](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/baseLatency)

---

## 4. Contrast of text over moving light

**What WCAG asks:**
- **1.4.3 Contrast (Minimum), AA:** **4.5:1** for normal text and **3:1 for large text** (≥ 24 px regular, or ≥ 18.66 px bold).
- For text over images or patterns, failure technique **F83** says to check against the **lightest part of the background behind the text** (for light text, the darkest part).
- For moving backgrounds, check the **worst frame**: the ratio must hold whatever the bars are doing, including mid-pluck and during a sweep.
- An AAA target (1.4.6) is 7:1 / 4.5:1.

**Techniques real sites use:**
1. **A scrim behind the headline:** a soft dark radial or linear gradient (e.g. `rgba(0,0,0,0.55)` fading to 0 over 120–200 px) under the text block, rendered *above* the light but *below* the text. This is the most common and robust fix.
2. **Keep light out of the text box:** mask the bars' brightness under the headline's bounding box, e.g. multiply the bar glow by `1 − 0.7·textMask`, where `textMask` is a blurred rectangle of the headline area passed as a uniform. The strings look like they pass "behind" the text plate.
3. **Clamp luminance in the shader:** cap the bars' maximum relative luminance in the region behind text, so that, for white text (L = 1.0), `(1 + 0.05) / (L_bg + 0.05) ≥ 4.5` holds, i.e. **L_bg ≤ 0.183** behind normal text and **L_bg ≤ 0.30** behind large display text. This fits the flash-safety cap in §5, so both rules point the same way: dim bars, with excitement in width and grain.
4. **A text shadow or glow halo** (`text-shadow: 0 0 24px rgba(0,0,0,.6)`). It helps, but on its own it is not reliable for WCAG.
5. **Keep the text in the DOM**, not in the canvas, so it stays real, selectable, translatable and screen-reader text, and so contrast tools can test it.

**For us:** combine **3 (a shader luminance cap behind the headline box)** with **1 (a subtle scrim)**. Verify with a Playwright check that samples background pixels behind the headline during a scripted sweep and asserts the worst-case ratio is ≥ 4.5:1 (body) or ≥ 3:1 (display).

**Links:**
- [W3C, *Understanding SC 1.4.3: Contrast (Minimum)*](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [W3C, failure F83 (text over background images)](https://www.w3.org/WAI/WCAG22/Techniques/failures/F83)
- [Webflow accessibility checklist, contrast for text over images and videos](https://webflow.com/accessibility/checklist/task/check-the-contrast-for-text-that-overlaps-images-or-videos)

---

## 6. Existing works in this space (to check we're not too close)

| Work | What it is | How ours differs |
|---|---|---|
| **raycast.com hero** (the owner's inspiration) | Glowing light bars behind a headline. | Ours: plucked-string physics (modal envelope plus slowed wobble), film-grain dissolve, a playable instrument with catch and release, and its own palette and layout. Avoid matching their bar count, angle, colours or headline placement. |
| **Laser harp** ([Wikipedia](https://en.wikipedia.org/wiki/Laser_harp)), made famous by Jean-Michel Jarre, after Bernard Szajner's instrument (since ~1981) | Physical beams of light; breaking a beam triggers a synth note. | Ours: on-screen bars that *bend and vibrate* like strings (a laser harp has no string motion), in a web hero. Avoid the green-beam-fan-in-smoke look. |
| **Sound Curtain** ([Framer component](https://www.framer.com/community/marketplace/components/sound-curtain/)) | Strings that bend and animate as you swipe the cursor across them, triggering notes. | It is the closest web analogue. We differ in **light-bar rendering with grain**, a modal model with an envelope blur, catch and release, and a pentatonic Karplus–Strong voice. Avoid a "curtain of thin lines" look. |
| **Vibration Playground, string** ([soundscrapers](https://soundscrapers.github.io/VibrationPlayground/string.html)) | A physics-education string simulator with a strum tool that excites strings as you sweep across them. | An educational simulator, not a hero. Our theory drawer could cite it. |
| **Jack Schaedler's karplus-stress-tester** ([GitHub](https://github.com/jackschaedler/karplus-stress-tester)) | Plucking and strumming virtual strings in the browser (AudioWorklet Karplus–Strong). | Thin line strings and an audio focus. Ours is a visual hero with light and grain. |
| **JAM with Chrome** ([web.dev case study](https://web.dev/case-studies/jamwithchrome-interaction)) | A Google Chrome experiment: playable virtual instruments, including strummable guitar strings. | Realistic instrument UIs. Ours is abstract light, not an instrument replica. |

**Closest risk:** Sound Curtain (the interaction) and the raycast hero (the look). Our differentiators: **grain-dissolved light bars**, a **visible envelope and slow wobble**, **catch and release**, and our own palette and composition.
