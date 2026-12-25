// Each string is a sum of three standing waves. Plucking at position p (0 = bottom, 1 = top) feeds
// mode n with sin(nπp)/n², the shape of a pulled string let go; each mode then dies on its own, the
// higher ones faster. A real harp string moves hundreds of times a second, which the eye sees as a
// glowing spindle: `env` is that spindle's half-width, and `sway` a slow swing you can follow.
// Lengths are in screen heights: x from 0 to the aspect ratio, y from 0 (bottom) to 1.
export const MODES = 3;
export const MAX = 25;
const DECAY = [1.25, 2.1, 3.1];

export function makeStrings(n) {
  return Array.from({ length: n }, (_, i) => ({ i, env: [0, 0, 0], sway: 0, vel: 0, energy: 0, shine: 0, near: 0, lean: 0, pulse: 0, age: 9, last: -9 }));
}

const lerp = (a, b, t) => a + (b - a) * t;
/** Portrait phone → desktop → landscape phone, by aspect ratio. */
export function fan(aspect) {
  const rows = [
    [0.587, { vp: -0.28, spread: 26, top: 0.84, side: 0.5 }],
    [1.6, { vp: -0.5, spread: 38, top: 0.87, side: 0.5 }],
    [2.16, { vp: -0.75, spread: 42, top: 0.83, side: 0.44 }],
  ];
  const a = Math.min(rows[2][0], Math.max(rows[0][0], aspect));
  const k = a <= rows[1][0] ? 0 : 1;
  const t = (a - rows[k][0]) / (rows[k + 1][0] - rows[k][0]);
  return Object.fromEntries(Object.keys(rows[0][1]).map((key) => [key, lerp(rows[k][1][key], rows[k + 1][1][key], t)]));
}

export const countFor = (width, aspect) => {
  const n = Math.min(MAX, Math.max(aspect > 1.9 ? 17 : 13, Math.round(width / 68)));
  return n % 2 ? n : n - 1;
};

/** Straight lines from one vanishing point under the page, cut off by an arch. */
export function layoutStrings(strings, aspect) {
  const F = fan(aspect);
  const n = strings.length;
  const max = (F.spread * Math.PI) / 180;
  strings.forEach((s, i) => {
    const u = (i / (n - 1)) * 2 - 1; // −1 … 1
    const th = u * max;
    s.u = u;
    s.dir = [Math.sin(th), Math.cos(th)];
    const arch = F.side + (F.top - F.side) * Math.sqrt(1 - (u * 0.97) ** 2);
    const start = (-0.04 - F.vp) / s.dir[1];
    const end = (arch - F.vp) / s.dir[1];
    s.from = [aspect / 2 + s.dir[0] * start, F.vp + s.dir[1] * start];
    s.len = end - start;
    s.bow = 0.006 * s.len * Math.sign(u);
  });
  return { ...F, max };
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
  s.vel += d * 14;
  s.energy = Math.min(1, s.energy + 0.4 + Math.abs(d) * 12);
  s.pulse = at;
  s.age = 0;
  s.last = t;
}

const W = 2 * Math.PI * 2.6;
export function stepStrings(strings, dt) {
  for (const s of strings) {
    for (let k = 0; k < MODES; k++) s.env[k] *= Math.exp(-DECAY[k] * dt);
    s.vel += (-W * W * s.sway - 2 * 1.9 * s.vel) * dt;
    s.sway += s.vel * dt;
    s.energy *= Math.exp(-1.05 * dt);
    s.shine += (s.energy - s.shine) * (1 - Math.exp(-28 * dt)); // the light swells, it never snaps
    s.age += dt;
  }
}
