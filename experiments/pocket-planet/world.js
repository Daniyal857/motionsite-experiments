import { flags } from '../../src/lab/hooks.js';
// Dibble's planet: geometry from primitives (docs/design/pocket-planet-concept.md).
import {
  Group, Mesh, IcosahedronGeometry, SphereGeometry, CapsuleGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, CircleGeometry,
  BoxGeometry, Sprite, SpriteNodeMaterial, AdditiveBlending, Vector3, Quaternion, Matrix4, MeshBasicNodeMaterial, InstancedMesh, Object3D, DoubleSide,
} from 'three/webgpu';
import { uv, length, exp, color, float, uniform, smoothstep, mix, normalize, positionLocal, mx_noise_float } from 'three/tsl';
import { clay, atmosphere, sky, PALETTE, LIGHT } from './clay.js';

export const R = 1;
const deg = Math.PI / 180;
const _m = new Matrix4();

/** Orientation whose +y is `up` (unit) and +z faces `fwd` (projected onto the tangent plane). */
export function tangentQuat(up, fwd, out = new Quaternion()) {
  const f = fwd.clone().addScaledVector(up, -fwd.dot(up));
  if (f.lengthSq() < 1e-8) {
    // Degenerate (fwd ∥ up): use the world axis least aligned with up.
    const a = Math.abs(up.x) < 0.6 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
    f.copy(a).addScaledVector(up, -a.dot(up));
  }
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

  // Latitude zones (they decide what grows): meadow, a lighter middle band, and white frost caps.
  const lat = normalize(positionLocal).y.abs().add(mx_noise_float(positionLocal.mul(5)).mul(0.03));
  const zones = mix(
    mix(color(PALETTE.planet), color('#9CC284'), smoothstep(0.37, 0.47, lat)),
    mix(color('#B8D4E3'), color('#D3E6F0'), smoothstep(0.875, 0.9, lat)), // a slightly bluer rim
    smoothstep(0.86, 0.88, lat),
  );
  const ground = new Mesh(new IcosahedronGeometry(R, 12), clay(PALETTE.planet, { base: zones, w: 0.3, terminator: 0.45, sat: 1.5, jitter: 0.014, freq: 2.5, haze: 0.65 }));
  ground.name = 'ground';
  planet.add(ground);

  const randDir = () => new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
  const up = new Vector3(0, 1, 0);

  // Soil patches: flattened clay caps.
  const soilMat = clay(PALETTE.soil, { w: 0.3, terminator: 0.3, jitter: 0.004 });
  for (let i = 0; i < 5; i++) {
    // Spherical caps hugging the surface (flat discs stuck out as planks at the limb).
    const u = randDir();
    const a = (8 + rand() * 6) * deg;
    const cap = new Mesh(new SphereGeometry(R + 0.006, 32, 8, 0, Math.PI * 2, 0, a), soilMat);
    tangentQuat(u, up, cap.quaternion);
    planet.add(cap);
  }
  // Pebbles.
  const pebbleMat = clay(PALETTE.pebble, { w: 0.3, terminator: 0.3, jitter: 0.003 });
  const dummy = new Object3D();
  const pebbles = new InstancedMesh(new SphereGeometry(1, 10, 7), pebbleMat, 9);
  for (let i = 0; i < 9; i++) {
    const s = 0.02 + rand() * 0.03;
    placeOnPlanet(dummy, randDir(), up, s * 0.3);
    dummy.scale.set(s, s * 0.6, s * 0.8);
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
  }
  planet.add(pebbles);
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
  // Tufts: one instanced mesh of 42 blobs; 9 of 14 tufts on the camera-facing hemisphere so
  // night has visible "fireflies".
  const blobs = new InstancedMesh(new SphereGeometry(1, 10, 7), mossMat, 42);
  let bi = 0;
  for (let i = 0; i < 14; i++) {
    const u = randDir();
    if (i < 9) u.z = Math.abs(u.z) + 0.3;
    u.normalize();
    const frame = new Object3D();
    placeOnPlanet(frame, u, up);
    frame.updateMatrix();
    for (let k = 0; k < 3; k++) {
      const s = 0.015 + rand() * 0.01;
      dummy.position.set((rand() - 0.5) * 0.04, s * 0.6, (rand() - 0.5) * 0.04);
      dummy.quaternion.identity();
      dummy.scale.set(s, s * 0.9, s);
      dummy.updateMatrix();
      blobs.setMatrixAt(bi++, frame.matrix.clone().multiply(dummy.matrix));
    }
    const halo = new Sprite(haloMat);
    halo.scale.setScalar(0.1);
    halo.position.copy(u).multiplyScalar(R + 0.03);
    planet.add(halo);
    halos.push(halo);
    glowNodes.push(halo);
  }
  planet.add(blobs);

  // Burrow (home): dark disc + raised rim, and a soil mound used when digging.
  // Home on the upper front hemisphere (~35° from the top toward the camera), so we see his face.
  const burrowU = new Vector3(0.2, 0.7, 0.68).normalize(); // home faces the camera (Designer R2-1)
  const burrow = new Group();
  const hole = new Mesh(new CircleGeometry(0.06, 24), new MeshBasicNodeMaterial({ color: PALETTE.ink }));
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.004;
  const rim = new Mesh(new TorusGeometry(0.06, 0.012, 8, 24), soilMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.004;
  // The mound's shape lives on its child, so scaling the group 0 → 1 never overwrites it
  // (that made it ~12× too big); max radius 0.07.
  const mound = new Group();
  mound.add(ellipsoid(0.07, 0.035, 0.07, soilMat, 16));
  mound.scale.setScalar(0.0001);
  burrow.add(hole, rim);
  placeOnPlanet(burrow, burrowU, up);
  planet.add(burrow);

  // A little holiday fir tree beside the burrow; its star glows at night.
  const tree = new Group();
  const treeMat = clay('#3F7A4A', { w: 0.4, jitter: 0.004 });
  [[0.11, 0.1, 0.06], [0.085, 0.09, 0.12], [0.06, 0.08, 0.175]].forEach(([r, h, y]) => {
    const c = new Mesh(new ConeGeometry(r, h, 16), treeMat);
    c.position.y = y;
    tree.add(c);
  });
  const trunk = new Mesh(new CylinderGeometry(0.018, 0.022, 0.05, 10), clay('#8A5A3C', { jitter: 0.002 }));
  trunk.position.y = 0.02;
  tree.add(trunk);
  const star = ellipsoid(0.022, 0.022, 0.012, clay('#F6E27A', { jitter: 0 }), 8);
  star.position.y = 0.235;
  tree.add(star);
  const starHalo = new Sprite(haloMat);
  starHalo.scale.setScalar(0.14);
  starHalo.position.y = 0.235;
  tree.add(starHalo);
  halos.push(starHalo);
  // ≥ 0.35 rad from home and off the camera-side arc, so it never hides Dibble (Designer N1).
  const treeU = new Vector3(-0.45, 0.85, 0.25).normalize(); // ~0.8 rad from home, upper left, behind his line of sight
  placeOnPlanet(tree, treeU, up);
  tree.visible = flags.holiday;
  planet.add(tree);
  // Baubles: plucked moons become festive clay ornaments with a little cap.
  const bauble = (hex) => {
    const g = new Group();
    g.add(ellipsoid(0.05, 0.05, 0.05, clay(hex, { w: 0.4, jitter: 0.002, glossy: true }), 16));
    const capM = new Mesh(new CylinderGeometry(0.014, 0.014, 0.018, 10), clay('#C9BBA8', { jitter: 0 }));
    capM.position.y = 0.055;
    g.add(capM);
    return g;
  };

  const atm = new Mesh(new SphereGeometry(1.08, 64, 32), atmosphere(1));
  root.add(atm);

  const dibble = buildDibble();
  planet.add(dibble.root);
  planet.add(mound);

  const dial = buildDial();
  root.add(dial.root);

  return { root, planet, ground, atm, dibble, burrowU, mound, halos, haloStrength, glowNodes, dial, soilMat, bauble, treeU };
}

function buildDibble() {
  const furMat = clay(PALETTE.fur, { boil: true, fill: true });
  const bellyMat = clay(PALETTE.belly, { boil: true, fill: true });
  const noseMat = clay(PALETTE.nose, { boil: true, fill: true });
  const glossNose = clay(PALETTE.nose, { boil: true, glossy: true, fill: true });
  const inkMat = clay(PALETTE.ink, { jitter: 0 });
  const scarfMat = clay(PALETTE.scarf, { boil: true, w: 0.5, fill: true });

  const root = new Group(); // placed on the planet (position + tangent frame)
  root.name = 'dibble';
  const lean = new Group(); // lean / tumble / burrow sink
  lean.scale.setScalar(1.2); // R2-1: reads at phone size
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
  const scarf = new Mesh(new TorusGeometry(0.078, 0.022, 8, 24), scarfMat);
  scarf.position.set(0, 0.175, 0);
  scarf.rotation.x = Math.PI / 2 + 15 * deg; // tilted forward-down: a scarf, not a headband
  body.add(scarf);
  // Holiday hat: a red clay cone with a white brim and a pompom, a little askew.
  const hat = new Group();
  hat.position.set(0.01, 0.245, -0.005);
  hat.rotation.set(-0.25, 0, 0.32);
  const cone = new Mesh(new ConeGeometry(0.07, 0.14, 18), clay('#C8323C', { boil: true }));
  cone.position.y = 0.07;
  const brim = new Mesh(new TorusGeometry(0.068, 0.018, 8, 20), clay('#F3E6CF', { boil: true, w: 0.5 }));
  brim.rotation.x = Math.PI / 2;
  const pom = ellipsoid(0.026, 0.026, 0.026, clay('#F3E6CF', { boil: true, w: 0.5 }), 10);
  pom.position.set(0.035, 0.135, 0);
  hat.add(cone, brim, pom);
  hat.visible = flags.holiday;
  body.add(hat);

  const chain = [];
  let parent = new Group();
  parent.position.set(-0.07, 0.17, -0.03); // hangs from his right shoulder (camera side)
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

  // Leaf-cup for watering, held in front in both paws.
  const cup = new Group();
  cup.position.set(0, 0.15, 0.17);
  const bowl = new Mesh(new SphereGeometry(0.045, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clay('#7FA86E', { boil: true, fill: true }));
  bowl.scale.y = 0.7;
  bowl.material.side = DoubleSide;
  const water = new Mesh(new CircleGeometry(0.041, 18), new MeshBasicNodeMaterial({ color: '#8FC7D0' }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.006;
  cup.add(bowl, water);
  cup.visible = false;
  body.add(cup);

  return { root, lean, body, snout, paws, feet, chain, shadow, shadowAlpha, scarf, cup };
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
  const knobMat = clay('#C9BBA8', { w: 0.4, jitter: 0.003 });
  const ridgeMat = clay('#B4724E', { w: 0.4, jitter: 0.002 });
  const baseMat = clay('#8A6A55', { w: 0.4, jitter: 0.003 });
  const root = new Group();
  root.name = 'dial';
  const base = new Mesh(new CylinderGeometry(0.27, 0.27, 0.03, 40), baseMat);
  root.add(base);
  const knob = new Group();
  knob.position.y = 0.085;
  const cyl = new Mesh(new CylinderGeometry(0.22, 0.22, 0.14, 40), knobMat);
  knob.add(cyl);
  const ridges = new InstancedMesh(new BoxGeometry(0.02, 0.14, 0.02), ridgeMat, 12);
  const d2 = new Object3D();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    d2.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    d2.updateMatrix();
    ridges.setMatrixAt(i, d2.matrix);
  }
  knob.add(ridges);
  const nub = ellipsoid(0.03, 0.03, 0.03, clay(PALETTE.scarf, { jitter: 0.002 }), 12);
  nub.position.set(0, 0.08, -0.15);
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
  root.scale.setScalar(0.73); // ~120 px on a 1440×900 screen
  return { root, knob, cyl };
}

export { LIGHT, deg };
