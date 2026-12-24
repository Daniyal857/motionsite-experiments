# Look sign-off: `googly-machine` (PR #2)

## Round 2: commit 1b05f04, 2026-12-24

**Verdict: SIGNED OFF, on condition of two small number changes (R2-1 roll paper tone, R2-2 LED spot) plus one camera tweak (R2-3).** I don't need to see another round: if these land as written, the look is approved, and P9 (the poster) can be rendered from the result.

Same setup as round 1 (local build of `origin/claude/googly-machine` @ 1b05f04, SwiftShader WebGL 2, 1440×900 DPR 1 plus the iPhone 13 profile). `__lab.errors` was empty on every page. New shots: `r2-t4.webp`, `r2-print-58f.webp`, `r2-thumb-300.webp`, `r2-phone-390.webp`.

| Fix | Result | Notes |
|---|---|---|
| P1 roll | **Improved, not done → R2-1** | It's wider than the housing now, which helps the silhouette, and the paper lead into the front works. But the roll still reads as one flat cream slab, or a lid. Cause: the fake ramp's dark end `#8E8272` has luma 0.515, so the 5-tone palette quantises it to **mid orange `#C8502E`**. The cylinder shading turns into orange speckles at the edges instead of a grey-cream gradient. The end cores are edge-on from the front, as you said, so they're invisible. |
| P2 rim + fill | **PASS** | The shadow side holds tones 1–2 and the right edge reads against the background. |
| P3 tone-4 cap | **Mostly PASS** | Far fewer speckles. One row of white dots remains along the body's top front edge (`r2-t4.webp`, y ≈ 295 px). Acceptable for sign-off; R2-1's material mask would remove it for free (clamp body IDs to tone ≤ 3). |
| P4 LED | **PASS, nudge → R2-2** | Visible, crisp mint; the idle dim and the print-bright states are both right. But at r 0.08 and y 1.98 it touches the top of the big eye (eye top = 1.94), so it reads as a third, green eye. |
| P5 face-plate groove | **PASS** | It reads as a face "screen", and the machine has more character at 300 px. |
| P6 mouth | **PASS** | Dark slot over a lit lip, which reads as a mouth. |
| P8 ticket | **PASS** | The rule and dashed tear line are clean. The text arrives as the paper feeds ("PRINTING… SOMETHING." at 58 frames), which feels like real printing. |
| P10 glyph field | **PASS** | No more rectangular patches; it reads as weather. |
| N1 held-clock print | **PASS** | `print()` + `frame(40)` at `?t=4` now shows the ticket. |
| Camera y 2.6 | **Too high → R2-3** | The housing top and roll read better, but the machine now looks down at the viewer from above, the face is foreshortened and the eyes sit high. It loses some "nosy, leaning toward you". |

### Remaining numbers

**R2-1. Give paper its own tones** (roll, paper lead and ticket; the ticket text already survives).
- Add a 6th palette tone, **paper-shade `#B9AE9C`** (luma 0.686), used **only** for pixels with the paper material ID.
- Paper pixels dither between `#B9AE9C` and `#F4EEE2` (bands: luma < 0.80 → paper-shade, otherwise paper), and never fall into the orange tones.
- Change the roll ramp to **`#B9AE9C` (normal.y ≤ 0.2) → `#F4EEE2` (normal.y ≥ 0.85)**. The front of the roll then shows a visible grey-cream dither band under a bright top: a cylinder.
- The same material-ID mask also clamps body materials to tone ≤ 3 (finishes P3).
- Optional, if the roll still reads flat after this: ink axle stubs, r **0.05**, length **0.06**, poking out along ±x from each roll end. That gives two small dark nubs at the roll's sides when seen from the front.

**R2-2. Move the LED clear of the eye.**
- Position (−0.56, 1.98, 0.67) → **(−0.60, 2.04, 0.665)**, r 0.08 → **0.065**.
- That's a gap of ≥ 0.04 above the big eye (eye top 1.94, LED bottom 1.975); the LED straddles the groove's top-left corner like a power light on a bezel.
- Brightness and colour unchanged.

**R2-3. Camera height.**
- Camera y 2.6 → **2.1** (target unchanged), so the face is near-frontal while the roll's top still shows.
- Keep `z` as is. If the roll's top disappears at 2.1, use **2.2**, but not more.

### Still open (not blocking sign-off)

- P7 flatter eyes: skipped by agreement; revisit only if the owner finds the eyes too glossy.
- P9 poster for no-WebGL: render it after R2-1 to R2-3, from `?webgl&freeze&t=4` at 2400×1500.
- Not-yet-built storyboard items (scroll-out, near zones, bored/drowsy, long-press, tilt, CSS eyes, sound): each gets its own look check when built.

---

## Round 1: commit 5ae5895

**Verdict: not signed off yet. One look blocker (P1, the paper roll) and three quick contrast fixes (P2–P4).** The character, the eyes, the googly rattle, the stepped print and the reduced-motion page all work. Once P1–P4 land I expect to sign off without another full round.

Reviewed against [googly-machine-concept.md](googly-machine-concept.md) §9. Build: `origin/claude/googly-machine`, run with `npm run build && npx vite preview` and Playwright (Chromium with SwiftShader software GL, WebGL 2 backend, 1440×900 at DPR 1; phone = Playwright "iPhone 13", 390×844 at DPR 3). No console errors and `__lab.errors` is empty. Screenshots are in [googly-machine-signoff/](googly-machine-signoff/).

| Shot | File |
|---|---|
| `?webgl&freeze&t=0.6` (drop-in, pupils still tiny) | `t0.6.webp` |
| `t=2.4` (HELLO stub in the slot) | `t2.4.webp` |
| `t=4` (idle, headline in) | `t4.webp` |
| print, 40 frames after `__lab.print()` (live `?webgl&freeze`, see note N1) | `print-40f.webp` |
| print sequence: 24 frames, 3 frames apart (left→right, top→bottom) | `print-sequence.webp` |
| cursor at top right | `cursor-top-right.webp` |
| 390×844 phone | `phone-390.webp` |
| `?motion=reduce` | `reduced-motion.webp` |
| `?nogl` | `nogl.webp` |
| 300 px gallery card size | `thumb-300.webp` |

## Checklist (§9)

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | Silhouette reads as a tall ticket machine with a roll on top (not a desktop printer) at 300 px | **FAIL (partial)** | It clearly isn't a desktop printer, so the originality goal holds. But the roll renders as a flat, unlit cream slab standing out of the housing, so at 300 px the whole machine reads as a **toaster with a slice of bread** (`thumb-300.webp`, `t4.webp`). Fix P1. |
| 2 | Eyes visibly mismatched, crisp and undithered; pupils rattle on print | **PASS** | Mismatch is clear; eyes and pupils are crisp; the lids are body-coloured caps (nice). In `print-sequence.webp` frames 1–7 the pupils jitter during the feed and settle after the tear-off. Look note P7 (shading) is optional. |
| 3 | Dithered body shows ≥ 3 tones on its lit side; background glyphs never compete with the headline | **PASS with fixes** | The lit face shows tones 2/3, with tone 4 at the top edge. The glyphs stay well under the headline. Two problems: tone 4 (paper white) speckles the body's top edge (P3), and the shadow side falls to tone 0, so the right edge melts into the background (P2). |
| 4 | Print feed is stepped (8 jerks), not smooth | **PASS** | The code uses `print.steps: 8`, each step eased `power1.out` (main.js:182–184); the sequence frames show discrete advances. |
| 5 | 60 fps on a 2020 integrated-GPU laptop at DPR 1, no dropped frames while printing | **NOT VERIFIED** | The sandbox has software GL only. Scene cost is low (26 draw calls, 15.1k triangles, 6 textures), so the risk is low; QA should measure on real hardware. |

## Your deviations

- **Smooth shading + top point light instead of 3-band toon: accepted.** The dither gets real gradients to work with, which is better than my spec. It needs P2 and P3 to keep the darkest and lightest tones off the body.
- **Unlit ticket paper: accepted for the ticket** (the text survives: "YOUR CURSOR IS LOVELY TODAY." is readable). **Not for the roll:** the unlit roll is what makes it read as bread (P1).
- **Paper leaves the slot angled down 26°: accepted.** It reads well from the front in `print-40f.webp`.

## Fix list (priority order, exact numbers)

**P1. The roll must read as a roll (blocker for item 1).**
1. Light the roll like the body (standard material, same lights). Keep only the ticket unlit.
2. Roll length 1.10 → **1.50**, so it sticks out **0.10** past each side of the 1.30-wide housing and its round ends show.
3. End caps: an ink disc `#0B0D10`, **r 0.10**, on each roll end (0.005 proud). This core is the cue that makes it read as a roll.
4. Lower the roll centre y 2.42 → **2.36**, so only ~0.12 of a curved top shows above the housing rim. That gives a dome, not a slab.
5. Paper lead: a strip **0.80 wide × 0.14 long**, paper colour, unlit. It runs from the roll's front over the housing's front edge and down at **60°**, so paper visibly goes *into* the machine.
6. Re-check at 300 px: the roll ends' dark cores must be visible (≥ 2 px each).

**P2. Keep the shadow side off tone 0, so the silhouette survives on dark.**
- Add a rim light: DirectionalLight from **(1.2, 0.8, −1.0)**, colour `#FFB08A`, intensity **0.8**.
- Plus a hemisphere/ambient fill of **0.35** (sky `#FFE6D8`, ground `#3A1E1A`), so body luma never drops below **0.14** (tone 1, `#3A1E1A`).
- Tone 0 (`#0B0D10`) is then reserved for the slot, pupils, end-cap cores and feet shadows.

**P3. Reserve tone 4 (`#F4EEE2`) for paper and eyes.**
- Clamp body materials (body, face, body-dark, crank) to luma **≤ 0.78**, which caps them at tone 3 `#FF8A5B`. Either do it in the post pass with a material-ID mask, or lower the top point light on the body by ×**0.75**.
- Today's white speckles along the top edge read as dust.

**P4. Status LED is not visible in any shot.**
- Its position (−0.62, 2.10, 0.40) is hidden behind the housing from this camera. Move it to **(−0.56, 1.98, 0.67)** on the face plate's top-left corner, and grow it from r 0.06 → **0.08**.
- Draw it in the crisp eye layer, undithered: `#7CF2C8` at idle 30 % brightness (breathing, 2.8 s), 100 % blinking at 6 Hz while printing.

**P5. The face plate is invisible.** Under the dither, `#FF8A5B` on `#FF6A3D` lands on the same tones. Add a groove: a rounded-box frame **0.03** wide and 0.02 deep around the plate in `#3A1E1A` (tone 1). This gives the face a "screen" edge and more character at small sizes.

**P6. The mouth reads as two black lines** (the slot plus the lip's shadowed underside). Make the lip a lit shelf: colour body-dark → **`#FF8A5B`**, height 0.06 → **0.04**, z 0.70 → **0.73**. After P2 its underside sits at tone 1 or above, not tone 0. One dark line plus a light lip looks like a mouth with a lower lip.

**P7 (optional, look). Flatter eyes.** The eye whites shade down to a brown-grey, a glossy 3D look closer to the reference's style than ours. Darkest point of the white ≥ **`#D6CCBA`** (raise ambient on the eye material, or use a 2-band toon at 1.0 / 0.84). Keep the pupil specular dot (r ≈ 0.25 × pupil r).

**P8. Ticket barcode turns into noise.**
- Draw the bars in pure ink `#0B0D10` with a minimum bar width of **2 dither pixels (6 CSS px)**, gaps of **1 dither pixel or more**, and skip the dither on the ticket texture area, as is already done for its text.
- Or drop the barcode and add a dashed tear line (`- - -`, ink) at the bottom instead.

**P9. No-WebGL page is empty apart from the banner** (`nogl.webp`). Show the poster behind it:
- `thumb.webp` rendered from `?webgl&freeze&t=4` at **2400×1500**, `object-fit: contain`, centred where the canvas would be.
- Move the banner to the bottom-left, 24 px inset, max-width 520 px.
- The CSS-eyes layer can stay deferred.

**P10. Background glyph field has hard rectangular patches** (≈ 250×220 px blocks left and right of the machine in `t4.webp`). Use smooth value noise (quintic interpolation) with 2 octaves (0.5 gain), and cap the ramp at step 5 (`=`) outside the cursor glow. The field should feel like weather, not tiles.

**P11. Phone (390×844): fine, no change.** The machine fills ~49 % of the viewport height (target 45 %) and the headline sits below. The landed HELLO ticket lying under the copy is a nice touch.

## Notes

- **N1 (test hook, for QA):** in a held-time page (`?webgl&freeze&t=4`), `__lab.print()` followed by `__lab.frame(40)` renders **no ticket**: the shot is identical to t=4. The same calls on `?webgl&freeze` (no `t`), after `__lab.frame(240)`, work. So the held-clock `frame()` path probably doesn't advance the experiment's `simT`, or the print never starts there. My print shots use the second recipe.
- **Reduced motion:** the page looks right. It has the calm still pose, the eyes still follow, and the chrome note with "Play full version" is present (`reduced-motion.webp`).
- **Intro:** at t = 0.6 the pupils are still tiny (switch-on happens at 1.2) and the headline is not yet in. This matches the storyboard.
- **Not built yet (per your list):** scroll-out, near/very-close zones, bored/drowsy, long-press, tilt, CSS-eyes fallback, sound. None of these block the look sign-off.
