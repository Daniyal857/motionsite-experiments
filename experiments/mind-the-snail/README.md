# Mind the snail (`mind-the-snail`)

Gus is a shy cut-paper snail whose eyes sit on bendy eye-stalks. The stalks follow your cursor. Poke him and he slams into his shell. Click the leaf and a dew drop falls, bounces and splits, and Gus creeps over to drink.

This replaces the first version of this experiment ("Tikk", a ticket machine), which the owner felt was too close to its inspiration. Gus was designed to avoid both that reference and the common "eyes follow the cursor" tropes:
- Concept, numbers and originality tables: [docs/design/googly-v2-concept.md](../../docs/design/googly-v2-concept.md) (Designer)
- Trope survey and stylisation techniques: [docs/research/googly-tropes.md](../../docs/research/googly-tropes.md) (Researcher)

## Theory
**1. Aiming a chain.** Each stalk has 3 segments. The direction from the stalk's root to its target, in the head's frame, becomes two bend angles. The stalk takes 55 % of that bend and the eyeball aims the rest. The bend is split 50/30/20 % from root to tip, a cheap cousin of cyclic coordinate descent (CCD) IK.

**2. Soft tissue from springs.** Each segment follows its share through its own spring (`src/lab/spring.js`): root ζ 0.9 / ω₀ 10, middle 0.7 / 14, tip 0.5 / 18. The tip lags and overshoots, so the stalk reads as soft. A length spring (ζ 0.6) handles stretching: ×1.2 curious, ×0.65 wary, ×0.05 poked, ×1.3 when the cursor leaves. Gravity is a small bend bias, tripled when he's drowsy.

**3. Loose pupils on a moving tip.** Eyeballs aim rigidly (`lookAt`). Each pupil is a mass in a disc:
- a soft spring to the centre (ζ 0.18, ω₀ 12);
- gravity of 4 u/s² in eye space;
- −0.8 × the tip's acceleration as a pseudo-force;
- rim restitution 0.5.

Each eye aims from its own position (vergence). With two things of interest, the left eye switches first while the right keeps the old one for 0.8–1.5 s (split attention).

**4. Paper cutout in one pass.** Materials are flat paper: 3 hard tones from N·L at 0.30 / 0.72. Each layer writes its **ID into alpha**: the material is transparent with `NoBlending`, so alpha is stored as is, not blended. One post pass then does the rest:
- **Cut edge:** a neighbour within 2 px with a lower ID → paint the white card core `#FFF8EC`.
- **Drop shadow:** a nearer layer up-left of the pixel (offset 6, 8 px, 9 taps) → 28 % `#2B2A24`.
- **Hand-cut wobble:** every lookup is offset by value noise (1.5 px, 1 cycle / 40 px), re-seeded at 8 fps. Edges boil like stop-motion while motion stays at 60 fps.
- **Grain:** screen-fixed fibre noise, ±4 %.

**5. Everything else is physical too.**
- The shell rocks on an impulse spring (ζ 0.25, ω₀ 16, v₀ 3.5 rad/s), and the leaf dips.
- Drops fall at 9 u/s², bounce with restitution 0.35, then split into 3 beads that slide with friction.
- The camera follows the pointer on a spring (ζ 1, ω₀ 4), giving paper parallax.

## Feed Gus and make it rain (owner-picked refinements)
- **Strawberry / Lettuce:** click a button, then click the leaf, and the food falls there and settles. With the keyboard, the button drops it near Gus. His left eye spots it first (split attention), then he "races" over at 0.3 u/s and nibbles it in 5 bites (0.5 s apart): head dips, stalks bob, paper crumbs fly. At most 3 foods at once.
- **Rain:** a paper cloud drifts in and it rains for 6 s (6 drops/s). Gus hides in his shell for the whole shower, peeks out one eye first, then creeps out to drink from the puddles (up to 14 beads).
- **Sound:** off by default; the toggle enables a water plink, a papery crunch and rain patter. It never plays under `?freeze`, and it doesn't re-trigger when the clock replays after a seek.
- Hooks: `__lab.feed('strawberry' | 'lettuce', x)`, `__lab.rain()`.

## Moods and states
- **Idle time:** after 8 s he looks around; at 20 s he's drowsy (stalks droop, blinks slow down); at 32 s he's asleep in his shell, with sleep bubbles. Any input wakes him with a grumpy double flinch.
- **Cursor distance:** near, a curious stretch and creep; very close, wary; hovering over him, one eye retracts.
- **Cursor leaves the window:** the stalks stretch toward the exit, then droop.
- **Five pokes in 6 s:** he sulks for 4 s.

## Determinism and hooks
All behaviour is a function of the lab clock:
- the intro is a seeked GSAP timeline;
- randomness comes from `lab.makeRandom()`, recreated on reset;
- physics replays from t = 0 at 240 Hz.

So `?webgl&freeze&t=` is pixel-stable, and seeking backwards matches a fresh load. Test hooks: `__lab.poke()`, `__lab.drop(x, z)`. Keyboard: Tab reaches "Poke Gus" and "Drop a dew drop".

## Deviations from the concept, and what's not built yet
- The stalk segments are ~30 % longer (0.34 / 0.29) and bend 55 % toward the target, so they read as the main idea.
- The aperture rim is hidden; from the side camera it read as a drip.
- Designer sign-off round 1 fixes: gaze plane at z 4.5 plus a 30 % camera bias, so the pupils face the viewer; pupil 0.52 × eye r; phone framing; the peek emerges as one chain; pixel-centre ID sampling, a 2-of-4 edge rule and 13-tap shadows; head tilt 42°; straight feelers; no blush; a tapered foot tail; beads last up to 12 s; the leaf tip is visible.
- Not yet built: the scroll-out pop-up book, the foot ripple, crease lines (normal-based inner edges), half-res shadow masks.
