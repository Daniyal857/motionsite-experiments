// Each string is a sum of three standing waves. Plucking at position p (0 = bottom, 1 = top) feeds
// mode n with sin(nπp)/n², the shape of a pulled string let go; each mode then dies on its own, the
// higher ones faster. A real harp string moves hundreds of times a second, which the eye sees as a
// glowing spindle: `env` is that spindle's half-width, and `sway` a slow swing you can follow.
// Lengths are in screen heights: x from 0 to the aspect ratio, y from 0 (bottom) to 1.
export const MODES = 3;
export const MAX = 25;
const DECAY = [1.25, 2.1, 3.1];

export function makeStrings(n) {
  return Array.from({ length: n }, (_, i) => ({ i, env: [0, 0, 0], sway: 0, vel: 0, energy: 0, shine: 0, spark: 0, near: 0, lean: 0, pulse: 0, age: 9, last: -9 }));
}

const TILT = 0.6; // lean of the middle string from vertical, in radians
const FAR = 2.7; // distance from the middle of the page to the point where all strings would meet

/** Blade width in the middle of the page, in screen heights. */
const widthFor = (aspect) => Math.min(0.205, 0.105 + aspect * 0.07);
const reachOf = (aspect) => (aspect / 2) * Math.cos(TILT) + 0.5 * Math.sin(TILT);

/** Enough strings to cover the page and one more on each side; always odd, so one is in the middle. */
export const countFor = (aspect) => Math.min(MAX, 2 * Math.ceil((reachOf(aspect) / widthFor(aspect)) * 1.3 + 0.5) + 1);

/** Strings lean across the page in a very slight fan, from a point far below its left side. */
export function layoutStrings(strings, aspect) {
  const n = strings.length;
  const step = widthFor(aspect) / FAR;
  const half = (aspect / 2) * Math.sin(TILT) + 0.5 * Math.cos(TILT) + 0.22;
  const vp = [aspect / 2 - Math.sin(TILT) * FAR, 0.5 - Math.cos(TILT) * FAR];
  strings.forEach((s, i) => {
    const k = i - (n - 1) / 2;
    const th = TILT + k * step;
    s.k = k;
    s.u = k / ((n - 1) / 2);
    s.dir = [Math.sin(th), Math.cos(th)];
    s.from = [vp[0] + s.dir[0] * (FAR - half), vp[1] + s.dir[1] * (FAR - half)];
    s.len = 2 * half;
    s.bow = 0;
  });
  return { vp, first: TILT - ((n - 1) / 2) * step, step };
}

/** Where a point sits relative to a string: p along it, d to the side of where it is now. */
export function locate(s, x, y) {
  const dx = x - s.from[0];
  const dy = y - s.from[1];
  const p = (dx * s.dir[0] + dy * s.dir[1]) / s.len;
  const sin = Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
  return { p, d: dx * s.dir[1] - dy * s.dir[0] - (s.bow + s.sway + s.lean) * sin };
}

/** Pluck at p with a signed strength in screen heights (about 0.01 soft … 0.05 hard). */
export function pluck(s, p, d, t) {
  const at = Math.min(0.9, Math.max(0.1, p));
  for (let k = 0; k < MODES; k++) {
    const m = k + 1;
    const a = Math.abs((2 * d * Math.sin(m * Math.PI * at)) / (m * m * Math.PI ** 2 * at * (1 - at)));
    s.env[k] = Math.min(0.05 / m, Math.hypot(s.env[k], a));
  }
  // Flash safety: a string that is still glowing stays lit instead of sparking and jumping again.
  const calm = 1 - s.energy;
  s.vel += d * 34 * (0.12 + 0.88 * calm * calm);
  s.energy = Math.min(1, s.energy + 0.4 + Math.abs(d) * 12);
  if (calm > 0.55) {
    s.pulse = at;
    s.age = 0;
    s.spark = calm;
  }
  s.last = t;
}

const W = 2 * Math.PI * 2.6;
export function stepStrings(strings, dt) {
  for (const s of strings) {
    for (let k = 0; k < MODES; k++) s.env[k] *= Math.exp(-DECAY[k] * dt);
    s.vel += (-W * W * s.sway - 2 * 1.9 * s.vel) * dt;
    s.sway = Math.max(-0.07, Math.min(0.07, s.sway + s.vel * dt));
    s.energy *= Math.exp(-1.05 * dt);
    s.shine += (s.energy - s.shine) * (1 - Math.exp(-28 * dt)); // the light swells, it never snaps
    s.age += dt;
  }
}
