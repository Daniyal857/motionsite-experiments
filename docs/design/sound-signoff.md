# Sound sign-off: PR #8 (`claude/sound` @ ee2d717)

**Verdict: SIGNED OFF, with 4 small fixes (S1–S4) that need no re-review.** The button and voices match [sound.md](sound.md) and the Lead's decisions (no M shortcut, no ambient beds).

**How I checked:**
- Local build, Chromium with SwiftShader.
- The button in all 4 games at 1440×900, 390×664 (iPhone 13 inner viewport) and 844×390 landscape, off and on (`bars-4games-desk-phone-land.webp`). It turned on with `aria-pressed="true"` and `aria-label="Sound"` in all 12 cases.
- Every voice rendered offline with `lab.sound.measure()`. Peaks below are in dBFS after the master gain; my "100 %" target was about −12 dBFS.

## Button

| Check | Result |
|---|---|
| Placement | In the bar, before Theory, identical in all games and viewports. |
| Size | 44×44 target, 36 px pill or circle. |
| Off state | Slashed speaker, `#6B7480` border. |
| On state | Game accent fill (marigold / mustard / orange / mint), dark icon. |
| Meter | 3 bars next to the label on desktop; on phones, 3 small bars under the circle (accepted deviation). Animates only while a sound plays; static under reduced motion. |
| Label | `aria-label` constant "Sound", `aria-pressed`, `title="Sound"`, no M shortcut. |
| Memory | sessionStorage `lab.sound`. |

## Voices vs the tables (peak dBFS / length)

| Game | Measured | Matches the table? |
|---|---|---|
| Gus | snap −12.6 / 72 ms · **thup −9.9** / 150 · plink −14.6 / 130 · split −19.3 / 160 · sip −19.2 / 310 · crunch −18.4 / 80 (2 bursts) · shuffle −29.9 · rain −22.1 / 7.2 s · breath −33.8 · pip −26.8 · hello −14.6 | Yes. Poke (snap + thup) is the loudest, as intended. Thup is about 2 dB hot (S2). |
| Dibble | thup −11.8 · dig −12.3 / 870 ms · pop −13.6 · pluck −12.6 · whoop −14.6 · click −16.3 · dibs −16.7 · boing −17.6 · grow −23.4 · stretch −22.3 · glint −28.6 · snore −37.2 · hello −15.8 | Yes. Protest/burrow and pluck are the big ones; glints and snores are background-quiet. |
| Tikk | clunk −11.4 · print −13.1 / 1.15 s (8 buzzes rising 3 %/step, plus crank ticks inside the feed) · rip −12.6 · busy −18.4 · flutter −28.3 · hover −34.9 · blink −36.4 · **hello −18.4** | Yes. The 8 buzzes line up with the 8 jerks. Hello is a bit quiet (S3). |
| Liquid | gloop −16.0 (wetness follows k) · drop −16.2 · boing −15.6 · ring −20.3 · squeeze −25.0 · tick −29.2 · **hello −20.2** | Yes. Hello is too quiet to work as a confirmation (S3). |

The ×3 overtone on tones under 250 Hz (gain ≥ 0.3) is a good call for phone speakers and stays inside the peak budget.

## Fixes (no re-review)

- **S1. Phone title wrap:** "Tikk, the googly ticket machine" wraps to 2 lines in the 56 px bar on 390×664. Use a single line with ellipsis under 640 px (`-webkit-line-clamp: 1`), or a short page title ("Tikk").
- **S2. Gus `thup`:** −9.9 dBFS is about 2 dB over the −12 target. Lower its gain 1 → **0.8**.
- **S3. Hello confirmation level:** Tikk −18.4 and Liquid −20.2 are too quiet to say "sound is on". Target **−14 ±2 dBFS**: Tikk hello buzz gain 0.7 → 1.0 plus relay 0.4 → 0.6; Liquid hello = ring at gain 0.18 → **0.40**, plus the detuned partner 0.1 → 0.2.
- **S4. Pause button still 40 px** in this branch; the agreed lab-wide 44 px is not in yet. Fine to land with the play-features work.
- **Already on the list (not sound):** on 390×664 the pause button overlaps Gus's caption, Dibble's tag and the liquid's key-hint line (bounding-box check). The liquid fix is in [play-features.md](play-features.md) §4.1 (phone framing plus the pictogram hint). For Gus and Dibble, give the caption and tag `right: 76px` on phones, or lift the pause above them.
