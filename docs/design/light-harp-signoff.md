# Light Harp: visual sign-off, PR #18 (`claude/light-harp` @ 3acbf48)

**Verdict: SIGNED OFF once M1 and M2 land (two number changes, no re-review needed).** The spindle look is better than my spec, the first second works as a muted clip, and the composition reads as a harp, not as the reference.

**How I checked:**
- Local build, Chromium with SwiftShader.
- `?webgl&freeze&t=0.2 / 0.45 / 0.7 / 1.0 / 1.2 / 3 / 8`, plus `__lab.strum()` at +10/+25/+45 frames, at 1440×900, 390×664 and 844×390.
- `__lab.errors` was empty.
- Band luminance measured from the screenshots.

Shots are in [light-harp-signoff/](light-harp-signoff/).

## Your three questions

**1. Does gold still lead over the fringes?** **When struck, yes. At rest, no.**
- Struck: the spindle interiors are clearly gold-amber, with cyan and rose as edge accents (`struck-crop`).
- At rest: the core renders **near-white/silver**, and with the cyan and rose fringes on both sides a resting string reads "silver with a rainbow edge", not gold (`rest-crop`). That's M1.

**2. Is the bottom too hot?** **On desktop and landscape, no; on phones, yes.** Mean luminance of the bottom quarter during a strum (+25 frames):

| Viewport | Bottom quarter | Next band up |
|---|---|---|
| 1440×900 | 0.30 | 0.26 |
| 844×390 | 0.25 | 0.24 |
| **390×664** | **0.49** | 0.39 |

On the phone the 13 strings converge at about 30 px spacing, so the glows stack into a near-white pool that eats the lower third (`phone`, frames 2, 5 and 6). That's M2.

**3. Does the first second work as a muted X clip?** **Yes.**

| t | What's on screen |
|---|---|
| 0.2 s | The arch is rising |
| 0.45 s | The full fan, with the strum beginning at the left |
| 0.7 s | The left half flares into spindles |
| 1.0 s | The whole fan is ringing, and the headline has arrived |

A muted 1 s loop tells the story. No change needed.

## Must-fix

- **M1. Gold at rest.**
  - Resting core: near-white → **`#FFC978` at 60 %**. It must read as gold at a glance.
  - Resting body glow: **`#FFB547` at 22 %** (from about 18 %).
  - Fringes **at rest**: intensity → **5 %**, width → 0.6 × core. They should barely be there until the string moves.
  - Fringes **at peak**: → **25 %**, with rose at 0.8 × cyan's intensity, so the rose never out-shouts the gold.
  - Keep the struck spindle colours as they are.
- **M2. Phone bottom pool.**
  - Below 640 px width: body glow ×**0.70**, haze σ 28 → **18 px**, haze intensity ×0.6.
  - On **all** viewports, a per-string bottom fade: intensity × mix(0.6, 1.0, smoothstep(0.0, 0.25, u)), with u measured from the bottom edge.
  - Target: the phone's bottom-quarter mean luminance during `__lab.strum()` should be ≤ **0.32** (desktop is 0.30 today).

## Your deliberate differences

| Difference | Verdict |
|---|---|
| A struck string opens into a **spindle** (the envelope of its vibration, bright edges), with cyan inside and rose outside as thin accents | **Accepted: better than my spec.** It reads instantly as a vibrating string, like a long-exposure photo of a harp. This is the image people will share. |
| The pulse runs from the finger to **both** ends | Accepted. It's more physical. |
| Subline `#E6E8F0` (since `#B9BCCB` failed 4.5:1 at peak) | Accepted. Correct call. |
| No tap ring | Accepted on desktop. On touch, see N2. |
| No one-shot flare; total energy lights the ground instead | **Accepted.** It's safer for photosensitive viewers, and the ground glow reads as the harp's soundboard. (M2 keeps it from overheating on phones.) |

## Nice-to-haves

- **N1. Landscape string count:** 844×390 renders **13** strings (spec 17). The fan looks a little sparse at that width; 15–17 would match the desktop density.
- **N2. Touch tap feedback:** on touch devices only, a faint 2 px ring (`#FFD9A0` at 25 %, 0 → 20 px, 250 ms) at the tap point, so a tap that lands between strings still visibly "did something". Keep it off for mouse.
- **N3. CTA arrival:** at t = 0.7–1.0 s the "Play it" pill is semi-transparent over bright spindles and looks muddy. Fade it in from **t = 1.1 s** (after the glissando passes the centre), or give the pill a 1 px `#060913` at 40 % outline while it fades.
