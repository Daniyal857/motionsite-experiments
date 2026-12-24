# Play features: look and UX sign-off

## Tikk draw-a-ticket: PR #9 (`claude/tikk-draw` @ 9901ef1), 2026-12-24

**Verdict: SIGNED OFF.** All 8 checks from [play-features.md](play-features.md) §1.9 pass, or pass with a note. Your three deviations are improvements. Two small nits (T-a, T-b), no re-review.

**How I checked:**
- Local build, Chromium with SwiftShader, at 1440×900, 390×664 (iPhone 13 inner viewport) and 844×390 landscape.
- Real pointer strokes (a circle plus an X) drawn on the pad, then Print.
- `__lab.drawTicket()` with one ink, one rust and one peach band.
- A keyboard-only run under `?motion=reduce`.
- `__lab.errors` was empty everywhere.

Shots: `tikk-*.webp` in [play-features-signoff/](play-features-signoff/).

| # | Check | Result |
|---|---|---|
| 1 | 390×664: pad ≥ 280 px, targets ≥ 44, eyes visible, bar intact | **PASS**: pad 300×300; crayons, undo and clear 44×44; Print 56×56; the machine scales down above the sheet with its eyes visible; the title ellipsizes (S1 fixed). |
| 2 | 844×390: pad ≥ 240, tool column visible, eyes visible | **PASS**: pad 270×270; tools in a 2-column grid beside it, all visible; the machine on the left. |
| 3 | Fidelity and crayon tones | **PASS**: the circle plus X is clearly readable on the ticket. Ink lands on tone 0 `#0B0D10`, rust on tone 2 `#C8502E` (dithered with its neighbours), peach on tone 3 `#FF8A5B` solid. None get flattened to paper tones (`tikk-crayon-tones`). |
| 4 | Keyboard path | **PASS**: Tab → Draw → Enter → arrows plus Space and S (dot, ring, star) → Enter prints. Focus returns to Draw; the live region reads "Ticket printed. Tikk says: LESS IS MORE." |
| 5 | Reduced motion | **PASS, note T-b**: fades; no rattle or hop. |
| 6 | No reading (demo doodle plus wiggle) | **PASS** by code review; not re-timed at 25 s here. |
| 7 | Holiday off | **PASS**: the feature doesn't depend on the holiday layer. |
| 8 | No errors, print disabled while busy | **PASS**. |

**Your deviations:**

| Change | Verdict |
|---|---|
| Close-up on the hanging drawing, held 2.4 s | **Accepted, and better than my spec.** The drawing reads big; the dither on your own doodle is the payoff moment. |
| Comment above the drawing (the strip curls near the slot) | **Accepted.** It reads first, like a receipt header, and the picture hangs clear below. |
| Thicker pen | **Accepted.** Strokes survive the 3 px dither cleanly. |
| Not built: the nod per stroke, the 28 px chip thumbnail | **Fine to skip.** The eyes already follow the pen, which carries the "watching" beat. The thumbnail is redundant now that the close-up exists. |

**Nits (no re-review):**
- **T-a. Clear icon:** it reads as a clock or reset arrow. Use the crumpled-paper or "wipe" icon from the spec, so non-readers don't think it's undo-twice.
- **T-b. Reduced motion close-up:** make sure the close-up is a **cut** (jump to the close framing, hold 2.4 s, cut back), not a dolly. From stills I can't tell which it is.

## Pause-button overlap (answer to the Lead)

**"right: 76px" means:** on phones (< 640 px), Gus's caption and Dibble's tag must keep **76 px clear on the right**. Their right edge should be at most viewport width − 76 px (16 px margin + 44 px pause + 16 px gap), so the pause button has its own column bottom-right.

If a centred element can't shrink that far, lift the pause instead: `bottom: (element top) + 8px`.

## Gus shell stickers and puddle drums: PR #10 (`claude/gus-play` @ e43ad1e), 2026-12-24

**Verdict: SIGNED OFF, with 4 small nits (G-a to G-d), no re-review.** The toolbar, tray, stickers, admire pose, puddles, rings and dance all work at 1440×900, 390×664 and 844×390. `__lab.errors` was empty.

**How I checked:**
- 8 stickers placed through the hooks.
- `__lab.rain()`, then `tapPuddle`.
- 4 taps 30 frames apart → `dancing: true` in all three viewports.
- A live (non-freeze) phone and landscape run to see the Sound button and pause.

Shots: `gus-*.webp`.

| Check (§2.4) | Result |
|---|---|
| 1 Toolbar | **PASS**: 4 icon chips of 48×48 on phone (x 87–303); pause 44 px beside them at x 330; Sound in the bar; the caption ends at y 592, above the row at y 600. |
| 2 Stick vs poke | **PASS**: with a sticker held, tapping the shell sticks it, and Gus doesn't hide. |
| 3 Admire | **PASS**: the stalks fold back over the shell with both eyes on the stickers (`gus-desk-admire-puddles` top left). It reads as "admiring". |
| 4 8 slots | **PASS, nit G-a**. |
| 5 Peel | **PASS** (the curl-and-fade deviation is accepted). |
| 6 Puddles | **PASS**: 5 after rain, each with a 44 px hit area; the rings are visible. |
| 7 Rhythm | **PASS**: steady taps start the dance. |
| 8 Reduced motion | not re-run this round. Code paths exist; QA covers it. |
| 9 Holiday off | **PASS**: no dependency. |

**Your deviations:**

| Change | Verdict |
|---|---|
| Always 5 fixed-size puddles in an even row along the front of the leaf | **Accepted.** It reads like a little xylophone of puddles, which teaches "tap me" better than random blobs, and it guarantees 44 px targets. |
| Gus drinks 2 leftover beads | Accepted. |
| Sigh at 14 s (not 30 s) | Accepted. It's a better discovery time. |
| Peel curls and fades (doesn't fly back) | Accepted. |
| No eye glance at the tray | Accepted. The admire pose carries it. |
| Phone pause beside the toolbar; caption text hidden while the tray is open | **Accepted.** Clean, and nothing overlaps (`gus-phone-tray-…`, `gus-phone-live-sound-pause`). |

**Looks you asked about:**
- **Puddles and rings at phone size:** they read as puddles in a row, and the tapped puddle's rings are visible (`gus-phone-ring-crop`). Two refinements in G-c.
- **Sticker sizes on the shell:** good. Dot, star and leaf read clearly at phone size (`gus-phone-shell-crop`), and the shell still reads as a shell with 8 on it. Only the stripe is a bit small (G-b).

**Nits (no re-review):**
- **G-a.** One slot sits **on the marigold spiral near the shell centre**: a cream star on marigold has low contrast (`gus-desk-admire-puddles`, star at the spiral's inner turn). Move that slot outward by about 0.12 along the spiral normal, or skip to the next θ step, so no slot overlaps the stripe (spec §2.2).
- **G-b.** The **stripe sticker** reads as a dash at phone size: 0.18 × 0.05 → **0.21 × 0.065**.
- **G-c.** **Rings on phones** are thin, about 1 device px: draw them at **2.5 CSS px** below 640 px width (2 px on desktop is fine). Optional: give each puddle a **1 px `#8FC7D0` rim**, so the pale ellipses never read as pebbles on the green leaf.
- **G-d.** **844×390:** the caption box (x 16–396) overlaps the toolbar's left edge (x 383) by 13 px. The text happens to wrap clear today, but cap the caption at `max-width: calc(toolbar left − 32px)`, i.e. ≈ 350 px, so longer copy or zoomed text can't collide.

## Dibble sky garden: PR #11 (`claude/dibble-garden` @ 0328fb1), 2026-12-24

**Verdict: SIGNED OFF, with 5 nits (D-a to D-e), no re-review.** Species by zone, the 3 stages, the day/night responses and watering all work in the three viewports. `__lab.errors` was empty. **69 draw calls** with 7 blooms (budget ≤ 75).

**How I checked:** a garden of 2 sprouts per zone via `__lab.sprout` (the Lead's recipe), grown to stage 3, at `sky(1)` and `sky(3)`, plus a zoomed watering sequence (`?zoom`, `tapPlant`). Shots: `dibble-*.webp`.

**`__lab.garden()` at noon and night:**
- Daisies: open 1 / glow 0 at noon → open 0 / glow 1 at night.
- Puffs: swell 0 → 1, glow 0 → 1.
- Bells: glow 0 → 1.

This matches the §3.4 table.

**What you asked me to judge:**

| Item | Verdict |
|---|---|
| **Plants at 1.55×** | **Accepted.** They read at phone size (`dibble-phone-…`): the daisy is unmistakable, the puff reads as a pink pom-pom, and the bells are visible. My size was too small. |
| **Frost caps and middle band** | **Accepted, with a tint nit (D-a).** The cap reads clearly as "the different top bit", which is the discovery cue. The middle band is subtle but present, which is enough. |
| **Night glow** | **Works.** Daisies close and glow yellow, puffs swell and glow pink, bells glow. One readability issue: bells use the same mint as the moss tufts, so at night they don't stand out (D-b). |
| **Watering cup** | **Reads** in `?zoom`: a cup held up, droplets falling, the plant stepping up to the next stage (`dibble-watering-zoom`). Staging nit D-c. |
| Not built: sparkles, wilt dirt puff, "fed" seeds | Fine for v1. The drink squash and stage-up carry the reward. |

**Nits (no re-review):**
- **D-a. Frost cap tint:** under the warm key light it renders creamy, closer to sand than ice. Push it cooler: **`#D3E6F0`**, with a faint blue rim **`#B8D4E3`** (2 % of the cap radius), so "cold pole" reads at a glance.
- **D-b. Frost-bell colours:**
  - By day, the pale bell `#A9D6F5` on the pale cap is low contrast: deepen it to **`#7DB8E0`** with a lighter lip `#CFE8F8`.
  - At night, change the bell glow from mint to **icy blue `#BDE8FF`**, halo 0.08 → **0.11**, so bells don't blend in with the mint moss tufts.
- **D-c. Watering stance:** Dibble stops so close that the plant overlaps his snout and its stem crosses his belly (`dibble-watering-zoom`, frames 2–5). Stop at **≥ 0.23** from the plant (body radius 0.13 + 0.10), offset **sideways relative to the camera** (the tangent perpendicular to the view direction), so both his face and the plant stay visible.
- **D-d. Landscape tag:** at 844×390 the sky-state word ("Noon", "Night") spills past the tag's right edge (`dibble-land-tag-clip`). Either let the compact tag grow to fit (`width: auto; min-width: 200px`), or put the state word on its own line under the slider.
- **D-e. Cap 12** isn't verified here: my hook-planted test queued walks and only reached 9 plants. Please add a QA test that plants 13 with `__lab.sprout` and expects 12 with the oldest wilting.

## Liquid jelly drum and shape stamps: PR #12 (`claude/liquid-play` @ 45edb51), 2026-12-24

**Verdict: SIGNED OFF, with 3 nits (L-a to L-c), no re-review.** Framing, stamps, ripples, tray and the draining ring all work at 1440×900, 390×664 and 844×390. `__lab.errors` was empty.

**How I checked:**
- `t = 0 / 3.5 / 10 / 17` framing shots in all three viewports.
- `__lab.tapLiquid` at the centre (squash −0.014, 1 ripple).
- 6 rapid taps → **4** active ripples (cap holds).
- All 4 stamps, plus a mid-morph shot.
- A live phone and desktop run for the hint pill, Sound and pause.

Shots: `liquid-*.webp`.

**What you asked me to judge:**

| Item | Verdict |
|---|---|
| **Star and heart puffed like balloons** | **Accepted, and better than my flat plates.** The star reads instantly, with a hard rim catching the light; the heart reads as a glossy balloon with two highlights (`liquid-desk-stamps`). Flat extrusions on black would have been silhouettes only. |
| **Whole-body squash** | **Accepted.** It reads as "the jelly flinched", which is clearer at a distance than squashing just the hit primitive. |
| **Ripple strength and wavefront flash** | **Good.** The violet rings are clearly visible on the dark body without breaking the silhouette; 4 stacked ripples give a satisfying interference look, with no holes or speckles (`liquid-desk-ripples`, `liquid-phone-stamps-ripples`). |
| **Portrait framing** (camera ≈ 12, closer while stamped) | **PASS.** The vertical choreography fits: sphere, torus and box stacked, nothing cropped at any keyframe, and the box clears the tray (`liquid-phone-framing…`). Landscape is also uncropped. The stamped close-in makes the shapes nicely big on a phone. Nit L-a on the top margin. |
| **Tray and draining ring** | **PASS.** 4 round buttons, mint when active, the draining arc clearly visible around the active one; phone row x 87–303 with pause at x 330, no overlap. On desktop the key-hint line ends at x 539, clear of the tray. |
| **Touch hint pill** | **Placement and timing good; icons need work (L-b).** |

**Nits (no re-review):**
- **L-a. Top margin in portrait:** at t ≈ 3.5 s the sphere's top sits about 12 px under the bar; the spec asked for ≥ 16. Add 4–6 % to the portrait camera distance (12 → about 12.6), or nudge the target down 0.1.
- **L-b. Pill icons:** zoomed in, they read as a **Wi-Fi symbol** and a **"U" magnet with an underline** (`liquid-touch-pill-zoom`), not fingers. Use filled **fingertip silhouettes** (a rounded finger with a nail arc, pointing down):
  - **Tap:** the fingertip with **2 small ripple arcs below it**, curving downward and away from the tip.
  - **Hold:** the fingertip pressed onto a **flattened oval** with a **small circular progress arc** beside it (like the draining ring).
  - Icons **32 px** (from 28), mint `#7CF2C8` on the pill.
- **L-c. Mid-morph highlight wedge:** in the star mid-morph frame there's a pale triangular highlight wedge at the upper left (`liquid-desk-stamps`, first frame). It looks like a specular artefact from the interpolated normal. It's brief, but if it's cheap, compute the normal with a slightly larger epsilon (×1.5) while `s` is between 0.2 and 0.8.
