# Concept: googly v2, a distinctiveness redesign

**Goal.** Keep what the owner liked about Tikk (a character that notices you, loose pupils, one physical click, one stylisation shader), and drop every ingredient of the combination QA flagged: office/printing machine, paper coming out, ordered dither, glyph/ASCII background, and a dark hero with the headline left and the object right.

**Hard constraints (all three directions obey them):** no office or printing machine; nothing is emitted as paper or tickets; no Bayer/ordered-dither or other screen-pixel look; no glyph, ASCII or character background; no "big headline left + object right" hero; googly eyes allowed, but never the only idea.

**Learning goals kept:** look-at maths with springs (stepped up: aiming a *chain*, not just a ball), loose-pupil physics, one stylisation post-process shader (a different family), and one physical click interaction.

---

## 1. Three directions

### A. "Gus", a shy snail on a cut-paper leaf ← **picked**
- **Character:** a garden snail whose eyes sit on the tips of two long, bendy eye-stalks. The stalks are the main idea: they stretch, bend toward the cursor, and pull back in when startled.
- **World:** a picture-book page: one giant leaf crossing the frame on a warm kraft-paper sky, with two smaller leaves in parallax.
- **Render style:** **paper cutout**: flat cel tones per material, a hand-cut paper edge (light cut core plus an edge wobble that "boils" at 8 fps like stop-motion), soft drop shadows between layers, and paper grain.
- **Click payoff:** poke the snail and it retracts its eyes and slams into its shell, which rocks, then peeks out one eye at a time. Click anywhere else and a dew drop falls, bounces on the leaf, splits, and Gus creeps over to drink.
- **Background:** flat kraft paper with large cut leaves in 3 parallax layers. No pattern, no glyphs.

### B. "Mott", a moth under a lamp (two-ink risograph)
- **Character:** a fuzzy moth with big compound-eye domes. The pupils are loose "glints" inside them, and it flutters to whatever is brightest.
- **World:** a night porch. The cursor is the light source: a glowing bulb that the moth orbits.
- **Render style:** two-ink risograph (fluoro pink `#FF48B0` + teal `#0078BF` on newsprint), AM halftone rosettes at 15°/75°, misregistration ±2 px that drifts, ink density noise.
- **Click payoff:** click to switch the light off. The moth panics, spirals, and lands on the nearest glow.
- **Why not picked:** halftone dots are still "a lot of dots" at a glance, too close to the dither family for the owner's goal.

### C. "Bramble", a hedgehog-ish ink blot (linocut hatching)
- **Character:** a round prickly creature whose spines are hatching strokes; the eyes are two bright beads.
- **World:** a carved woodblock forest floor.
- **Render style:** linocut: 2 inks (black `#151311` + vermilion `#D8432A`) on cream, tone drawn as directional hatching that follows the surface curvature, plus carved white gouges at the silhouette.
- **Click payoff:** click to roll it into a ball. It bowls along the floor and uncurls, dizzy.
- **Why not picked:** hatching that follows curvature needs a tangent field and is a bigger shader research task. Good M-later candidate; it reuses A's character pipeline.

**Why A:**
- It is the furthest from the reference on every axis: an organic animal, not a machine; light and warm, not dark; a tactile paper look, not pixels; and the click payoff is a reaction, not an output.
- It upgrades the maths: aiming a 3-segment spring chain (eye-stalk) toward a target is the natural next lesson after aiming a single eye.
- The cutout shader teaches edge detection, offset shadows and noise boil, which is a different toolbox from dithering.

---

## 2. Character sheet: Gus

Personality in 3 words: **shy, curious, dramatic.** Gus wants to look at everything and is scared of most of it. He reacts to every poke as if it were the end of the world, then forgets within two seconds.

### Silhouette (side-on three-quarter view, facing screen-left)

```
          o            o          ← eyes on stalk tips (left stalk longer)
           \          /
            \        /
             \      /     ___
              \    /    /  @  \       ← shell with a marigold spiral stripe
            ( head )___|  @@@  |
     ______/  ' '        \_____/___
    (_________ foot ________________)  ← long low foot, ripple waves when moving
  ════════════════ leaf ═══════════════
```

### Parts (units ≈ 10 cm; origin = the leaf surface under the shell centre; +x = Gus's back, −x = his front/head; +y up; +z toward camera)

| Part | Primitive | Size | Centre / attach | Material |
|---|---|---|---|---|
| Foot | capsule along x, scaled y 0.45 | length 2.40, r 0.34 | (−0.35, 0.15, 0) | skin |
| Foot skirt (flat lip) | rounded box | 2.30 × 0.05 × 0.80, r 0.025 | (−0.35, 0.03, 0) | skin-dark |
| Neck/head | capsule tilted up 35° from −x | length 0.60, r 0.30 | base (−1.25, 0.20, 0), tip up and forward | skin |
| Shell | sphere scaled (1.0, 0.95, 0.78) | r 0.78 | (0.15, 0.82, 0), rolled −12° about z | shell |
| Shell aperture rim | torus | R 0.42, r 0.06 | shell front-bottom, (−0.45, 0.42, 0), facing −x | shell-dark |
| Spiral stripe | in the material: a log spiral r = 0.06·e^(0.32θ) in the shell's local xy, width 0.07 | — | on shell | stripe |
| Eye-stalk L (viewer-near, z +) | 3 capsule segments, tapered | each 0.26 long; r 0.050 → 0.042 → 0.034 | root on the head top (−1.42, 0.62, +0.10) | skin |
| Eye-stalk R (z −) | 3 capsule segments | each **0.22** long (shorter: asymmetry) | root (−1.42, 0.62, −0.10) | skin |
| Eyeball L / R | sphere | r **0.13 / 0.11** | at each stalk tip | eye-white |
| Pupil | flat disc in the eyeball | r = 0.45 × eye r | front surface | pupil |
| Lower feelers × 2 | 1 capsule each | 0.14 long, r 0.03 | front of head, 30° down | skin-dark |
| Cheek dots × 2 (optional) | flat discs | r 0.05 | on the head, below the stalks | blush |

- Rest pose: stalks splay **±18°** in z and lean **10°** forward; the left stalk curls slightly outward (8° per segment), so Gus looks "listening".
- Gus faces screen-left. Camera FOV 28° at (0.4, 1.9, 8.5) looking at (−0.4, 0.9, 0). Gus fills ~**38 %** of the frame width on desktop, starting at 62 % of the width; the leaf spans the full width.
- Bounding box at rest ≈ 3.0 w × 2.1 h × 1.6 d.

### Palette (paper colours; each material gets 3 cel tones: shadow / base / light)

| Material | Shadow | Base | Light |
|---|---|---|---|
| skin (clay pink) | `#A86A57` | `#C98B74` | `#E8BBA3` |
| skin-dark | `#8C5544` | `#A86A57` | `#C98B74` |
| shell (cobalt paper) | `#2C437F` | `#3E5BA9` | `#5F7EC9` |
| shell-dark | `#22355F` | `#2C437F` | `#3E5BA9` |
| stripe (marigold) | `#D9A23A` | `#F2C14E` | `#F8D98A` |
| eye-white | `#E9E0D0` | `#FFF8EC` | `#FFFFFF` |
| pupil | `#1E1B18` (one tone) | | |
| blush | `#E58F86` (one tone) | | |
| leaf (main) | `#557F47` | `#6E9A5B` | `#8DB678` |
| leaf midrib and veins | `#4F7A43` (one tone, raised 0.01) | | |
| far leaves | `#93AD7D` / `#A8BF8E` (2 tones, low contrast) | | |
| dew drop | `#8FC7D0` / `#BFE3E8` / highlight `#FFFFFF` | | |
| sky paper (background) | `#EADFC8` flat, plus grain | | |
| cut edge | `#FFF8EC` | | |
| drop shadow | `#2B2A24` at 28 % | | |

Page text on the paper: `#1E1B18` (12.97:1 on `#EADFC8`), muted `#5A5246` (5.82:1). Both AA. The lab's dark chrome bar stays as is.

Note: the pink skin on the green leaf is only 1.15:1 in luminance (it's a hue contrast). The cut edge and drop shadow give the real separation, so both are mandatory, not decoration.

---

## 3. Stylisation shader: paper cutout (one post pass + a material-ID/normal pre-pass)

Inputs: colour (lit with a single key light), normal + depth, and a material/layer ID buffer. All TSL, fragment-only, so it runs on WebGL 2.

| Stage | Target numbers |
|---|---|
| **Cel tones** | Per material, N·L (key light from (−0.6, 1.0, 0.7)) → 3 tones with thresholds **0.30 / 0.72**; band edges hard (smoothstep width 0.02). No specular, except the eye highlight (below). |
| **Cut edge** | Edges from depth discontinuity (> 0.015 view-space units) or ID change: draw a **2 CSS px** line in `#FFF8EC` on the *nearer* layer's side, like the white core of cut card. Inner creases (normal change > 50° within one ID): 1 px line in that material's shadow tone. |
| **Edge wobble (hand-cut)** | Before edge detection, offset the UV lookup by 2D value noise: amplitude **1.5 CSS px**, frequency 1 cycle per **40 px**. |
| **Boil (stop-motion)** | The wobble noise seed changes at **8 fps** (every 125 ms). Motion itself stays at 60 fps; only the edges boil. |
| **Drop shadow** | For each layer ID (far leaves, mid leaf, main leaf, Gus, dew drops), build a silhouette mask, offset **(6, 8) CSS px** (light from top-left), blur radius **6 px** (two-pass separable at half resolution), composite `#2B2A24` at **28 %** onto the layers behind. Gus's shadow on the leaf uses offset (4, 6) and 24 %, since he's closer to it. |
| **Paper grain** | Tileable fibre noise texture (512², generated at load: fbm plus stretched streaks at 12°), multiplied over everything at ±**4 %** luminance. Fixed to the screen (paper doesn't move), so moving objects slide "under" the same grain, like real cutouts. |
| **Eye highlight** | Eyes skip the cel bands: a flat white disc plus a 1-tone shadow crescent on the lower-right (`#E9E0D0`, 30 % of the disc). Pupil specular dot: white disc r 0.22 × pupil r, fixed at upper-left. |
| **Colour** | No tone mapping (paper colours are final); output sRGB. |
| **Perf** | One normal/ID pre-pass at full res, colour at full res, shadow masks at **half res**. Target ≤ 4 ms GPU on a 2020 iGPU at DPR 1. DPR cap 2; at DPR 2 the edge width stays 2 CSS px (= 4 device px). |

Theory drawer sliders: edge width 0–4 px, wobble 0–4 px, boil fps 0 / 4 / 8 / 12, shadow offset 0–16 px, and a "show passes" toggle (ID, normals, edges, shadows, final).

---

## 4. Layout and copy

- **Layout: a full-bleed "picture-book plate", neither a hero split nor a centred mascot.** The leaf crosses the full width at 55–75 % of the viewport height. Gus starts at **62 % of the width** (right third), facing left, and creeps, so he is never a centred object on a flat field. There is **no big headline**: the only title is a 24 px caption.
- Copy sits **bottom-centre as a caption** under the leaf, max-width 34ch, centred, like a plate caption in a field guide.
- A small plate number top-left, inside the scene, under the chrome bar: `Pl. 7`, 14 px, `#5A5246`.
- **Caption title:** "Mind the snail." (24/30 px, 600, `#1E1B18`)
- **Caption line:** "Gus is curious about your cursor and frightened of everything else. Poke him, or offer him a drink." (16/24 px, `#5A5246`)
- Gallery hook (≤ 80 chars): "Spring-chain eye-stalks and a cut-paper shader with stop-motion edges."
- Hint after 6 s with no click: "(click the leaf for a dew drop)", 14 px, `#5A5246`, fades in over 400 ms.

---

## 5. Storyboard

Time from first frame. GSAP ease names.

### Intro (0 – 3.0 s): "placing the cutouts"

| t (s) | What | Values | Ease |
|---|---|---|---|
| 0.00 | sky paper visible, grain on | — | — |
| 0.10 | far leaves "placed by hand": drop from above, shadow offset shrinks as they land | y +1.2 → 0, shadow offset (18,24) → (6,8), 500 ms, stagger 120 ms | `power3.out` |
| 0.45 | main leaf placed the same way, with a slight rotation settle | rotZ −4° → 0, 600 ms | `back.out(1.3)` |
| 0.90 | shell lands on the leaf, Gus fully retracted (only the shell shows) | y +1.5 → 0, 450 ms; squash on landing scaleY 0.9 → 1, 220 ms | `power2.in` fall, `elastic.out(1, 0.6)` settle |
| 1.50 | shell wobbles: someone's in there | rotZ ±5°, 2 swings, 400 ms | `sine.inOut` |
| 1.90 | foot and head extend out of the aperture | extension 0 → 1, 550 ms | `power2.out` |
| 2.30 | left stalk unrolls (segments rotate from curled 70° each to rest) | 320 ms | `back.out(1.8)` |
| 2.45 | right stalk unrolls | 320 ms | `back.out(1.8)` |
| 2.60 | eyes "pop" (eyeball scale 0.6 → 1) and immediately look at the cursor, or at the caption if there's no cursor | 180 ms | `back.out(2.5)` |
| 2.70 | caption fades and rises 12 px → 0 | 500 ms | `power2.out` |

### Idle

- **Breathing:** shell scaleY 1 ↔ 1.015, period 3.2 s, `sine.inOut`; the head bobs 0.01 units in phase.
- **"Blink" (a snail flinch):** both stalks contract **15 %** in 90 ms (`power2.in`), then extend back in 220 ms (`back.out(2)`). Every **4.5 s ± 2.0 s**; the right stalk lags by 60 ms. The rate follows mood rather than one fixed loop: ×0.6 interval right after a poke (nervous), ×2 when drowsy, none while a drop is falling (riveted).
- **Creep:** Gus slides along the leaf toward the cursor's x at max **0.10 units/s**, within x ∈ [−1.5, 1.5] of his start (slow is the joke). While creeping, a foot ripple runs along the foot: 3 waves, travelling backward at 0.6 units/s, amplitude 0.015 units in y.
- **Trail:** a slime trail on the leaf: a ribbon decal, `#FFF8EC` at 35 %, width 0.18, which fades over 12 s.

### Cursor tracking (the look-at chain)

- Target: the cursor projected onto the plane z = 1.2 (in front of Gus).
- **Per-eye aim with real vergence:** each eyeball aims from its *own* world position, so the eyes converge when the cursor is near and go parallel when it's far. Each stalk has its own springs, so the two eyes never move as one (anti-trope: no shared single target).
- **Split attention:** whenever there are two things of interest (a dew drop plus the cursor, the cursor plus the exit edge, or a sleep bubble), the **left eye takes the newest thing and the right eye keeps the older one** for 0.8–1.5 s before both agree. This is the signature behaviour: the eyes have opinions.
- Each stalk is a 3-segment chain. Every segment's target rotation is the direction to the target, distributed **0.5 / 0.3 / 0.2** of the total bend from root to tip (a cheap CCD). Each segment then follows its target rotation with its own spring (numbers in §6). The eyeball points straight at the target; its pupil is loose.
- The head turns toward the cursor up to yaw **±25°**, pitch **−10…+20°**.
- **Paper parallax:** the camera follows the pointer on a spring (ζ 1.0, ω₀ 4) by up to **±0.25 units in x and ±0.12 in y**, so the gaps between the paper layers open and close and their drop shadows slide. The world reacts to the cursor, not just the eyes (anti-trope: eyes aren't the only physics). Off under reduced motion.

### Near / very close / on Gus

d = distance from the cursor to the midpoint between the eyes in screen px; h = viewport height.

| Zone | Condition | Reaction |
|---|---|---|
| Far | d > 0.55 h | normal tracking; stalks at rest length |
| Near | 0.22 h < d ≤ 0.55 h | **curious stretch**: stalk segments lengthen to 1.20× (400 ms `power2.out`); head lifts +8° pitch; creep speed ×1.5 toward the cursor |
| Very close | d ≤ 0.22 h | **wary**: stalks shorten to 0.65×, the head ducks −10°, the body leans back (shell rotZ +4°); creep stops; 25 % chance per entry of a single flinch-blink |
| On Gus (hover) | cursor over the Gus silhouette | the nearer eye retracts to 0.4× (one cautious eye); the other keeps watching; cursor becomes `pointer` |

### Click on Gus = poke (physical)

| t (ms) | What | Values | Ease |
|---|---|---|---|
| 0 | stalks snap in (all segments' length → 0.05, curled), eyes sucked into the tips | 140 ms | `power3.in` |
| 60 | head and foot retract into the aperture | extension 1 → 0, 220 ms | `power2.in` |
| 280 | the shell slams down and rocks: impulse on a spring | rotZ: ζ 0.25, ω₀ 16 rad/s, initial angular velocity 3.5 rad/s; y squash 0.94 for 80 ms | spring |
| 280 | the leaf dips under the impact | leaf vertices near the shell: y −0.04, spring ζ 0.3, ω₀ 12 | spring |
| 280–1500 | **hide**: shell still, Gus inside | 1.2 s ± 0.3 s | — |
| 1500 | the head peeks out to 40 % | 300 ms | `power1.out` |
| 1800 | the left stalk only extends to 0.6× and looks around: 2 targets, 350 ms apart | spring | |
| 2500 | all out: body to 1.0, right stalk extends, both look at the cursor | 450 ms | `back.out(1.4)` |

A second poke during the hide resets the hide timer, and the shell gives a smaller rock (velocity 2.0 rad/s). Five pokes within 6 s: Gus stays in for 4 s ("sulking"), and the shell does a tiny jump 0.05 units when he finally comes out.

### Click elsewhere = dew drop (physical)

| Step | Values |
|---|---|
| Spawn | a drop at the click x, 1.6 units above the leaf; sphere r 0.12, scaled y 1.15 while falling |
| Fall | gravity **9 units/s²**, no air drag |
| Hit the leaf | squash: scaleY 0.6 / scaleXZ 1.25 for 60 ms, then bounce at restitution **0.35**; the leaf dips 0.02 at the impact (same spring as above) |
| Split | on the 2nd contact the drop splits into **3 beads**, r 0.07 each, with outward vx ±0.4 / 0, sliding on the leaf with friction 2.0 units/s² and settling within ~0.6 s |
| Gus | looks at the drop on spawn (look target overrides the cursor for 1.2 s), then creeps toward the nearest bead (speed ×2 = 0.2 units/s) |
| Drink | when the head tip is within 0.25 units of a bead, the bead shrinks to 0 over 600 ms; Gus does a happy shell wiggle (rotZ ±3°, 2 swings, 300 ms) |
| Limits | max 6 beads on the leaf; the oldest evaporates (fades and shrinks over 400 ms) |

### Bored → sleepy

| Idle time (no pointer or key input) | Reaction |
|---|---|
| 8 s | looks around: 3 random targets in a ±40° cone, 1.1 s apart; resumes |
| 20 s | **drowsy**: stalks droop (gravity weight on the chain springs ×3, so the tips sag ~25°); flinch-blink interval ×2; creep stops |
| 32 s | **asleep**: slow retract into the shell over 1.4 s (`sine.inOut`). Paper "sleep bubbles" (white circles, r 0.04 → 0.09, cut edge and shadow) rise from the aperture every 2.2 s and pop at 0.8 units up |
| any input while drowsy or asleep | wake: shell twitch rotZ ±3°, 200 ms; the head comes out in 500 ms; the stalks unroll (as in the intro, 320 ms each); then a grumpy double flinch-blink |

### Cursor leaves the window

- `pointerleave`: both stalks stretch toward the exit edge to **1.30×** over 500 ms (`power2.out`) and hold for 1.0 s ("where'd you go?").
- Then they droop to 0.9×, look around at 2 targets 900 ms apart, and settle to centre.
- If the cursor is gone for 10 s, skip straight to drowsy.
- Re-enter: the stalks snap back to the cursor with ω₀ × 1.4 for 400 ms, plus a +0.04 head hop.

### Scroll-out (pop-up book)

The scene is the top section of the page; content follows below.

| Progress over the section height | Scene |
|---|---|
| 0 → 0.3 | layers separate in depth like a pop-up book: shadow offsets grow (6,8) → (14,18) px; far leaves parallax at 0.4× scroll speed, main leaf at 0.8×, Gus at 1.0× |
| 0.3 → 0.7 | Gus watches the scroll: the eyes look up at the content leaving the top; the stalks lean back −15° |
| 0.7 → 0.95 | the snail waves goodbye: the left stalk sways ±20° twice (600 ms) |
| 0.95 → 1.0 | Gus retracts into the shell (300 ms); the render loop pauses once off-screen |

ScrollTrigger: `start: "top top"`, `end: "bottom top"`, `scrub: 0.5`.

---

## 6. Motion targets (numbers)

| Target | Value |
|---|---|
| Frame rate | 60 fps for motion; edge boil 8 fps; DPR cap 2 |
| Stalk segment aim spring (each segment) | root: ζ **0.9**, ω₀ **10**; middle: ζ **0.7**, ω₀ **14**; tip: ζ **0.5**, ω₀ **18**. The tip whips slightly after the root, so the stalk reads as soft tissue |
| Stalk length spring | ζ 0.6, ω₀ 16 (stretch/retract overshoot ~10 %) |
| Gravity on stalks | 1.5 units/s² as a constant bend bias toward −y (×3 when drowsy) |
| Eyeball aim | rigid to its target (the stalk does the smoothing) |
| Loose pupil | mass on a spring toward the aim point: ζ **0.18**, ω₀ **12**; gravity **4 units/s²** in eye space; inherits stalk-tip acceleration × **0.8** (stalk whips make pupils swing); rim restitution 0.5; max offset = eye r − pupil r − 0.01 → **0.0615 / 0.0505** |
| Head turn | yaw ±25°, pitch −10…+20°; ζ 1.0, ω₀ 5 |
| Flinch-blink | 90 ms in + 220 ms out = 310 ms; every 4.5 ± 2.0 s; right stalk +60 ms |
| Poke | stalks in 140 ms; body in 220 ms; shell rock ζ 0.25 / ω₀ 16 / v₀ 3.5 rad/s; hide 1.2 ± 0.3 s; full re-emerge by ~2.5 s |
| Dew drop | g 9 u/s²; restitution 0.35; split on 2nd contact into 3 beads; drink 600 ms |
| Creep | 0.10 u/s (0.15 near, 0.20 toward a drop); foot ripple 3 waves at 0.6 u/s |
| Intro | 3.0 s total; interactive from 2.6 s |

All springs use `src/lab/spring.js` (ζ/ω₀, closed form, frame-rate independent).

---

## 7. prefers-reduced-motion

- Intro: the scene is placed already, with Gus out of his shell. No drops, no wobble, no unrolling.
- **Edge boil off** (static wobble, seed fixed). Drop shadows fixed. Grain stays (it's static).
- Eyes still follow the cursor (user-driven). Stalks use a single critically damped spring per segment (ζ 1.0, ω₀ 10): no tip whip, no loose-pupil swing (pupils follow the aim directly).
- No creep, no foot ripple, no slime trail, no breathing. Flinch-blinks stay (small, infrequent).
- **Poke:** stalks and body retract in 150 ms with no shell rock; he comes back out after 1.2 s in 200 ms, with no peek sequence.
- **Dew drop:** appears directly on the leaf as 3 beads (200 ms fade-in); Gus looks at them, doesn't creep; the beads fade after 3 s.
- Bored → sleepy: drowsy droop only (static), no sleep bubbles.
- Scroll-out: no pop-up separation and no wave; a simple opacity fade.
- The lab's reduced-motion note with "Play full version" applies.

## 8. No-WebGL poster

- `thumb.webp`, 2400×1500, rendered from the real scene at `?webgl&freeze&t=4`.
- Pose: Gus out, near-stretch, both eyes looking up-left at the caption, one dew bead in front of him, slime trail behind.
- Under the poster, CSS-only charm (no JS): the far-leaf layer and the main leaf are separate cut images (`leaf-far.webp`, `leaf-main.webp`), stacked with a CSS `filter: drop-shadow(6px 8px 6px rgba(43,42,36,.28))`, so the page still feels like paper.
- The lab's no-GL banner sits bottom-left, 24 px inset, max-width 520 px. The caption copy stays visible.

## 9. Touch (no cursor)

- Eyes track the **last touch point**. Before the first touch they follow a slow "daydream" path: a Lissajous with x period 9 s, y period 13 s, at 60 % of the stalk bend range.
- Tap Gus = poke. Tap the leaf = dew drop. Tap the sky = a dew drop at that x (it falls onto the leaf).
- Long-press Gus (500 ms) = he slowly retracts and stays in while you hold, then peeks out when you release (a gentle version of the poke).
- Near/very-close zones use the last touch point for 1.5 s after a touch, then relax to far.
- Below 640 px width: the leaf fills the width at 50–68 % of the viewport height; Gus at **58 %** of the frame width; the caption below the leaf, centred; the plate number hidden.

---

## 10. Originality

### vs the Dovetail homepage hero (the reference the owner sent)

| Axis | Dovetail hero | Tikk v1 (dropped) | Gus v2 |
|---|---|---|---|
| Subject | office printer | ticket machine (still office/printing) | **garden snail**, an animal |
| Idea | machine "watches" you and prints | same | **shy creature**: retreat/peek; eyes on bendy stalks |
| Eyes | two googly eyes on a face | mismatched googly eyes on a face | eyes on **3-segment eye-stalks** that stretch, bend and retract; loose pupils are secondary |
| Click payoff | paper comes out | ticket comes out | **poke → hides in shell**; or a **dew drop** physically bounces, splits and gets drunk. Nothing is emitted |
| Render | photoreal plus dither/glyph treatment | ordered dither, 5 tones | **paper cutout**: cel tones, white cut edges, stop-motion boil, drop shadows, grain |
| Background | dark, faint glyph field | dark ASCII glyph field | **light kraft paper** with large cut leaves in parallax |
| Palette | grey on near-black | tomato orange on near-black | clay pink, cobalt, marigold, leaf greens on cream |
| Layout | big headline left, object right | headline left, machine centre-right | **centred picture-book plate**, caption bottom-centre, plate number |
| Tone of copy | product marketing | "It noticed you." | field-guide caption: "Mind the snail." |

### vs common "eyes follow the cursor" web tropes

Checked against the Researcher's list (`docs/research/googly-tropes.md` §1, 9 tropes) on `claude/research-googly-tropes`.

| # | Trope (Researcher) | Gus v2 | Status |
|---|---|---|---|
| 1 | two round white eyes, side by side, same size | eyes on **stalk tips**, different sizes (r 0.13/0.11) and stalk lengths (0.78/0.66); seen side-on | avoided |
| 2 | pupil = clamped offset toward the cursor, both eyes share one target, no vergence | per-eye aim from each eye's position (true vergence); the *stalk chain* does the looking with per-segment springs; **split attention** (each eye can watch a different thing); loose pupils are secondary physics | avoided |
| 3 | cute rounded mascot (animal / robot / blob) or eyes pasted on a product | an animal, so partly in the trope. Subverted: not a face-on mascot head; the eyes are anatomy (stalks); behaviour (retreat, creep, drink, sleep) carries the character | **partly**, accepted |
| 4 | random blink loop with the same timing forever | the flinch-blink rate follows mood (nervous after a poke, slow when drowsy, none while riveted by a falling drop) | avoided |
| 5 | surprised/scared when the cursor gets close | graded: curious stretch (near) → wary (very close) → one eye retracts (hover) → full retreat only on a **poke**, with a staged peek-out | subverted |
| 6 | mascot centred on a flat/dark background next to a big headline | full-bleed paper diorama; Gus off-centre (62 %) and mobile; no big headline, just a 24 px caption | avoided |
| 7 | retro skin = dither/ASCII, or a glossy 3D toy | paper cutout: cel tones, cut edges, stop-motion boil, layer shadows, grain | avoided |
| 8 | hover-only; nothing on touch | full touch design: tap = poke / dew drop, long-press = hold-hide, daydream path before the first touch | avoided |
| 9 | the eyes are the only physics | stalk spring chains, shell rock, leaf dip, dew drop (fall, bounce, split), slime trail, paper-layer parallax on a camera spring | avoided |

The Dovetail-specific entry (Researcher #2) is covered by the table above.

Note on the Researcher's white-space ideas: their pick #1 (a riso machine that prints itself) breaks the owner's "no printing machine, no paper output" constraint, so it is excluded. Their #2 (linocut creature with real plastic googly eyes) matches my direction C and stays a strong later candidate. Their #3 (papercraft office-supply diorama) uses office objects, so I'd keep only its "attention passes between watchers" idea, which Gus's split attention borrows in a smaller form. Their papercut notes (§2.4: real layer gaps and cursor parallax sell the effect) are folded into §3 and the parallax spring above.

---

## 11. Look sign-off checklist (for the preview)

1. At 300 px (gallery card), it reads instantly as "a snail on a leaf, made of paper". Nobody would mistake it for a machine.
2. The white cut edges and drop shadows separate the pink skin from the green leaf everywhere (no edge segment without one or the other).
3. The edge boil is visible but calm (8 fps, ≤ 1.5 px), and it stops completely under reduced motion.
4. The stalks visibly bend in a curve (not a rigid stick) when the cursor moves quickly, with the tip lagging the root.
5. The poke reads as fear (fast in, rock, staged peek), and the dew drop visibly bounces and splits before Gus drinks.
6. 60 fps on a 2020 iGPU at DPR 1, post pass ≤ 4 ms.

## Open questions

- Gender-neutral naming: "Gus" with he/him in this doc is a placeholder; the page copy never uses a pronoun. Swap the name freely.
- Should the slime trail persist for the whole visit (a drawing toy), or fade (current spec: 12 s)?
- Direction C (linocut hedgehog) is worth keeping as a later experiment that reuses this character pipeline.
