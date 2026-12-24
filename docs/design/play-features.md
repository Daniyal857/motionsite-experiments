# Play features: design specs

The features the Lead picked from the Researcher's `docs/research/play-features.md` (branch `claude/research-play-features` @ 38c7e18). Sound follows [sound.md](sound.md) (the ★ personality per game, plus the shared Sound button in the top bar).

**Rules for every feature here:**
- No reading required.
- Nothing punishing.
- Sound is off by default, and every sound has a visual cue.
- Works with or without the holiday layer (holiday = a skin only).
- Every player action goes through the shared input log (`{t, type, args}`) with a `__lab.<verb>()` test hook.
- 44 px minimum touch targets.
- The lab pause button grows from **40 → 44 px** lab-wide so it meets the same rule.

**Viewports checked in every layout:** desktop 1440×900, phone portrait **390×664** (iPhone 13 inner viewport) and phone landscape **844×390**. The top bar (56 px) always holds: back · title · Sound · Theory.

Sections are in the order the Lead asked for: **Tikk → Gus → Dibble → Liquid.**

---

## 1. Tikk: Draw-a-ticket

**Pitch:** you doodle on a little scratch pad, and Tikk swallows it and prints **your drawing** as a dithered ticket with a comment ("NICE CAT." / "IS THAT ME?").

### 1.1 Controls on the page (closed state)

A small **tool row**, bottom-centre, 16 px from the bottom edge, 8 px gap:

| Chip | Icon (24 px, line art in `#0B0D10` on the chip) | Visible label (≥ 640 px only) | Size | Colours |
|---|---|---|---|---|
| **Print** | a ticket coming out of a slot | "Print" | height 48, min-width 48 (icon-only on phones) | bg `#FF8A5B`, text and icon `#0B0D10` (8.4:1) |
| **Draw** | a pencil drawing a squiggle on a ticket | "Draw" | same | bg `#F4EEE2` (ticket paper), 1 px border `#B9AE9C`, icon `#0B0D10` |

- Both are real `<button>`s with `aria-label` "Print a ticket" / "Draw a ticket". The existing focus-only `#print` button becomes the visible Print chip (click-anywhere-to-print stays).
- The lab pause button stays bottom-right (44 px); the Sound button is in the top bar.
- **390×664:** chips are icon-only, 48×48 each, spanning x 143–247 px; pause at x 330–374; hero copy sits above (its bottom is 72 px, the chips' top is 64 px). Nothing overlaps.
- **844×390:** chips with labels bottom-centre; the hero copy is top-left (existing landscape rule); pause bottom-right.

### 1.2 The drawing pad (open state)

A `role="dialog"` sheet, `aria-modal="true"`, `aria-label="Drawing pad"`. Card `#14171C`, radius 16, padding 16, border 1 px `#2A2F38`.

- **Drawing area:** a **square** of ticket paper `#F4EEE2` with a 1 px `#B9AE9C` inset border, plus a faint 4×4 dot grid (`#B9AE9C` at 40 %, 2 px dots) to help aim.
  - It is square on purpose: it fits portrait and landscape phones without rotation, and on the ticket it becomes the picture block above the comment line.
  - Backing canvas **128×128** (it becomes the ticket's picture texture); the display size changes per viewport (below).
- **Crayons:** 3 round swatches, **44 px** targets with 32 px visuals. They map onto Tikk's dither tones, so the printed result is predictable:
  - ink `#0B0D10` (tone 0), default;
  - rust `#C8502E` (tone 2);
  - peach `#FF8A5B` (tone 3).
  - The selected swatch gets a 3 px ring in `#F4EEE2`.
- **Pen:** one width, **8 CSS px** on screen (scaled to the 128 px canvas), round caps. No eraser (kids don't need one): **Undo** removes the last stroke, **Clear** crumples everything.
- **Buttons:** Undo (curved-arrow icon), Clear (crumpled-paper icon), Close (✕), all 44×44 on `#1C2027`. **Print**: 56×56 circle `#FF8A5B` with the printer icon, the biggest thing on the sheet.

| Viewport | Sheet layout | Pad size | Where Tikk is |
|---|---|---|---|
| Desktop 1440×900 | card on the **right**, x = 60 % of the width, vertically centred; tools in a row under the pad | **320×320** | stays centre-left, fully visible, watching |
| 390×664 portrait | **bottom sheet**, full width, top edge at y = 196 px; row 1 = close (right); pad; row 3 = crayons (left) + undo/clear + Print (right) | **300×300** (centred) | the camera lowers its target, and the machine scales to **0.55** (300 ms `power2.out`), so its eyes sit at about y = 120 px, visible above the sheet |
| 844×390 landscape | card on the **right**, height 334 px (below the bar); the pad on the left of the card, a **tool column** on its right (crayons stacked, then undo, clear, Print at the bottom) | **270×270** | stays on the left half, scale **0.8**, eyes visible |

### 1.3 Storyboard

| Beat | What happens | Numbers |
|---|---|---|
| **Rest** | Tool row visible. The Draw chip is still. | — |
| **Discovery (no reading)** | After **25 s** with no input (once per visit), Tikk prints a tiny **demo doodle ticket** (a pre-made squiggle face). The Draw chip then does a **wiggle**: rotate ±6°, 2 swings, 400 ms, `sine.inOut`. | idle ≥ 25 s; demo ticket length 1.0 |
| **Anticipation** | Tap Draw. The sheet slides in from its edge (desktop/landscape: from the right +40 px; portrait: from the bottom), opacity 0 → 1. Tikk yaws **8°** toward the pad and its LED goes to 100 %. | 280 ms `power2.out` |
| **Action: drawing** | Strokes appear under the pen. **Tikk's eyes track the pen tip**: the pen position is projected onto the gaze plane, so the eyes finally *watch* something on purpose. At each stroke end, Tikk does a tiny nod (pitch +3°, 160 ms). | eyes use the existing aim spring (ζ 0.85 / ω₀ 18) |
| **Action: print** | Tap Print. The pad's drawing shrinks and **flies into the mouth slot** (scale 1 → 0.15, arc path, 360 ms `power2.in`) while the sheet fades out (220 ms). Tikk **gulps** (scaleY 0.95 → 1, 180 ms, `back.out(2)`), then prints with the existing sequence: squash, crank, LED blink, **8 feed jerks**. | ticket length **1.6** (picture block 0.8 × 0.8, plus comment strip 0.3, plus margins); feed = 420 + 380 × 1.6 = **1028 ms** |
| **Reaction** | Row by row, the ticket reveals the drawing in dithered tones (each feed jerk uncovers 1/8 of it); the comment line prints last. The eyes look at the ticket, then a happy hop (+0.05, 140 ms). | comment from a seeded list (§1.4) |
| **Settle** | The ticket tears off (300 ms after the feed) and falls as now. The sheet does not reopen by itself; the Draw chip shows a tiny thumbnail of the last drawing (28 px) for 4 s. | — |

- One drawing ticket at a time: Print is disabled (50 % opacity, `aria-disabled`) until the current ticket tears off.
- An empty pad still prints, with the comment "BLANK. BOLD." There's no error state.

### 1.4 Comments (seeded, weighted by stroke count)

| Strokes | Pool |
|---|---|
| 0 | BLANK. BOLD. |
| 1–3 | MINIMALIST. · ONE LINE. GENIUS. · LESS IS MORE. |
| 4–12 | NICE CAT. · IS THAT ME? · I LOVE IT. · FRIDGE-WORTHY. |
| 13+ | A MASTERPIECE. · SO MUCH DETAIL. · I NEED A BIGGER TICKET. |

(Text is a bonus; nothing depends on reading it.)

### 1.5 Look on the ticket

- The drawing is drawn into the 128×128 canvas, then mapped as the ticket's picture block, in the **same post dither** as everything else.
- Crayon pixels must **bypass the paper-only tone mask** (paper pixels quantise to `#B9AE9C`/`#F4EEE2`), so rust and peach land on body tones 2 and 3 and ink on tone 0. Tag them through the saturation/ID mask the paper fix uses.
- Picture block border: a 1 px ink rule above the comment line (like the dashed tear line), and the comment in the ticket font as now.

### 1.6 Keyboard path

1. Tab reaches **Print**, then **Draw** (in DOM order after the bar).
2. Enter on Draw opens the pad; focus goes to the pad, which has a visible **crosshair cursor** (a 12 px ink cross) in its centre.
3. **Stamp mode** (keyboard drawing):
   - Arrow keys move the crosshair on a **16×16 grid**.
   - **Space** stamps the current stamp.
   - **S** cycles 6 stamps: dot, ring, star, heart, smile, squiggle. Each is about 12 % of the pad.
   - **1/2/3** pick a crayon.
   - **Backspace** = Undo, **Delete** = Clear, **Enter** = Print, **Esc** = Close.
4. Focus is trapped in the dialog and returns to Draw on close.
5. An `aria-live="polite"` region announces "Ticket printed. Tikk says: NICE CAT." The comment is also set as the ticket's accessible label.

### 1.7 Sound (Thermal printer ★, §1.3 of sound.md)

| Event | Sound | Visual cue |
|---|---|---|
| Pen moving | soft **pencil scratch**: band-passed noise at 3 kHz, gain 0–8 % following pen speed | the stroke itself |
| Stamp (keyboard) | a soft **tock** (wood block, 900 Hz, 30 ms) | the stamp appears |
| Crayon pick | a tiny click | the swatch ring moves |
| Undo / Clear | undo: a short reverse scratch (120 ms); clear: a paper **crumple** (250 ms of noise with random crackles) | the stroke disappears / the pad empties with a 200 ms crumple-scale (0.96 → 1) |
| Swallow | a low **glp** (140 → 90 Hz, 120 ms) | the drawing flies into the slot, gulp squash |
| Feed, tear | as in sound.md (8 buzz bursts, rip) | feed jerks, tear |

### 1.8 Reduced motion

- The sheet appears and disappears with a **120 ms fade**, with no slide, and there's no machine rescale on portrait. Instead the sheet's top edge sits at y = 236 px and the machine is shown above as it is.
- No fly-into-slot; no gulp. The ticket **appears fully printed** with a 200 ms fade (no stepped reveal). No pupil rattle and no hop.
- The eyes still track the pen tip (user-driven), with ζ 1.0 / ω₀ 12 and no overshoot.
- The demo doodle ticket after 25 s still appears (faded in); the Draw chip shows a static 2 px ring for 2 s instead of the wiggle.

### 1.9 Pass/fail checks

1. **390×664:** the pad is ≥ 280×280 CSS px; every control is ≥ 44 px; the eyes are visible above the sheet while drawing; the bar (back, title, Sound, Theory) is fully visible.
2. **844×390:** the pad is ≥ 240×240; the tool column is fully visible without scrolling; the machine's eyes are visible to the left of the sheet.
3. **Fidelity:** a test drawing (a circle with an X inside, plus a peach dot) printed via `__lab.drawTicket(strokes)` is recognisable on the ticket in a `?webgl&freeze` screenshot at ticket width ≥ 120 px. The peach dot lands on tone 3 `#FF8A5B` (not a paper tone), and ink lands on tone 0.
4. **Keyboard:** from page load, Tab → Draw → Enter → 3 stamps → Enter prints a ticket, without a pointer. Focus returns to Draw.
5. **Reduced motion:** no slide, fly, rattle or hop; fades only.
6. **No reading:** with the page untouched, the demo doodle ticket appears and the Draw chip wiggles within 30 s.
7. **Holiday off** (`?holiday=0` or after Jan 2): the feature is identical; the in-season snowflake stamp is the only difference.
8. **No errors:** `__lab.errors` is empty after 3 prints, and a 4th tap on Print during a print is ignored with the chip visibly disabled.

---
## 2. Gus: shell stickers and puddle drums

### 2.1 Toolbar: how stickers fit without crowding

- **Sound moves out of the toolbar into the top bar** (sound.md §2), which frees one slot.
- **Stickers takes it**, as a single chip that opens a small tray. So the toolbar stays at **4 chips**: Strawberry · Lettuce · Rain · Stickers.
- Puddle drums need **no chip**: you play the puddles in the scene.

| Viewport | Toolbar | Chip size |
|---|---|---|
| ≥ 640 px | bottom-right, 16 px inset (as now), labels shown | height 44, icon 18 px + label |
| **390×664** | bottom, centred, full width minus 16 px (as now), **icon-only** | **48×48** each, gap 8, so the row is 216 px wide (x 87–303). The caption sits above (bottom 72 px) |
| **844×390** | bottom-right, labels shown; the caption is compact bottom-left (existing rule) | height 44 |

- Each chip has an 18 px paper icon (strawberry, lettuce, cloud with drops, **a star sticker with a peeled corner**), plus `aria-label`.
- The lab pause button moves up when the toolbar is bottom-right (existing `.lab-pause { bottom: 64px }`).

### 2.2 Shell stickers

**The tray** opens above the Stickers chip:
- Paper card `#FFF8EC`, 1 px `#D8CDB6`, radius 10, padding 8, with the paper drop shadow (4, 6) px at 24 %.
- **4 sticker buttons**, 52 px visuals in 52 px targets, `role="radiogroup"` with `aria-label` "Stickers": dot, star, stripe, leaf.
- On phones the tray is centred above the toolbar (bottom 72 px). On desktop it's right-aligned above the chip.
- Tap outside, Esc, or tap the chip again to close.

| Sticker | Shape (paper cutout, own layer ID so it gets cut edges) | Size on shell | Colour (on cobalt `#3E5BA9`) |
|---|---|---|---|
| Dot | circle | r 0.07 | coral `#F08A6C` |
| Star | 5-point star | r 0.09 | cream `#FFF8EC` |
| Stripe | rounded bar, rotated to follow the spiral | 0.18 × 0.05 | mint `#9FD8C4` |
| Leaf | leaf with a midrib | 0.12 × 0.07 | leaf `#8DB678`, midrib `#4F7A43` |

- **Slots:** **8** fixed slots on the shell's camera-facing side, spaced along the log spiral between the marigold stripe turns (θ steps of 40°, so they never cover the stripe).
- A tap on the shell uses the **nearest free slot** to the tap point. If all 8 are full, the oldest sticker gets replaced: it peels off and the new one goes on.

**Gesture rules (so poking still works):**

| Held sticker? | Gesture on the shell | Result |
|---|---|---|
| no | tap | **poke**, as now (Gus hides) |
| **yes** | tap | **stick** (no poke). The held sticker stays selected, so you can stamp several |
| no | **long-press a placed sticker, 500 ms** (a ring fills around it) | **peel it off** |
| no | release before 500 ms | poke, as now |

Selecting the same tray sticker again, or closing the tray, drops the held sticker.

**Storyboard (one sticker):**

| Beat | What happens | Numbers |
|---|---|---|
| Rest | Toolbar visible; shell bare or decorated. | — |
| Anticipation | Pick a sticker. It appears "held": it follows the pointer, lifted, with a paper shadow (8, 10) px at 24 %. On touch it sits in the chip until you tap. Gus's **left eye glances at the tray** (split attention) for 0.8 s. | follow spring ζ 1 / ω₀ 20 |
| Action | Tap the shell. The sticker **presses on**: scale 1.25 → 1, shadow (8, 10) → (2, 3) px, with a tiny shell rock ±2°. | 180 ms `back.out(2)` |
| Reaction | Gus **admires it**: both stalks bend back over his shell (root −70°, mid −50°, tip −40°, i.e. about 160° in total) and both eyes look at the new sticker. Hold 1.0 s, then a happy rock ±4°, 2 swings. If Gus was hiding, he pops out early to look. | bend 600 ms on the stalk springs; rock 400 ms |
| Settle | Stalks return to tracking. | 500 ms |
| **Full shell (8 stickers)** | A one-time **"proud" beat**: a white sheen sweeps across the shell (an 8 % white band, 600 ms), the stickers bob in turn (scale 1.1 → 1, 60 ms stagger), and Gus does a double happy rock. | once per full shell |
| Peel | Long-press: a ring fills (500 ms). Then the sticker **curls** (rotates about its edge 0 → 120°, 300 ms), lifts, and flies back into the tray icon (300 ms). Gus gives a flinch-blink. | — |

**Saving (💾):** `localStorage['gus.stickers']` holds `[{slot, kind}]`, inside `try/catch`, read once at load and never under `?freeze`.

**Keyboard:**
- Tab to **Stickers** → Enter opens the tray; focus goes to the radio group. Arrow keys choose a sticker.
- **Stick it** (44 px button in the tray) places it at the next free slot.
- **Peel last** (44 px) removes the most recent sticker.
- Esc closes the tray and returns focus to the chip.
- `aria-live`: "Star sticker added. 3 of 8."

**Discovery (no reading):** once per visit, after 30 s idle with a bare shell, Gus looks back at his shell (stalks bend back 90°), droops for 0.6 s (a "sigh"), and the Stickers chip wiggles (±6°, 2 swings, 400 ms).

**Sound (paper foley ★):**
- Pick: paper flick, 40 ms.
- Stick: a soft **pat** (low-mid thup, 80 ms) plus a paper rustle.
- Admire: none (it's a look).
- Full shell: a 3-note rising **plink** arpeggio (C5 E5 G5, 80 ms apart).
- Peel: a sticky **tear** (noise sweep high → mid, 200 ms).
- Each has the visual cue described above.

**Reduced motion:**
- The sticker appears with a 150 ms fade (no press squash). The held sticker sits in the chip; it doesn't follow the pointer.
- The admire pose is a **cut**: the stalks jump to the bent pose, hold 1.0 s, and jump back. No rocks.
- The full-shell beat is a static sheen frame for 300 ms. Peel is a fade.

### 2.3 Puddle drums (after rain)

**Puddles:**
- When a shower ends, the beads within 0.25 of each other merge into **up to 5 puddles** over 800 ms. They're flat ellipses on the leaf, radius from bead count: **0.08–0.20**, `#8FC7D0` with a `#BFE3E8` highlight crescent, a cut edge, and a soft shadow.
- They last **40 s**, then evaporate (shrink to 0 over 2 s).
- Gus still drinks: he drinks from the nearest puddle (each drink shrinks it 20 %), but **pauses drinking while you drum** (he watches instead) and resumes 3 s after the last tap.
- Hit area: at least **44 px** across on screen, even when the visual is smaller.

**Notes:** major pentatonic, mapped by size (biggest = lowest): **C4 262, D4 294, E4 330, G4 392, A4 440 Hz**. Sine plus a quiet triangle an octave up (20 %), attack 5 ms, exponential decay **0.4 s**. Only with sound on; the ripple is the visual cue either way.

**Storyboard:**

| Beat | What happens | Numbers |
|---|---|---|
| Rest | After rain, the puddles settle. | merge 800 ms |
| Discovery (no reading) | As soon as the puddles exist, each one does one **demo drip** left to right: a ripple, plus its note if sound is on. This "plays the scale", so it's obvious they're instruments. | 250 ms apart, once per shower |
| Anticipation | Hover: cursor `pointer`, and the puddle's highlight brightens 20 %. | 120 ms |
| Action | Tap a puddle: **2 ripple rings** expand from the tap point (white cut-edge rings, 2 CSS px), radius r → r + 0.25, fading 1 → 0. The puddle squashes slightly (scaleY 0.85 → 1). | rings 700 ms, the 2nd starting 120 ms later, `power2.out`; squash 160 ms |
| Reaction | Gus's **stalks bob** on each hit (length −8 % for 90 ms, then back), and one eye looks at the tapped puddle. | — |
| Rhythm bonus | **4 taps** whose last 3 intervals are within **20 %** of each other (and between 200 and 900 ms) → Gus **dances**: shell wiggle ±6°, 4 swings, each swing lasting the measured interval (so he dances in your tempo), with stalks swaying in opposition. Then a happy flinch-blink. | dance cooldown 3 s |
| Settle | Ripples fade; Gus goes back to drinking after 3 s. | — |

**Keyboard:**
- Number keys **1–5** tap the puddles left to right whenever puddles exist.
- A visually hidden **"Puddles" group** of buttons (one per puddle, `aria-label` "Puddle 1, low note" … "Puddle 5, high note") appears in the Tab order after the toolbar, and shows as focus-visible chips above the leaf when focused.

**Layout check:**
- **390×664:** the leaf band sits about y 380–470 px, and the puddles appear on the open leaf left of Gus, clear of the toolbar (row top at 600 px) and the caption.
- **844×390:** the leaf band sits about y 215–290 px; the toolbar top is at 326 px. Clear.

**Reduced motion:** the ripple is **2 static rings** at their final radius that fade over 300 ms (no expansion); no squash; the stalk bob becomes a single 90 ms shorten; the dance is replaced by one bob. The demo drips still play, as static rings in sequence.

### 2.4 Pass/fail checks (Gus)

1. **Toolbar:** on 390×664 the toolbar is exactly 4 icon chips of 48×48 on one row, not overlapping the caption or the pause button; Sound is in the top bar.
2. **Stickers:** with a sticker held, a tap on the shell sticks it (Gus does **not** hide); with none held, a tap pokes (Gus hides). Verify both with `__lab.sticker('star')` then `__lab.tapShell()`, and with `__lab.poke()`.
3. **Admire:** within 600 ms of sticking, both eyes point at the new sticker and the stalks bend back ≥ 140° in total.
4. **8 slots:** 8 stickers never overlap the marigold stripe; a 9th replaces the oldest with the peel animation.
5. **Peel:** a 500 ms long-press peels; a shorter press pokes.
6. **Puddles:** after `__lab.rain()` finishes, 1–5 puddles exist with ≥ 44 px hit areas; the demo drips play once in left-to-right order; `__lab.tapPuddle(i)` produces 2 rings.
7. **Rhythm:** 4 taps at 500 ms ±10 % trigger the dance; 4 taps at 300/700/400 ms don't.
8. **Reduced motion:** no stalk bend animation (a cut), no ring expansion, no dance.
9. **Holiday off:** both features are identical (no holly sticker needed; any saved holly sticker renders as the leaf).

---

## 3. Dibble: a garden that changes with the sky

**Scope:**
- **3 species by latitude**, **3 growth stages**, tap to water, day/night response.
- No star-bloom.
- **Cap 12 plants.**
- Plucking into a moon still works.

### 3.1 Gestures: one rule table

| Gesture (pointer or touch) | Target | Result |
|---|---|---|
| **Tap** (< 450 ms, < 8 px movement) | bare ground | **plant** a seed (as now) |
| **Tap** | a plant (any stage) | **water** it |
| **Long-press ≥ 450 ms** (< 8 px) | a plant (any stage) | **pluck** it into a moon (as now: stretch, snap, orbit) |
| **Drag** (≥ 8 px) | anywhere on the planet | **spin** (as now), even if it started on a plant |
| Drag | the dial | sky (as now) |

- The pluck ring (a fill around the plant) appears only after **150 ms** of holding, so ordinary taps never flash it.
- **Hit area per plant:** at least **44 px** across on screen, centred halfway up the plant. If two plants' hit areas overlap, the one nearest the pointer wins.

### 3.2 Latitude zones (visible, so kids can discover "place matters")

Latitude is measured in the planet's own frame (its body axis), so zones rotate with the planet.

| Zone | Latitude | Ground hint | Species |
|---|---|---|---|
| Equator | \|lat\| < 25° | meadow `#7FA86E` (as now) | **Daisy-cup** |
| Middle | 25° ≤ \|lat\| < 60° | slightly lighter `#8DB57A`, a soft 6° blend at the borders | **Puff-ball** |
| Poles | \|lat\| ≥ 60° | **frost caps** `#DCEBEF` with a jittered clay edge and the clay shading | **Frost-bell** |

The frost caps are the big visual clue: "plant on the white bit, get bells."

### 3.3 Species and stages (clay primitives, same clay shading and 12 fps pose stepping)

Stage 1 is today's sprout for all species (a 4-link stem plus 2 leaves).

| Species | Stage 2: bud (h 0.09) | Stage 3: bloom (h 0.12) | Colours | Night |
|---|---|---|---|---|
| **Daisy-cup** | straight stem, closed bud: sphere r 0.014 | **6 petals** (ellipsoids 0.030 × 0.012 × 0.020) in a cup around a centre sphere r 0.012. Petals open from 20° to 70° from vertical | petals `#F6F1E4`, centre `#F2C14E`, stem `#A8D46F` | petals **close** to 15°; the centre glows **`#FFE27A`** (halo 0.08) |
| **Puff-ball** | short thick stem (r 0.010), a small sphere r 0.018 | **round puff**: sphere r 0.035 with 10 bump spheres (r 0.008) on its surface | puff `#F2A7C3`, stem `#9CC765` | puff swells ×1.1 and glows **`#FFB3D1`** (halo 0.10) |
| **Frost-bell** | the stem curves over (tip bent 70°), a closed bell bud | **bell**: an open-bottom hemisphere r 0.025 hanging from the bent tip, with a clapper sphere r 0.006 | bell `#A9D6F5`, clapper `#F6F1E4`, stem `#8FBF9A` | bell glows **`#9CFFD0`** (halo 0.08) and **sways** ±8° (2.4 s period) |

- **Growth:** a plant goes up one stage **when watered**, or **after 20 s** on its own. Each stage change is a spring scale (ζ 0.4 / ω₀ 10, ~10 % overshoot) plus the stretchy grow sound.
- **Bloom faces the sun:** at noon, blooms tilt up to 15° toward the sun direction (spring ζ 0.7 / ω₀ 6).

### 3.4 Day/night response (by dial detent)

| Dial | Daisy-cup | Puff-ball | Frost-bell |
|---|---|---|---|
| 0 Dawn | petals 50 % open | normal | still |
| 1 Noon | fully open, facing the sun | normal | still |
| 2 Dusk | closing (30 %) | slight swell | glow starts (30 %) |
| 3 Night | closed, centre glowing | swollen, glowing | glowing, swaying |
| 4 Deep night | same, glow 130 % | same, glow 130 % | same, glow 130 % |

- Plants react **staggered by 40 ms per plant**, ordered from the plant nearest the dial outward. The change ripples across the garden.
- Each response uses a spring (ζ 0.7 / ω₀ 6, ~0.8 s).

### 3.5 Watering storyboard

| Beat | What happens | Numbers |
|---|---|---|
| Rest | Plants growing; Dibble gardening. | — |
| Anticipation | Tap a plant: a **blue water ring** (r 0.05, `#8FC7D0`, 60 %) appears at its base. Dibble stops, nose-points at it, and pulls out a **leaf-cup** (a curved clay disc r 0.03, `#7FA86E`, rim `#5E8F5A`) held in both paws. | ring for 600 ms |
| Action | Dibble walks there on the great circle (0.35 u/s), stops beside the plant, and **tips the cup**: 5 droplet sprites (r 0.008, `#8FC7D0`) fall onto the plant. | tip 250 ms, droplets 400 ms |
| Reaction | The plant **drinks**: squash scaleY 0.9 → 1.1 → 1 (spring ζ 0.35 / ω₀ 14), then **goes up a stage**. Fully grown plants instead do a happy wiggle (±8°, 2 swings) and 3 sparkle dots (halo r 0.03, 300 ms). | — |
| Settle | Dibble pats the plant once (stepped) and puts the cup away. | 300 ms |

- **Queue:** while Dibble is walking, burrowed or tumbling, extra water taps queue (max **3**), each with its blue ring visible; he serves them in order.
- Watering is logged as `{t, plantId}`.

**Discovery (no reading):** the first time a plant reaches stage 2, Dibble **waters it on his own** once (the full leaf-cup routine). The frost caps and lighter middle band show that place matters, and the first time the dial reaches night, the glow and sound reveal the night response.

### 3.6 Cap 12: the oldest makes room

- Planting a 13th plant makes the **oldest wilt**: its stem bends 60° (600 ms `power2.in`), then it sinks into the soil with a dirt puff (6 crumbs, 300 ms).
- It leaves a sparkle where the new seed will be "fed": no loss, just a cycle.
- Plucked plants free their slot immediately.

### 3.7 Controls and layout

There are **no new on-screen buttons**: all of it happens in the scene, on the planet and dial.

- **390×664:** planet (74vw, centre at 36 %), dial lower right above the tag, tag at the bottom; Sound in the top bar.
- **844×390:** the existing landscape rule (compact tag bottom-left); Sound in the top bar.
- Plant hit areas are ≥ 44 px, even though a bloom is only about 17 px tall on a phone.

**Keyboard** (the existing focus-visible action row under the bar gains 3 buttons):
- Existing: Spin gently · Spin hard · Plant a seed.
- New: **Planting zone** (a 3-option radio group: Equator / Middle / Pole, which sets where "Plant a seed" plants) · **Water** (waters the youngest plant that isn't fully grown, otherwise the oldest) · **Pluck** (plucks the most grown, oldest plant).
- The dial stays the existing range input.
- `aria-live`: "Planted a frost-bell near the pole." · "Watered the daisy-cup; it's budding." · "Plucked a puff-ball into a moon."

### 3.8 Sound (claymation foley ★)

| Event | Sound | Visual cue |
|---|---|---|
| Water tap | a soft wooden tick (as the dial click, quieter) | the blue ring |
| Pour | a **trickle**: band-passed noise at 1.5 kHz, 400 ms, with 5 small plinks | droplets falling |
| Drink | a soft **glup** (squelch, 180 → 120 Hz, 150 ms) | drink squash |
| Stage up | the stretchy **"eeup"** grow sound, pitched up per stage (+4 semitones per stage) | the spring scale |
| Bloom open/close (dial) | none (too many at once); the hum covers night | petal and puff motion |
| Night hum | one quiet tone **per species present**: daisy **E4 330 Hz**, puff **G4 392 Hz**, frost **C5 523 Hz**, so a mixed garden plays a C-major chord. Gain 6 % per species (not per plant), a sine with slow 1.6 s tremolo | the glow pulses at the same 1.6 s rate |
| Wilt | a soft **deflate**: a 400 → 200 Hz slide, 400 ms, 30 % | the droop and sink |

### 3.9 Reduced motion

- Stage changes **cross-fade** over 200 ms (no overshoot).
- Dial responses interpolate over 300 ms with no springs or stagger; bells don't sway.
- Watering: Dibble walks as usual (user-requested), and the droplets appear and fade (no fall).
- The drink squash, wiggle and sparkles are replaced by a single 200 ms brightness pulse.
- Wilt is a 300 ms fade into the soil.
- The night glow fades in over 300 ms and doesn't pulse.

### 3.10 Pass/fail checks (Dibble)

1. **Species:** `__lab.plant(equatorDir)`, `(midDir)` and `(poleDir)` yield daisy-cup, puff-ball and frost-bell, deterministically under `?freeze`.
2. **Gestures:** `__lab.tapPlant(id)` waters (stage +1) and **never** plucks; `__lab.holdPlant(id, 500)` plucks into an orbiting moon; a drag that starts on a plant spins the planet.
3. **Stages:** a plant reaches stage 3 after 2 waterings, or after 40 s untouched.
4. **Night:** at `sky(3)`, daisies are closed, puffs swell, and bells glow and sway; at `sky(1)` blooms face the sun (≤ 15°).
5. **Cap:** the 13th plant makes the oldest wilt; never more than 12 plants.
6. **Targets:** on 390×664, each plant's hit area is ≥ 44 px and taps on a plant never plant a new seed on top of it.
7. **Budget:** with 12 blooms and 3 moons, ≤ 75 draw calls (instance petals and bumps) and no frame over 20 ms on the QA laptop.
8. **Reduced motion:** cross-fades only; no sway, stagger or overshoot.
9. **Holiday off:** identical (the hat is a skin; no garden logic depends on it).

---

## 4. Liquid: jelly drum and shape stamps

### 4.1 Controls and layout

A **stamp tray**, bottom-centre, 16 px from the bottom edge: **4 round buttons**, **48 px** each, gap 8 (216 px row).

- Off: background `#1C2027`, 1 px border `#6B7480` (3.8:1), line icon 24 px in `#E8EAED`.
- On: fill lab mint `#7CF2C8`, icon `#0B0D10`.
- Icons: **star**, **heart**, **cube**, **ring**. Each is a `<button aria-pressed>` with `aria-label` "Pour into a star" / "heart" / "cube" / "ring". The jelly drum needs **no button** (tap the liquid).

| Viewport | Layout |
|---|---|
| 1440×900 | tray bottom-centre; the key-hint line stays bottom-left (left 16, it ends ~430 px in, clear of the tray at x 612–828); pause bottom-right (44 px); Sound in the top bar |
| **390×664** | tray bottom-centre (x 87–303); pause x 330–374; **key-hint line hidden** (it's keyboard text, irrelevant on touch); Sound in the top bar |
| **844×390** | tray bottom-centre (x 314–530); the key-hint line would collide, so **hide it below 480 px height** (`@media (max-height: 480px)`); it stays reachable in the Theory drawer |

**Phone framing.** On 390×664 at about 3.5 s, the sculpture is cropped by both edges: the loop's "apart" beat spans about ±2.55 units in x, and the camera only fits the vertical FOV. Fix:
- **Fit the camera to the narrower axis.** Horizontal FOV = 2·atan(tan(fovV/2)·aspect). Choose the camera distance so the loop's widest pose (half-extent **2.55** units including the shapes' radii) fills at most **92 %** of the narrower axis.
- **Portrait (aspect < 0.8): turn the choreography 90°.** Swap the x and y of every primitive position in the storyboard, so the shapes approach and part **top to bottom**. Leave the camera itself unrolled, so the lighting stays the same. Then the widest extent lies along the tall axis: with fovV 35°, distance = 2.55 / (0.92 · tan 17.5°) ≈ **8.8**. That keeps each shape about 26 % of the screen width, instead of the ~15 distance (and tiny shapes) that fitting the horizontal axis would need.
- **Landscape and desktop:** no change, but apply the same fit rule, so nothing is cropped at any aspect ratio between 0.45 and 2.4.
- Pass: at `?webgl&freeze&t=0`, `t=3.5`, `t=10` and `t=17` on 390×664 and 844×390, every primitive is fully inside the canvas with ≥ 16 px margin.

**Touch-friendly hint.**
- The text key-hint line is for keyboards only: show it only for `(hover: hover) and (pointer: fine)`, and never below 480 px height. On desktop give it `max-width: calc(100vw − 92px)` so it can never run under the 44 px pause button (16 + 44 + 16 + 16 px).
- On touch (`pointer: coarse`), replace it with a **pictogram hint pill**, top-centre at `top: 68px` (just under the bar, away from the tray and pause): `#1C2027` at 90 %, radius 999, padding 6×12, holding two 28 px icons with a 12 px gap:
  - a **fingertip with ripple rings** (tap = jelly drum);
  - a **fingertip pressing down with a bar** (hold = squeeze).
  - No words; `aria-label="Tap to make it wobble, hold to squeeze"`.
- It appears **1.0 s after the intro**, stays **4 s**, then fades over 400 ms. It comes back once after **20 s** without a touch. Under reduced motion it appears and fades with no movement.

**Tap vs hold on the liquid:** a **tap** (released < 200 ms, < 8 px movement) is the **jelly drum**; a **hold** (≥ 200 ms) is the existing **squeeze**. Pointer movement still tilts the camera as now.

### 4.2 Jelly drum

**Hit:** a CPU ray-march at the tap pixel, using the same SDF (≤ 3 primitives, cheap), gives the hit point and which primitive is nearest. A tap that misses the liquid draws a small mint ring (12 px, 30 %, 300 ms) at the pointer: friendly feedback, no penalty.

**Ripple (surface displacement):** `f(p) + A·sin(k·|p − hit| − ω·t′)·e^(−λ·t′)`

| Param | Value |
|---|---|
| amplitude A | **0.035** (keep ≤ 0.04 so the SDF stays near-Lipschitz) |
| wavenumber k | **14** rad/unit |
| speed ω | **18** rad/s (front speed about 1.3 u/s) |
| decay λ | **3.0** s⁻¹ (about 1 s to fade) |
| stacking | up to **4** ripples (the oldest drops) |
| step scale while active | 1.0 → **0.85** |

**Storyboard:**

| Beat | What happens | Numbers |
|---|---|---|
| Rest | Liquid on its 24 s loop. | — |
| Anticipation | Hover over the liquid: cursor `pointer`, plus a faint mint ring (8 px, 30 %) at the would-be hit point. | follows the pointer |
| Action | Tap: the hit primitive **squashes** (scale 0.95 along the view direction) and a ripple starts at the hit point. | squash 80 ms down, 220 ms back (`back.out(2)`) |
| Reaction | The ripple runs over the surface. The wavefront gets an iridescence flash (+0.15 brightness on the ramp, in a ring following the wave). Fast taps stack into interference patterns. | ~1 s |
| Settle | Ripples decay; the loop never pauses. | — |
| With a stamp held | Tapping a stamped shape makes it **jiggle like jelly**: same ripple, plus a scale impulse (ζ 0.3 / ω₀ 14). Star-shaped jelly. | — |

**Notes (glass and water ★):** "big boom low, small plink high". Pitch comes from the hit primitive's **mass**, quantised to a C-major pentatonic so taps always sound musical:

| Hit | Base note |
|---|---|
| rounded box (largest volume) | **G2 98 Hz** |
| sphere | **C3 131 Hz** |
| torus (thinnest) | **E3 165 Hz** |
| stamped shape | its own note: star A3 220, heart G3 196, cube G2 98, ring E3 165 |

- When the shapes are merged, the pitch drops with the blend: × (1 − 0.25 · k / 1.5), then snaps to the nearest pentatonic step. More melted = heavier = lower.
- The voice is the "boing-gloop" from sound.md: a sine plus a low band-pass with vibrato that decays 6 → 0 Hz over 0.9 s. A 5 ms attack, 0.9 s decay. The ripple is its visual cue.

### 4.3 Shape stamps

| Shape | SDF | Size | Iridescence ramp offset during the stamp |
|---|---|---|---|
| **Star** | 2D five-point star (IQ), extruded and rounded | outer r **0.95**, inner r **0.45**, thickness **0.35**, rounding **0.08** | **0.90** (amber) |
| **Heart** | 2D heart (IQ), extruded and rounded | width **1.6**, thickness **0.40**, rounding **0.10** | **0.55** (violet-pink) |
| **Cube** | existing rounded box | half-extent **0.70**, corner **0.18** | **0.00** (mint) |
| **Ring** | existing torus | R **0.85**, r **0.30** | **0.30** (mint-violet) |

**Storyboard:**

| Beat | What happens | Numbers |
|---|---|---|
| Rest | Tray visible; no button pressed. | — |
| Anticipation | Press Star: the liquid **"inhales"**: the 3 primitives pull toward the centre, and k rises to 1.0 (everything melts into one blob). The loop timeline pauses. | 200 ms `power2.in` |
| Action | **Pour**: s goes 0 → 1 in `mix(f_blob, f_shape, s)`; the march step scale drops to **0.8** during the morph (an interpolated SDF isn't a true distance); the iridescence offset tweens to the shape's value. | **1.2 s** `power2.inOut` |
| Reaction | A **"set" jiggle**: a scale impulse (ζ 0.3 / ω₀ 14, ~6 % overshoot), plus one ripple from the top. | ~0.5 s |
| Hold | The shape holds for **3 s**. Its button shows the hold as a **draining ring** around the icon (a 2 px mint arc, 360° → 0°): a visual timer, no reading needed. | 3 s |
| Settle | **Melt back**: s 1 → 0 and the offset returns; then the primitives move back out and the loop resumes from where it paused. | 1.0 s `power1.in` |

- Pressing another stamp during the hold morphs **directly** shape → shape (0.9 s).
- Pressing the **same** stamp again restarts its 3 s hold. Only one stamp at a time.

### 4.4 Discovery (no reading)

- **Drum:** about 3 s after load (once the intro is done), one **demo tap** plays: a ripple from the front of the blob, plus a 24 px "tap" ring icon (a fingertip circle) that pulses there once. Sound plays only if it's on.
- **Stamps:** on first view, the 4 tray buttons **glint** in sequence (a sheen sweep, 150 ms each, 100 ms apart).
- After **30 s** idle (once per visit), the liquid stamps itself into a random shape as a demo, with that shape's button lighting up.

### 4.5 Keyboard

- Tab order: bar → stamp tray (4 buttons) → canvas.
- **1–4** stamp star, heart, cube, ring.
- Drum: **Space** taps the selected primitive **when the canvas or page has focus** (not a button). **J** does the same everywhere, as an alias.
- **[ / ]** cycle the selected primitive (sphere → torus → box), shown by a 2 px mint ring around its screen position for 1.5 s after each change.
- Existing keys are unchanged (←/→ orbit, ↑/↓ blend, R restart, P pause).
- `aria-live`: "Poured into a star." / "Melted back."

### 4.6 Sound (glass and water ★)

| Event | Sound | Visual cue |
|---|---|---|
| Drum tap | boing-gloop at the mass-mapped note (§4.2) | ripple and squash |
| Miss tap | none | small mint ring |
| Stamp inhale | a soft suction **"shhp"** (noise with a rising low-pass, 200 ms) | the primitives pull in |
| Pour | a rising **gloop slide** (sine 140 → 260 Hz over 1.2 s, with a band-pass sweep) | the morph |
| Set | a **glass ring** at the shape's note (600 ms decay) | the jiggle |
| Melt back | a falling **gloop** (260 → 140 Hz, 1.0 s) | the melt |

### 4.7 Reduced motion

- **Drum:** no ripple; a single squash 0.95 → 1 over 150 ms, plus the note.
- **Stamps:** no inhale, no jiggle. s goes 0 → 1 as a **300 ms cross-dissolve** (linear), holds 3 s (the draining ring becomes a static ring that empties in 3 steps), and dissolves back over 300 ms.
- No demo glints. The 30 s demo stamp becomes a static still of the shape for 3 s.

### 4.8 Pass/fail checks (Liquid)

1. **Tap vs hold:** `__lab.tapLiquid(x, y)` (released after 100 ms) starts a ripple; holding for 400 ms triggers the squeeze and **no** ripple.
2. **Stacking:** 6 rapid taps leave at most 4 active ripples, and there are no holes or speckles in a `?webgl&freeze` shot mid-ripple.
3. **Stamps:** `__lab.stamp('star')` reaches a clean star at +1.4 s (no holes at s = 0.5 either: screenshot check), holds 3 s, and returns to the loop.
4. **Shape → shape:** pressing Heart during the Star hold morphs directly in 0.9 s, without going back to the blob.
5. **Perf:** ripple plus stamp add ≤ **2 ms** GPU over the baseline at tier 1. The perf tier logic still steps down correctly during a morph.
6. **Layout:** on 390×664 and 844×390, the tray is fully visible, it doesn't overlap pause or the key hints (hidden there), and Sound is in the bar. All targets are ≥ 44 px.
7. **Keyboard:** 1–4 stamp; Space/J drum the selected primitive; [ ] change the selection with a visible ring; no clash with P (pause) or T (Theory).
8. **Reduced motion:** no ripple, no inhale or jiggle; cross-dissolves only.
9. **Holiday off:** identical (no holiday skin on this page).
