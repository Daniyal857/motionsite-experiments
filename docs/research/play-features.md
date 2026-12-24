# Play features: proposals for the four toys

_Researcher · 2026-12-24 · based on `main` @ `bc1f433` (each experiment's README and main.js, plus `src/lab/hooks.js` and `season.js`)._

**Audience:** the owner's kids, mostly on **phones**, plus adults on desktop.

**Format:** 4 ideas per game, ranked; ⭐ marks my top pick. Each idea lists:
- **Do:** what the player does (touch / mouse / keyboard);
- **Happens:** what happens and why it is fun or worth repeating;
- **Tech:** the technique;
- **Effort** (S/M/L), **60 fps risk on a phone**, and **Determinism** (how it replays).

Links were checked through web search only. Most of these ideas reuse code already in the repo, so links are sparse on purpose.

---

## Ground rules every idea follows

- **Original:** no existing game's mechanics, characters, levels or look are recreated. All ideas extend *our* characters (Gus, Dibble, Tikk, the liquid) with their own physics.
- **No reading required:** icons, gestures and the characters' reactions carry meaning. Any text (Tikk's tickets) is a bonus, never needed.
- **Nothing punishing:** no fail state, timer, score loss or "game over". Every action gets a positive or funny reaction.
- **No network, accounts or analytics.** `localStorage` is used only in the optional items marked 💾, always inside `try/catch`. If storage is blocked or full, the feature still works for the session and simply forgets.
- **Sound off by default:** reuse each page's existing toggle. Any new sounds are **synthesised with Web Audio** (oscillator plus envelope), with no sample files. Nothing plays under `?freeze` or on clock replay, matching the snail's rule.
- **Reduced motion:** each idea has an explicit `reduced:` line. The general rule is to keep the cause and effect but swap motion for a cut or fade, with no camera moves and no shake.
- **Bundle:** no new dependencies. Every idea is our own code, estimated at **≤ 4 kB gz** per idea (snail has 17.3 kB headroom, pocket 21, Tikk 21.3, sdf 27.5). Two ideas per page fit comfortably; four do not on the snail.
- **Holiday layer (ends Jan 2):** nothing depends on it. Where a holiday variant is cheap, it is a skin (`flags.holiday`), never a separate mechanic, so the feature behaves identically after Jan 2.
- **Determinism (shared pattern):**
  - **What exists today** (checked in `mind-the-snail/main.js`): seeking backwards calls `reset()` and replays the **input-free** sim from t = 0 at 240 Hz. Player inputs (pokes, drops, plants) are applied directly to state and are **not** logged, so they are not replayed after a seek.
  - **Proposal:** add a tiny shared **input log** (`src/lab/inputlog.js`, ~0.5 kB). Every new player action is recorded as `{t, type, args}` and applied inside the sim step at time `t`. `reset()` keeps the log and replays it, so any session is replayable from t = 0, and tests can inject a log through a hook. Existing inputs can migrate to it as they are touched.
  - Every new random choice draws from a **new `makeRandom(salt)` stream** with a unique salt, recreated on reset. These streams are seeded under `?freeze`.
  - Each feature gets a test hook (`__lab.<verb>()`), so Playwright can trigger it without a pointer.
  - 💾 saved state is **read once at load and only displayed**. It never feeds the sim, so `?freeze&t=` stays pixel-stable. Under `?freeze` storage is not read at all.

---

## 1. Mind the snail (Gus)

_Sections are in the order they were written; the rank is in the summary table (⭐ = §1.3)._

### 1.1 Lettuce trail: draw a path, Gus follows it *(big, so ranked #2; see the constraint)*

> **Constraint found in the code:** Gus currently creeps only along **x**, clamped to ±`CREEP` around his start, and is built and lit as a side-view cutout. A free 2D path needs z movement and turning the cutout toward the camera, which may break the paper look. So this is **L**, not M. A cheaper variant keeps him on his strip: crumbs dropped anywhere slide onto the strip, and he follows them left and right. That variant is S–M.

**Pitch:** drag a finger across the ground to lay a trail of paper lettuce crumbs, and Gus creeps along it, munching crumb by crumb.

- **Do:**
  - *Touch or mouse:* press and drag on the ground; a crumb drops every ~0.25 units of path, up to 24 crumbs.
  - *Keyboard:* a "Lettuce trail" button, then arrow keys place the next crumb one step away and Enter finishes.
- **Happens:**
  - Gus spots the first crumb with his left eye (split attention), then follows the polyline at his creep speed, nibbling each crumb with a mini head-dip and crumb spray.
  - His **existing slime-trail discs** extend into a curve that follows his path.
  - Kids draw loops, zig-zags and spirals and watch him obey. Drawing a circle around him makes him go dizzy (eyes orbit for 1 s).
- **Why repeat:** a child's drawing becomes the snail's route, so the result is different every time and they are the author.
- **Tech:**
  - Resample the polyline by arc length, then **pursuit steering**: Gus's heading follows a spring (ζ 0.8) toward a look-ahead point 0.3 units further along the path.
  - Crumbs are a small instanced cut-paper mesh with their own layer ID, so they get cut edges and shadows for free.
  - The trail reuses the existing trail discs.
  - Draw spirals within one gesture by sampling `pointermove` with coalesced events.
- **Effort:** L for the full 2D version (new z movement and turning); S–M for the strip variant. **60 fps risk:** low (≤ 24 instances).
- **Reduced motion:** Gus glides along the path at the same speed but without head bob or crumb spray, and the trail doesn't shimmer.
- **Holiday:** crumbs become tiny paper candy canes. The mechanic is unchanged.
- **Determinism:** the gesture is logged as a single `trail` event `{t, points[]}`, quantised to 0.01. Following is pure sim.

### 1.2 Puddle drums (after rain)

**Pitch:** after a shower, tap the puddles: each one plinks a note and ripples, and Gus's stalks bob to your rhythm.

- **Do:**
  - *Touch or mouse:* tap a puddle bead.
  - *Keyboard:* number keys 1–5 address the puddles left to right; Tab reaches a "Puddles" group.
- **Happens:**
  - Ring ripples (paper-cut rings) expand from the puddle. If sound is on, a pentatonic note plays (big puddle = low note), so there are no wrong notes.
  - Gus's stalks bob on each hit. After four taps in rhythm (inter-onset intervals within 20 %) he does a little shell-wiggle dance.
- **Tech:**
  - Ripples are expanding rings drawn as SDF circles in the existing cutout post pass, using the layer-ID trick for edges.
  - Rhythm detection compares the last three tap intervals.
  - Notes use a Web Audio `OscillatorNode` with a 0.4 s exponential decay, so there are no assets.
- **Effort:** S–M. **60 fps risk:** low.
- **Reduced motion:** ripples are drawn as static rings that fade, with no expansion, and the dance is replaced by one bob.
- **Determinism:** taps are logged as `{t, puddle}`. Puddles exist only after rain, which is already deterministic.

### ⭐ 1.3 Shell stickers 💾 *(top pick: S, and fits the snail's 17 kB headroom)*

**Pitch:** tap Gus's shell while a sticker is chosen to stamp a paper sticker on it (dot, star, stripe, leaf), and Gus twists his stalks round to admire it.

- **Do:**
  - *Touch or mouse:* pick a sticker from a 4-icon tray, then tap the shell.
  - *Keyboard:* tray buttons, then a "Stick it" button places it at the next free slot.
  - **Long-press** a sticker on the shell to peel it off (a curl animation).
- **Happens:**
  - The sticker lands with a squash spring. Gus looks back at it with **both eyes** (a rare pose: his stalks bend 160°) and does a happy rock.
  - There are 8 slots on the shell spiral, so a full shell is a small achievement.
- **Why repeat:** customisation plus the admire reaction. With 💾 the decorated shell persists across visits.
- **Tech:** stickers are tiny cut-paper decals parented to the shell, placed on precomputed slots along the shell's spiral, with their own layer ID so the post pass gives them cut edges.
- **Effort:** S. **60 fps risk:** negligible.
- **Reduced motion:** stickers appear with a fade, and the admire pose is a cut, not an animated turn.
- **Holiday:** in season the tray gains a holly sticker; stickers already placed stay after Jan 2 and simply render as a "leaf".
- **Determinism:** `{t, sticker, slot}` events. The 💾 copy is only applied at load when not frozen.

### 1.4 A visiting paper ladybird

**Pitch:** every so often a paper ladybird lands on the leaf. Gus is torn between watching it and you, and tapping it makes it hop somewhere new.

- **Do:**
  - *Touch or mouse:* tap the ladybird.
  - *Keyboard:* a "Shoo the ladybird" button (Tab-reachable).
- **Happens:** it hops on a little parabola to a new spot, and Gus's eyes split: one tracks the ladybird, one stays on you. It shows off the existing split-attention system as a game of "where did it go?". After three hops it flies off with a wave.
- **Tech:** the spawn schedule comes from `makeRandom(salt)` (every 25–45 s), and hops are ballistic arcs between leaf anchor points. It reuses `focus` / split-attention.
- **Effort:** S–M. **60 fps risk:** negligible.
- **Reduced motion:** the ladybird teleports with a fade, and the eyes just retarget.
- **Determinism:** spawn times come from a seeded stream, and hops are logged events.

---

## 2. Dibble's planet (Dibble)

### ⭐ 2.1 A garden that changes with the sky

**Pitch:** sprouts grow into one of four clay plants, chosen by *where* you plant them, and they react to the sky dial: they open in the day, glow and "sing" at night, and close at dusk.

- **Do:**
  - Same as now: *tap or click* to plant and *turn the dial* (drag, arrow keys, or the range input).
  - **New:** tap a grown plant to **water** it, and Dibble trundles over with a leaf-cup.
- **Happens:**
  - The species depends on latitude: equator **daisy-cups**, mid **puff-balls**, poles **frost-bells**, plus a rare **star-bloom** with a 1-in-8 chance.
  - Each plant has 3 growth stages, stepped when watered or after 20 s.
  - At night (dial positions 3–4) mature plants glow with the existing halo sprites. If sound is on, each species hums one pentatonic note, so a full garden plays a chord.
- **Why repeat:** kids discover that place matters ("plant at the top, get blue bells!"), and every garden sounds and looks different.
- **Tech:**
  - Species = `hash(quantised surface direction) + seed`. The plant meshes are 4 small clay lathe shapes that reuse the clay lighting.
  - Day/night responses are spring-driven scales tied to the existing sky-dial value.
  - Hums use `OscillatorNode`s with a low-pass filter.
- **Effort:** M. **60 fps risk:** low. Cap at 12 plants: the oldest wilts into soil with a puff, which is not punishing because it seeds the next one.
- **Reduced motion:** plants change stage with a cross-fade, with no bounce, and the night glow fades in.
- **Holiday:** the star-bloom becomes a tiny fir sapling with a star.
- **Determinism:** species is a pure function of `(position, seed)`. Watering is logged as `{t, plantId}`, and auto-growth is a function of sim time.

### 2.2 Blow a gust

**Pitch:** swipe fast across the sky to send a gust around the planet. Plants bend, Dibble's scarf flaps, and he grabs a sprout and holds on.

- **Do:**
  - *Touch or mouse:* a quick flick in empty sky (over 1.5 px/ms).
  - *Keyboard:* a "Gust" button, then ←/→ for direction.
- **Happens:**
  - A wave front travels around the sphere (it takes ~1.5 s to cross). Plants bend in turn, then spring back.
  - Loose moons wobble in orbit. Dibble digs his heels in and his scarf streams, and a strong gust makes his hat pop off and fall back on (holiday).
- **Tech:**
  - Bend amplitude is `A·max(0, sin(k·arcDist − ωt))·envelope` per plant, using the arc distance from the gust origin on the sphere. It is a uniform-driven vertex bend.
  - Dibble's lean reuses his spring, and the scarf is a 3-link spring chain.
  - This was already on the "not yet built" list.
- **Effort:** S. **60 fps risk:** negligible.
- **Reduced motion:** plants tilt once and settle back with no travelling wave, and Dibble's scarf only lifts.
- **Determinism:** `{t, origin, dir, strength}` events. The wave is analytic in t.

### 2.3 Moon catch and bury 💾

**Pitch:** tap a moon to call it down. It drifts back, Dibble catches it, buries it, and a **treasure sprout** grows from that spot.

- **Do:**
  - *Touch or mouse:* tap a moon.
  - *Keyboard:* a "Call a moon" button cycles through the moons.
- **Happens:**
  - The moon spirals inward (the existing settling force is reversed), and Dibble runs to the predicted landing point along the great circle.
  - He catches it with a squash, digs, and a sparkly sprout pops up that cycles through all four plant species when tapped.
  - This completes the loop: **plant → pluck → moon → call → bury → treasure**.
- **💾** counts treasures buried ("collector" level: the burrow mound grows a flag at 5).
- **Tech:**
  - The landing point is predicted by forward-integrating the moon's orbit at 240 Hz for ≤ 3 s with the same integrator, so the prediction is exact and deterministic.
  - Pathing reuses Dibble's great-circle walk.
- **Effort:** M. **60 fps risk:** low. The prediction is ~720 tiny steps, once per call.
- **Reduced motion:** the moon fades out of orbit and appears in Dibble's paws, then the treasure fades in.
- **Determinism:** `{t, moonId}` events. The prediction and catch are pure sim.

### 2.4 Peek-a-mole

**Pitch:** Dibble dives into his burrow and pops up from one of three molehills. Tap where you think he'll be, and he pops up near your tap anyway, giggling.

- **Do:**
  - *Touch or mouse:* tap a molehill.
  - *Keyboard:* buttons 1–3 or Tab through the molehills.
- **Happens:**
  - Mounds wiggle in turn (anticipation). On a tap, he bursts out of the *tapped* mound 70 % of the time; otherwise he pops out behind you with a "boo" and a happy spin.
  - There is no score and no miss state, just surprise.
- **Why repeat:** peek-a-boo is evergreen for small kids, and the "boo" variant makes it unpredictable but never a loss.
- **Tech:** the molehills are clay bumps that rise via spring displacement on the planet surface. The choice uses a seeded stream. The burrow and emerge animation already exists (the protest state).
- **Effort:** S–M. **60 fps risk:** negligible.
- **Reduced motion:** no wiggle anticipation; mounds simply highlight, and he appears with a fade.
- **Determinism:** taps are logged, and the outcome uses `makeRandom(salt)`.

---

## 3. Tikk (googly ticket machine)

### ⭐ 3.1 Draw-a-ticket

**Pitch:** doodle on a little scratch pad and Tikk prints **your drawing** on a ticket, in its 5-tone dither style, with a comment line ("NICE CAT." / "IS THAT ME?").

- **Do:**
  - *Touch or mouse:* tap the pad icon, draw with a finger or mouse in the pop-up square, then tap the big print button (a printer icon).
  - *Keyboard:* a "Stamp" mode places one of 6 stamp shapes with the arrow keys and Space, then Enter prints.
- **Happens:**
  - Tikk's eyes watch your strokes (the eyes already exist, and here they have a purpose).
  - The ticket feeds out line by line, revealing the drawing in dithered tones, and Tikk's googly pupils rattle with each feed jerk (existing).
  - The comment is picked from a seeded list, weighted by stroke count (few strokes → "MINIMALIST.").
- **Why repeat:** your own art, turned into a "printed" object. Kids will draw over and over.
- **Tech:**
  - Strokes are drawn on an offscreen `Canvas2D` (128×256), which becomes the ticket's `CanvasTexture`. The existing ticket shader and post dither do the rest.
  - The reveal is the existing stepped feed (8 jerks) with a per-row mask.
- **Effort:** M. **60 fps risk:** low (one texture upload per print).
- **Reduced motion:** the ticket appears fully printed with a fade, and the pupils don't rattle.
- **Holiday:** the pad gets a snowflake stamp in season.
- **Determinism:** strokes are logged as a `draw` event `{t, strokes[]}` (quantised points), and the comment uses a seeded stream.

### 3.2 Feed it back

**Pitch:** drag a torn ticket back into Tikk's slot. He gulps it, hiccups, and prints a **remixed** ticket made from its words.

- **Do:**
  - *Touch or mouse:* drag a fallen ticket onto the slot.
  - *Keyboard:* a "Feed back" button takes the newest ticket.
- **Happens:**
  - A chewing shake plays (the pupils go wild), then a hiccup print. The remix swaps a word from a seeded word bank ("HELLO." → "JELLO."), or for drawings, mirrors or stretches the doodle.
  - Feeding three in a row makes him do a "full" belly-rattle and print a tiny confetti ticket.
- **Tech:** the ticket becomes a draggable rigid body (it already turns into one after tear-off), with a hit test against the slot box. The remix is a seeded string transform.
- **Effort:** S. **60 fps risk:** negligible.
- **Reduced motion:** no shake; a "gulp" frame, then the print fades in.
- **Determinism:** `{t, ticketId}` events, with a seeded remix.

### 3.3 Tilt-to-rattle (phones)

**Pitch:** on a phone, tilt to slosh Tikk's googly pupils around, and give a big shake to make him sneeze out a ticket.

- **Do:**
  - *Touch:* tap a "tilt" toggle once (iOS needs `requestPermission` from a gesture), then tilt and shake the phone.
  - *Mouse or keyboard:* drag Tikk's body to wobble him, or press Space to wobble. The same physics applies, driven by the pointer instead of gravity.
- **Happens:** gravity in the pupil sim follows the phone's real down vector, so the pupils fall to the low side. A shake (acceleration over 15 m/s²) triggers a sneeze print.
- **Tech:**
  - `deviceorientation` → gravity vector in eye space (the pupil sim already has a gravity term).
  - `devicemotion` → shake detection, low-passed at 100 ms.
  - The opt-in toggle is required. Reference: [MDN `DeviceOrientationEvent.requestPermission()`](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static).
- **Effort:** S. **60 fps risk:** none.
- **Reduced motion:** tilt still moves the pupils, but shake-sneeze is disabled; the button still prints.
- **Determinism:** sensor samples are **not** replayable, so they are logged as `{t, gx, gy}` at 30 Hz while active, and a sneeze is logged as an event. Under `?freeze` sensors are ignored.

### 3.4 Ticket clothesline 💾

**Pitch:** your last 6 tickets hang on a little string above Tikk. Tap one to have him read it aloud (sound on) and wiggle.

- **Do:**
  - *Touch or mouse:* tap a hanging ticket.
  - *Keyboard:* Tab through the tickets, then Enter.
- **Happens:** tickets clip on with a spring swing, and the line sags under their weight (catenary-ish). Tikk "reads" with eye scans left to right. When sound is on, a synthesised beep-speak plays (pitched blips per letter, not real speech).
- **Tech:** each ticket hangs from a pin as a pendulum spring (ζ 0.3). The line is a 6-point spring chain.
- **Effort:** S–M. **60 fps risk:** negligible.
- **Reduced motion:** no swing; tickets just appear on the line.
- **Determinism:** the line is derived from the print history in the log. 💾 stores the last 6 ticket texts (with drawings as small data URLs, capped at 30 kB total) and shows them only on a non-frozen load.

---

## 4. SDF liquid (making the demo a toy)

### ⭐ 4.1 Drop-and-merge blobs

**Pitch:** tap anywhere to drop a new liquid blob. It falls, wobbles and **melts into** the others. Drag a blob to pull a piece off; let go and it slurps back.

- **Do:**
  - *Touch or mouse:* tap empty space to drop a blob (max 6). Drag on a blob to stretch a piece off.
  - *Keyboard:* `B` drops a blob at the centre, arrow keys nudge the selected blob, and Tab cycles the selection.
- **Happens:** blobs are soft spheres in a tiny physics sim (gravity toward the centre, spring cohesion). Their SDFs are smooth-unioned, so contact looks like real merging. A dragged piece necks out (raise `k` locally), then snaps back.
- **Why repeat:** squishy cause and effect with no goal. It is the most "toy" a raymarcher can be.
- **Tech:**
  - Each blob is a sphere SDF at a sim-driven position, combined with IQ's polynomial smooth-min ([Inigo Quilez, smooth minimum](https://iquilezles.org/articles/smin)).
  - Positions and radii are uniforms (≤ 6).
  - Each blob has its own bounding sphere for early-out, and the march uses the union of bounds.
- **Effort:** M. **60 fps risk:** **medium–high**, because cost grows with the number of blobs per march step. Mitigations:
  - cap at 6;
  - skip far blobs per pixel (bounding test before `smin`);
  - let the existing tier system drop a tier;
  - on phones, start at tier 2 (64 steps, 0.6 scale).
- **Reduced motion:** blobs fade in at their resting spot with no fall or wobble, and drag-to-split still works (it is direct manipulation).
- **Determinism:** `{t, pos}` drops and `{t, blob, path}` drags are logged; the sim is fixed-step.

### 4.2 Colour mixing

**Pitch:** each new blob has a paint colour, and where blobs merge the colours **blend** like paint (blue + yellow → green).

- **Do:** the same as 4.1, plus a 5-swatch tray (tap a swatch, or keys 1–5) to choose the next blob's colour.
- **Happens:** the merge seam shows a soft gradient, and stirring (dragging in circles) mixes it fully over 2 s.
- **Tech:** IQ's smooth-min also yields a **blend factor** `h`, used to mix each blob's colour along with the distance (as in the same smin article). Mix in a perceptual space (OKLab) so blue + yellow doesn't turn grey. Stirring raises a per-pair "mixed" value toward 1.
- **Effort:** S on top of 4.1. **60 fps risk:** low (colour rides along in the same smin).
- **Reduced motion:** identical, since it isn't motion.
- **Determinism:** colour is part of the logged drop event.

### 4.3 Shape stamps

**Pitch:** press a shape button (star, heart, cube, ring) and the liquid **pours itself into that shape**, then relaxes back into a blob.

- **Do:**
  - *Touch or mouse:* 4 shape icons.
  - *Keyboard:* keys 1–4.
- **Happens:** a 1.2 s morph (interpolating the SDFs `mix(f_blob, f_shape, s)`), a little "set" jiggle, a hold of 3 s, then it melts back.
- **Tech:** add SDFs for a 2D star or heart extruded or revolved (IQ's 2D distance functions article), and the torus and rounded box that already exist. Interpolating SDFs isn't a true distance field, so the march step scale goes down to 0.8 during the morph.
- **Effort:** S. **60 fps risk:** low–medium (one extra primitive).
- **Reduced motion:** cut to the shape and back with a short cross-dissolve.
- **Determinism:** `{t, shape}` events.

### 4.4 Jelly drum

**Pitch:** tap the liquid and it **wobbles like jelly**, with ripples running over the surface. Big blobs boom low, small blobs plink high (sound on).

- **Do:**
  - *Touch or mouse:* tap a blob.
  - *Keyboard:* Space taps the selected blob.
- **Happens:** a radial ripple displacement spreads from the tap point and decays over 1 s. Fast tapping stacks the ripples (up to 4). Combined with 4.1, kids make "music" with several blobs.
- **Tech:**
  - Domain displacement `f(p) + A·sin(k·|p − hit| − ωt)·e^(−λt)`, with small A (≤ 0.04), which keeps the SDF nearly Lipschitz. Lower the step scale while ripples are active.
  - The hit point comes from the existing raymarch at the tap pixel, done on the CPU with the same SDF, which is cheap for ≤ 6 spheres.
- **Effort:** S. **60 fps risk:** low.
- **Reduced motion:** no ripple; a single short squash (scale 0.95 → 1) and the note.
- **Determinism:** `{t, hit}` events; the ripples are analytic in t.

---

## 5. One small feature that links the games: the sticker shelf 💾

**Pitch:** each game gives one **paper sticker** the first time you do its "signature" thing. The four stickers sit on a little shelf on the **gallery** page.

The stickers:
- **Gus:** a dew drop, for feeding him once.
- **Dibble:** a tiny moon, for plucking a moon.
- **Tikk:** a mini ticket with your last comment, for printing a drawing.
- **Liquid:** a coloured droplet, for merging two blobs.

**Why:** it gives kids a reason to visit every toy, with no scores, accounts or network. Tapping a sticker on the shelf opens that game.

**Tech:**
- One shared helper, `src/lab/stickers.js` (~0.6 kB), with `award(slug)` and `list()`.
- It stores `lab:stickers = ["mind-the-snail", …]` in `localStorage`, wrapped in `try/catch`. If storage fails, award is a no-op and the shelf shows empty outline slots. Nothing breaks.
- The shelf is 4 inline SVG stickers in the gallery footer.
- Under `?freeze` award is skipped, so tests stay clean.

**Holiday:** in season the stickers wear a tiny hat outline (a CSS class); after Jan 2 they are plain. Earned stickers persist either way.

**Effort:** S. **60 fps risk:** none (DOM only).

---

## Ranked summary

| Game | Rank | Idea | Effort | Phone fps risk |
|---|---|---|---|---|
| **Gus** | ⭐1 | Shell stickers 💾 (§1.3) | S | negligible |
| | 2 | Lettuce trail (§1.1): L for the free 2D path, S–M for the strip variant | L / S–M | low |
| | 3 | Puddle drums after rain (§1.2) | S–M | low |
| | 4 | Visiting paper ladybird | S–M | negligible |
| **Dibble** | ⭐1 | Garden that changes with the sky (species by latitude, night hum) | M | low |
| | 2 | Blow a gust (wave around the sphere) | S | negligible |
| | 3 | Moon catch and bury → treasure sprout 💾 | M | low |
| | 4 | Peek-a-mole | S–M | negligible |
| **Tikk** | ⭐1 | Draw-a-ticket (your doodle, dithered) | M | low |
| | 2 | Feed it back (remix ticket) | S | negligible |
| | 3 | Tilt-to-rattle (phones, opt-in) | S | none |
| | 4 | Ticket clothesline 💾 | S–M | negligible |
| **Liquid** | ⭐1 | Drop-and-merge blobs (tap to add, drag to split) | M | **medium–high** (capped at 6, tiers) |
| | 2 | Colour mixing (paint-like blend) | S on top of 1 | low |
| | 3 | Shape stamps | S | low–medium |
| | 4 | Jelly drum | S | low |
| **Link** | | Sticker shelf on the gallery 💾 | S | none |

**Cheapest high-joy bundle, if only one sprint:** Dibble's gust (S), Tikk's feed-it-back (S), the liquid's jelly drum (S), Gus's shell stickers (S) and the sticker shelf (S). That is five small items and ~10 kB gz total.

**Notes for the Lead:**
- The snail's budget headroom (17.3 kB) fits about two ideas.
- The liquid ⭐ needs a phone perf check on a real mid-range device before the Designer specs the visuals.
