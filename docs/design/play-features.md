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
