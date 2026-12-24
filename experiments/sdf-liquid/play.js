// Jelly drum and shape stamps (docs/design/play-features.md §4), as pure functions of time.
// Every tap and stamp is stored with its start time and evaluated analytically, so any moment can
// be drawn directly. Also a CPU copy of the SDF, to find where a finger touches the liquid.
import { Vector3 } from 'three/webgpu';

export const SHAPES = ['star', 'heart', 'cube', 'ring'];
export const RIPPLE = { A: 0.035, k: 14, w: 18, decay: 3, life: 1.5, max: 4 };
const T = { inhale: 0.2, pour: 1.2, morph: 0.9, hold: 3, melt: 1, part: 0.8 }; // part: the blob lets go again
const REDUCED = { inhale: 0, pour: 0.3, morph: 0.3, hold: 3, melt: 0.3, part: 0 };
export const IRI = [0.9, 0.55, 0, 0.3]; // iridescence offset per shape
const c01 = (v) => Math.min(1, Math.max(0, v));
const inOut = (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2);

export function createPlay({ reduced }) {
  const D = reduced ? REDUCED : T;
  const P = {
    ripples: [], // { at: Vector3, t0, amp }
    jiggles: [], // { t0, amp }: the whole body squashes and rings like jelly
    stamp: null, // { cur, prev, t0, lead, dur, s0 }
  };
  P.tap = (t, at, amp = 1) => {
    if (!reduced) P.ripples = [...P.ripples.filter((r) => t - r.t0 < RIPPLE.life).slice(-(RIPPLE.max - 1)), { at: at.clone(), t0: t, amp }];
    P.jiggles = [...P.jiggles.slice(-3), { t0: t, amp: 0.06 * amp }];
  };
  P.times = (st = P.stamp) => {
    const full = st.t0 + st.lead + st.dur;
    return { pour: st.t0 + st.lead, full, melt: full + D.hold, end: full + D.hold + D.melt + D.part };
  };
  /** Pour into shape `i`. During a stamp it goes straight from shape to shape. */
  P.pourInto = (t, i) => {
    const now = P.at(t);
    if (now.active && now.s > 0.02) {
      const st = P.stamp;
      if (st.cur === i && t < P.times().full) return; // already on its way
      if (st.cur === i && now.s === 1) return void (st.t0 = t - st.lead - st.dur); // same shape: hold again
      P.stamp = { cur: i, prev: st.cur, t0: t, lead: 0, dur: D.morph, s0: now.s };
    } else P.stamp = { cur: i, prev: i, t0: t, lead: D.inhale, dur: D.pour, s0: 0 };
  };
  /** State at time t: s = how much of the shape, m = prev → cur, h = inhale, hold = 1 → 0. */
  P.at = (t) => {
    const st = P.stamp;
    const off = { active: false, s: 0, m: 1, h: 0, hold: 0, cur: st?.cur ?? 0, prev: st?.prev ?? 0 };
    if (!st || t < st.t0) return off;
    const k = P.times();
    if (t >= k.end) return off;
    const e = (reduced ? c01 : inOut)(c01((t - k.pour) / st.dur));
    const melt = c01((t - k.melt) / D.melt);
    const s = (st.s0 + (1 - st.s0) * e) * (1 - melt * (reduced ? 1 : melt));
    return { active: true, s, m: st.prev === st.cur ? 1 : e, h: reduced ? 0 : Math.max(st.s0, c01((t - st.t0) / (st.lead || 1))) ** 2 * (1 - inOut(c01((t - k.melt - D.melt * 0.8) / (D.part + D.melt * 0.2)))), hold: t < k.full ? 1 : c01(1 - (t - k.full) / D.hold), cur: st.cur, prev: st.prev };
  };
  /** Jelly squash: positive = wide and flat. */
  P.squash = (t) => {
    let j = 0;
    const all = P.stamp && !reduced ? [...P.jiggles, { t0: P.times().full, amp: 0.1 }] : P.jiggles;
    for (const g of all) {
      const e = t - g.t0;
      if (e < 0 || e > 2) continue;
      j += reduced ? g.amp * Math.max(0, 1 - e / 0.15) : g.amp * Math.exp(-4.2 * e) * Math.sin(13.4 * e);
    }
    return j;
  };
  /** Ripple uniforms: [x, y, z, phase], amplitude, front radius. */
  P.wave = (r, t) => {
    const e = t - r.t0;
    const on = e >= 0 && e < RIPPLE.life;
    return { phase: RIPPLE.w * e, amp: on ? r.amp * Math.exp(-RIPPLE.decay * e) * c01((RIPPLE.life - e) / 0.2) : 0, front: 0.15 + 1.9 * e };
  };
  return P;
}

// --- the same distance functions on the CPU -------------------------------------------------
const V = (x, y, z) => new Vector3(x, y, z);
const torus = (x, y, z, R, r) => Math.hypot(Math.hypot(x, z) - R, y) - r;
const box = (x, y, z, b, r) => {
  const q = [x, y, z].map((v) => Math.abs(v) - b + r);
  return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - r;
};
const star = (x, y, r, rf) => {
  const kx = 0.809016994375;
  const ky = -0.587785252292;
  x = Math.abs(x);
  for (const s of [1, -1]) {
    const d = 2 * Math.max(s * kx * x + ky * y, 0);
    x -= d * s * kx;
    y -= d * ky;
  }
  x = Math.abs(x);
  y -= r;
  const bx = rf * -ky;
  const by = rf * kx - 1;
  const h = Math.min(r, Math.max(0, (x * bx + y * by) / (bx * bx + by * by)));
  return Math.hypot(x - bx * h, y - by * h) * Math.sign(y * bx - x * by);
};
const heart = (x, y) => {
  x = Math.abs(x);
  if (y + x > 1) return Math.hypot(x - 0.25, y - 0.75) - Math.SQRT2 / 4;
  const m = 0.5 * Math.max(x + y, 0);
  return Math.sqrt(Math.min(x * x + (y - 1) ** 2, (x - m) ** 2 + (y - m) ** 2)) * Math.sign(x - y);
};
const puff = (d, z, r) => Math.hypot(Math.max(d + r, 0), z) - r - 0.03;
const rot = (a, b, t) => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)];

/** Distance and nearest primitive (0 sphere, 1 torus, 2 box, 3 = a stamped shape). */
export function distance(U, p) {
  let x = p.x - U.pull.value.x;
  let y = p.y - U.pull.value.y;
  let z = p.z;
  const [bx, by] = U.turn.value > 0.5 ? [-y, x] : [x, y];
  const { sphere: S, torus: O, box: B } = U;
  const d = [Math.hypot(bx - S.value.x, by - S.value.y, z - S.value.z) - 0.9];
  {
    const a = U.torusRot.value;
    const ty = by - O.value.y;
    const tz = z - O.value.z;
    d.push(torus(bx - O.value.x, ty * Math.cos(a) + tz * Math.sin(a), tz * Math.cos(a) - ty * Math.sin(a), 0.85, 0.28));
    const [qx, qz] = rot(bx - B.value.x, z - B.value.z, U.boxRot.value);
    d.push(box(qx, by - B.value.y, qz, 0.65, 0.18));
  }
  const k = Math.max(U.k.value, 1e-4);
  const smin = (a, b) => Math.min(a, b) - (Math.max(k - Math.abs(a - b), 0) / k) ** 2 * k * 0.25;
  let dist = smin(smin(d[0], d[1]), d[2]);
  let part = d.indexOf(Math.min(...d));
  const s = U.stamp.value;
  if (s > 0.001) {
    [x, z] = rot(x, z, U.sway.value);
    const shape = (i) => {
      if (i === 0) return puff(star(x, y, 1.12, 0.52), z, 0.36);
      if (i === 1) return puff(heart(x / 1.5, y / 1.5 + 0.57) * 1.5, z, 0.5);
      if (i === 2) {
        const [cy, cz] = rot(y, z, 0.45);
        const [cx, dz] = rot(x, cz, 0.6);
        return box(cx, cy, dz, 0.7, 0.18);
      }
      return torus(x, z, y, 0.85, 0.3);
    };
    const m = U.morph.value;
    dist = dist * (1 - s) + s * (shape(U.shapeA.value) * (1 - m) + shape(U.shapeB.value) * m);
    if (s > 0.5) part = 3;
  }
  return { dist, part };
}

/** Marches the camera ray through NDC (x, y). Returns { at, part } or null. */
export function touch(U, nx, ny) {
  const yaw = U.yaw.value;
  const pitch = U.pitch.value;
  const ro = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(U.dist.value);
  const f = ro.clone().negate().normalize();
  const r = V().crossVectors(f, V(0, 1, 0)).normalize();
  const u = V().crossVectors(r, f);
  const fov = Math.tan((35 * Math.PI) / 360);
  const rd = f.addScaledVector(r, nx * U.aspect.value * fov).addScaledVector(u, ny * fov).normalize();
  let t = Math.max(0, U.dist.value - 3.4);
  for (let i = 0; i < 90 && t < U.dist.value + 3.4; i++) {
    const p = ro.clone().addScaledVector(rd, t);
    const h = distance(U, p);
    if (h.dist < 0.012) return { at: p, part: h.part };
    t += h.dist * 0.85;
  }
  return null;
}
/** World position → NDC, for the on-screen rings. */
export function project(U, p) {
  const yaw = U.yaw.value;
  const pitch = U.pitch.value;
  const ro = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(U.dist.value);
  const f = ro.clone().negate().normalize();
  const r = V().crossVectors(f, V(0, 1, 0)).normalize();
  const u = V().crossVectors(r, f);
  const d = p.clone().sub(ro);
  const w = d.dot(f) * Math.tan((35 * Math.PI) / 360);
  return [d.dot(r) / w / U.aspect.value, d.dot(u) / w];
}
/** Where a primitive sits in the world (the choreography turns 90° in portrait). */
export function centreOf(U, part) {
  const c = [U.sphere, U.torus, U.box][part].value;
  const p = U.turn.value > 0.5 ? V(c.y, -c.x, c.z) : c.clone();
  return p.add(V(U.pull.value.x, U.pull.value.y, 0));
}
