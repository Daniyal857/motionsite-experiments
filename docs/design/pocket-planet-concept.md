# Concept: pocket planet buddy, "Dibble's planet"

A very small clay world with one gardener on it. You spin the world, sow seeds, pluck sprouts into moons, and turn the sky with a chunky dial. The gardener is **Dibble**, a near-blind clay mole who never looks at your cursor: he *smells* the world, digs, plants, and has opinions about being spun.

Built on the Researcher's notes: [docs/research/pocket-planet.md](../research/pocket-planet.md) (branch `claude/research-pocket-planet`). Tropes to avoid: `docs/research/googly-tropes.md`.

**Hard constraints:**
- Original character, **not an astronaut**: no helmet, suit or flag, and none of the "astronaut on a tiny planet" reference.
- **No cursor-eye tropes**: the eyes never track the cursor.
- **No eye-stalks** (that's Gus).
- Physics beyond the eyes: the planet spin, the character's balance, plant stems and moons, gusts.
- Not a headline + object layout.
- Everything runs on the WebGL 2 backend: no compute.

**Learning goals:** walking on a sphere (tangent frames), rotating-frame pseudo-forces, spring chains with a break threshold, a Kepler-ish orbit, a matte clay shading model (wrap lighting, terminator tint, stop-motion boil), and a Fresnel atmosphere.

---

## 1. Character sheet: Dibble

**Who:** a small clay mole, the planet's only gardener. A *dibble* is the pointed tool gardeners use to poke seed holes, which is what his nose and paws do all day.

**Personality in 3 words: diligent, cosy, stubborn.** He tends his sprouts as if the planet depended on it (it does). He likes a gentle spin and **protests a rough one by digging in**.

### The researcher's question, answered: does he enjoy being spun?

**Both, graded by spin speed.** A gentle spin is a treat: he runs along it like a treadmill, arms out, scarf streaming. A fast spin knocks him off his feet into a floaty low-g tumble. A sustained hard spin makes him **burrow**: he digs straight down, and only his nose and scarf tail stick out, sniffing indignantly until the world calms down. So the spin interaction has a whole arc (delight → chaos → protest → grumpy re-emergence), and the protest is a *mole* behaviour, not a generic "dizzy stars" gag.

### Proportions and silhouette

Units: planet radius **R = 1.00**. Dibble is small on purpose (the planet is the toy): he stands **0.30** tall, about 1/7 of the planet's diameter.

```
            ___
         .-'   '-.        ← round bean body, no neck
        /  ^   ^  \       ← eyes: two tiny squint arcs (nearly blind)
       |    \_/    |=~~   ← pink pointed nose + felt scarf with a trailing tail
       |  ( belly ) |
      [=]          [=]    ← spade paws (flat discs with 3 claw nubs)
        \__/‾‾‾‾\__/       ← stubby feet
   ~~~~~~ planet surface ~~~~~~
```

### Parts (local frame: origin at the ground point under Dibble, +y = local up, +z = his facing direction)

| Part | Primitive | Size | Centre / attach | Material |
|---|---|---|---|---|
| Body | ellipsoid (sphere scaled) | radii x 0.110, y 0.125, z 0.100 | (0, 0.140, 0) | fur-clay |
| Belly patch | ellipsoid, flattened | radii 0.070 × 0.080 × 0.020 | (0, 0.120, 0.088) | belly-clay |
| Snout | capsule, tilted 15° down | length 0.055, r 0.020 | base (0, 0.165, 0.095) | nose-clay |
| Nose tip | sphere | r 0.016 | snout tip | nose-clay (+ a tiny gloss, the only one) |
| Eyes × 2 | flattened ellipsoids (squint arcs) | 0.014 × 0.004 × 0.004 | (±0.032, 0.200, 0.088) | ink-clay |
| Paws × 2 (spades) | cylinder (disc) | r 0.035, h 0.010, tilted 60° forward | (±0.105, 0.105, 0.040) | nose-clay |
| Claw nubs | 3 capsules per paw | 0.012 × r 0.005 | on the paw's front rim | belly-clay |
| Feet × 2 | ellipsoids | radii 0.030 × 0.015 × 0.040 | (±0.050, 0.015, 0.020) | nose-clay |
| Tail | cone | r 0.012, h 0.030, pointing back and up 30° | (0, 0.090, −0.100) | fur-clay |
| Scarf loop | torus | R 0.078, tube 0.018 | (0, 0.205, 0), tilted 8° | scarf-felt |
| Scarf tail | 4-link spring chain of flattened capsules | each 0.035 long, 0.030 wide, 0.008 thick | hangs from the scarf's right-back | scarf-felt |

- **Silhouette test:** a bean with a nose and a flag. The body is wider at the bottom (pear-ish, mass low, which is why he's stable until he isn't). The scarf tail is the motion indicator: it reads speed and wind direction at a glance.
- **Eyes:** two squint arcs, deliberately tiny and *closed-looking*. Attention is shown by the **nose** (it points, sniffs and twitches) and the **whole-body lean**. Nothing ever follows the pointer.

### The planet

| Part | Primitive | Size | Material |
|---|---|---|---|
| Planet | icosphere, detail 5, with low-frequency vertex jitter | R 1.00 | planet-clay (meadow) |
| Soil patches × 5 | displaced caps (spherical-cap decals, raised 0.006) | angular radius 8–14° | soil-clay |
| Pebbles × 9 | ellipsoids | 0.02–0.05 | pebble-clay |
| Moss tufts × 14 | small dome clusters (3 spheres each, r 0.015–0.025) | — | moss-felt; glow at night (emissive halo) |
| Burrow hole (home) | dark disc + a raised rim torus | r 0.06, rim tube 0.012 | soil-clay / ink |
| Atmosphere shell | sphere, back faces, additive | **R_atm = 1.12** | atmosphere (shader) |
| Moons (plucked sprouts) | the sprout mesh, scaled 0.6 | — | sprout-clay |

Sprout (grown): a stem as a **4-link spring chain**, each link 0.03 long, r 0.008 (sprout-clay), plus 2 leaves (flattened ellipsoids 0.035 × 0.015 × 0.004), plus a bud sphere (r 0.014).

### The weather dial (a physical prop in the scene)

- A **clay knob**: a cylinder r 0.22, h 0.10, with 12 radial ridges (each a box 0.02 × 0.02 × 0.10), and a pointer nub on top (a sphere r 0.03, scarf-felt colour).
- It sits on a clay base disc (r 0.27, h 0.03) in world space, at about (1.65, −0.85, 0.4) relative to the planet centre, so it's lower right of the planet in the frame and lit by the same sun.
- 5 detent marks around the base: clay dots r 0.015, coloured by their sky state.

### Palette (clay is matte; one emissive accent)

| Token | Hex | Use |
|---|---|---|
| fur-clay | `#4A3B47` | Dibble's body (warm plum-charcoal) |
| belly-clay | `#B08B93` | belly, claws |
| nose-clay | `#F28C9B` | snout, paws, feet |
| ink-clay | `#1B1420` | eyes, burrow hole, blob shadows |
| scarf-felt | `#E9B44C` | scarf, dial pointer (mustard felt) |
| planet-clay | `#7FA86E` | meadow |
| soil-clay | `#B4724E` | soil patches, burrow rim, dirt crumbs |
| pebble-clay | `#C9BBA8` | pebbles |
| moss-felt | `#5E8F5A` | tufts by day |
| sprout-clay | `#A8D46F` | stems, leaves; bud `#F6E27A` |
| glow (only emissive) | `#9CFFD0` | moss tufts and buds at night, halo sprites |
| atmosphere day / terminator / night | `#7FD3FF` / `#FF9E6B` / `#5B3FA8` | Fresnel shell tints |
| sky gradient top → bottom | `#0E1430` → `#05060C` | backdrop (dusk navy) |
| label felt | `#F3E6CF`, text `#2B2118` | the hanging label tag (12.77:1) |

Contrast notes:
- Dibble's fur on the meadow is 3.85:1 in luminance, and the cool rim light (§3) separates him from the sky.
- Against the night sky directly, fur is only 1.73:1, so **the rim light is mandatory whenever he's airborne** (tumbling or in a hop).
- Lab chrome text `#E8EAED` on `#0E1430` is 15.0:1; muted `#9AA3AE` is 7.08:1.

---

## 2. Layout: "the specimen on a desk", not headline + object

- Full-bleed dusk-navy sky gradient with a sparse star field: 120 point sprites, sizes 1–2.5 px, twinkle ±20 %, on a 4–9 s random period.
- **Planet:** centre at **(44 %, 47 %)** of the viewport, diameter **min(60vh, 48vw)**. Its atmosphere glow extends 12 % beyond.
- **Weather dial:** lower right of the planet, at about **(74 %, 72 %)**, ~**120 CSS px** across on desktop. It is a 3D clay object in the same scene, with a real `<input type="range">` overlaid for keyboard and screen readers.
- **Label tag:** a felt tag hangs from the dial on a clay string (a 3-link chain that sways with gusts). It is DOM, positioned under the dial: width 220 px, padding 12×14, background `#F3E6CF`, corner radius 6 px, rotated −3°, with a 2 px `#2B2118` 30 % stitched dashed inner border.
  - **Name line:** "Dibble's planet" (16/22 px, 600)
  - **Line:** "A very small world with one gardener. Spin it gently. Plant something. Turn the sky." (14/20 px, `#5A4A3A`, 6.88:1)
- There's no headline. The two things you can touch (the planet and the dial) carry the page, and the label reads as a museum or toy-box tag.
- Gallery hook (≤ 80 chars): "Clay planet with wrap lighting, sphere walking, and moons made of sprouts."

---

## 3. Look: matte clay plus a Fresnel atmosphere (shader targets)

All TSL, WebGL 2-safe. No post-processing in the default tier.

| Stage | Target numbers |
|---|---|
| Wrap diffuse | `(N·L + w) / (1 + w)`, **w = 0.40** (character), **0.30** (planet, crisper day/night) |
| Energy compensation | key light intensity ×**0.80** to offset the wrap gain (Sloan) |
| Terminator warm band | band = smoothstep(0, w, N·L+w) − smoothstep(w, 2w, N·L+w); colour = base × saturation **1.35**, value **1.10**; strength **0.45** (character), **0.30** (planet) |
| Specular | GGX roughness **0.85**, specular F0 **0.03**. The nose tip alone uses roughness 0.45 and F0 0.05, a tiny wet-nose glint and the only shine in the scene |
| Thumb smudges (normal) | procedural: 6–10 elliptical patches per object, each with 4–6 warped sin ridges, frequency **55 ridges/unit**, normal strength **0.12** (character), **0.08** (planet) |
| Vertex jitter | low-frequency 3D noise displacement along the normal: amplitude **0.004** (character), **0.006** (planet), frequency 3/unit |
| Boil (stop-motion) | **character only**: pose and jitter seed sampled at **12 fps** ("on twos"); the planet, camera, moons and atmosphere are smooth at 60 fps. Dibble's *placement* on the planet is continuous (no sliding judder); only his pose steps |
| Felt (scarf, tufts, label string) | sheen = `pow(1 − N·V, 2) × sheenColour` (sheen colour = base lightened 25 %), centre darkening ×**0.90**. No shell fur in v1 |
| Blob shadows | ground-aligned disc decals: Dibble r **0.12** at `#1B1420` **35 %**, soft edge (smoothstep 0.6–1.0); sprouts r 0.03 at 25 %; shrinking and fading with height (opacity × (1 − h/0.4)) |
| Lights | key "sun": warm `#FFE2B8`, intensity 2.2 (×0.8 compensated), direction driven by the dial. Rim: cool `#7FD3FF`, intensity 0.9, opposite the sun and 30° above. Hemisphere: sky `#2A3566`, ground `#7FA86E`, 0.35 |
| Atmosphere shell | back faces, additive, depthWrite off; glow = pow(1 − dot(−N,V), **3.0**) × smoothstep(0, 0.15, dot(−N,V)); tint = mix(night, day, half-Lambert sun), plus a terminator band (`#FF9E6B`, width ±0.12 around N·L = 0); intensity **1.15** day, **0.55** night |
| Aerial haze on the planet | mix toward the atmosphere tint by `pow(1 − N·V, 3) × 0.40` |
| Night glow | emissive halos on tufts and buds: camera-facing sprites, size 0.07, `exp(−r²·9)`, colour `#9CFFD0`, intensity ramping 0 → 1 as the sun angle passes dusk; fade the sprites on the far hemisphere by a ray–sphere test |
| Quality "high" (optional) | `BloomNode` threshold 0.8, strength 0.35, radius 0.4, at 0.75 DPR. Off by default |
| Budget | ≤ 6 ms GPU on a 2020 iGPU at DPR 1, default tier |

---

## 4. Interactions (all physical)

### 4.1 Spin the planet (drag with inertia) and Dibble's balance

- **Arcball drag:** the axis is `cross(startDir, currentDir)` on a virtual sphere of radius 1.1 × the planet's screen radius. Angular velocity is measured over the last **80 ms** of the drag.
- **Inertia:** ω decays as `ω *= exp(−k·dt)`, with **k = 1.1 s⁻¹** (half-life 0.63 s). Clamp |ω| ≤ **6.0 rad/s**.
- **Dibble is a separate body, not glued down.** Each frame he feels the surface's tangential acceleration plus a simplified centrifugal lift `|ω|²·R·sin(θ)` (θ = angle from the spin axis), scaled ×0.15 for readability.
- **Lean:** the body tilts toward the apparent gravity on a spring, ζ **0.55**, ω₀ **9** rad/s, max **24°**. The scarf tail chain streams along the surface velocity.

**Response bands** (|ω| at Dibble's latitude, hysteresis 15 %):

| |ω| (rad/s) | Name | Dibble |
|---|---|---|
| 0 – 0.8 | unbothered | keeps gardening; leans into it |
| 0.8 – 2.5 | **delight** | runs against the spin to stay put ("treadmill"): run speed = min(|ω|·R, 0.65) u/s; paws out to the sides 45°; a hop every 0.45 s (radial v₀ 0.6 u/s, g 3.0 u/s²); the scarf streams; the nose points up |
| 2.5 – 4.5 | **tumble** | feet slip, and he's thrown into a floaty arc: radial v₀ = 0.25·|ω| u/s, tangential velocity kept; rotates 1–1.5 turns in the air (stepped at 12 fps); lands with a squash (scaleY 0.75 → 1, ζ 0.35, ω₀ 14) and a 6-crumb dirt puff |
| ≥ 4.5 for ≥ 0.8 s | **protest: burrow** | lands (or plants his feet), turns his nose down, and **digs in**: paws alternate 4 strokes (stepped, 330 ms total), the body sinks 0 → −0.22 over 400 ms (`power2.in`), and a soil mound rises around him (r 0.08). Only the nose tip and scarf tail stay above ground; the nose sniffs side to side every 0.7 s |
| back below 0.5 for 1.5 s | **re-emerge** | pops up with an overshoot (+0.04 above ground, `back.out(2.2)`, 350 ms), shakes off (body rotY ±12°, 3 shakes in 360 ms, 8 crumbs), then gives the camera one deadpan nose-point (attention cue, not gaze) and goes back to work |

Spinning in the opposite direction while he's running makes him stumble (catching balance: a lean spike of 1.5× for 300 ms).

### 4.2 Plant and pluck

- **Plant:** tap or click the planet surface (not on a sprout). A clay ring marker (r 0.05, soil colour, 50 %) appears at the spot for 600 ms.
  - Dibble **walks there along the great circle** (slerp of surface points, tangent-frame re-projection): speed **0.35 u/s**, turning rate max 4 rad/s.
  - Arriving, he **pokes a hole with his nose**: 3 pokes, stepped, 500 ms. Then a seed (sphere r 0.012, soil colour) drops in, and he pats it with both paws (2 pats, 300 ms).
- **Sprout growth:** scale 0 → 1 over **1.2 s** on a spring (ζ **0.40**, ω₀ **10**). The stem links unfold bottom to top, staggered 80 ms; the leaves open at 70 % growth.
- Max **7 sprouts**. An 8th tap makes Dibble walk to the oldest sprout, look at it, and pat it instead (he won't overcrowd his garden).
- **Pluck:** long-press a sprout (**450 ms**; a ring fills around it as feedback).
  - The stem chain stretches. The link springs are k ≈ (ω₀ **22**)², ζ 0.5, and it **snaps at 1.6× the rest length**.
  - On release the sprout leaves the surface with tangential speed **v = 1.08 × v_circ**, so it settles into a slightly elliptical orbit.
- **Moon orbit:**
  - Semi-implicit Euler with `a = −GM·r̂/r²`. GM is set so a circular orbit at r = 1.45 has a period of **7 s**.
  - The orbit plane is defined by the surface normal and the pluck drag direction (a flick sets the plane).
  - Radius decays **2 % per orbit** to a floor at r = 1.30, then stays.
  - Max **3 moons**: a 4th plucked sprout pushes the oldest moon to escape speed (×1.5), and it drifts off-screen over 3 s.
- **Dibble's reaction:** he watches the moon go (his nose tracks it for its first orbit), waves a paw once (stepped, 4 frames), then digs a fresh seed into the empty hole 2 s later. He doesn't mind; he grows moons on purpose.

### 4.3 The weather dial

| Detent | Angle | Sun elevation over Dibble | Sky / atmosphere | Dibble |
|---|---|---|---|---|
| Dawn | 0° | 10° | terminator band strongest, day tint 60 % | stretches, starts gardening |
| Noon | 72° | 70° | full day tint | gardens briskly (walk ×1.15) |
| Dusk | 144° | 5° | orange band, haze ×1.3 | slows (×0.85), tufts start glowing |
| Night | 216° | −30° | night tint, sky ×0.6, glow on | tidies up, walks toward his burrow |
| Deep night | 288° | −70° | stars ×1.5, glow full | curls up asleep beside the brightest tuft (sleep loop below) |

- **Detents:** the knob snaps to the nearest stop on a spring (ζ **0.6**, ω₀ **18**), with a 2 px visual "click" (the knob dips 0.01 for 60 ms). The range input steps 0–4.
- Sun direction, tints and glow interpolate live while turning (shader uniforms only).
- **Gust:** turning faster than **300°/s** for ≥ 150 ms sends a wind front across the planet:
  - a wave `sin(k·arc − ωt)` with k = 5 rad⁻¹, front speed **1.6 rad/s**;
  - amplitude ∝ crank speed, max **25°** of tuft and stem bend;
  - the scarf tail streams; the label tag's string sways (chain ζ 0.3);
  - Dibble braces (a lean into the wind of 15°, paws on the ground) and, if a gust hits during a hop, drifts 0.1 rad downwind.
  - A gust also nudges the planet spin: Δω = 0.15 rad/s along the wind.

### 4.4 Pointer without eyes

- **Camera parallax** on a critically damped spring: Δθ = x·**4°**, Δφ = y·**3°**, ζ **1.0**, ω₀ **7**.
- Hovering the planet shows `cursor: grab` (`grabbing` while dragging). Hovering a sprout for 300 ms shows the pluck ring at 20 % as a hint.
- **Dibble ignores the cursor.** The one exception is scent, not gaze: if the pointer rests still over open ground for > **1.5 s**, a faint planting ring appears there, and Dibble's nose twitches toward it (snout rotation ≤ 20°, 2 twitches) as if he smells a good spot. He does not walk there unless you click.

---

## 5. Storyboard

### Intro (0 – 3.4 s)

| t (s) | What | Values | Ease |
|---|---|---|---|
| 0.0 | sky gradient on; stars fade in, staggered over 800 ms | opacity 0 → 1 | `power1.out` |
| 0.3 | planet scales and spins into place | scale 0.6 → 1, rotY +120° → 0, 1000 ms | `power3.out` |
| 0.6 | atmosphere fades up | intensity 0 → 1.15, 700 ms | `power2.out` |
| 1.3 | a soil mound bulges at the burrow (Dibble digging up from inside) | mound r 0 → 0.07, 2 bulges, 400 ms | `sine.inOut` |
| 1.7 | Dibble pops out | y −0.22 → +0.04 → 0, 380 ms; squash on landing scaleY 0.8 → 1 | `back.out(2)`, then a spring (ζ 0.35, ω₀ 14) |
| 2.1 | shakes off dust | rotY ±12° × 3 in 360 ms, 8 crumbs | stepped 12 fps |
| 2.5 | plants the first seed beside the burrow (nose pokes + pat), and a sprout grows | as §4.2, shortened to 900 ms total | |
| 3.0 | the dial wiggles once to say "touch me" | knob rot ±8°, 2 swings, 400 ms | `sine.inOut` |
| 3.0 | the label tag swings in from above on its string | rotZ 25° → −3°, a chain spring (ζ 0.3) | spring |
| 3.4 | idle | | |

### Idle (gardening loop)

- Every **6–10 s** (random), Dibble walks to a sprout (round-robin, nearest first) and tends it: pat (2 pats), a nose sniff (3 twitches), and sometimes (30 %) he waters it by flicking dew off his nose (3 droplet sprites).
- Between visits, he stands and the **breathing** steps at 12 fps (body scaleY ±1.5 %, 2.4 s period). The scarf tail sways ±6° on its chain from a faint constant breeze (noise, period 5 s).
- The planet idly turns at **0.04 rad/s** about a tilted axis (20°), so the day side drifts. This auto-spin stops while dragging and for 4 s after any interaction.

### Bored → sleepy (no input)

| Idle time | Reaction |
|---|---|
| 15 s | sits down beside his newest sprout, paws folded; a yawn (snout up 25°, 600 ms) |
| 30 s | nods off: the body tips forward 10° in 2 stepped dips, then jolts awake once (a hop 0.02) |
| 45 s | walks to his burrow, turns around twice (stepped), and curls into the hole: only the back hump and scarf show; breathing ±2 % at a 3.4 s period. At night detents this happens at **20 s** instead |
| any input while asleep | the mound twitches, the nose pokes out first (300 ms), then the full pop-out from the intro (without the dust shake), then a grumpy single sniff |

### Scroll-out

| Progress over the section height | Scene |
|---|---|
| 0 → 0.4 | the camera dollies back 1.6×, revealing the moons' orbits as faint dotted rings (`#9CFFD0` 25 %, dash 0.02) |
| 0.4 → 0.8 | the planet rises 0.6 units and the dial and label slide down out of view; Dibble stops and points his nose up at the leaving viewer |
| 0.8 → 1.0 | Dibble waves a paw (4 stepped frames) and dives into his burrow; the render loop pauses once off-screen |

ScrollTrigger: `start: "top top"`, `end: "bottom top"`, `scrub: 0.6`.

---

## 6. Motion targets (numbers)

| Target | Value |
|---|---|
| Frame rate | 60 fps scene; Dibble's pose stepped at **12 fps**; DPR cap 2 |
| Spin | arcball, velocity window 80 ms, inertia k 1.1 s⁻¹, max 6 rad/s, idle drift 0.04 rad/s |
| Lean | spring ζ 0.55, ω₀ 9, max 24° |
| Bands | 0.8 / 2.5 / 4.5 rad/s (hysteresis 15 %); burrow after ≥ 0.8 s above 4.5; re-emerge after 1.5 s below 0.5 |
| Hop / tumble | g **3.0 u/s²** (low-g); hop v₀ 0.6; tumble v₀ 0.25·|ω| |
| Landing squash | scaleY 0.75 → 1, ζ 0.35, ω₀ 14 |
| Walk | 0.35 u/s great-circle; turn ≤ 4 rad/s; foot cycle 4 stepped frames per stride (stride 0.05 u) |
| Sprout growth | 1.2 s, spring ζ 0.4 / ω₀ 10, link stagger 80 ms |
| Stem chain | 4 links, ω₀ 22 / ζ 0.5, snaps at 1.6× rest length |
| Moon | GM for a 7 s period at r 1.45; launch v = 1.08·v_circ; decay 2 %/orbit to r 1.30; max 3 |
| Dial | 5 detents at 72°; snap ζ 0.6 / ω₀ 18; gust above 300°/s, front 1.6 rad/s, max bend 25° |
| Scarf tail chain | 4 links, ζ 0.35, ω₀ 12, gravity toward the local −up at 2.0 u/s² |
| Camera parallax | ±4° / ±3°, ζ 1.0, ω₀ 7 |
| Intro | 3.4 s, interactive from 2.5 s |

All springs use `src/lab/spring.js` (ζ/ω₀, closed form). Orbits use a fixed 1/120 s sub-step.

---

## 7. prefers-reduced-motion

- **No boil** (the jitter seed is fixed). **No 12 fps stepping**: poses interpolate, but every animated move is shortened or removed as below.
- No camera parallax, no idle planet drift, no star twinkle, no intro (the scene starts settled, with one sprout).
- **Spin:** still draggable (user-initiated), but inertia k = **6 s⁻¹** (it stops almost at once) and max |ω| = 1.5. Dibble only leans (max 12°), with no running, hopping, tumbling or burrowing.
- **Plant:** Dibble walks at the same speed (it's the user's request and slow anyway); seed pokes become one pat; sprouts appear with a 250 ms fade-and-scale, no overshoot.
- **Pluck:** the sprout fades from the surface and a moon fades in at its orbit slot. Moons are **static** (placed at evenly spaced angles on r = 1.35), not orbiting.
- **Dial:** changes the lighting with a 300 ms crossfade; no gusts.
- Sleep: he simply sits, and later is shown curled up (a 300 ms crossfade); no nodding.
- The lab's reduced-motion note with "Play full version" applies.

## 8. No-WebGL fallback

- **Three posters instead of one**, all rendered from the real scene at 2400×1500 (≤ 120 kB each, webp): `poster-noon.webp`, `poster-dusk.webp`, `poster-night.webp`. They show the same framing, with Dibble mid-pat beside two sprouts and one moon.
- The weather dial stays as a **real `<input type="range">`** (styled as a round knob with CSS `conic-gradient`). Its 5 stops crossfade between the three posters (dawn → noon poster, deep night → night poster) in 300 ms. So the one interaction that's about light still works.
- The label tag stays. The lab's no-GL banner sits bottom-left, 24 px inset.

## 9. Touch

- **Drag on the planet = spin** (the same arcball, from the touch point). **Tap = plant.** **Long-press a sprout = pluck** (450 ms, with the ring feedback). **Drag the dial = weather.**
- One-finger gestures only. There's no pinch zoom; vertical drags that start off the planet scroll the page.
- **Parallax:** gyro opt-in. A small "tilt" toggle appears after the first tap; iOS asks `DeviceOrientationEvent.requestPermission()` from that gesture. With the gyro off, the camera drifts on smoothed noise ±1.5°, at a 9 s period.
- The scent behaviour (§4.4) has no hover on touch. Instead, a finger held still for 1.5 s on open ground shows the planting ring; lifting plants there.
- Below 640 px width:
  - Planet centre **(50 %, 40 %)**, diameter **86vw**.
  - Dial below it at **(50 %, 74 %)**, 104 px.
  - Label tag under the dial, centred, width 260 px.
  - Touch targets: the dial's hit area is ≥ 64 px; sprouts' long-press hit radius is ≥ 28 px on screen.

---

## 10. Originality

| Axis | Reference genre (glossy AI/Spline "buddy on a tiny planet"; astronaut on a planetoid) | Gus / Tikk (our own, don't repeat) | Dibble's planet |
|---|---|---|---|
| Character | astronaut or vinyl mascot, big glossy eyes | Gus: snail with eye-stalks; Tikk: ticket machine | a **near-blind clay mole gardener**; attention through the **nose** and body lean |
| Eyes | big eyes that track the cursor | Gus: stalk-eyes that track the cursor | two closed squint arcs that **never track anything** |
| Render | glossy vinyl, glass, chrome, bloom | Gus: paper cutout; Tikk: dither | **matte clay**: wrap lighting, warm terminator band, thumb smudges, 12 fps stop-motion boil, felt scarf |
| Main interaction | rotate/orbit the camera; hover | Gus: poke + dew drop; Tikk: click-to-print | **spin the world**: the buddy's balance responds with pseudo-forces, and it delights, tumbles and burrows in protest |
| Secondary | — | — | **sprouts plucked into moons** (spring-chain snap + orbit), and a **weather dial** with detents and gusts that relights the atmosphere |
| Layout | centred hero + big headline | Gus: picture-book plate | **specimen on a desk**: the planet and a physical dial as the two touchable objects, plus a felt label tag; no headline |

Tropes from `docs/research/googly-tropes.md`:

| # | Trope | Dibble's planet |
|---|---|---|
| 1 | two round white eyes, same size | squint arcs; eyes are not the face's focus |
| 2 | pupils offset toward the cursor | no pupils, no cursor tracking at all |
| 3 | cute rounded mascot | an animal, so partly in the trope. Subverted: he's tiny on a big toy, and the toy (planet + dial) is the hero |
| 4 | same blink loop forever | no blinks; behaviour cycles are tied to gardening, the weather and sleep |
| 5 | surprised when the cursor gets close | proximity means nothing; reactions come from **forces** (spin, gusts) |
| 6 | centred mascot next to a big headline | no headline; the planet is the stage, and the label is a small tag |
| 7 | dither/ASCII or glossy 3D skin | matte clay with stop-motion |
| 8 | hover-only, nothing on touch | every interaction is a drag/tap/long-press and works on touch; gyro opt-in |
| 9 | eyes are the only physics | planet inertia, the buddy's balance, stem chains, orbits, dial detents, gusts, scarf and label chains |

Also steer clear of famous "tiny planet" fiction: **no lone child, rose, volcanoes or baobabs** (*The Little Prince*), **no star-shaped power-ups or platforming gravity** (*Mario Galaxy*-style). Dibble's world is a garden, his verbs are dig, plant and tend, and the moons are his own crop.

---

## 11. Look sign-off checklist (for the preview)

1. At 300 px, it reads as "a little clay creature on a little clay planet". The mole reads as a mole: nose and spade paws visible.
2. The clay looks **matte and hand-made**: no highlight anywhere except the nose-tip glint, a visibly warm terminator band, and smudges visible at 100 % zoom.
3. The 12 fps pose stepping is visible on Dibble while the planet spins smoothly underneath; he never slides or judders relative to the ground.
4. The spin bands read: delight (running), tumble (floaty arc) and burrow (only the nose and scarf out) are each recognisable in a single still frame.
5. A plucked sprout visibly snaps (stretch, then release) and settles into an orbit; the orbit stays on screen at desktop and phone sizes.
6. The dial's detents feel physical (snap and dip), and the dusk → night change switches on the glow.
7. 60 fps on a 2020 iGPU at DPR 1 in the default tier; GPU ≤ 6 ms.

## Decisions (Lead, 2026-12-24)

- Name: Dibble, kept. The page copy avoids pronouns.
- Moons **reset each visit** (no storage).
- **No bloom tier in v1**: emissive halos only.
- **Deferred from v1:** gusts, scroll-out, the scent nose-twitch, thumb-smudge normals, and the 3-poster crossfade. v1 ships one poster plus a dial-driven tint for the no-GL page.
