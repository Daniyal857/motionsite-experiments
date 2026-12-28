// The wall (one shader: relief letters in plaster, sunlight through leaves) and the plants on it
// (instanced blades and flowers that ask the life map how big they are).
import { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Vector3, Vector4 } from 'three/webgpu';
import { Fn, uniform, texture, attribute, positionGeometry, positionWorld, varying, vec2, vec3, vec4, float, floor, fract, sin, cos, abs, max, clamp, mix, dot, sqrt, normalize, smoothstep, length, Loop, If, Break, int, faceDirection } from 'three/tsl';
import { DEEP, BEVEL, rise } from './letters.js';

export const TILT = 0.52; // the wall is seen from a little below, so plants stand out from it
const SUN = new Vector3(-0.62, 0.6, 0.62).normalize();

const hash = (p) => {
  const a = fract(vec3(p.x, p.y, p.x).mul(0.1031));
  const b = a.add(dot(a, a.yzx.add(33.33)));
  return fract(b.x.add(b.y).mul(b.z));
};
const noise = (p) => {
  const i = floor(p);
  const f = fract(p);
  const w = f.mul(f).mul(f.mul(-2).add(3));
  return mix(mix(hash(i), hash(i.add(vec2(1, 0))), w.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), w.x), w.y);
};

export function createGarden({ shape, life, blades, flowers }) {
  const U = {
    view: uniform(new Vector4(1, 1, 0, 0)), // wide, tall
    time: uniform(0),
    wind: uniform(1),
    hand: uniform(new Vector3()), // x, y, strength
    fade: uniform(1),
  };
  const c = (h) => uniform(new Color(h));
  const C = { wall: c('#F3F1E8'), shade: c('#A9AFBA'), sun: c('#FFF1D8'), dark: c('#1B3A12'), leaf: c('#5E9A2A'), fresh: c('#CDE86A'), daisy: c('#FFFDF4'), poppy: c('#FF8E78'), deep: c('#D9503F'), eye: c('#7A2420'), corn: c('#93A8F5'), yolk: c('#FFB81F') };
  const sun = vec3(SUN.x, SUN.y, SUN.z);
  const uvOf = (p) => vec2(p.x.div(U.view.x).add(0.5), p.y.div(U.view.y).add(0.5));
  const far = (p) => texture(shape, uvOf(p)).level(0).r.sub(128 / 255).mul((255 / 127) * 0.08);
  const height = (p) => {
    const t = clamp(far(p).div(BEVEL), 0, 1).oneMinus();
    return sqrt(t.mul(t).oneMinus().max(0)).mul(DEEP);
  };
  // Sunlight through a tree somewhere behind us: two layers of soft holes, drifting.
  const dapple = (p) => {
    const sway = vec2(sin(U.time.mul(0.31)), sin(U.time.mul(0.23).add(1))).mul(0.05);
    const a = noise(p.mul(3.1).add(sway.mul(1.8)).add(3));
    const b = noise(vec2(p.x.mul(0.8).sub(p.y.mul(0.6)), p.x.mul(0.6).add(p.y.mul(0.8))).mul(8.5).add(sway.mul(6)).add(11));
    const d = noise(vec2(p.x.mul(0.5).add(p.y.mul(0.87)), p.y.mul(0.5).sub(p.x.mul(0.87))).mul(19).add(sway.mul(11)).add(23));
    return smoothstep(0.36, 0.52, a.mul(0.5).add(b.mul(0.32)).add(d.mul(0.18)));
  };

  // --- Wall ---
  const wall = new MeshBasicNodeMaterial();
  wall.depthWrite = false;
  wall.colorNode = Fn(() => {
    const p0 = positionWorld.xy;
    // Walk down the line of sight until it meets the relief.
    const z = float(DEEP).toVar();
    const lean = Math.tan(TILT);
    const N = 26;
    Loop({ start: int(0), end: int(N), type: 'int' }, () => {
      If(height(vec2(p0.x, p0.y.sub(z.mul(lean)))).greaterThanEqual(z), () => {
        Break();
      });
      z.subAssign(DEEP / N);
    });
    z.assign(max(z, 0));
    const p = vec2(p0.x, p0.y.sub(z.mul(lean))).toVar();
    const e = 0.0022;
    const r = vec2(p.x.mul(0.8).sub(p.y.mul(0.6)), p.x.mul(0.6).add(p.y.mul(0.8)));
    const grit = noise(r.mul(610)).sub(0.5).mul(0.8).add(noise(r.mul(190)).sub(0.5).mul(0.5));
    const n = normalize(vec3(height(p.sub(vec2(e, 0))).sub(height(p.add(vec2(e, 0)))).add(noise(r.mul(330)).sub(0.5).mul(0.0005)), height(p.sub(vec2(0, e))).sub(height(p.add(vec2(0, e)))).add(noise(r.mul(330).add(7)).sub(0.5).mul(0.0005)), 2 * e)).toVar();
    // Shadow of the letters, softer with distance.
    const open = float(1).toVar();
    Loop({ start: int(1), end: int(24), type: 'int' }, ({ i }) => {
      const t = float(i).add(hash(p.mul(1900)).sub(0.5)).mul(0.0059);
      const gap = z.add(sun.z.mul(t)).add(0.0025).sub(height(p.add(sun.xy.mul(t))));
      open.assign(open.min(clamp(gap.div(t.mul(0.16)).add(1), 0, 1)));
    });
    const grown = texture(life, uvOf(p)).level(0).r;
    const cast = texture(life, uvOf(p.add(vec2(SUN.x, SUN.y).mul(0.035)))).level(0).r;
    const bed = smoothstep(-0.03, 0.004, far(p));
    const near = smoothstep(-0.05, 0.0, far(p).add(z.mul(-0.6))).mul(smoothstep(0.02, 0, z)); // darkness in the corner where letter meets wall
    const lit = clamp(dot(n, sun), 0, 1).mul(open).mul(dapple(p).mul(0.78).add(0.22));
    const sky = n.z.mul(0.35).add(0.62).add(n.y.mul(0.12));
    const base = C.wall.mul(grit.mul(0.05).add(1));
    const col = base.mul(C.shade.mul(sky).mul(0.62).add(C.sun.mul(lit).mul(1.02))).toVar();
    col.mulAssign(near.mul(0.3).oneMinus());
    col.mulAssign(smoothstep(0.2, 0.8, cast).mul(bed).mul(0.4).oneMinus());
    col.assign(mix(col, C.dark.mul(1.15), smoothstep(0.3, 0.75, grown).mul(smoothstep(-0.004, 0.006, far(p))).mul(0.8)));
    return vec4(col.mul(U.fade), 1);
  })();
  const plane = new Mesh(new PlaneGeometry(1, 1), wall);
  plane.renderOrder = -1;

  // --- Shared by all plants ---
  const spot = attribute('spot', 'vec4'); // x, y, height of the wall there, when it sprouts
  const trait = attribute('trait', 'vec4'); // turn, size, kind or tint, lean
  const size = () => smoothstep(spot.w, spot.w.add(0.22), texture(life, uvOf(spot.xy)).level(0).r);
  const breeze = (p) => sin(U.time.mul(1.7).add(p.x.mul(7)).add(p.y.mul(4))).mul(0.6).add(sin(U.time.mul(3.1).add(p.x.mul(19))).mul(0.25)).mul(U.wind);
  const push = (p) => {
    const d = p.sub(U.hand.xy);
    const r = length(d);
    return d.div(r.add(0.001)).mul(smoothstep(0.13, 0.0, r)).mul(U.hand.z);
  };
  // Plants near the lit side of a letter are brighter than those on the far side, so it keeps its form.
  const lightOn = (p) => {
    const e = 0.016;
    const slope = vec2(height(p.sub(vec2(e, 0))).sub(height(p.add(vec2(e, 0)))), height(p.sub(vec2(0, e))).sub(height(p.add(vec2(0, e))))).div(DEEP);
    return dapple(p).mul(0.72).add(0.28).mul(clamp(dot(slope, vec2(SUN.x, SUN.y)).mul(0.62).add(0.92), 0.3, 1.5));
  };

  // --- Blades: a curved strip, wide at the foot ---
  const strip = new BufferGeometry();
  strip.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.42, 0.4, 0, 0.42, 0.4, 0, -0.26, 0.75, 0, 0.26, 0.75, 0, 0, 1, 0]), 3));
  strip.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  const grass = new MeshBasicNodeMaterial({ side: DoubleSide });
  const t = positionGeometry.y;
  grass.positionNode = Fn(() => {
    const g = size();
    const dir = vec2(cos(trait.x), sin(trait.x));
    const across = vec2(dir.y.negate(), dir.x);
    const bend = t.mul(t);
    const long = trait.y.mul(g);
    const out = dir.mul(trait.w.mul(t).add(bend.mul(trait.w).mul(0.7))).add(vec2(0.35, 0.12).mul(breeze(spot.xy)).mul(bend).mul(0.5)).add(push(spot.xy).mul(bend).mul(1.5));
    const q = spot.xy.add(out.mul(long)).add(across.mul(positionGeometry.x).mul(trait.y.mul(0.13).add(0.0014)).mul(g.mul(0.5).add(0.5)).mul(smoothstep(0, 0.05, g)));
    return vec3(q, spot.z.sub(0.002).add(long.mul(t).mul(bend.mul(-0.35).add(1))));
  })();
  grass.colorNode = Fn(() => {
    const tint = varying(trait.z);
    const h = varying(t);
    const p = varying(spot.xy);
    const foot = smoothstep(0, 0.8, h).mul(0.85).add(0.15);
    const hue = mix(mix(C.dark, C.leaf, smoothstep(0, 0.55, h.add(tint.mul(0.25)))), C.fresh, smoothstep(0.45, 1.15, h.mul(0.8).add(tint.mul(0.45))));
    const light = lightOn(p);
    return vec4(hue.mul(foot).mul(C.shade.mul(0.5).add(C.sun.mul(light).mul(1.15))).mul(U.fade), 1);
  })();

  // --- Flowers: eight petals round a button. Position = (along the petal, across it, which petal). ---
  const verts = [];
  const index = [];
  for (let k = 0; k < 8; k++) {
    const o = verts.length / 3;
    for (const a of [0.12, 0.45, 0.78, 1]) for (const b of [-1, 0, 1]) verts.push(a, b, k);
    for (let r = 0; r < 3; r++) for (let s = 0; s < 2; s++) index.push(o + r * 3 + s, o + r * 3 + s + 1, o + r * 3 + s + 3, o + r * 3 + s + 1, o + r * 3 + s + 4, o + r * 3 + s + 3);
  }
  const mid = verts.length / 3;
  verts.push(0, 0, 9);
  for (let k = 0; k <= 10; k++) verts.push(k / 10, 1, 9);
  for (let k = 0; k < 10; k++) index.push(mid, mid + 1 + k, mid + 2 + k);
  const head = new BufferGeometry();
  head.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
  head.setIndex(index);
  const bloom = new MeshBasicNodeMaterial({ side: DoubleSide });
  const isPoppy = () => smoothstep(0.5, 0.6, trait.z).mul(smoothstep(1.6, 1.5, trait.z));
  const isCorn = () => smoothstep(1.5, 1.6, trait.z);
  bloom.positionNode = Fn(() => {
    const g = size();
    const poppy = isPoppy();
    const corn = isCorn();
    const a = positionGeometry.x;
    const b = positionGeometry.y;
    const button = smoothstep(8.5, 8.6, positionGeometry.z);
    const R = trait.y.mul(g);
    const turn = trait.x.add(positionGeometry.z.mul(mix(float(Math.PI / 4), float((Math.PI * 2) / 5), poppy))); // coral has five petals, the others eight
    const wide = sin(a.pow(mix(float(0.9), float(1.5), corn)).mul(2.75)).add(0.06).mul(mix(mix(float(0.27), float(0.56), poppy), float(0.33), corn));
    const cup = a.mul(a).mul(mix(mix(float(0.16), float(0.72), poppy), float(0.42), corn)).add(g.oneMinus().mul(a).mul(1.2)); // petals open as it grows
    const spare = mix(float(1), smoothstep(4.6, 4.4, positionGeometry.z), poppy);
    const notch = poppy.mul(smoothstep(0.7, 1, a)).mul(b.abs().oneMinus()).mul(0.24).oneMinus();
    const flat = vec2(cos(turn), sin(turn)).mul(a).mul(notch).add(vec2(sin(turn).negate(), cos(turn)).mul(b).mul(wide));
    const petal = vec3(flat.mul(spare).mul(g.mul(0.45).add(0.55)), cup.sub(b.mul(b).mul(0.08)).add(mix(float(0), positionGeometry.z.mod(2).mul(0.06), poppy)));
    const ring = a.mul(6.2832);
    const dome = vec3(vec2(cos(ring), sin(ring)).mul(b).mul(mix(mix(float(0.27), float(0.23), poppy), float(0.24), corn)), mix(float(0.24), float(0.06), b));
    const h = mix(petal, dome, button);
    // The head looks toward the light and nods in the breeze.
    const nod = breeze(spot.xy).mul(0.006).mul(g);
    const lift = trait.w.mul(g);
    const at = vec3(spot.xy.add(vec2(-0.006, -0.012).mul(g)).add(push(spot.xy).mul(0.03)).add(vec2(nod, nod.mul(0.4))), spot.z.add(lift));
    const face = vec3(h.x, h.y.mul(0.93).add(h.z.mul(-0.28)), h.z.mul(0.95).add(h.y.mul(0.26)));
    return at.add(face.mul(R));
  })();
  bloom.colorNode = Fn(() => {
    const kind = varying(trait.z);
    const a = varying(positionGeometry.x);
    const b = varying(positionGeometry.y);
    const button = varying(smoothstep(8.5, 8.6, positionGeometry.z));
    const p = varying(spot.xy);
    const poppy = smoothstep(0.5, 0.6, kind).mul(smoothstep(1.6, 1.5, kind));
    const corn = smoothstep(1.5, 1.6, kind);
    const hue = mix(mix(C.daisy, mix(C.deep, C.poppy, smoothstep(0.2, 0.9, a)), poppy), C.corn, corn);
    const vein = abs(sin(b.mul(9))).mul(0.08);
    const petal = hue.mul(smoothstep(0, 0.75, a).mul(0.42).add(0.6)).mul(vein.oneMinus());
    const heart = mix(mix(C.yolk, C.eye, poppy), C.yolk.mul(1.02), corn).mul(b.mul(-0.35).add(1.05));
    const light = lightOn(p);
    return vec4(mix(petal, heart, button).mul(C.shade.mul(0.72).add(C.sun.mul(light).mul(0.86))).mul(U.fade), 1);
  })();

  const field = (shape_, material, n) => {
    const g = new InstancedBufferGeometry();
    g.index = shape_.index;
    g.setAttribute('position', shape_.getAttribute('position'));
    g.setAttribute('spot', new InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('trait', new InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.instanceCount = 0;
    const m = new Mesh(g, material);
    m.frustumCulled = false;
    return m;
  };
  const grassMesh = field(strip, grass, blades);
  const flowerMesh = field(head, bloom, flowers);

  /** Scatter seeds over the carved word. Returns the flowers, so they can ring when they open. */
  const sow = (carved, random, view) => {
    const box = { x: view.wide / 2, y0: 9, y1: -9 };
    for (let y = -view.tall / 2; y < view.tall / 2; y += 0.006) for (let x = -view.wide / 2; x < view.wide / 2; x += 0.012) if (carved.at(x, y) > 0) [box.y0, box.y1] = [Math.min(box.y0, y), Math.max(box.y1, y)];
    const taken = [];
    const scatter = (mesh, n, edge, make, apart) => {
      const S = mesh.geometry.getAttribute('spot');
      const T = mesh.geometry.getAttribute('trait');
      let k = 0;
      for (let tries = 0; k < n && tries < n * 40; tries++) {
        const x = (random() - 0.5) * view.wide;
        const y = box.y0 - 0.03 + random() * (box.y1 - box.y0 + 0.06);
        const d = carved.at(x, y);
        if (d < -edge || (d < 0 && random() < 0.55)) continue;
        const r = make(d, x, y);
        // Flowers keep their distance, so petals never cut through each other.
        if (apart) {
          if (taken.some((q) => Math.hypot(q.x - x, q.y - y) < (q.r + r[2]) * apart)) continue;
          taken.push({ x, y, r: r[2] });
        }
        S.setXYZW(k, x, y, rise(d), r[0]);
        T.setXYZW(k, r[1], r[2], r[3], r[4]);
        k++;
      }
      mesh.geometry.instanceCount = k;
      S.needsUpdate = T.needsUpdate = true;
      return k;
    };
    const scale = Math.min(1, Math.max(0.3, carved.size * 2.05)); // smaller words get finer plants, so letters stay open
    scatter(grassMesh, blades, -0.0016 * scale, // a hair of bare edge keeps the outline
      (d) => [0.04 + random() * 0.5, random() * 6.283, (0.009 + random() ** 2.2 * 0.021) * scale, random(), (0.3 + random() * 0.8) * Math.min(1, 0.35 + d / (0.016 * scale))]);
    const n = scatter(flowerMesh, flowers, -0.005 * scale, () => {
      const kind = random() < 0.5 ? 0 : random() < 0.42 ? 1 : 2;
      return [0.5 + random() * 0.27, random() * 6.283, (kind === 1 ? 0.0178 : kind === 2 ? 0.0135 : 0.0185) * (0.62 + random() * 0.7) * scale, kind, (0.012 + random() * 0.014) * scale];
    }, 0.86);
    const S = flowerMesh.geometry.getAttribute('spot');
    return Array.from({ length: n }, (_, i) => ({ x: S.getX(i), y: S.getY(i), at: S.getW(i) + 0.1, open: false }));
  };
  return { U, plane, grassMesh, flowerMesh, sow };
}
