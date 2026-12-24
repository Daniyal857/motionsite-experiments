# Tikk, the googly ticket machine (`googly-machine`)

> Kept at the owner's request as its own page, next to its successor [Mind the snail](../mind-the-snail/README.md), which was redesigned from scratch to be fully original.

A nosy ticket machine ("Tikk") whose googly eyes follow the cursor; click and it prints a ticket. Rendered through a 5-tone ordered-dither pass over a Canvas 2D glyph field. Inspired by playful hero animations (the owner's reference: the dovetail.com hero). The character, art, copy and code are original to this lab; see the originality table in the concept doc.

- Concept, storyboard and motion numbers: [docs/design/googly-machine-concept.md](../../docs/design/googly-machine-concept.md) (Designer)
- Reference teardown and theory links: [docs/research/googly-machine.md](../../docs/research/googly-machine.md) (Researcher)

## Theory

**1. Where the eyes look.** Cast a ray from the camera through the cursor and intersect it with a *gaze plane* 2.5 units in front of the machine. The 3D target is turned into each eye's local frame (inverse world rotation). The x/y of the normalised direction, times a gain, is the pupil target, clamped to a disc of radius `eyeR − pupilR − 0.015`. Two eyes in different places converge slightly on a close target.

**2. Springs.** Aim and body tilt use `x'' = ω₀²(target − x) − 2ζω₀x'`, stepped with semi-implicit Euler at a fixed 240 Hz (`src/lab/spring.js`). ζ decides overshoot (1 = critically damped) and ω₀ decides speed (settle ≈ 4/(ζω₀)). Unlike a per-frame lerp (the reference uses 0.25 per frame), it is frame-rate independent and keeps velocity when the target jumps.

**3. Googly pupils.** The pupil is a mass loose in a disc: an under-damped spring toward the aim point (ζ 0.22, ω₀ 14), gravity (3 u/s² in eye space), and a pseudo-force of −0.6 × the eye's acceleration (finite differences of its world position, clamped at 40 u/s²). Rim hits clamp the position and reflect the outward velocity with restitution 0.45. Prints shake the body at 30 Hz, so the pupils rattle.

**4. Ordered dithering (TSL post pass).** The machine layer is sampled at the centre of 3 px cells. Luma (sRGB) is mapped into a continuous *tone space* using the Designer's band edges (0.12, 0.32, 0.55, 0.80), then `floor(tone − 0.5 + bayer4x4)` picks one of 5 palette colours. A ring of 8 alpha taps dilates the silhouette into a clean dark margin. The eyes are a separate pass (camera layer 1) composited on top, undithered.

**5. The ticket.** A 1×32 strip bent on the CPU along an arc-length path (short angled exit, an arc of radius 0.6, then straight down), so it never stretches. Feed = 8 stepped jerks, each eased `power1.out`. After tear-off it becomes a rigid body under gravity. The bend turns the strip ~180° about x, which is why the canvas texture uses `flipY = false`.

**6. Glyph field.** Canvas 2D `fillText` on 12 px cells, a domain-warped sine field + per-cell random threshold, a cursor glow, a landing ripple. 12 fps by design.

## Determinism and hooks
Everything is a function of the lab clock: the intro is a paused GSAP timeline seeked to the sim time, blinks come from a seeded schedule, physics is replayed in fixed 1/240 s steps from t = 0, and with no pointer the eyes follow a Lissajous "daydream" path. So `?webgl&freeze&t=2` is pixel-stable. `__lab.print()` triggers a print without a pointer.

## Not in v1 (follow-ups)
Scroll-out choreography; long-press long ticket; device-tilt gravity; near/very-close zone reactions; bored look-around and drowsy lids; CSS-eyes no-WebGL fallback with a poster (`thumb.webp`); print sound; a Blender glTF model with the same node names.

## References
- Ordered dithering: https://en.wikipedia.org/wiki/Ordered_dithering
- Spring physics: https://www.joshwcomeau.com/animation/a-friendly-introduction-to-spring-physics/
- three.js TSL: https://threejs.org/docs/pages/TSL.html
- More in the research doc (link status noted there).
