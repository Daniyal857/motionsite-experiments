# Look sign-off: `pocket-planet` (Dibble)

## Round 3: commit 51d2c11, 2026-12-24

**Verdict: SIGNED OFF.** Dibble now reads as a mole at every framing, the phone layout is fine, and the no-GL banner is in place. Two optional nits below, no re-review. Shots: `r3-t6.webp`, `r3-thumb-300.webp`, `r3-zoom-delight-tumble-burrow-nogl-night.webp`, `r3-phone-dpr3-dpr1.webp`. 61 draw calls (the holiday props add 8); `__lab.errors` empty.

| Item | Result |
|---|---|
| R2-1 face in the default view | **PASS**: in `r3-t6` he faces three-quarters toward screen-left. Snout, eye arcs, belly patch and both spade paws are visible, and the face is lit by the fill. At 300 px the pink snout and paws read (`r3-thumb-300`). |
| R2-2 phone | **PASS**: the planet is round, the dial is visible lower right above the tag, and nothing is clipped (`r3-phone-dpr3-dpr1`, full iPhone 13 profile at DPR 3 and at DPR 1; inner viewport 390×664, canvas 390×664 in both). |
| R2-3 no-GL banner | **PASS**: bottom-left, 24 px. |

**Correction from me (R2-2 / B4):** the "vertical ellipse" in rounds 1 and 2 was **my montage's fault**, not the build's. The iPhone 13 profile's inner viewport is 390×664 (browser chrome included), and I resized the 1170×1992 screenshots into a 390×844 cell, which stretched them ×1.27 vertically. Sorry for the wild-goose chase. The layout changes made for it (planet 74vw at 36 %, dial visible, relayout on `visualViewport` resize) are improvements anyway.

### Optional nits

- **N1 tree vs Dibble:** in the tumble band (`?zoom`) the new holiday tree hides Dibble completely. Keep the tree ≥ **0.35** (great-circle distance) from his home and out of the camera-side arc between the camera and the burrow, e.g. on the far side of the burrow.
- **N2 holiday layer** (Santa hat, tree, the "P.S. … happy holidays" line): on-style and charming, especially the hat sticking out of the burrow in protest. As with the snail, gate it behind a date check or flag so it comes down in January.

---

## Round 2: commit ea61dd1, 2026-12-24

**Verdict: NOT signed off yet, but close.** 7 of 10 round-1 items pass. Three remain:
- R2-1: the default view still doesn't show his face.
- R2-2: the phone still shows the planet as an ellipse.
- R2-3: the no-GL banner is still centred.

All three are small and numeric; once they land I'll check only those three shots.

Same setup as round 1 (local build of `origin/claude/pocket-planet` @ ea61dd1). `__lab.errors` was empty everywhere. **53 draw calls** (was 127), 23.5k triangles. New shots carry the `r2-` prefix in [pocket-planet-signoff/](pocket-planet-signoff/).

| Item | Result | Notes |
|---|---|---|
| B1 face visible | **PARTIAL → R2-1** | `?zoom` now shows him from the front: snout, belly patch, paws and the tumble/burrow/re-emerge poses all read (`r2-zoom-…`). But the **default view** (`r2-t6`) still shows his back and right side on the top limb, facing screen-right and away; at 300 px he's still a dark blob. |
| B2 soil caps | **PASS** | Patches conform to the sphere; nothing flat crosses the silhouette. |
| B3 intro mound | **PASS** | Small, under Dibble's width (`r2-intro`). |
| B4 phone | **FAIL → R2-2** | Still a vertical ellipse, clipped at the left, and the dial is not visible (`r2-phone-reduce-nogl`, left). |
| F1 atmosphere | **PASS** | Thin, soft, and no seam at the planet edge. The pink terminator is a sliver. |
| F2 clay | **PARTIAL (accept for v1)** | The vinyl rim is gone and the silhouette is slightly lumpy. The planet still reads smooth at a distance; acceptable until smudge normals land. One new note: the **face is in shadow** under the noon sun in `?zoom` (the belly patch reads olive-grey), handled in R2-1. |
| F3 scarf | **PASS (minor)** | No longer a headband. |
| F4 dial | **PASS** | Pebble knob with ridges; it reads as a knob. |
| F5 no-GL banner | **FAIL → R2-3** | Still centred over the planet (`r2-phone-reduce-nogl`, bottom right). The lab default isn't applying on this page. |
| F6 night halos | **PASS** | Firefly dots are visible at night and deep night (`r2-sky-…`). |
| Instancing | **PASS** | 127 → 53 calls. |
| 12 fps stepping | **NOT VERIFIED** | A frame-by-frame diff can't separate Dibble's pose from the spinning planet. QA could expose `__lab.poseTick()`, or a flag that freezes the planet, to test it. |

### Remaining numbers

**R2-1. Default view: show his face.**
1. In `t6` he faces screen-right and away, so the cheat-out rotation sign is probably flipped. The heading should be the camera-facing tangent rotated **35° toward screen-left** (so his snout points left of the camera), applied in idle, tending and sitting.
2. Move his home further toward the camera: **normalize(0.20, 0.70, 0.68)**, about 45° from the top.
3. Scale Dibble **×1.2** (0.30 → 0.36 tall): it's still small next to the planet at the default framing.
4. Add a camera-relative **face fill light**: `#FFE2B8`, intensity **0.35**, from the camera position, affecting Dibble only, so his face is never in full shadow at any dial setting. The belly patch should read pinkish `#B08B93`, not olive.
5. Pass when, in `t6` at 1440×900, the snout, both eye arcs and the belly patch are visible and the snout is ≥ 3 px at 300 px card size.

**R2-2. Phone ellipse.**
- Reproduce with Playwright `devices['iPhone 13']` (isMobile, DPR 3, 390×844): the planet renders about 1.35× taller than wide.
- Check that `renderer.setSize(w, h)` and `camera.aspect = w / h` use the **same** w and h, from `visualViewport` or `innerWidth/innerHeight` after the viewport meta applies, and run them at boot *and* on `resize` and `visualViewport.resize`.
- Check there's no CSS `height: 100vh` on the canvas while the buffer uses `innerHeight` (on mobile, 100vh ≠ innerHeight). Use `100dvh` or set the canvas size from JS only.
- Then apply the <640 px layout: planet centre (50 %, 40 %) at 86vw; dial at (50 %, 74 %), ~104 px.

**R2-3. No-GL banner:** bottom-left, 24 px inset, max-width 520 px, the same as the snail page. This page probably overrides the lab class or mounts the banner inside the centred stage. Mount it on `body`, outside the stage.

---

## Round 1: commit 98f7fd8

**Verdict: NOT signed off yet. 4 blockers.**
- B1: we never see Dibble's face.
- B2: soil patches stick out as planks.
- B3: the intro mound is giant.
- B4: the phone shows the planet as an ellipse, and the dial is missing.

Plus 6 look fixes. The bones are good: the sky dial relights everything, the tumble and burrow read, plucked sprouts orbit, and the felt label with its range input is a nice touch. The blockers are staging and geometry bugs, not concept problems.

Reviewed against [pocket-planet-concept.md](pocket-planet-concept.md) §11, plus the v1 scope decisions. Build: PR #4 head `98f7fd8`, local `npm run build && npx vite preview`, Chromium with SwiftShader (WebGL 2), 1440×900 at DPR 1, phone = iPhone 13 profile. `__lab.errors` was empty on every page. Scene: **127 draw calls**, 24.9k triangles. Screenshots are in [pocket-planet-signoff/](pocket-planet-signoff/).

| Shot | File |
|---|---|
| `?webgl&freeze&t=6` / 300 px card | `t6.webp`, `thumb-300.webp` |
| intro t = 1.0 / 1.8 / 2.6 / 3.4 | `intro-1.0-1.8-2.6-3.4.webp` |
| `?zoom`: idle / delight (spin held at 1.6 rad/s) / tumble (3.5) / burrow (5.5 for 1.5 s) / re-emerge / t = 60 sleepy | `zoom-idle-delight-tumble-burrow-reemerge-sleep.webp` |
| `sky(0…4)` + a planted sprout | `sky-0-4-and-plant.webp` |
| pluck +30 / +300 frames | `pluck-30-300.webp` |
| 390×844 / `?motion=reduce` / `?nogl` | `phone-reduce-nogl.webp` |

## Checklist (concept §11)

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | At 300 px it reads as "a little clay creature on a little clay planet"; the mole reads as a mole (nose, spade paws) | **FAIL** | Dibble sits on the top limb seen from behind and above: a dark plum blob with a mustard ring. No nose, face or paws are visible in the default view, in `?zoom`, or in any band. At 300 px he's a speck (`thumb-300`). B1. |
| 2 | Clay looks matte and hand-made; warm terminator band; smudges | **FAIL (partial)** | Dibble looks like **glossy vinyl** (a strong bright rim). The planet is a smooth CG gradient, and its terminator is a muddy dark-green band, not warm. Smudges are deferred (OK). F2. |
| 3 | 12 fps pose stepping on Dibble while the planet spins smoothly; no sliding | **NOT VERIFIED** | Can't judge from stills. Re-check in round 2 with a frame sequence. |
| 4 | Delight / tumble / burrow each recognisable in one still | **PARTIAL** | Tumble (upside-down mid-air, paws up) and burrow (body half sunk) read in `?zoom`. Delight is indistinguishable from idle because we see his back. Fixed by B1. |
| 5 | A plucked sprout snaps and settles into an orbit, on screen at desktop and phone sizes | **PASS (v1 scope)** | It flies off and orbits at ~1.45 R (`pluck-30-300`). The stretch-and-snap animation is deferred. Moons ×1.1 read as "a little floating plant", which is charming. |
| 6 | Dial detents feel physical; dusk → night switches on the glow | **PASS** | All 5 states relight the planet, atmosphere and dial; the glow tufts appear at night (small, F6). |
| 7 | 60 fps, ≤ 6 ms | **NOT VERIFIED** | Software GL. **127 draw calls** is high for this scene: instance the pebbles, tufts and dial ridges (target ≤ 50 calls). |

## Your deviations

| Deviation | Verdict |
|---|---|
| Moons ×1.1 (not 0.6) | **Accepted.** They read as floating sprouts, which is the joke. |
| Home near the upper limb "so he reads in profile" | **Rejected.** From this camera we see his **back and top**, not his profile (B1). |
| Atmosphere `|N·V|` with edge fade 0.45 | **Needs tuning.** See F1: it currently reads as a solid glass ring. |
| Live ω while dragging (so protest is reachable) | **Accepted.** |

## Blockers

**B1. Stage Dibble so we see his face.**
1. Home direction: **normalize(0.30, 0.78, 0.55)** in planet space at rest, i.e. on the upper *front* hemisphere, about 35° from the top toward the camera. Not on the limb.
2. **"Cheat out" when idle or tending:** his heading blends **60 %** toward the tangent direction that points at the camera, rotated 35° to screen-left. That gives a three-quarter view with the snout, eyes, belly and both paws visible. This is staging, not gaze: he never looks *at* the cursor.
3. Default camera elevation **+12°** above the planet's equator plane (it looks slightly down onto the front-top), with the planet centre at the concept's (44 %, 47 %).
4. `?zoom`: frame his face at three-quarters (camera on the snout side), body filling ~35 % of the viewport height.
5. Pass when the snout, eye arcs, belly patch and both spade paws are visible in `t6`, in `?zoom`, and in the delight band. At 300 px the nose must be ≥ 3 px and the scarf a readable mustard stripe.

**B2. Soil patches are flat discs, so they stick out as planks at the limb.** A long thin brown "stick" runs from Dibble past the atmosphere in `t6`, and an orange slab shows in `?zoom`.
- Build each patch as a **spherical cap**: `SphereGeometry(R + 0.006, 32, 8, 0, 2π, 0, θ)` with θ = 8–14°, oriented to the patch centre.
- Or displace the planet's own vertices and recolour them by mask.
- The burrow rim torus must also follow the surface normal at its centre (it does) and sit at R + 0.004.
- Pass when nothing flat crosses the planet silhouette.

**B3. The intro mound is giant.** At t = 1.8 an orange sphere covers the top third of the screen (`intro-…`).
- The mound max radius is **0.07** (world units, planet R = 1), with 2 bulges over 400 ms.
- Check the mound scale space: it looks multiplied by about ×8, so likely a parent-scale or unit mix-up.
- Pass when the mound is never wider than Dibble's body (0.22).

**B4. Phone (390×844): the planet renders as a vertical ellipse, is clipped at the left, and the 3D dial is not on screen.**
- Update `camera.aspect = innerWidth / innerHeight` (plus `updateProjectionMatrix`) on resize and at boot, and make sure the canvas CSS size equals its drawing-buffer size divided by DPR. The squash suggests a CSS-only stretch.
- Below 640 px: planet centre **(50 %, 40 %)**, diameter **86vw**; dial at **(50 %, 74 %)**, ~104 px; the label tag under it (this part is fine).
- Pass when the planet is a circle with ≥ 16 px margins, and the dial and tag are both visible without scrolling.

## Look fixes

**F1. Atmosphere reads as a solid blue glass ring** with a hard inner edge and two pink blobs at the sides.
- R_atm 1.12 → **1.08**; glow exponent 3 → **4**; intensity day 1.15 → **0.75**, night 0.55 → **0.40**.
- Hide the inner seam: raise the planet's aerial haze at the limb from `pow(1−N·V,3)·0.40` to **`·0.65`**, so the planet edge fades into the shell colour instead of meeting it at a line.
- Terminator band width ±0.12 → **±0.05**, strength **0.6**, so the pink is a thin sliver at the day/night limb, not blobs.
- Pass when, zoomed to 200 %, there is no visible line between the planet edge and the glow.

**F2. Make it clay, not vinyl.**
- **Dibble:** rim light intensity 0.9 → **0.45**, colour `#7FD3FF` → **`#9FB8E6`** (desaturated), so it separates without a glossy edge. Keep specular F0 0.03 / roughness 0.85 (check that the body isn't using a physical material with clearcoat or default roughness).
- **Planet surface:** vertex jitter 0.006 → **0.014** at frequency **2.5**, so the silhouette has visible soft lumps. Terminator band strength 0.30 → **0.45**, saturation **1.5**, so the day/night edge glows warm (`#C9B35A`-ish over the meadow) instead of muddy.
- **Night side:** hemisphere fill on the planet 0.35 → **0.5**, so the darkest meadow is no darker than **`#2E4A35`**.
- Pass when there's no bright, thin rim on Dibble, the planet's silhouette is visibly lumpy at 100 %, and there's a warm band at the terminator.

**F3. The scarf reads as a headband or beanie brim** (a ring at the top of the body).
- Scarf loop y 0.205 → **0.175**, tilt **15° forward-down**, tube 0.018 → **0.022**.
- The scarf tail must be visible from the front three-quarter view (hang it from his right shoulder, the side toward the camera).

**F4. The dial reads as a cake tin** (a large flat orange top).
- Knob colour → **pebble `#C9BBA8`**, ridges **`#B4724E`**, pointer nub mustard `#E9B44C`. Knob height 0.10 → **0.14**, so it reads as a knob, not a plate.
- On-screen size ~**120 px** at 1440×900 (currently ~165 px).
- Detent dots coloured by state, as specced.

**F5. No-GL banner covers the middle of the planet.** Move it to the lab standard: **bottom-left, 24 px inset**, max-width 520 px.

**F6. Night glow is too small to notice.** Halo size 0.07 → **0.10**, intensity at deep night **1.3**. Show at least 8 tufts on the camera-facing hemisphere, so night has visible "fireflies" on the planet.

## What's working (keep)

- The weather dial: 5 clear states, the planet and atmosphere relight live, and the slider inside the felt tag is a nice deviation. Keep it.
- Tumble and burrow silhouettes; the re-emerge pose.
- Plucked sprouts orbiting at a readable radius.
- Reduced-motion page (the note is correct); the stars; the overall dusk palette.

## Not built yet (v1 deferrals, no check needed)

Gusts, scent twitch, pluck stretch animation, smudge normals, felt sheen, 3-poster crossfade, scroll-out, gyro.
