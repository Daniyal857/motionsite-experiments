// Dibble's planet: geometry from primitives (docs/design/pocket-planet-concept.md).
import {
  Group, Mesh, IcosahedronGeometry, SphereGeometry, CapsuleGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, CircleGeometry,
  BoxGeometry, Sprite, SpriteNodeMaterial, AdditiveBlending, Vector3, Quaternion, Matrix4, MeshBasicNodeMaterial,
} from 'three/webgpu';
import { uv, length, exp, color, float, uniform, smoothstep } from 'three/tsl';
import { clay, atmosphere, sky, PALETTE, LIGHT } from './clay.js';

export const R = 1;
const deg = Math.PI / 180;
const _m = new Matrix4();

/** Orientation whose +y is `up` (unit) and +z faces `fwd` (projected onto the tangent plane). */
export function tangentQuat(up, fwd, out = new Quaternion()) {
  const f = fwd.clone().addScaledVector(up, -fwd.dot(up));
  if (f.lengthSq() < 1e-8) f.set(1, 0, 0).addScaledVector(up, -up.x);
  f.normalize();
  const r = new Vector3().crossVectors(up, f).normalize();
  _m.makeBasis(r, up, f);
  return out.setFromRotationMatrix(_m);
}

function ellipsoid(rx, ry, rz, mat, seg = 20) {
  const m = new Mesh(new SphereGeometry(1, seg, Math.round(seg * 0.7)), mat);
  m.scale.set(rx, ry, rz);
  return m;
}
const capsule = (r, len, mat) => new Mesh(new CapsuleGeometry(r, Math.max(len - 2 * r, 0.001), 4, 10), mat);

/** Places a child on the planet surface at unit direction `u` with heading `fwd`. */
export function placeOnPlanet(obj, u, fwd, lift = 0) {
  obj.position.copy(u).multiplyScalar(R + lift);
  tangentQuat(u, fwd, obj.quaternion);
}

export function buildWorld(rand, time, starBoost) {
  const root = new Group();
  const skyDome = new Mesh(new SphereGeometry(30, 32, 16), sky(time, starBoost));
  root.add(skyDome);

  const planet = new Group(); // spins
  planet.name = 'planet';
  root.add(planet);

  const ground = new Mesh(new IcosahedronGeometry(R, 12), clay(PALETTE.planet, { w: 0.3, terminator: 0.3, jitter: 0.006, haze: 0.4 }));
  ground.name = 'ground';
  planet.add(ground);

  const randDir = () => new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
  const up = new Vector3(0, 1, 0);

  // Soil patches: flattened clay caps.
  const soilMat = clay(PALETTE.soil, { w: 0.3, terminator: 0.3, jitter: 0.004 });
  for (let i = 0; i < 5; i++) {
    const u = randDir();
    const a = (8 + rand() * 6) * deg;
    const p = ellipsoid(Math.sin(a), 0.012, Math.sin(a), soilMat, 24);
    placeOnPlanet(p, u, up, -0.004);
    planet.add(p);
  }
  // Pebbles.
  const pebbleMat = clay(PALETTE.pebble, { w: 0.3, terminator: 0.3, jitter: 0.003 });
  for (let i = 0; i < 9; i++) {
    const s = 0.02 + rand() * 0.03;
    const p = ellipsoid(s, s * 0.6, s * 0.8, pebbleMat, 10);
    placeOnPlanet(p, randDir(), up, s * 0.3);
    planet.add(p);
  }
  // Moss tufts (glow at night through halo sprites).
  const mossMat = clay(PALETTE.moss, { w: 0.4, terminator: 0.3, jitter: 0.003 });
  const glowNodes = [];
  const halos = [];
  const haloStrength = uniform(0);
  const haloMat = new SpriteNodeMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false });
  {
    const r = length(uv().sub(0.5)).mul(2);
    haloMat.colorNode = color(PALETTE.glow);
    haloMat.opacityNode = exp(r.mul(r).mul(-9)).mul(haloStrength);
  }
  for (let i = 0; i < 14; i++) {
    const tuft = new Group();
    for (let k = 0; k < 3; k++) {
      const s = 0.015 + rand() * 0.01;
      const b = ellipsoid(s, s * 0.9, s, mossMat, 10);
      b.position.set((rand() - 0.5) * 0.04, s * 0.6, (rand() - 0.5) * 0.04);
      tuft.add(b);
    }
    const halo = new Sprite(haloMat);
    halo.scale.setScalar(0.07);
    halo.position.y = 0.03;
    tuft.add(halo);
    halos.push(halo);
    const u = randDir();
    placeOnPlanet(tuft, u, up);
    tuft.userData.u = u;
    planet.add(tuft);
    glowNodes.push(tuft);
  }

  // Burrow (home): dark disc + raised rim, and a soil mound used when digging.
  // Home near the upper limb, so Dibble reads in profile against the sky.
  const burrowU = new Vector3(0.12, 0.82, 0.56).normalize();
  const burrow = new Group();
  const hole = new Mesh(new CircleGeometry(0.06, 24), new MeshBasicNodeMaterial({ color: PALETTE.ink }));
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.004;
  const rim = new Mesh(new TorusGeometry(0.06, 0.012, 8, 24), soilMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.006;
  const mound = ellipsoid(0.08, 0.04, 0.08, soilMat, 16);
  mound.scale.setScalar(0.0001);
  burrow.add(hole, rim);
  placeOnPlanet(burrow, burrowU, up);
  planet.add(burrow);

  const atm = new Mesh(new SphereGeometry(1.12, 64, 32), atmosphere(1));
  root.add(atm);

  const dibble = buildDibble();
  planet.add(dibble.root);
  planet.add(mound);

  const dial = buildDial();
  root.add(dial.root);

  return { root, planet, ground, atm, dibble, burrowU, mound, halos, haloStrength, glowNodes, dial, soilMat };
}

function buildDibble() {
  const furMat = clay(PALETTE.fur, { boil: true });
  const bellyMat = clay(PALETTE.belly, { boil: true });
  const noseMat = clay(PALETTE.nose, { boil: true });
  const glossNose = clay(PALETTE.nose, { boil: true, glossy: true });
  const inkMat = clay(PALETTE.ink, { jitter: 0 });
  const scarfMat = clay(PALETTE.scarf, { boil: true, w: 0.5 });

  const root = new Group(); // placed on the planet (position + tangent frame)
  root.name = 'dibble';
  const lean = new Group(); // lean / tumble / burrow sink
  root.add(lean);
  const body = new Group(); // squash, breathing, shake
  lean.add(body);

  const torso = ellipsoid(0.11, 0.125, 0.1, furMat, 24);
  torso.position.set(0, 0.14, 0);
  body.add(torso);
  const belly = ellipsoid(0.07, 0.08, 0.02, bellyMat, 16);
  belly.position.set(0, 0.12, 0.088);
  body.add(belly);
  // Snout: capsule tilted 15° down from forward, plus the glossy tip.
  const snout = new Group();
  snout.position.set(0, 0.165, 0.095);
  const sn = capsule(0.02, 0.055, noseMat);
  sn.rotation.x = Math.PI / 2 + 15 * deg;
  sn.position.set(0, -0.007, 0.025);
  const tip = ellipsoid(0.016, 0.016, 0.016, glossNose, 12);
  tip.position.set(0, -0.014, 0.053);
  snout.add(sn, tip);
  body.add(snout);
  for (const sx of [-1, 1]) {
    const eye = ellipsoid(0.014, 0.004, 0.004, inkMat, 8);
    eye.position.set(sx * 0.032, 0.2, 0.088);
    eye.rotation.z = sx * 10 * deg;
    body.add(eye);
  }
  const paws = [-1, 1].map((sx) => {
    const g = new Group();
    g.position.set(sx * 0.105, 0.105, 0.04);
    const disc = new Mesh(new CylinderGeometry(0.035, 0.035, 0.01, 16), noseMat);
    disc.rotation.x = 60 * deg;
    g.add(disc);
    for (let k = -1; k <= 1; k++) {
      const c = capsule(0.005, 0.012, bellyMat);
      c.position.set(k * 0.016, 0.02, 0.03);
      c.rotation.x = 60 * deg;
      g.add(c);
    }
    body.add(g);
    return g;
  });
  const feet = [-1, 1].map((sx) => {
    const f = ellipsoid(0.03, 0.015, 0.04, noseMat, 10);
    f.position.set(sx * 0.05, 0.015, 0.02);
    body.add(f);
    return f;
  });
  const tail = new Mesh(new ConeGeometry(0.012, 0.03, 8), furMat);
  tail.position.set(0, 0.09, -0.1);
  tail.rotation.x = -60 * deg;
  body.add(tail);
  // Scarf loop + a 4-link tail chain (each link rotates relative to the previous).
  const scarf = new Mesh(new TorusGeometry(0.078, 0.018, 8, 24), scarfMat);
  scarf.position.set(0, 0.205, 0);
  scarf.rotation.x = Math.PI / 2 + 8 * deg;
  body.add(scarf);
  const chain = [];
  let parent = new Group();
  parent.position.set(0.05, 0.2, -0.06);
  body.add(parent);
  for (let i = 0; i < 4; i++) {
    const link = new Group();
    const piece = ellipsoid(0.015, 0.0175, 0.004, scarfMat, 8);
    piece.position.y = -0.0175;
    link.add(piece);
    parent.add(link);
    chain.push(link);
    const next = new Group();
    next.position.y = -0.035;
    link.add(next);
    parent = next;
  }

  // Blob shadow (on the ground, outside the lean group).
  const shadowMat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const d = length(uv().sub(0.5)).mul(2);
  const shadowAlpha = uniform(0.35);
  shadowMat.colorNode = color(PALETTE.ink);
  shadowMat.opacityNode = float(1).sub(smoothstep(0.6, 1, d)).mul(shadowAlpha);
  const shadow = new Mesh(new CircleGeometry(0.12, 24), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.003;
  root.add(shadow);

  return { root, lean, body, snout, paws, feet, chain, shadow, shadowAlpha, scarf };
}

export function buildSprout() {
  const mat = clay(PALETTE.sprout, { jitter: 0.002 });
  const budMat = clay(PALETTE.bud, { jitter: 0.002 });
  const root = new Group();
  const links = [];
  let parent = root;
  for (let i = 0; i < 4; i++) {
    const g = new Group();
    const c = capsule(0.008, 0.03 + 0.016, mat);
    c.position.y = 0.015;
    g.add(c);
    parent.add(g);
    links.push(g);
    const next = new Group();
    next.position.y = 0.03;
    g.add(next);
    parent = next;
  }
  const leaves = [-1, 1].map((s) => {
    const l = ellipsoid(0.035, 0.004, 0.015, mat, 10);
    l.position.set(s * 0.03, 0, 0);
    l.rotation.z = s * 25 * deg;
    parent.add(l);
    return l;
  });
  const bud = ellipsoid(0.014, 0.014, 0.014, budMat, 10);
  bud.position.y = 0.012;
  parent.add(bud);
  const top = parent;
  return { root, links, leaves, bud, top };
}

function buildDial() {
  const knobMat = clay('#C9A27E', { w: 0.4, jitter: 0.003 });
  const baseMat = clay('#8A6A55', { w: 0.4, jitter: 0.003 });
  const root = new Group();
  root.name = 'dial';
  const base = new Mesh(new CylinderGeometry(0.27, 0.27, 0.03, 40), baseMat);
  root.add(base);
  const knob = new Group();
  knob.position.y = 0.065;
  const cyl = new Mesh(new CylinderGeometry(0.22, 0.22, 0.1, 40), knobMat);
  knob.add(cyl);
  for (let i = 0; i < 12; i++) {
    const r = new Mesh(new BoxGeometry(0.02, 0.1, 0.02), knobMat);
    const a = (i / 12) * Math.PI * 2;
    r.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    knob.add(r);
  }
  const nub = ellipsoid(0.03, 0.03, 0.03, clay(PALETTE.scarf, { jitter: 0.002 }), 12);
  nub.position.set(0, 0.06, -0.15);
  knob.add(nub);
  root.add(knob);
  const stopCols = ['#FFB86B', '#FFE2B8', '#FF9E6B', '#5B3FA8', '#2A1F5C'];
  stopCols.forEach((c, i) => {
    const dot = ellipsoid(0.015, 0.01, 0.015, clay(c, { jitter: 0 }), 8);
    const a = (-90 + i * 72) * deg;
    dot.position.set(Math.cos(a) * 0.245, 0.02, Math.sin(a) * 0.245);
    root.add(dot);
  });
  root.rotation.x = 0.5;
  return { root, knob, cyl };
}

export { LIGHT, deg };
