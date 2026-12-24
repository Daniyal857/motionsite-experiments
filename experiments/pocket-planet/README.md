# Dibble's planet (`pocket-planet`)

A tiny clay planet with one gardener, Dibble: a near-blind mole who never looks at your cursor. He smells the world, digs, plants, and has opinions about being spun. You spin the world, sow seeds, pluck sprouts into moons, and turn the sky with a chunky dial.

- Concept, numbers and originality tables: [docs/design/pocket-planet-concept.md](../../docs/design/pocket-planet-concept.md) (Designer)
- Techniques and references: [docs/research/pocket-planet.md](../../docs/research/pocket-planet.md) (Researcher)

## Theory
**Walking on a sphere.** "Up" is the normalised position. Dibble stores a unit vector `u` and a heading tangent to the surface. A step rotates both about `u × heading` by `distance / R` (a great-circle step), re-projects the heading onto the tangent plane, and builds the orientation from the basis (right, up, forward). There's no per-frame `lookAt`, so nothing flips at the poles.

**Spin and rotating-frame forces.** An arcball turns the planet by the rotation between successive pointer directions on a virtual sphere (r 1.1). The angular velocity from the last 80 ms keeps it turning and decays as `e^(−1.1t)`. The surface under Dibble moves at `v = ω × p`. He leans against it on a spring (ζ 0.55, ω₀ 9, max 24°), and his reaction depends on |ω| (15 % hysteresis):
- **unbothered** below 0.8 rad/s;
- **delight** from 0.8: he runs the treadmill against the spin and hops;
- **tumble** from 2.5: a low-gravity arc (g 3);
- **protest** at 4.5 or more for 0.8 s: he burrows, nose and scarf out, under a soil mound, and re-emerges 1.5 s after it calms down.

**Sprouts and moons.** A click plants: Dibble walks there along the great circle, pokes a hole, and a sprout grows on a spring (ζ 0.4, ω₀ 10), then bends against the surface motion. A long-press (450 ms) plucks it into orbit: launch speed 1.08 × `√(GM/r)`, gravity `−GM r̂/r²` at 240 Hz, plus a gentle settling force toward r 1.30. GM is chosen so a circular orbit at r 1.45 takes 7 s. There are at most 3 moons; a 4th sends the oldest away.

**Matte clay.** One shared TSL lighting model:
- wrap diffuse `(N·L + w)/(1 + w)` (w 0.4 for the character, 0.3 for the planet), with the key light ×0.8;
- a warm terminator band;
- a cool rim light from behind the sun;
- noise displacement along the normal.

On Dibble, the noise seed and his pose update at 12 fps (stop-motion), while his placement, the planet, the camera and the moons stay at 60 fps. The atmosphere is a back-face additive shell with a Fresnel-like glow, tinted day / terminator / night by the sun. The weather dial (5 detents, spring snap ζ 0.6 / ω₀ 18) moves the sun and fades in night glow halos and brighter stars.

## Determinism and hooks
The intro is a seeked GSAP timeline, randomness comes from `lab.makeRandom()`, and physics replays from t = 0 at 240 Hz. Test hooks: `__lab.plant(x, y, z)`, `__lab.spin(wx, wy, wz)`, `__lab.pluck()`, `__lab.sky(0..4)`, `__lab.mode()`, `__lab.band()`. `?zoom` gives a close-up on Dibble for look reviews.

## Deviations from the concept, and what's not built yet
- Moons are scaled 1.1 instead of 0.6, so they read at desktop size. Dibble's home sits near the upper limb so he reads in profile.
- The atmosphere glow uses `|N·V|` with an edge fade of 0.45.
- While dragging, ω is measured live, so the burrow protest can trigger. With inertia k 1.1 alone, it was unreachable.
- Not yet built:
  - **gameplay:** gusts, the scent nose-twitch, the pluck stem stretch and snap animation;
  - **look:** smudge normals, felt sheen;
  - **presentation:** the 3 posters cross-faded by the dial (one poster in v1), scroll-out, the gyro toggle.
