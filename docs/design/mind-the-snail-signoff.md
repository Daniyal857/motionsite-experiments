# Look sign-off: `mind-the-snail` (Gus)

## Toys re-check: commit 809b959, 2026-12-24

**Verdict: SIGNED OFF, with one small fix (T3b) that doesn't need another review.** Shots: `toys2-feed.webp`, `toys2-berry.webp`, `toys2-lettuce-and-head-seam.webp`, `toys2-rain.webp`.

| Item | Result |
|---|---|
| T1 strawberry | **PASS**: a tapered red berry with seeds and a calyx; it reads as a strawberry at a glance (`toys2-berry`). |
| T2 lettuce | **PASS**: pale, scalloped, with its own edge and shadow; it reads clearly against the leaf, both in the air and landed. |
| T3 rectangle on the head | **Still visible → T3b.** It isn't a crumb: when Gus pitches his head down to eat (≥ ~20°), a light flat quad appears on the side of the head, where the head meets the neck (`toys2-berry`, `toys2-lettuce-and-head-seam` right). It looks like an exposed flat cylinder cap or a gap between two cylinders. |
| T4 cloud | **PASS**: fully below the chrome bar, with the rain-cloud underside band. Rain is greyed out during a shower. |
| Behaviour | Unchanged and good (race, bites, crumbs, hide → peek → drink). |

**T3b. Hide the head/neck seam.**
- Make the neck a capsule (hemispherical ends), not an open-ended cylinder, and overlap it **0.05** into the head.
- Or put a sphere (r = neck r + 0.005) at the joint.
- Pass when no flat light shape shows on the head at any pitch from −30° to +20°.

**Holiday extras (new, not in my specs: bunting "HAPPY HOLIDAYS", party hat, the "wearing the hat ironically" line).** These are fine as a seasonal layer and fit the paper look. Two nits:
- The first "H" flag is clipped at the left edge: start the bunting ≥ **16 px** in.
- The rain cloud covers part of the bunting mid-shower; acceptable (the cloud is in front), but end the bunting's sag above the cloud's settle height if easy.

Please put the holiday layer behind a date check or flag, so it can come down in January without a code change.

---

## Toys look pass: commit 45da299 (Feed Gus + Rain shower), 2026-12-24

**Verdict: the toys work and are signed off in behaviour.** The race, bites, crumbs, rain → hide → peek → drink and bead cap all play correctly, with no errors. **Four look fixes** before merge (T1–T4); T5 and T6 are optional. The base sign-off (round 2) still stands. Shots: `toys-toolbar.webp`, `toys-feed-strawberry-lettuce.webp` (strawberry at +20/60/120/200/300 frames, lettuce at +120), `toys-rain-30-600f.webp` (+30/90/180/300/420/600), `toys-phone.webp`.

**T1. The strawberry reads as a watermelon slice or a red pennant** (a flat red triangle with a green top).
- Make it a rounded berry: a sphere r **0.10**, scaled (1, 1.15, 0.85), tapered at the bottom (lower half scaled ×0.75 in x/z), body `#E0473E`.
- Seeds: **8** discs r 0.008, `#F6D36B`, on the camera side.
- Calyx: a 5-point star of flattened leaves, `#5E9A4A`, r 0.05, on top.
- It keeps the cut edge and drop shadow like every paper part.

**T2. Lettuce disappears into the leaf** (green on green; `toys-feed-…` last frame).
- Pale and ruffled: base **`#D3EC9A`**, vein **`#8DB678`** (1-tone midrib), scalloped edge (8–10 bumps).
- Size **0.24 × 0.15**, lifted **0.02** above the leaf with its own drop shadow (4, 6) px at 24 %.

**T3. A light rectangular patch appears on Gus's head while he eats** (frames +60 to +200: a beige square on the side of the head that reads like a sticker).
- If it's meant to be a mouth: an oval **0.05 × 0.03**, `#8C5544`, at the head's front-low, opening and closing with each bite (scaleY 0.4 ↔ 1.0, 120 ms).
- Otherwise remove it.

**T4. The rain cloud is clipped by the top chrome bar** (`toys-rain-…`).
- Lower the cloud from y 1.95 → **1.70**, or compute it so its top is ≥ **24 px** below the bar at every viewport.
- Give it a rain-cloud underside: a bottom band in **`#DCE3EA`** (one tone), about 30 % of its height, so it reads as rain, not a sheep or a thought bubble.

**T5 (optional). Toolbar styling.** The buttons already have the paper look on the phone. To finish them:
- An **18 px paper icon** before each label (a strawberry, a lettuce leaf, a cloud with 2 drops, a speaker or muted speaker), drawn with the same cut edge.
- Chip: background `#FFF8EC`, 1 px border `#D8CDB6`, shadow `0 2px 0 rgba(43,42,36,.18)`, radius 8 px, padding 8×12, 14/20 px 600 `#1E1B18`.
- Pressed: translateY(1px), shadow 0 1px. Focus: the lab focus ring.
- **Disable "Rain"** (aria-disabled, 50 % opacity) while a shower is running, instead of silently ignoring presses.

**T6 (optional). Copy update.** The caption still says "Poke him, or offer him a drink." Suggest: "Gus is curious about your cursor and frightened of everything else. **Poke him, feed him, or make it rain.**" The 6 s hint becomes "(click the leaf for a dew drop, or pick a snack below)".

Numbers check (as built, from the frames): the race to the food is clearly faster than creep (0.3 u/s reads as eager); 5 bites are visible as the strawberry shrinks over ~2.5 s; rain fills the leaf with ≤ 14 beads, and Gus stays hidden through the shower, peeks, and drinks. No number changes needed.

---

## Round 2: commit cdd3a7d, 2026-12-24

**Verdict: SIGNED OFF.** All three blockers are fixed, and Gus now reads as a character: the eyes have visible pupils and look out of the page at the viewer. The rest of the fix list landed too. The three nits below are optional polish and don't need another review.

Same setup as round 1 (local build of `origin/claude/googly-machine` @ cdd3a7d, SwiftShader WebGL 2, 1440×900 DPR 1, iPhone 13 profile). `__lab.errors` was empty on all pages; 39 draw calls, 9.3k triangles. New shots carry the `r2-` prefix in [mind-the-snail-signoff/](mind-the-snail-signoff/).

| Fix | Result | Evidence |
|---|---|---|
| B1 pupils | **PASS** | Pupils ≈ 20 px across at DPR 1, in the default pose (`r2-t5`) and with the cursor top-left (`r2-cursor-top-left`). Vergence is visible, and each pupil has a specular dot. |
| B2 phone crop | **PASS** | `r2-phone-390`: Gus is fully in frame with margins on both sides; the caption sits below the leaf. |
| B3 detached head | **PASS** | `r2-poke-…` +70/+100/+130: the head emerges attached to the foot and the one-eye peek reads clearly. No sky gap between head and body in any frame. |
| F1 edge dashes | **PASS** | `r2-edge-zoom-400` (400 % nearest-neighbour): the cut edges are a clean light band with only a soft shadow outside. No dark specks, at DPR 3 either. |
| F2 head shape | **Improved, nit N1** | The dome is rounder, but the top still reads slightly flat at this camera angle. |
| F3 feelers | **PASS** | Two small nubs at the front of the head; they read as a snout. |
| F4 blush | **PASS** | Removed; no pimple. |
| F5 foot taper | **PASS** | The tail ends in a rounded, tapered tip past the shell. |
| F6 drink | **PASS** | `r2-drink-every-60f`: the bead lands in front of Gus, he looks down at it, the bead shrinks at his head, and it's gone by +120 frames. |
| F7 no-GL caption | **PASS** | The caption is back below the leaf, and the re-rendered poster has pupils (`r2-nogl`). |
| F8 leaf tip | **PASS** | The pointed leaf tip at the left makes the band read as a leaf. |

### Optional nits (no re-review needed)

- **N1 head top:** give the head capsule's upper cap **+0.03** extra radius (or a sphere r **0.33** at the tip), so its silhouette is a clear dome from this camera.
- **N2 stalk seams:** at 400 % there's a lighter ring at each segment joint. Overlap the segments by **0.012** (or hide the joint inside a sphere r = segment r) so each stalk reads as one soft tube.
- **N3 no-GL banner placement:** the banner is now top-right, where it sits close to the shell (≈ 10 px). The lab standard is **bottom-left, 24 px inset**, which keeps the plate clear.

---

## Round 1: commit 2f5fd19

**Verdict: NOT signed off yet. 3 blockers (B1 pupils, B2 phone crop, B3 head detaches during the peek) and 6 smaller fixes.** The world is lovely and it now looks nothing like the reference: paper, light, warm, a snail. Nearly everything structural works. The blockers are about whether Gus reads as a character.

Reviewed against [googly-v2-concept.md](googly-v2-concept.md) §11. Build: local `npm run build && npx vite preview` of `origin/claude/googly-machine` @ 2f5fd19, Chromium with SwiftShader (WebGL 2 backend), 1440×900 at DPR 1; phone = Playwright "iPhone 13" (390×844, DPR 3). `__lab.errors` was empty on all 19 pages, with no console errors. Scene cost: 45 draw calls, 9.1k triangles, 2 textures. Screenshots are in [mind-the-snail-signoff/](mind-the-snail-signoff/).

| Shot | File |
|---|---|
| `?webgl&freeze&t=5` | `t5.webp` |
| 300 px card size | `thumb-300.webp` |
| t = 1.2 / 2.6 / 25 (drowsy) / 40 (asleep) | `states-1.2-2.6-25-40.webp` |
| `__lab.drop(-0.6, 0.3)` at +20 / +70 / +240 frames, plus cursor near the eyes | `drop-20-70-240-near.webp` |
| `__lab.poke()` at +10 / +30 / +100 / +130 / +160 frames | `poke-10-30-100-130-160.webp` |
| cursor top-left / cursor near the eyes (+60 frames) | `cursor-top-left.webp`, `cursor-near.webp` |
| 390×844 | `phone-390.webp` |
| `?motion=reduce` | `reduced-motion.webp` |
| `?nogl` | `nogl.webp` |

## Checklist (concept §11)

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | At 300 px it reads as "a snail on a leaf, made of paper"; never a machine | **PASS** | `thumb-300.webp`: shell, spiral and stalks are iconic even at card size. |
| 2 | Cut edges and drop shadows separate the pink skin from the green leaf everywhere | **PASS, with artefact (F1)** | Every skin/leaf boundary has the white cut edge. But dark dash specks run along the cut edges (strong at DPR 3 in `phone-390.webp`, visible on the leaf's lower edge at DPR 1). |
| 3 | Edge boil visible but calm, and it stops under reduced motion | **PASS** | Measured: a 400×220 px leaf-edge region away from Gus changes 2,794 px (Δ > 20) over 10 frames normally, and **0 px** with `?motion=reduce`. |
| 4 | Stalks bend in a curve with the tip lagging | **PASS** | `drop-…` +70 frames: the left stalk curves down toward the beads while the right stalk stays up. That's split attention working, and it reads. |
| 5 | Poke reads as fear (fast in, rock, staged peek); the drop bounces and splits before Gus drinks | **PARTIAL** | Fast-in and hide read well (+10, +30). The peek breaks (B3). The drop falls and splits into beads (+20, +70), but by +240 the beads are gone with Gus in the same place, so I can't confirm he drank them rather than them evaporating (F6). |
| 6 | 60 fps on a 2020 iGPU, post pass ≤ 4 ms | **NOT VERIFIED** | Software GL only. The cost looks low; QA to measure on real hardware. |

## Your deviations

| Deviation | Verdict |
|---|---|
| Stalk segments ~30 % longer (0.34/0.29) and bending 55 % toward the target, with the eyeball doing the rest | **Accepted.** Proportions read well; the stalks are the star. |
| Right stalk rest leans back −22° | **Accepted.** Both eyes read side-on and the silhouette is clearer. |
| Aperture rim hidden | **Accepted.** |
| LOOK target y 0.45: leaf at ~55–70 % height, caption below | **Accepted** on desktop. Phone needs B2. |
| Cut edges from layer IDs only (no depth/normal crease lines) | **Accepted for v1.** It makes the head read as a flat-topped can, handled in F2 by geometry instead of crease lines. |
| Shadows 9-tap at full res | **Suspect for F1** (see below). Otherwise fine. |

## Blockers

**B1. Pupils are invisible from the front in the default pose, so the eyes read as cotton buds.**
- In `t5.webp` (looking at the caption) and `cursor-top-left.webp`, no pupil is visible at all. Pupils only show when the target is beside the eyes (`cursor-near.webp`, `drop-…` +20).
- Cause: the look target is the cursor projected onto z = 1.2, while the eyes sit at z ≈ ±0.1 and the camera at z = 8.5. So the eyes look mostly sideways (−x) and the pupil discs are edge-on to the camera.
- Fixes:
  1. Look plane z 1.2 → **4.5** (halfway to the camera), so Gus looks *out of the page* at the viewer.
  2. Add a constant **camera bias**: blend each eye's final forward vector **30 %** toward the camera direction (keeping vergence: each eye aims from its own position).
  3. Pupil radius 0.45 → **0.52 × eye r**.
  4. Pupil colour stays `#1E1B18`, plus the white specular dot (r 0.22 × pupil r, upper-left).
- Pass when the pupils of both eyes are clearly visible (≥ 6 px across at DPR 1) in all of `t5`, `cursor-top-left` and the asleep → wake frames.

**B2. Phone (390×844): Gus is cut off at the right edge** (`phone-390.webp`): the shell and foot tail are clipped.
- Below 640 px width, put Gus's start at **50 %** of the width, not 62 %.
- Choose the camera distance so Gus's bounding box spans **72 %** of the frame width, with ≥ 16 CSS px margin on both sides.
- Creep range on phones: x ∈ **[−0.6, 0.6]** (desktop stays ±1.5).

**B3. During the peek, the head floats free of the body** (`poke-…` +100 and +130: a pink "sausage" hovering in front of the shell with a gap).
- The head must stay attached. Drive the emerge as one chain: foot extension leads and the head follows the aperture axis.
- Peek sequence: foot extension 0 → **0.45** over 300 ms (`power1.out`); the head base stays at the foot's front tip throughout (no independent head offset); the head pitch starts at −20° and rises to rest. The 40 % peek in the concept refers to the whole body extension, not the head alone.
- Pass when no frame between +0 and +160 shows sky paper between the head and the foot or aperture.

## Smaller fixes (priority order)

**F1. Dark dash specks along cut edges** (worst at DPR 3, also along the leaf's lower edge at DPR 1).
- Spec intent: the cut edge is a solid **2 CSS px** `#FFF8EC` band, and the only darkening outside it is the soft shadow (≤ 28 %, blurred).
- Likely causes: (a) the 9-tap shadow at full res undersamples the 6 px blur, leaving hard shadow islands at the silhouette, or (b) ID-edge aliasing (the ID buffer isn't antialiased, so the edge alternates layers pixel by pixel).
- Try the shadow at **half res with 13 taps** (or two-pass separable 9+9).
- For the ID edge, require **2 of the 4** neighbours to differ before drawing, and draw the cut edge on the nearer layer only.
- Pass when, zoomed to 400 %, no pixel darker than the shadow tone (`#2B2A24` at 28 % over the background) touches the outer side of a cut edge.

**F2. The head reads as a flat-topped can.**
- Make the head a true capsule with hemispherical ends (r **0.30**), or add a sphere **r 0.31** at its upper tip.
- Increase the tilt 35° → **42°**, so the dome reads as a rounded head.
- The cel band boundary should then curve, not form a flat ellipse.

**F3. The lower feelers read as a zigzag scribble** (left of the head, like a little lightning bolt).
- Two separate capsules, **0.13 long, r 0.035**, at z **±0.09** from the head's centre line.
- Angle **35° down** and **20° forward** from the head axis, with straight segments only (no bend).
- Each gets its own cut edge, so they read as two small feelers.

**F4. The blush dot sits at the stalk root and reads as a pimple.** Move it to the cheek, **0.16 below** the stalk roots and **0.22 toward the camera** (z +), r 0.05 → **0.045**, at `#E58F86` 85 %. Or drop it entirely; the character doesn't need it.

**F5. The foot reads as a flat plank.**
- Taper the tail: the last **0.6** units of the foot narrow from r 0.34 → **0.14**, and the tail tip lifts **0.04** in y.
- Skirt 0.80 → **0.70** deep, and taper it the same way.
- Then the silhouette ends in a soft point, not a squared block. The foot ripple (not built yet) will also read better on a tapered foot.

**F6. Make the drink readable.** After `drop()`, Gus should visibly creep to the nearest bead and shrink it.
- If the beads currently evaporate before he arrives, give each bead a lifetime of at least **12 s** (the 400 ms evaporation should apply only when there are more than 6 beads).
- On phones (B2), clamp the drop's landing x to within **±0.6** of Gus's x, so he can reach it in ≤ 6 s at 0.2 u/s.
- Pass when a sequence at +0…+360 frames shows head contact with a bead and the bead shrinking over 600 ms.

**F7. No-WebGL page: the caption overlaps the poster's leaf and foot** (`nogl.webp`; caption at y ≈ 575 px instead of ≈ 735 px).
- Keep the caption block in the same place as on the WebGL page: top ≥ leaf bottom + **48 px**, i.e. `top: 80vh` at 1440×900.
- Or reserve the poster's box with `aspect-ratio: 16 / 10` so the layout doesn't collapse.
- Re-render the poster after B1, so its eyes have pupils.

**F8 (optional). The main leaf reads as a long green band.** Show its tip: taper the leaf's left end to a point at **6–10 %** of the viewport width (desktop), with the midrib running into the tip. Then the band reads as a leaf at first glance.

## What's working (keep)

- Palette, paper grain, drop-shadow depth and caption plate layout: exactly the intended picture-book feel.
- Cut-edge boil: calm, and fully off under reduced motion.
- Poke fast-in and full retreat; drowsy droop at t = 25; asleep in the shell with a paper sleep bubble at t = 40.
- Split attention is visible: one eye on the drop, one up (+70 frames).
- The reduced-motion page and note are correct.

## Not built yet (no look check needed now)

Scroll-out pop-up book and the foot ripple. Each gets a short look check when built.
