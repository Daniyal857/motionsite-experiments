# Concept: Light Harp (`light-harp`)

**Pitch:** a real website hero you can play. Gold filaments of light rise in a fan behind a quiet headline. Brush across them and each one bends, flares and rings like a harp string. Sweep fast and the whole fan answers in a glissando.

**Goals:** a first second that works as a muted X video, and a hero a web team can picture on a real product page. Elegant, not toy-like.

**Reference, for inspiration only:** raycast.com hero. We take none of its identity (see §1.4): not the arrangement, palette, edge treatment, headline or motion.

---

## 1. String arrangement

### 1.1 The idea: a harp, not bars

- The strings are **thin, near-vertical filaments fanned from a vanishing point below the viewport**, the way a harp or lyre's strings converge toward the soundboard.
- Their **tops end on a curved arch** (the harp's "neck"): high in the centre, lower toward the sides.
- So the composition is a **luminous arch rising from the bottom edge**, with the headline sitting inside the arch: symmetrical, calm, architectural.

### 1.2 Geometry

Each string *i* is a straight line (at rest) from the bottom edge toward the vanishing point **VP**, cut at the bottom of the viewport and at the arch.

- Fan angles are evenly spaced between ±θmax (measured from vertical).
- Arch: an ellipse through the centre-top point and the two side-top points. Each string ends where it meets the ellipse.
- At rest, every string bows **very slightly outward**: the midpoint offset is 0.6 % of its length, away from the centre. This gives an organic, strung-under-tension look instead of ruler-straight lines.
- Strings start **at the bottom edge** (they run off the page, so the light "comes from below").

| Viewport | Strings | VP (x, y as % of viewport) | θmax | Arch top (centre) | Arch side-top (outermost strings) | Bottom spacing (centre) |
|---|---|---|---|---|---|---|
| **1440×900** | **21** | (50 %, 150 %) | 34° | y = **14 %** (126 px) | y = 46 % | ≈ 52 px |
| **390×664** | **13** | (50 %, 128 %) | 26° | y = **16 %** (106 px) | y = 50 % | ≈ 30 px |
| **844×390** | **17** | (50 %, 175 %) | 40° | y = **15 %** (58 px), under the 56 px bar | y = 52 % | ≈ 50 px |

- Rule for other sizes: string count = clamp(round(viewport width / 68) | 1, 11, 25), always odd so there's a centre string.
- θmax and the VP interpolate between the three rows by aspect ratio.
- Strings never pass under the top bar: the arch top is always ≥ 56 px + 2 px.
- **Free zone for the headline:** the strings run behind the headline (that's the point), but the shader attenuates them there (§4.3).

### 1.3 Interaction geometry

- The pointer **plucks a string when it crosses it**, at the crossing point. The crossing parameter u ∈ [0, 1] runs along the string from bottom to top.
- Strings bend **perpendicular to themselves**, within the fan plane.
- Each string's crossing test is against its *current* (bent) position, so a string you just plucked can be caught again mid-swing.

### 1.4 Why it isn't Raycast's

| Axis | Raycast hero | Light Harp |
|---|---|---|
| Arrangement | a few **large, wide diagonal bars**, parallel | **21 thin filaments, near-vertical, fanned** from a point below the page, tops on an **arch** |
| Symmetry | asymmetric diagonal composition | mirror-symmetric arch: a harp/lyre silhouette |
| Palette | **red** bars on near-black | **warm gold** filaments on **midnight navy** (option A), or mint/violet (option B). No red |
| Edge | **film-grain dissolve** on the bar edges, thin blue fringe | **smooth Gaussian glow plus a prismatic split** (gold core, cyan and rose fringes) whose separation grows with energy. Grain only as invisible anti-banding dither |
| Motion | ambient drift and dissolve | **string physics**: standing waves, sympathetic resonance, a glissando flare. It's played, not watched |
| Headline | brand line, centred white | our own line (§4), centred inside the arch |

---

## 2. Palette (two options; ★ = my pick)

### ★ Option A: "Gold leaf at midnight"

Gold strings say "instrument". Midnight navy (not black) makes the gold read warm and expensive. A cyan/rose fringe on opposite sides gives the prism.

| Role | Hex | Notes |
|---|---|---|
| Background top → bottom | `#060913` → `#0B1024` | vertical gradient, slightly lifted at the bottom where the light "comes from" |
| Bottom glow (source) | `#1A1F3D` at 60 %, radial, centred on the VP's projection on the bottom edge, radius 70 % of the width | the soundboard glow |
| String core, **resting** | `#FFD9A0` at **55 %** | warm pale gold |
| String body glow, resting | `#FFB547` at **18 %** | |
| Fringe, cool side (toward the centre) | `#6FE7FF` | thin cyan |
| Fringe, warm side (outward) | `#FF7A9C` | thin rose |
| String core, **struck** (peak) | `#FFF6E5` at **100 %** | near-white gold |
| Body glow, struck | `#FFB547` → `#FF9E3D` at **45 %** | |
| Arch sparkle (tops on a big sweep) | `#FFF6E5` | |
| Headline | `#F7F4EE` | 18.1:1 on the background |
| Subline | `#B9BCCB` | 10.5:1 on the background |
| CTA | fill `#FFC46B`, text `#060913` | 12.7:1 |
| Focus ring | `#6FE7FF` 2 px | |

### Option B: "Glasshouse"

Cooler and more "tech". It matches the lab accent but is less distinctive on X, where cyan and mint heroes are common.

| Role | Hex |
|---|---|
| Background top → bottom | `#0A0B0F` → `#0E1117` |
| Bottom glow | `#13202A` at 60 % |
| Core resting / struck | `#C9FFEA` at 55 % → `#F2FFF9` at 100 % |
| Body glow resting / struck | `#7CF2C8` at 18 % → 45 % |
| Fringes | violet `#9B7BFF` (toward the centre), sky `#7FC8FF` (outward) |
| Headline / subline | `#F2F5F4` / `#A9B3B0` |
| CTA | fill `#7CF2C8`, text `#0A0B0F` |

**Why A:** gold on navy is rare in dev-tool heroes (most are purple, blue or red on black), it reads as "harp" without a single word, and it photographs and compresses well on X (warm highlights survive video compression better than saturated reds and blues).

---

## 3. The look of one string

### 3.1 Profile across its width (perpendicular distance d, in CSS px; values for 1440×900, ×0.8 on phones)

| Layer | Shape | Width | Resting intensity | Struck (peak) |
|---|---|---|---|---|
| **Core** | flat-top with a smoothstep edge | **2.0 px** (1.6 px on phones), anti-aliased over 1 px | 55 % `#FFD9A0` | 100 % `#FFF6E5` |
| **Body glow** | Gaussian | **σ = 6 px** | 18 % `#FFB547` | 45 %, σ widens to **14 px** |
| **Haze** | Gaussian | **σ = 28 px** | 6 % `#FFB547` | 16 %, σ **40 px** |
| **Prism fringes** | the core's profile, shifted ±δ and tinted (cyan toward the centre, rose outward), additive | width = core | 10 % each | 35 % each |

- **Fringe separation δ:** 0.8 px at rest, rising to **4 px** at full energy. The split visibly "opens" when a string rings, like light through a prism. This is the signature effect, and our answer to grain.
- **Blend:** everything is additive over the background. Overlapping glows near the fan bottom (where strings are close) add up to a warm source pool: intended, and capped by tone mapping (§3.4).

### 3.2 Ends: sharp and dissolving

- **Bottom end:** runs off the viewport (no visible end).
- **Top end (at the arch):** dissolves over the last **9 %** of the string. Intensity × smoothstep(1, 0.91, u), plus a **sparkle tip**: a 3 px point at the very end, 30 % at rest, flaring to 100 % on a big sweep.
- **Sides:** smooth Gaussian, no hard edge. The only "sharp" thing is the 2 px core.

### 3.3 Grain

- **Not a look.** Use a **1 px blue-noise dither** at **±1.5/255** in the final colour, only to stop banding in the long navy gradient and the soft haze. It's invisible at 100 %.
- No film grain and no dissolve noise on the edges. Raycast owns that.

### 3.4 Energy → look

Each string has an energy E ∈ [0, 1] from its current amplitude, E = clamp(|a| / a_max, 0, 1), smoothed with a release of 120 ms so the glow lingers slightly behind the motion.

| Property | E = 0 (resting) | E = 1 (just struck hard) |
|---|---|---|
| Core intensity | 55 % | 100 % |
| Glow σ / intensity | 6 px / 18 % | 14 px / 45 % |
| Haze σ / intensity | 28 px / 6 % | 40 px / 16 % |
| Fringe δ / intensity | 0.8 px / 10 % | 4 px / 35 % |
| **Bead**: a travelling bright point along the string | off | one bead per pluck runs from the pluck point **toward the tip** at 1.2 viewport-heights per second, size 4 px, fading over its run |

- Tone map with ACES at exposure 1.0, so stacked energy rolls off into near-white gold instead of clipping.
- The **source pool** at the bottom brightens by **+25 %** for 400 ms on any big sweep.

### 3.5 String physics (for the prototype)

- Displacement y(u, t) is the sum of **modes n = 1..3**: aₙ · sin(nπu) · cos(2π fₙ t) · e^(−t/τₙ).
- f₁ is the **visual** frequency, not the audio: **2.2 Hz** for the centre string, slightly lower toward the outside (×0.92 at the outermost), with f₂ = 2·f₁ and f₃ = 3·f₁.
- Pluck at u₀ with strength s: aₙ ∝ s · sin(nπu₀) / n².
- Damping: τ₁ = **1.4 s**, τ₂ = 0.9 s, τ₃ = 0.6 s.
- **Max amplitude** a_max = **22 px** on desktop (16 px on phones), measured at the midpoint.
- **Sympathetic resonance:** each pluck also excites the two neighbours at **12 %** strength (delayed 30 ms), and strings an octave apart in the note map (§6) at 6 %.
- **Magnetic lean:** within 80 px of the pointer (no pluck), strings lean toward it up to **3 px** (spring ζ 1, ω₀ 10). The harp "notices" the hand.

---

## 4. Headline, subline, call to action

### 4.1 Copy (original)

- **Headline:** **"Interfaces that answer back."**
- **Subline:** "A hero section you can play. Move across the light."
- **CTA:** **"Play it"**: a single button. It plays the demo glissando and, because it's a user gesture, turns on sound (and the shared Sound button shows "on"). A second press just strums again.

(For a real site, a web team would swap in its own line and CTA; the harp survives any copy.)

### 4.2 Type and position

| | Desktop 1440×900 | Phone 390×664 | Landscape 844×390 |
|---|---|---|---|
| Headline | Inter 650, **clamp(2.5rem, 5.6vw, 4.75rem)** → 76 px / line-height 1.02, letter-spacing −0.025em, max-width 14ch, 2 lines | 40 px / 1.05, 3 lines max | 34 px / 1.05, 1–2 lines |
| Subline | 20 px / 1.45, max-width 36ch | 16 px / 1.45 | 15 px / 1.35 |
| CTA | pill height 48, padding 0 24, 16 px 600 | 48 high, full content width | 44 high |
| Block position | centred horizontally, block centre at **y = 52 %** (inside the arch, below the arch top) | centre at **y = 54 %** | centre at **y = 56 %**; headline and subline only, CTA beside the subline |
| Gaps | headline → subline 20 px; subline → CTA 32 px | 14 / 24 | 8 / inline |

### 4.3 Contrast over moving light (≥ 4.5:1 guaranteed)

The headline `#F7F4EE` (luminance 0.90) keeps 4.5:1 as long as the light behind it stays at **luminance ≤ 0.16**. The shader enforces this:

1. **Text mask:** the page passes the text block's bounding boxes (headline, subline, CTA) as up to 3 rects in a uniform. The shader builds a mask that's 1 inside the rects and feathers to 0 over **40 px** outside them.
2. **Inside the mask, the strings dim:**
   - Core × **0.30**, glow × 0.45, haze × 0.6.
   - The composited light's luminance is **clamped to 0.15** (scale the RGB down, keeping its hue).
   - So a struck string still visibly flares *through* the text, but never enough to hurt legibility.
3. **A soft scrim:** a radial `#060913` at 55 % behind the text block (ellipse 1.3× the block's size), drawn under the strings so the arch interior reads as "deeper".
4. **Subline** `#B9BCCB` keeps ≥ 4.6:1 even against luminance 0.15 (measured 4.7:1 against `#4A4A4A`, the worst case).

**Pass:** sample the 99th-percentile background luminance inside the headline box during a full sweep: it must stay ≤ 0.16.

---

## 5. Storyboard (numbers)

### 5.1 Load-in: the first second has to work as a muted X video

| t (ms) | What | Values | Ease |
|---|---|---|---|
| 0 | navy background and source pool, everything else black | — | — |
| 80 | **strings rise from the bottom edge**: each one draws upward (visible length 0 → 1), **centre first, then outward** in pairs, 22 ms apart | 480 ms each | `power3.out` |
| 380 | the arch-tip sparkles pop in as each string arrives | 120 ms | `back.out(2)` |
| **450** | **glissando**: an automatic strum sweeps **left → right** across all strings, one pluck every **28 ms** at strength **0.65**, pluck point u₀ = 0.45 | 21 × 28 ≈ 590 ms | — |
| 450–1050 | prism fringes open string by string, beads run up, the source pool flares +25 % | — | — |
| **700** | headline fades and rises 16 px → 0 | 600 ms | `power3.out` |
| 900 | subline (same, 12 px) | 500 ms | `power3.out` |
| 1100 | CTA fades in | 400 ms | `power2.out` |
| ~2400 | the strings settle to rest | — | — |

In a 1 s clip, the viewer sees light rise, then a wave of flaring strings, then the headline arriving. That's the whole idea in one second.

### 5.2 Rest (breathing)

- Each string's resting intensity breathes **±6 %**, period **4.2 s**, phase offset **0.25 rad per string**, so a slow wave of light drifts across the fan.
- Every **2.5–4 s** (random), one string sends up a **dim bead** (30 % intensity), as if the harp hums to itself.
- Fringes stay closed (0.8 px) at rest.

### 5.3 Hover / strum (pointer)

- **Pluck strength** = clamp(pointer speed perpendicular to the string / **1600 px/s**, 0.15, 1.0).
- **Pluck point** u₀ = the crossing point.
- Cursor: default arrow (no custom cursor; it's a real site). Within 80 px, strings get the magnetic lean.
- **Rate limit:** at most one pluck per string per **70 ms**.

### 5.4 Big sweep

- A pointer that crosses **≥ 8 strings within 400 ms** triggers **"flare"**:
  - global glow ×1.3 and the source pool +25 % for **300 ms** (`power2.out` back);
  - every struck string's fringe opens to the full 4 px;
  - the **arch sparkles** flare 100 % in sequence along the sweep.
- **Sound:** the glissando plays the scale (§6) and the compressor keeps it under the loudness cap.

### 5.5 Single tap or click

- A tap within **24 px** of a string plucks it at the tap point, strength **0.8**.
- A tap in empty space plucks the **nearest** string at strength 0.5.
- Visual: a 2 px ring (`#FFD9A0` at 30 %) expands 0 → 24 px at the tap point over 300 ms, so a tap always gives feedback.

### 5.6 Settle

- Modes decay per §3.5 (most energy gone in about 2 s).
- The energy smoothing releases over 120 ms, so the glow trails the motion gracefully.
- No snap or quantisation at the end.

### 5.7 Idle demo (for people who don't discover it)

- If there's **no pointer movement over the hero for 6 s** (touch devices: **3 s** after load), a **ghost touch** appears: a soft light dot (8 px core, 30 px glow, `#FFF6E5` at 50 %). It drifts in from the left at the arch's mid-height and **slowly strums 7 strings** (240 ms apart, strength 0.4), then fades out over 500 ms.
- It repeats **every 20 s, at most 3 times**, and never once the visitor has interacted. It's the cue for non-readers and skimmers.

---

## 6. Sound

Uses the lab's shared Sound button and core (off by default, first-press "hello", sessionStorage memory).

- **Scale:** **D major pentatonic** (D E F♯ A B). It's warm and open, and no combination clashes.
- **Note order:** low → high **from left to right**, like a harp seen from the player's side.
  - Desktop, 21 strings: **A2 B2 D3 E3 F♯3 A3 B3 D4 E4 F♯4 A4 (centre) B4 D5 E5 F♯5 A5 B5 D6 E6 F♯6 A6**. The top stays at A6 (≈ 1760 Hz), so a sweep is never shrill. The ×3 low-tone overtone in the lab core keeps A2/B2 audible on phone speakers.
  - Phones, 13 strings: **D3 to F♯5**: D3 E3 F♯3 A3 B3 D4 E4 (centre) F♯4 A4 B4 D5 E5 F♯5.
  - Landscape, 17 strings: **A2 to B5**: A2 B2 D3 E3 F♯3 A3 B3 D4 E4 (centre) F♯4 A4 B4 D5 E5 F♯5 A5 B5.
- **Voice:** a **plucked string**: a Karplus-Strong-style noise burst through a tuned delay, or 2 sines (fundamental plus an octave at 15 %) with a 4 ms attack and a 1.6 s exponential decay, plus a soft low-pass that falls from 6 kHz to 2 kHz over the decay.
  - Plus a shared **short reverb** (a generated impulse 1.2 s long, wet **16 %**) so the glissando blooms.
  - Pluck strength → gain (0.4–1.0) and filter brightness.
- **Mood:** glassy and warm, "a harp in a quiet hall". Never a synth-pad wash.
- **Loudness:** a single strong pluck peaks at about **−14 dBFS**. A full glissando must stay **≤ −10 dBFS** through the lab compressor. **Voice cap: 10** (a harp rings longer than the toys' one-shots).
- **Visual cue:** every note is its string's flare and bead. A sound never happens without a visible pluck.

---

## 7. Keyboard, touch, reduced motion, checks

### 7.1 Keyboard

- Tab order: bar → **CTA "Play it"** → **harp** (one focusable element: `role="group"`, `aria-label="Light harp, 21 strings. Left and right arrows choose a string, Space plucks."`) → rest of the page.
- When the harp has focus:
  - **←/→** move the selected string. It shows as **full resting brightness plus a 6 px cyan marker** at its bottom end, and a 2 px focus ring around the harp region.
  - **Space/Enter** plucks the selected string (strength 0.8).
  - **Shift+←/→** strums a glissando in that direction from the selected string to the edge (28 ms per string).
  - **Home/End** jump to the ends.
- `aria-live` is not needed per note (too chatty). The CTA's accessible name is "Play it: strum the harp".

### 7.2 Touch

- **Horizontal drags strum; vertical drags scroll the page.** The hero has `touch-action: pan-y`. A touch that moves more horizontally than vertically within its first 10 px becomes a strum; otherwise the browser scrolls. This is essential for a real site.
- A tap plucks (§5.5). A two-finger touch is ignored (no zoom hijack).
- The idle demo starts after 3 s on touch, since there's no hover to discover it.
- Hit tolerance on phones: a string counts as "crossed" within **±10 px** of its current position.

### 7.3 prefers-reduced-motion

- **No string bending, no beads, no ghost touch, no rise-in.** The strings are present at rest from the first frame.
- A pluck becomes a **brightness flash only**: core 55 % → 100 % in 60 ms, back over **900 ms**; fringes open to 2 px and close with it; no displacement.
- The load-in glissando becomes a **sequential flash** across the strings, 40 ms apart, with no bending. The headline fades in over 300 ms, without the rise.
- No breathing wave (static resting light). No flare scaling on a big sweep (individual flashes only).
- Sound is unchanged (it's user-triggered and short).

### 7.4 Pass/fail checks

1. **First second:** a muted screen recording of the first 1000 ms shows the strings rising, a left-to-right flare wave, and the headline starting to appear. Check with `?webgl&freeze&t=0.25 / 0.6 / 1.0` stills.
2. **Arrangement:** 21/13/17 strings at 1440×900, 390×664 and 844×390; the arch top is ≥ 58 px from the viewport top; strings are symmetric about the centre (±1 px); no string passes under the bar.
3. **Contrast:** during `__lab.sweep()`, the 99th-percentile background luminance inside the headline box is ≤ 0.16 (so headline ≥ 4.5:1). The subline stays ≥ 4.5:1 too.
4. **Physics:** `__lab.pluck(i, u, s)` gives a midpoint amplitude ≤ 22 px (16 px on phones), 90 % decayed by 2.2 s; the neighbours move at about 12 %.
5. **Sweep:** crossing ≥ 8 strings in < 400 ms triggers the flare once; crossing 5 doesn't.
6. **Touch:** on 390×664 a vertical swipe scrolls the page, and a horizontal swipe strums without scrolling.
7. **Keyboard:** Tab reaches the CTA, then the harp; arrows move the visible marker; Space plucks; Shift+→ strums.
8. **Reduced motion:** no displacement anywhere (string positions identical across frames); plucks flash.
9. **Sound:** a single pluck ≈ −14 dBFS, a full glissando ≤ −10 dBFS (measured with `lab.sound.measure`); nothing plays before the first gesture or while the Sound button is off.
10. **Perf:** 60 fps on a 2020 iGPU at DPR 1, and ≤ 3 ms GPU for the harp pass (one full-screen fragment pass with an analytic distance to ≤ 25 curves; no post bloom needed).
11. **Originality:** side by side with the reference at thumbnail size, no reviewer reads it as the same page: no red, no diagonals, no grain dissolve.
