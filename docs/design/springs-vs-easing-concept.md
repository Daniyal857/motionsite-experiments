# Concept: Springs vs easing curves

Source idea: Researcher shortlist #7 (ranked 2nd). Shared chrome, palette and tokens: [lab-visual-language.md](lab-visual-language.md). No GPU; DOM + SVG plots.

## Concept (3 lines)
Two identical pucks race the same distance: one driven by a cubic-bezier ease, one by a damped spring, with live x(t) and v(t) plots drawn underneath as they move.
A damping slider sweeps the spring from bouncy through critical to sluggish, and a "retarget" button changes the destination mid-flight to show the ease jumping while the spring stays smooth.
A third panel puts three integrators (explicit Euler, semi-implicit Euler, closed form) side by side at a chosen frame time, so the instability is something you see, not read.

## Layout (inside the standard chrome; this page scrolls, no full-bleed canvas)
- Content max-width 1120 px, side padding 16/24/32. Three sections, 96 px apart.
- **Section A, "Race"**: track 100 % width × 120 px, two lanes 48 px tall, 24 px gap. Lane labels left (`--fs-tag`): `EASE` in `--cool`, `SPRING` in `--accent`. Pucks: 32 px circles, fill = lane colour, travel x 0 → (track width − 32 px). Below: two plots side by side (≥ md) or stacked, each 16:9, min height 200 px: x(t) and v(t), time axis 0–1.5 s.
- **Section B, "Interrupt"**: same track, plus `Retarget` button; plots show the discontinuity in v(t) for the ease.
- **Section C, "Integrators"**: three small spring plots (x(t), 0–2 s) in a row, each labelled; one dt slider shared by all.
- Controls panel per section: `--surface`, `--r-md`, padding 16; sliders full-width with value readout in `--fs-code`.

## Plot style
- Grid lines `--border` 1 px every 0.25 s / 0.25 units; axes `--border-strong`; axis labels `--fs-tag` `--text-muted`.
- Ease curve stroke `#B69CFF` (`--cool`) 2 px; spring stroke `#7CF2C8` (`--accent`) 2 px; target line `--text-muted` 1 px dashed 4/4; overshoot region shaded spring colour at 12 % opacity.
- Integrators: explicit Euler `#FF7A7A`, semi-implicit `#FFB86B`, closed form `#7CF2C8`.
- Live playhead: 1 px `--text` vertical line, plus a 6 px dot on each curve at the current t.
- Curves draw progressively as the puck moves (stroke-dashoffset or incremental path), then stay drawn until the next run; previous run ghosted at 25 % opacity.

## Storyboard

### A. Race (one run, triggered by `Run` or on first scroll into view)
| t (ms) | Ease lane | Spring lane | Plots |
|---|---|---|---|
| 0 | puck at x = 0 | puck at x = 0 | axes drawn, empty curves |
| 0–600 | `cubic-bezier(0.2, 0, 0, 1)` ("--ease-out"), duration 600 ms, arrives exactly at 600 | spring ω₀ = 12 rad/s, ζ = 0.5 (default): overshoots ~16 % at ~300 ms | curves draw in sync |
| 600–1100 | at rest | rings and settles within 2 % by ≈ 4/(ζω₀) = 667 ms (peak at 302 ms) | v(t) of ease ends at 0 with a corner; spring's v(t) is a decaying sine |
| 1100–1500 | rest | rest | annotation fades in (200 ms): "Settle ≈ 4 / (ζ·ω₀) = 0.67 s (valid for ζ < 1; critical ≈ 5.8 / ω₀)" next to the spring curve |

Slider ζ: 0.1–2.0, step 0.05, with snap labels at 0.3 (bouncy), 1.0 (critical, label turns `--accent`), 1.5 (sluggish). Slider ω₀: 4–30 rad/s, step 0.5. Changing a slider re-runs the race automatically after 250 ms of no input. Live readouts: ζ, ω₀, settle time, overshoot %.

Presets (buttons): `Snappy` ζ 1.0 ω₀ 16.5 · `Bouncy` ζ 0.35 ω₀ 12 · `Gentle` ζ 1.0 ω₀ 8 · `Wobbly` ζ 0.15 ω₀ 10.

### B. Interrupt
| t (ms) | Event |
|---|---|
| 0 | both pucks start toward target A (x = 100 % track) |
| 300 (auto) or on click | target switches to B (x = 30 % track); a 12 px `--warm` marker drops in at B (150 ms `back.out(2)`) |
| 300 → | ease: restarts a fresh 600 ms tween from current x → B; v(t) shows a **jump** (highlighted with a `--danger` 8 px ring on the plot, 400 ms pulse) |
| 300 → | spring: just changes its target; v(t) stays continuous, a smooth turn |
| ~1100 | annotation: "Same input. The spring keeps its velocity." |

`Retarget` button can be pressed repeatedly; each press toggles target A ↔ B.

### C. Integrators
- Spring ζ 0.2, ω₀ 12, simulated from x = 0 to target 1.
- dt slider: 1/240 s → 1/15 s (log scale), default 1/60. Readout in ms and "fps".
- At 1/60: all three look nearly the same. At ≥ 1/20 (50 ms): explicit Euler grows instead of decaying (curve clips at the plot edge with a `--danger` "unstable" tag); semi-implicit stays bounded but drifts in phase; closed form is exact.
- Each plot shows sample points as 3 px dots at the dt spacing, so the step size is visible.

## Motion targets
- Pucks: positioned by `transform: translateX()` only. Spring stepped with the closed-form solution per rAF frame (frame-rate independent); 60 fps target, works at 120 Hz.
- Plot drawing: SVG `<path>` updated per frame for ≤ 3 curves × 240 points; budget ≤ 2 ms per frame.
- Section entry on scroll: heading + controls fade/rise 16 px → 0, 500 ms `power2.out`, stagger 60 ms; triggered at 75 % viewport (ScrollTrigger `start: "top 75%"`, `once: true`).
- Button press feedback: scale 0.97, 120 ms `--ease-out`.

## Interaction
- Pointer: sliders, preset buttons, `Run`, `Retarget`. **Drag the spring puck** in section A: on release it springs back to target, ease puck mirrors with a new tween; shows "release velocity" carried by the spring.
- Keys: sliders are native `<input type="range">` (arrows step, PageUp/Down ×10). `R` = Run (A), `I` = Retarget (B), `T` = Theory drawer. All controls reachable by Tab in reading order.
- Plots have `role="img"` and an `aria-label` that updates after each run: "Spring overshoots 16 %, settles in 0.67 s; ease arrives in 0.60 s with no overshoot."

## prefers-reduced-motion
- Pucks do not animate. Each run instantly shows the **complete** x(t) / v(t) curves (no progressive draw), and pucks appear at their final position.
- A "Step through" scrubber (range 0–1.5 s) replaces playback: moving it places pucks and the playhead at that time, so the comparison is still explorable, user-driven.
- Section entry animations off; annotations appear instantly.
- Overshoot and retarget are still shown — in the static plots — so no content is lost.

## WebGL off
Not applicable: page uses no WebGL. If JS is disabled, show three static SVG figures (pre-rendered: race at ζ 0.5, interrupt, integrators at dt 1/20) with captions; the theory text is in the page HTML, not only in the drawer.

## Theory drawer content (outline for the Researcher/Lead)
1. The equation: m·x'' + c·x' + k(x − target) = 0, ω₀ = √(k/m), ζ = c / (2√(mk)).
2. Three regimes, with the critical-damping closed form.
3. Why springs handle interruption (state is (x, v)).
4. Integrators and dt.
5. Designer's cheat sheet: ζ/ω₀ ↔ GSAP-ish feel; settle ≈ 4/(ζω₀) for ζ < 1, ≈ 5.8/ω₀ at ζ = 1; "ζ 1, ω₀ 16.5 ≈ a 350 ms power3.out".

## Open questions
- Reuse: the spring utility built here should become the lab's shared `spring()` helper (the SDF page's pointer smoothing uses ζ 1, ω₀ 16.5). Lead to decide where it lives.
- Whether the race auto-runs on scroll-in (current spec) or waits for `Run`.
