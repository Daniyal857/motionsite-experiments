// The sky garden (docs/design/play-features.md §3): three species by latitude, three stages each.
// Every part of every plant goes into six instanced meshes, so a full garden costs six draw calls.
import { InstancedMesh, SphereGeometry, CylinderGeometry, Matrix4, Quaternion, Vector3, Euler, DoubleSide, PlaneGeometry, MeshBasicNodeMaterial, AdditiveBlending } from 'three/webgpu';
import { uv, length, exp, color, uniform } from 'three/tsl';
import { clay } from './clay.js';
import { tangentQuat, R, deg } from './world.js';

export const SPECIES = {
  daisy: { name: 'daisy-cup', where: 'near the equator', hz: 330, glow: '#FFE27A' },
  puff: { name: 'puff-ball', where: 'in the middle', hz: 392, glow: '#FFB3D1' },
  bell: { name: 'frost-bell', where: 'near the pole', hz: 523, glow: '#BDE8FF' },
};
export const ZONE = { mid: Math.sin(25 * deg), pole: Math.sin(60 * deg) }; // |y| of the unit direction
export const speciesAt = (u) => (Math.abs(u.y) >= ZONE.pole ? 'bell' : Math.abs(u.y) >= ZONE.mid ? 'puff' : 'daisy');
export const MAX = 12;
// How each species answers the five dial stops (dawn, noon, dusk, night, deep night).
export const OPEN = { daisy: [0.5, 1, 0.3, 0, 0], puff: [0, 0, 0.3, 1, 1], bell: [0, 0, 0.3, 1, 1] };
export const GLOW = [0, 0, 0.2, 1, 1.3];
const SIZE = 1.55; // larger than the spec, so a bloom reads on a phone
export const HEIGHT = 0.13 * SIZE;

const S = new Vector3();
const Q = new Quaternion();
const E = new Euler();
const P = new Vector3();
const local = new Matrix4();
const out = new Matrix4();
/** parent · translate(x, y, z) · rotate(rx, ry, rz) */
const node = (parent, x, y, z, rx = 0, ry = 0, rz = 0) =>
  new Matrix4().multiplyMatrices(parent, local.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(1, 1, 1)));

const BUMPS = Array.from({ length: 10 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 10;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r];
});

export function buildGarden(planet) {
  const ball = new SphereGeometry(1, 12, 9);
  const stemGeo = new CylinderGeometry(1, 1, 1, 7);
  stemGeo.translate(0, 0.5, 0);
  const bellGeo = new SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const batch = (geo, hex, max, side) => {
    const mat = clay(hex, { jitter: 0, w: 0.45, fill: true });
    if (side) mat.side = side;
    const m = new InstancedMesh(geo, mat, max);
    m.count = 0;
    m.frustumCulled = false;
    planet.add(m);
    return m;
  };
  const N = MAX + 4; // a few may be wilting while new ones grow
  const B = {
    stem: batch(stemGeo, '#A8D46F', N * 4),
    leaf: batch(ball, '#8FC45E', N * 2),
    cream: batch(ball, '#F6F1E4', N * 6),
    gold: batch(ball, '#F2C14E', N),
    pink: batch(ball, '#F2A7C3', N * 11),
    blue: batch(bellGeo, '#7DB8E0', N, DoubleSide),
  };
  const put = (b, m, x, y, z, sx, sy, sz) => {
    out.multiplyMatrices(m, local.compose(P.set(x, y, z), Q.identity(), S.set(sx, sy, sz)));
    b.setMatrixAt(b.count++, out);
  };
  // Soft halos: one instanced quad per species, turned to the camera on the CPU.
  const strength = {};
  const halos = {};
  for (const [k, sp] of Object.entries(SPECIES)) {
    strength[k] = uniform(0);
    const mat = new MeshBasicNodeMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false });
    const r = length(uv().sub(0.5)).mul(2);
    mat.colorNode = color(sp.glow);
    mat.opacityNode = exp(r.mul(r).mul(-7)).mul(strength[k]);
    halos[k] = new InstancedMesh(new PlaneGeometry(1, 1), mat, N);
    halos[k].frustumCulled = false;
    planet.add(halos[k]);
  }

  const FWD = new Vector3(0, 0, 1);
  const base = new Matrix4();
  const head = new Vector3();
  function drawPlant(p, t, sway) {
    const wilt = p.wiltAt === null ? 0 : Math.min(1, (t - p.wiltAt) / 0.6);
    const sink = p.wiltAt === null ? 0 : Math.max(0, Math.min(1, (t - p.wiltAt - 0.5) / 0.4));
    const g = Math.max(0.001, p.grow.value * p.pop.value) * SIZE * (1 - sink * 0.6);
    const drink = p.drink.value;
    base.compose(P.copy(p.u).multiplyScalar(R - sink * 0.1), tangentQuat(p.u, FWD, Q), S.set(g / Math.sqrt(drink), g * drink, g / Math.sqrt(drink)));
    const { species, stage } = p;
    const open = p.open.value;
    const link = stage === 1 ? 0.028 : species === 'puff' ? 0.018 : 0.025;
    const thick = stage === 1 ? 0.008 : species === 'puff' ? 0.01 : 0.0065;
    const droop = species === 'bell' && stage > 1 ? [0, 0.15, 0.6, 0.95] : [0, 0, 0, 0];
    let m = base;
    for (let k = 0; k < 4; k++) {
      m = node(m, 0, k ? link : 0, 0, p.bendF.value * (0.2 + 0.1 * k) + droop[k] + wilt * wilt * 0.3, 0, p.bendR.value * (0.2 + 0.1 * k) + p.wiggle(t));
      put(B.stem, m, 0, 0, 0, thick, link * 1.12, thick);
      if (stage > 1 && k === 1) for (const s of [-1, 1]) put(B.leaf, node(m, s * 0.018, 0, 0, 0, 0, s * 0.5), 0, 0, 0, 0.02, 0.003, 0.009);
    }
    const tip = node(m, 0, link, 0);
    if (stage === 1) {
      for (const s of [-1, 1]) put(B.leaf, node(tip, s * 0.028, 0, 0, 0, 0, s * 25 * deg), 0, 0, 0, 0.033, 0.004, 0.014);
      put(B.gold, tip, 0, 0.01, 0, 0.013, 0.013, 0.013);
    } else if (species === 'daisy') {
      if (stage === 2) put(B.cream, tip, 0, 0.012, 0, 0.013, 0.019, 0.013);
      else {
        for (let k = 0; k < 6; k++) put(B.cream, node(tip, 0, 0.004, 0, (15 + 58 * open) * deg, k * 60 * deg), 0, 0.028, 0, 0.0145, 0.028, 0.005);
        put(B.gold, tip, 0, 0.008, 0, 0.014, 0.012, 0.014);
      }
    } else if (species === 'puff') {
      const r = (stage === 2 ? 0.02 : 0.037) * (1 + 0.14 * open);
      put(B.pink, tip, 0, r * 0.8, 0, r, r, r);
      if (stage === 3) for (const [x, y, z] of BUMPS) put(B.pink, tip, x * r, r * 0.8 + y * r, z * r, r * 0.27, r * 0.27, r * 0.27);
    } else {
      // The bell hangs straight down from the bent tip, whatever the stem does.
      head.setFromMatrixPosition(tip);
      const hang = local.compose(head, tangentQuat(p.u, FWD, Q), S.set(g, g, g)).clone();
      const h = node(hang, 0, 0, 0, sway * open * 8 * deg, 0, sway * open * 5 * deg);
      if (stage === 2) put(B.blue, h, 0, -0.022, 0, 0.012, 0.022, 0.012);
      else {
        put(B.blue, h, 0, -0.036, 0, 0.027, 0.036, 0.027);
        put(B.cream, h, 0, -0.038, 0, 0.007, 0.007, 0.007);
      }
    }
    return tip;
  }

  /** Rebuilds the instances. `pulse` 0…1 is the slow night beat; `sway` −1…1 swings the bells;
   *  `facing` is the camera's rotation in the planet's frame. */
  function draw(plants, t, { pulse, sway, facing }) {
    for (const b of Object.values(B)) b.count = 0;
    for (const k of Object.keys(SPECIES)) (halos[k].count = 0), (strength[k].value = 0.55 + 0.35 * pulse);
    for (const p of plants.slice(-N)) {
      // (never more than the meshes can hold)
      const tip = drawPlant(p, t, sway);
      if (p.stage < 3 || p.glow.value < 0.02 || p.wiltAt !== null) continue;
      const h = halos[p.species];
      const size = (p.species === 'daisy' ? 0.19 : 0.24) * Math.min(1.3, p.glow.value);
      head.setFromMatrixPosition(tip);
      head.addScaledVector(p.u, 0.012);
      h.setMatrixAt(h.count++, out.compose(head, facing, S.set(size, size, size)));
    }
    for (const b of [...Object.values(B), ...Object.values(halos)]) {
      b.visible = b.count > 0;
      b.instanceMatrix.needsUpdate = true;
    }
  }
  return { draw };
}
