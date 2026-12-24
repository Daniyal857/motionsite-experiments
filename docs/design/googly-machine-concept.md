# Concept: `googly-machine`

An original cartoon office machine with googly eyes that watches the cursor and prints a ticket when clicked, rendered through a dither/ASCII post-process.

**Originality guard.** The owner's reference is the Dovetail homepage hero: a grey, photoreal, wide desktop printer with two equal googly eyes, paper coming out, and a faint glyph background. We copy none of it: not the character, the silhouette, the materials, the colours or the copy. Our machine differs on every axis that makes a character recognisable:

| Axis | Reference (avoid) | Ours |
|---|---|---|
| Type | wide desktop printer/copier | tall, narrow **ticket/receipt machine** with a visible paper roll on top and a side crank |
| Proportion | wide and low | taller than wide (1 : 1.25), leans forward |
| Rendering | photoreal grey plastic | flat-shaded toy, tomato orange, shown only through 5-tone dither |
| Eyes | two equal eyes | **mismatched** eyes (one 25 % smaller), set high, slightly cross-eyed when idle |
| Output | sheets of paper | a narrow curling **receipt strip** from a mouth slot, like a tongue |
| Personality | — | nosy, eager, a bit clumsy |

Shared chrome, tokens and lab palette: `docs/design/lab-visual-language.md` (branch `claude/design-foundations`, folded into PR #1). Lab hex values used below are repeated inline so this doc stands alone.

---

## 1. Character sheet: "Tikk"

Working name **Tikk** (internal only; the page does not have to name it).
Personality in 3 words: **nosy, eager, clumsy.**
It wants to know what you're doing, it's delighted to print, and printing is slightly too much for it (a wobble and a hiccup).

### Silhouette (front view, 1 unit ≈ 10 cm)

```
            ___________
           / (  roll  ) \        ← roll housing + paper roll (cylinder peeks out)
      ●   |_____________|        ● status LED
     ┌─────────────────────┐
     │   ( O )     (o)     │ ⊂═○  ← mismatched eyes        side crank →
     │                     │
     │   ═══════════════   │      ← mouth slot (receipt comes out here)
     │                     │
     └─┬─────────────────┬─┘
       ▀▀               ▀▀        ← stubby feet
```

### Parts (all rounded boxes unless noted; origin = centre of floor under the body; +y up, +z toward viewer)

| Part | Size w × h × d (units) | Corner radius | Centre position (x, y, z) | Material |
|---|---|---|---|---|
| Body | 1.60 × 2.00 × 1.30 | 0.22 | (0, 1.12, 0) | body |
| Front face plate (inset panel) | 1.36 × 1.70 × 0.04 | 0.14 | (0, 1.14, 0.66) | face |
| Roll housing (on top, toward the back) | 1.30 × 0.46 × 0.90 | 0.18 | (0, 2.30, −0.12) | body-dark |
| Paper roll (cylinder, axis x) | r 0.30, length 1.10 | — | (0, 2.42, −0.12), top 0.18 visible | paper |
| Mouth slot (recess) | 1.00 × 0.07 × 0.10 | 0.03 | (0, 0.78, 0.64) | ink |
| Lip under slot (small shelf) | 1.10 × 0.06 × 0.16 | 0.03 | (0, 0.72, 0.70) | body-dark |
| Feet × 4 | 0.30 × 0.12 × 0.30 | 0.06 | (±0.55, 0.06, ±0.42) | rubber |
| Side crank: hub (cylinder, axis x) | r 0.12, length 0.10 | — | (0.85, 1.25, 0) | body-dark |
| Side crank: arm | 0.06 × 0.42 × 0.06 | 0.03 | hub-relative (0.06, 0.18, 0) | body-dark |
| Side crank: knob (cylinder, axis x) | r 0.07, length 0.14 | — | end of arm | face |
| Status LED (sphere) | r 0.06 | — | (−0.62, 2.10, 0.40) | led |
| Eye L (viewer's left), white (sphere, scaled z 0.55) | r 0.32 | — | (−0.34, 1.62, 0.70) | eye-white |
| Eye R, white (sphere, scaled z 0.55) | r 0.24 | — | (0.38, 1.58, 0.70) | eye-white |
| Pupils (flat discs, 0.02 thick, inside the white) | r = 0.42 × eye r (0.134 / 0.101) | — | on the eye's front surface | ink |
| Eye glass dome (optional, transparent) | r = eye r + 0.01 | — | same as eye | — |

- Rest pose: whole body pitched **forward 4°** (leans toward the viewer, nosy) and rolled **−2°** (slight list).
- Pivot for head tilt and breathing: (0, 0.12, 0) (just above the feet), so the whole machine sways, not just the face.
- Overall bounding box ≈ 1.90 w × 2.72 h × 1.40 d. Camera: FOV 30°, at (0, 1.5, 7.5), target (0, 1.3, 0); the machine fills ~55 % of the viewport height on desktop.

### Materials and colours (pre-dither, flat/toon shading, 3 light bands)

| Material | Hex | Notes |
|---|---|---|
| body | `#FF6A3D` | tomato orange |
| body-dark | `#C8502E` | housing, crank, lip |
| face | `#FF8A5B` | lighter inset plate |
| rubber | `#3A1E1A` | feet |
| ink | `#0B0D10` | slot, pupils |
| paper | `#F4EEE2` | roll and receipt |
| eye-white | `#F4EEE2` | |
| led | `#7CF2C8` (lab accent) | blinks while printing |

Lighting: one key light from upper-left front (−0.5, 1, 0.8), a toon ramp with 3 bands (0.35 / 0.7 / 1.0), plus a rim at 0.3 from behind-right so the silhouette separates from the dark background.

---

## 2. Look: dither + ASCII

Two treatments, both in one post pass (TSL fragment, so it runs on WebGL 2):

- **Machine and paper:** ordered dither (Bayer 4×4) quantised to a 5-tone palette, **pixel size 3 CSS px** (scaled by DPR, so it stays chunky on retina).
- **Background:** an ASCII glyph field. **Cell 12 × 12 CSS px**, monospace glyphs drawn from a glyph atlas texture.
- **Eyes are not dithered.** Eye whites and pupils are drawn in a separate pass on top, crisp and anti-aliased, so the googly motion reads perfectly. This contrast is the signature of the look: a pixelated body with "real" eyes.

### Dither palette (machine layer, 5 tones; luminance → tone)

| Tone | Hex | Luma band |
|---|---|---|
| 0 ink | `#0B0D10` | 0.00–0.12 |
| 1 shadow | `#3A1E1A` | 0.12–0.32 |
| 2 mid | `#C8502E` | 0.32–0.55 |
| 3 light | `#FF8A5B` | 0.55–0.80 |
| 4 paper | `#F4EEE2` | 0.80–1.00 |

Bayer threshold spread: ±0.5 tone step. The receipt paper uses the same palette, so it lands mostly on tones 3–4 with dithered shading on its curl.

### Background glyph field

- Background colour `#0B0D10`.
- Glyph ramp (dark → bright, 10 steps): `" .·:-=+*#%"` (space first). Font: system mono, glyphs at 10 px inside a 12 px cell.
- Glyph colour `#2A2F38` at rest (very faint), and up to `#4A5260` where brightness is high. Background glyphs never exceed contrast 2.2:1 against `#0B0D10`, so the field stays texture, not text.
- Brightness source: slow domain-warped value noise (period ~8 s, scale 1 cell ≈ 0.04 noise units), plus a soft radial glow around the cursor (radius 180 px, +3 ramp steps at the centre, falloff `smoothstep`).
- Behind the machine, the glyph field is masked out within an 8 px dilation of the silhouette, so the edge stays clean.
- Glyphs do not scroll. Their indices update at **12 fps** (deliberately stepped; the machine stays at 60).

### Proportion of the frame

Whole frame = background glyph field (≈ 75–85 % of pixels). Machine and paper = dithered layer. Eyes = crisp layer. Page HTML text (headline etc.) sits on top, undithered, in lab colours (`#E8EAED` text, `#9AA3AE` muted).

---

## 3. Storyboard

All times from page ready (first frame rendered). GSAP names for eases.

### Intro (0 – 2.6 s)

| t (s) | What happens | Values | Ease |
|---|---|---|---|
| 0.00 | glyph field fades in from black | opacity 0 → 1, 600 ms | `power1.out` |
| 0.20 | machine drops in from above | y +2.5 → 0, 700 ms | `back.out(1.6)` |
| 0.90 | landing squash | scaleY 1 → 0.92 → 1, scaleX 1 → 1.05 → 1, 260 ms total | `power2.out` in, `elastic.out(1, 0.5)` out |
| 0.90 | glyph ripple from the feet | ring of +3 ramp steps, radius 0 → 600 px over 500 ms | `power2.out` |
| 1.20 | eyes "switch on": pupils start centred and tiny (scale 0.2) | scale 0.2 → 1, 300 ms | `back.out(2)` |
| 1.50 | double blink | 2 blinks, 120 ms each, 100 ms apart | see blink |
| 1.90 | looks at the cursor (or at the headline if no cursor yet) | eye spring takes over | spring |
| 2.10 | hello ticket: prints a short 0.35-unit stub reading `HELLO.` then tears it off | see Print, short variant | |
| 2.60 | idle | | |

The headline fades and rises 16 px → 0 at t = 1.6 s, 500 ms `power2.out`.

### Idle (loops while nothing happens)

- **Blink**: every **3.6 s ± 1.4 s** (uniform jitter); 15 % chance of a double blink (gap 140 ms). Blink = lids (hemisphere caps in the body colour `#FF6A3D`, drawn in the crisp eye layer) close over the eye top → bottom: close 70 ms `power2.in`, hold 30 ms, open 110 ms `power2.out` (total 210 ms). The smaller eye blinks **40 ms later** than the big one (clumsy).
- **Breathing/hum**: scaleY 1 ↔ 1.012 and scaleX 1 ↔ 0.994, period 2.8 s, `sine.inOut`. Plus a 0.004-unit x vibration at 24 Hz with amplitude envelope that rises for 0.3 s every ~7 s ("hum"). The LED glows at 30 % with a 2.8 s breathing cycle.
- **Bored**: no pointer movement for 8 s → eyes drift and look around: 3 random targets in a ±30° cone, 1.2 s apart, then back. After 20 s: drowsy (lids at 35 % closed, blink interval × 1.5) until any input, which snaps the lids open in 120 ms with a +0.08 y hop.

### Cursor tracking

- Each pupil aims at the cursor projected onto a plane at z = 2.5 in front of the machine (gives natural convergence: when the cursor is close and centred, the eyes go slightly cross-eyed).
- The body yaws/pitches toward the cursor (see Motion targets), and the crank twitches 6° when the cursor crosses the machine's centre line.

### Cursor near / far

Distance d = cursor-to-eye-midpoint in screen px, normalised by viewport height h.

| Zone | Condition | Reaction |
|---|---|---|
| Far | d > 0.6 h | normal tracking; pupils scale 1.0 |
| Near | 0.25 h < d ≤ 0.6 h | leans in: extra forward pitch +3°, pupils dilate to 1.12 (300 ms `power2.out`) |
| Very close | d ≤ 0.25 h | eyes widen (white scale 1.08), slight lean **back** −4° (too close!), LED to 70 %; 12 % chance per entry of a single surprised blink |
| On the machine (hover) | cursor over the silhouette | cursor becomes `pointer`; the mouth slot glows (ink → `#3A1E1A` lighter edge) and the machine does a tiny 2-frame "ready" hop (+0.03 y, 160 ms) once per entry |

### Click = print

Click anywhere on the canvas (not just on the machine; the machine turns to look at the click point first).

| t (ms) | What happens | Values | Ease |
|---|---|---|---|
| 0 | anticipation: squash | scaleY 1 → 0.95, 90 ms | `power2.in` |
| 90 | release | scaleY 0.95 → 1.02 → 1, 220 ms | `back.out(2.5)` |
| 90 | crank spins | 2 full turns over the feed duration | `power1.inOut` |
| 90 | LED blinks | 6 Hz on/off for the feed duration | — |
| 120 | paper feeds out of the slot, curling downward | length 0 → **L**; L random in 0.9–1.6 units; feed duration = 420 ms + 380 ms per unit of length (≈ 760–1030 ms) | `steps(8)` mixed with `power1.out`: feed advances in 8 stepped jerks (printer feel), each jerk eased `power1.out` |
| during feed | shake | x jitter ±0.015 units at 30 Hz, rotZ ±0.8°, envelope rises 80 ms, falls 120 ms | — |
| end | hiccup | +0.05 y hop, 140 ms `power2.out` then 180 ms `bounce.out` | |
| end + 300 | ticket tears off: strip drops with gravity, rotates up to ±25°, falls off the bottom of the viewport | gravity 6 units/s², initial vx random ±0.4 | physics |
| end + 300 | eyes follow the falling ticket for 600 ms, then return to the cursor | | spring |

- Paper: width 0.80 units, thickness 0.005, curl radius 0.6 units starting 0.25 units below the slot, subdivided 32 segments along its length. Text on the ticket: a short random line from the copy list below, rendered into a canvas texture (dithered with everything else).
- Rate limit: a click during an active print queues **one** more print; further clicks do a "busy" eye-squint (lids 40 %, 200 ms) and the hum vibration.
- Max 3 tickets on screen at once; the oldest is removed (fades 200 ms).

Ticket lines (original, the machine's "thoughts"): `HELLO.` · `I SAW THAT.` · `CLICK RECEIVED. THANK YOU.` · `YOUR CURSOR IS LOVELY TODAY.` · `PRINTING… SOMETHING.` · `PAPER LOW (JOKE).` · `NO. 0042 — NOTHING TO REPORT.` · `I WAS NOT ASLEEP.`

### Hover on the paper

While a ticket is still attached (before tear-off), or while a fallen one is on screen:
- The pupils lock onto the hovered ticket, not the cursor (it's proud of it).
- The hovered ticket lifts toward the viewer: z +0.08, rotX −6° (flattens the curl a bit), 200 ms `power2.out`; returns on leave in 300 ms.
- Clicking a fallen ticket flicks it away (vx +2 in the pointer's direction, spin 360°/s) and the machine blinks once.

### Cursor leaves the window

- `pointerleave` on the document → eyes follow to the exit edge, hold there 1.2 s, then a slow "where did you go?" look-around: 2 targets, 900 ms apart, then pupils return to centre with lids at 20 %.
- Re-enter → snap to the cursor with a slightly stronger spring for 400 ms (ω₀ × 1.4) and a +0.05 y hop.

### Scroll out

The machine is the hero; the page can scroll to text below (the Theory content as a section, or just the footer).

| Scroll progress over hero height | Machine | Glyph field | Eyes |
|---|---|---|---|
| 0 → 0.3 | y 0 → +0.2, slight backward tilt −3° | unchanged | track the cursor |
| 0.3 → 0.7 | scale 1 → 0.85, the dither pixel size grows 3 → 6 px (gets "lower-res" as it leaves) | glyph cell 12 → 16 px | look **up** toward the content leaving the top (pupils +y max) |
| 0.7 → 1.0 | fades to the glyph field: dither tones collapse 5 → 2 | brightness × 0.5 | last blink at 0.95 |

ScrollTrigger: `start: "top top"`, `end: "bottom top"`, `scrub: 0.6`. The render loop pauses once the hero is fully out of view.

---

## 4. Motion targets (numbers)

| Target | Value |
|---|---|
| Frame rate | 60 fps; glyph field updates at 12 fps; DPR cap 2 |
| Eye aim (look direction) spring | ζ = 0.85, ω₀ = 18 rad/s (settles in ~0.3 s, slight overshoot only on fast flicks) |
| Max pupil offset | eye r − pupil r − 0.015 → **0.171** units (big eye), **0.124** (small eye); clamp to a disc |
| Googly swing (secondary, on top of aim) | pupil = mass on a spring toward the aim point: ζ = **0.22**, ω₀ = **14 rad/s**; gravity **3.0 units/s²** downward in eye space; inherits body acceleration × 0.6 (so shakes and hops make pupils rattle); pupil-to-rim collision: restitution **0.45** |
| Blink | close 70 ms `power2.in` + hold 30 ms + open 110 ms `power2.out` = 210 ms; interval 3.6 ± 1.4 s; small eye +40 ms |
| Body tilt toward cursor | yaw max **±10°**, pitch max **±6°** (plus the 4° rest lean), via spring ζ = 1.0, ω₀ = 6 rad/s (slow, heavy) |
| Body follows head | lag: the roll housing yaws an extra 20 % with ζ 0.6, ω₀ 9 (wobbly lid) |
| Breathing | scaleY ±1.2 %, period 2.8 s, `sine.inOut` |
| Print | anticipation 90 ms; feed 420 + 380 × L ms in 8 steps; shake ±0.015 u / ±0.8° at 30 Hz; tear-off 300 ms after feed ends |
| Intro | total 2.6 s, interactive from 1.9 s |
| Pointer-to-photon budget | eyes must respond in the next frame (read the pointer in rAF, no throttling) |

All springs use the lab helper `src/lab/spring.js` (ζ/ω₀), stepped in closed form so behaviour is frame-rate independent.

---

## 5. Copy (original)

- **Headline:** "It noticed you."
- **Line:** "A nosy little ticket machine, drawn in five colours and a lot of dots. Click to see what it's thinking."
- Theory hook for the gallery card (≤ 80 chars): "Googly-eye springs, ordered dithering and an ASCII field: one post pass."
- Button-free; the only call to action is the implicit click. Small helper text under the line, after 6 s idle with no click: "(click anywhere)", `#9AA3AE`, fades in 400 ms.

---

## 6. prefers-reduced-motion

- No drop-in intro: the machine is already standing; glyph field static (no noise animation, no 12 fps updates, no cursor glow ripple).
- Eyes **still follow the cursor** (it's the point, user-driven), but with no googly swing: aim spring only, ζ = 1.0, ω₀ = 12. No overshoot, no rattle.
- Blinks stay (they're small and infrequent), with no double blinks; no breathing, no hum, no bored look-around.
- Click still prints, but the paper appears in 3 discrete steps (0 → ⅓ → ⅔ → full, 150 ms apart, no easing), no shake, no hop, and the ticket fades out in 300 ms instead of falling.
- Scroll-out: simple opacity fade, no pixel-size growth.
- The lab's "Reduced motion is on … [Play full version]" note applies.

## 7. No-WebGL fallback

- Static poster `thumb.webp` (rendered from the real scene: dithered machine with eyes looking up-left at the headline, one ticket half out reading `HELLO.`).
- **CSS googly eyes over the poster**: two absolutely positioned circles (sizes from the 0.32/0.24 ratio, placed over the poster's eyes), with pupils that track the pointer using a CSS transform (JS, max offset as above, `transition: transform 120ms ease-out`). Cheap, and the character still "notices you".
- Click: a DOM ticket (`<div>`, paper `#F4EEE2`, mono text, 4 px dithered edge via a CSS `background-image` checker) slides out from the slot position, height 0 → 120 px in 600 ms `steps(8)`, then fades.
- The lab's standard no-GL banner text.

## 8. Touch devices (no cursor)

- Eyes track the **last touch point**; with no touch, they track a slow Lissajous "daydream" path (x period 7 s, y period 11 s, amplitude 60 % of max offset).
- Device tilt (if `DeviceOrientationEvent` is available and permitted, asked only after the first tap): gravity in the googly swing follows the phone's tilt, so pupils roll when the phone tilts. Off by default; no permission prompt on load.
- Tap = print (same as click). Long-press (500 ms) on the machine = it squints and holds the print; release prints a longer ticket (L = 2.0).
- Touch targets: the whole canvas is the target; no hover states. "(click anywhere)" reads "(tap anywhere)".
- Layout below 640 px: the machine fills 45 % of the viewport height, centred in the top 60 %; headline and line below it.

## 9. Look sign-off checklist (for the preview)

1. The silhouette reads as a tall ticket machine with a roll on top, not a desktop printer, at thumbnail size (300 px card).
2. The eyes are visibly mismatched, crisp and undithered; the pupils rattle on print.
3. The dithered body shows ≥ 3 tones on its lit side; the background glyphs never compete with the headline.
4. The print feed is stepped (8 jerks), not smooth.
5. 60 fps on a 2020 integrated-GPU laptop at DPR 1, and no dropped frames during a print.

## Open questions

- Do tickets accumulate on a "floor" at the bottom of the viewport (fun, but more physics) or fall out of view (current spec)?
- Sound (a short dot-matrix chirp on print, off by default with a mute toggle) — in or out for v1?
