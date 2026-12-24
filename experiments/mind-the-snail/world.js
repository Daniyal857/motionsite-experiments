import { flags } from '../../src/lab/hooks.js';
// Gus and his leaf, built from primitives. Every material is a flat "paper" material:
// 3 cel tones from N·L (no lighting model), and its layer ID written to alpha for the
// cut-edge / drop-shadow post pass (transparent + NoBlending so alpha is stored as is).
import {
  Group, Mesh, Vector3, CapsuleGeometry, SphereGeometry, CylinderGeometry, CanvasTexture, SRGBColorSpace, TorusGeometry, CircleGeometry, ShapeGeometry, Shape, PlaneGeometry,
  MeshBasicNodeMaterial, NoBlending, DoubleSide, BoxGeometry,
} from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  float, color, mix, step, dot, normalize, vec3, normalWorld, normalLocal, positionLocal, length, atan, log, fract, min, uniform, max, smoothstep,
} from 'three/tsl';
import { TONES, COLORS, ID, LIGHT, CEL } from './palette.js';

const deg = Math.PI / 180;
const L = normalize(vec3(...LIGHT));

/** Flat paper material: 3 cel tones (hard bands at CEL thresholds) or one colour. */
export function paper(tones, id, extra = {}) {
  const m = new MeshBasicNodeMaterial({ transparent: true, blending: NoBlending, depthWrite: true, ...extra });
  if (Array.isArray(tones)) {
    const ndl = dot(normalWorld, L).mul(0.5).add(0.5); // wrap so the shadow side isn't black
    const band = (t) => smoothstep(t - 0.01, t + 0.01, ndl);
    m.colorNode = mix(mix(color(tones[0]), color(tones[1]), band(CEL[0])), color(tones[2]), band(CEL[1]));
  } else {
    m.colorNode = color(tones);
  }
  m.opacityNode = float(id);
  return m;
}

function leafShape(len, wid) {
  // A pointed leaf outline along x.
  const s = new Shape();
  s.moveTo(-len / 2, 0);
  s.bezierCurveTo(-len * 0.25, wid * 0.62, len * 0.2, wid * 0.6, len / 2, 0);
  s.bezierCurveTo(len * 0.2, -wid * 0.6, -len * 0.25, -wid * 0.62, -len / 2, 0);
  return s;
}

// --- shell stickers (docs/design/play-features.md §2.2) ---
export const SHELL = { r: 0.78, scale: [1.0, 0.95, 0.78], y: 0.76, tilt: -12 * deg };
// Eight spots on the camera-facing side of the shell (its own xy), chosen by search: never on the
// marigold spiral (0.15 clear of it), ≥ 0.4 apart. Ordered roughly along the spiral.
const SLOTS = [[0.22, 0.02], [0.08, 0.42], [-0.36, 0.48], [-0.6, 0.06], [-0.5, -0.34], [-0.18, -0.58], [0.22, -0.54], [0.54, -0.3]];
export const stickerSlots = SLOTS.map(([x, y]) => {
  const z = Math.sqrt(SHELL.r ** 2 - x * x - y * y);
  const [sx, sy, sz] = SHELL.scale;
  const n = new Vector3(x / sx, y / sy, z / sz).normalize();
  const axis = new Vector3(0, 0, 1);
  const pos = new Vector3(x * sx, y * sy, z * sz).applyAxisAngle(axis, SHELL.tilt);
  n.applyAxisAngle(axis, SHELL.tilt);
  pos.y += SHELL.y;
  return { pos: pos.addScaledVector(n, 0.018), n, along: Math.atan2(y, x) };
});
export const STICKERS = ['dot', 'star', 'stripe', 'leaf'];
export function buildSticker(kind) {
  const g = new Group();
  const add = (shape, hex, id = ID.shell + 0.035) => g.add(new Mesh(new ShapeGeometry(shape, 20), paper(hex, id, { side: DoubleSide })));
  const s = new Shape();
  if (kind === 'dot') {
    s.absarc(0, 0, 0.085, 0, Math.PI * 2);
    add(s, '#F08A6C');
  } else if (kind === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.052 : 0.115;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    add(s, '#FFF8EC');
  } else if (kind === 'stripe') {
    s.absarc(0.085, 0, 0.04, -Math.PI / 2, Math.PI / 2);
    s.absarc(-0.085, 0, 0.04, Math.PI / 2, Math.PI * 1.5);
    add(s, '#9FD8C4');
  } else {
    add(leafShape(0.21, 0.17), '#8DB678');
    const rib = new Shape();
    rib.moveTo(-0.08, -0.006);
    rib.lineTo(0.08, -0.004);
    rib.lineTo(0.08, 0.004);
    rib.lineTo(-0.08, 0.006);
    add(rib, COLORS.vein, ID.shell + 0.04);
    g.children[1].position.z = 0.004;
  }
  return g;
}

export function buildWorld() {
  const world = new Group();

  // Far leaves: upright cutouts in two depth layers (parallax comes from the camera).
  const far = [];
  const farDefs = [
    { tones: TONES.farLeafA, id: ID.farA, x: -3.2, y: 1.6, z: -5, rot: 28, len: 6.5, wid: 2.2 },
    { tones: TONES.farLeafB, id: ID.farB, x: 3.4, y: 2.2, z: -3.2, rot: -22, len: 5.5, wid: 1.9 },
    { tones: TONES.farLeafB, id: ID.farB, x: -5.5, y: -0.2, z: -3.4, rot: -8, len: 4.6, wid: 1.6 },
  ];
  for (const d of farDefs) {
    const m = new Mesh(new ShapeGeometry(leafShape(d.len, d.wid), 24), paper(d.tones, d.id, { side: DoubleSide }));
    m.position.set(d.x, d.y, d.z);
    m.rotation.z = d.rot * deg;
    m.userData.baseY = d.y;
    world.add(m);
    far.push(m);
  }

  // Main leaf: a broad flat leaf Gus sits on (top surface at y = 0), tilted toward the camera.
  const leaf = new Group();
  leaf.name = 'leaf';
  // The leaf body is shifted right so its pointed left tip shows near the left edge (F8).
  const leafBody = new Group();
  leafBody.position.x = 2.9;
  leaf.add(leafBody);
  const leafMesh = new Mesh(new ShapeGeometry(leafShape(13, 3.4), 48), paper(TONES.leaf, ID.leaf, { side: DoubleSide }));
  leafMesh.rotation.x = -Math.PI / 2;
  leafBody.add(leafMesh);
  // Midrib and side veins, raised 0.01 (one tone).
  const veinMat = paper(COLORS.vein, ID.leaf);
  const rib = new Mesh(new BoxGeometry(11.5, 0.004, 0.05), veinMat);
  rib.position.y = 0.01;
  leafBody.add(rib);
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue;
    for (const side of [-1, 1]) {
      const v = new Mesh(new BoxGeometry(1.3 - Math.abs(i) * 0.08, 0.004, 0.03), veinMat);
      v.position.set(i * 1.0 + 0.35 * side * 0, 0.01, side * 0.45);
      v.rotation.y = side * -38 * deg;
      v.position.x = i * 1.0 + 0.3;
      leafBody.add(v);
    }
  }
  world.add(leaf);

  const gus = buildGus();
  leaf.add(gus.root);

  const bunting = buildBunting('HAPPY HOLIDAYS');
  bunting.root.visible = flags.holiday;
  world.add(bunting.root);

  return { world, far, leaf, gus, bunting };
}

// Holiday bunting: cut-paper flags with letters, strung on a sagging line behind Gus.
function buildBunting(text) {
  const root = new Group();
  root.name = 'bunting';
  const colors = ['#D9444B', '#F2C14E', '#3E5BA9', '#6E9A5B'];
  const flags = [];
  const letters = [...text];
  const n = letters.length;
  letters.forEach((ch, i) => {
    if (ch === ' ') return;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = colors[i % colors.length];
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#FFF8EC';
    g.font = 'bold 64px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ch, 64, 44);
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    const mat = new MeshBasicNodeMaterial({ map: tex, transparent: true, blending: NoBlending, depthWrite: true, side: DoubleSide });
    mat.opacityNode = float(ID.farB + 0.05 + (i % 2) * 0.01); // its own layer: cut edges + shadows
    const tri = new Shape();
    tri.moveTo(-0.17, 0);
    tri.lineTo(0.17, 0);
    tri.lineTo(0, -0.38);
    tri.closePath();
    const geo = new ShapeGeometry(tri);
    // Map the triangle onto the letter canvas (top edge = canvas top).
    const uvA = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let k = 0; k < uvA.count; k++) uvA.setXY(k, (pos.getX(k) + 0.17) / 0.34, 1 + pos.getY(k) / 0.38);
    const flag = new Mesh(geo, mat);
    const u = i / (n - 1);
    const x = -4.35 + u * 6.15; // first flag clears the left edge
    const sag = 0.55 * 4 * u * (1 - u);
    flag.position.set(x, 2.35 - sag, -1.6);
    flag.userData.phase = i * 0.7;
    root.add(flag);
    flags.push(flag);
  });
  // The string: thin segments between flags.
  const stringMat = paper('#5A5246', ID.farB + 0.04);
  for (let k = 0; k < 24; k++) {
    const u0 = k / 24;
    const u1 = (k + 1) / 24;
    const p0 = new Vector3(-4.6 + u0 * 6.4, 2.35 - 0.55 * 4 * u0 * (1 - u0), -1.62);
    const p1 = new Vector3(-4.6 + u1 * 6.4, 2.35 - 0.55 * 4 * u1 * (1 - u1), -1.62);
    const seg = new Mesh(new CylinderGeometry(0.008, 0.008, p0.distanceTo(p1), 4), stringMat);
    seg.position.copy(p0).add(p1).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    root.add(seg);
  }
  return { root, flags };
}

function capsule(r, len, mat, segs = 10, capSegs = 6, heightSegs = 1) {
  // CapsuleGeometry's length is the straight middle section, along y.
  return new Mesh(new CapsuleGeometry(r, Math.max(len - 2 * r, 0.001), capSegs, segs, heightSegs), mat);
}

function buildGus() {
  const mats = {
    skin: paper(TONES.skin, ID.head),
    foot: paper(TONES.skin, ID.foot),
    skinDark: paper(TONES.skinDark, ID.foot),
    feeler: paper(TONES.skinDark, ID.head),
    shellDark: paper(TONES.shellDark, ID.shell),
    stalk: paper(TONES.skin, ID.stalk),
    blush: paper(COLORS.blush, ID.head),
  };

  // Shell with a marigold log-spiral stripe r = 0.06·e^(0.32θ), in the shell's local xy.
  const shellMat = paper(TONES.shell, ID.shell);
  const sheen = uniform(-9); // x of the band; −9 = off
  {
    const ndl = dot(normalWorld, L).mul(0.5).add(0.5);
    const band = (t) => smoothstep(t - 0.01, t + 0.01, ndl);
    const tone = (tt) => mix(mix(color(tt[0]), color(tt[1]), band(0.3)), color(tt[2]), band(0.72));
    const p = positionLocal.xy;
    const r = max(length(p), 1e-3);
    const theta = atan(p.y, p.x);
    const u = log(r.div(0.06)).div(0.32).sub(theta).div(Math.PI * 2);
    const f = fract(u);
    const onStripe = float(1).sub(step(0.09, min(f, float(1).sub(f)))).mul(step(0.0, positionLocal.z));
    // The "proud" sheen: a white band that sweeps across when all eight spots are filled.
    const band8 = float(1).sub(smoothstep(0.1, 0.16, positionLocal.x.add(positionLocal.y.mul(0.4)).sub(sheen).abs()));
    shellMat.colorNode = mix(mix(tone(TONES.shell), tone(TONES.stripe), onStripe), color('#FFFFFF'), band8.mul(0.35));
  }

  const root = new Group(); // creeps along x on the leaf
  root.name = 'gus';

  const foot = new Group(); // scaled by "extension"
  foot.name = 'foot';
  const footMesh = capsule(0.34, 1.9, mats.foot, 16);
  footMesh.rotation.z = Math.PI / 2;
  footMesh.scale.set(0.45, 1, 1); // flatten (capsule is along local y → world x after rotation)
  footMesh.position.set(-0.6, 0.15, 0);
  // Tapered tail (F5): the last 0.6 u narrows to r 0.14 and lifts 0.04.
  const tail = capsule(0.14, 0.75, mats.foot, 12);
  tail.rotation.z = Math.PI / 2 + 4 * deg;
  tail.scale.set(0.7, 1, 1.4);
  tail.position.set(0.55, 0.11, 0);
  foot.add(tail);
  const skirt = new Mesh(new RoundedBoxGeometry(2.3, 0.05, 0.8, 2, 0.025), mats.skinDark);
  skirt.position.set(-0.35, 0.03, 0);
  foot.add(footMesh, skirt);
  root.add(foot);

  // Shell group pivots on its contact point so it can rock on the leaf.
  const shellPivot = new Group();
  shellPivot.name = 'shell';
  shellPivot.position.set(0.15, 0.06, 0);
  const shell = new Mesh(new SphereGeometry(0.78, 48, 32), shellMat);
  shell.scale.set(...SHELL.scale);
  shell.position.set(0, SHELL.y, 0);
  shell.rotation.z = SHELL.tilt;
  // Aperture rim, turned 35° toward the camera so it reads as an ellipse, not a bar.
  const rim = new Mesh(new TorusGeometry(0.38, 0.05, 10, 40), mats.shellDark);
  rim.position.set(-0.56, 0.4, 0.12);
  rim.rotation.y = 55 * deg;
  rim.visible = false; // read as a 'drip' from the side camera; the shell edge + cut line is enough
  shellPivot.add(shell, rim);
  root.add(shellPivot);

  // Head: a capsule tilted up 35° from −x, pivoting at its base (−1.25, 0.20).
  const head = new Group();
  head.name = 'head';
  head.position.set(-1.25, 0.2, 0);
  const headTilt = new Group();
  headTilt.rotation.z = 48 * deg; // capsule along +y → points toward −x, raised 42° above horizontal
  // One capsule r 0.33 whose top cap sits where the old crown sphere did (rounder head top, sign-off N1).
  // A separate crown sphere poked through the neck and showed as a flat light quad when he pitched down (T3b).
  const neck = capsule(0.33, 1.02, mats.skin, 32, 12);
  neck.position.y = 0.3; // top cap centre at 0.48, like the old crown
  headTilt.add(neck);
  // Holiday: a tiny paper party hat, slightly askew.
  const hat = new Group();
  hat.position.set(0.3, 0.56, 0); // on the back of the crown, clear of the stalks
  hat.scale.setScalar(1.35);
  hat.rotation.z = -63 * deg; // undo the head's 48° tilt, plus a jaunty 15° lean back
  const cone = new Mesh(new CylinderGeometry(0.0, 0.17, 0.36, 18), paper(['#B8323A', '#D9444B', '#F07A7A'], ID.head + 0.02));
  cone.position.y = 0.18;
  const pom = new Mesh(new SphereGeometry(0.055, 12, 8), paper(['#E9E0D0', '#FFF8EC', '#FFFFFF'], ID.head + 0.02));
  pom.position.y = 0.37;
  hat.add(cone, pom);
  hat.visible = flags.holiday;
  headTilt.add(hat);
  head.add(headTilt);
  // Lower feelers (F3): two straight capsules at the front of the head, 35° down.
  for (const sz of [-1, 1]) {
    const f = capsule(0.035, 0.13, mats.feeler);
    f.position.set(-0.6, 0.24, sz * 0.09); // on the lower face, pointing down-left
    f.rotation.z = (90 + 35) * deg;
    head.add(f);
  }
  root.add(head);

  // Eye-stalks: 3 tapered capsule segments each, nested so each rotates relative to the last.
  const stalks = [
    // Segments ~30 % longer than the concept (0.26 / 0.22) so the stalks read as the main idea.
    makeStalk('L', 0.34, [0.05, 0.042, 0.034], 0.13, [-0.42, 0.5, 0.1], mats.stalk),
    makeStalk('R', 0.29, [0.05, 0.042, 0.034], 0.11, [-0.14, 0.58, -0.1], mats.stalk),
  ];
  for (const s of stalks) head.add(s.root);

  return { root, foot, shellPivot, shell, sheen, head, stalks, mats };
}

function makeStalk(side, segLen, radii, eyeR, rootPos, mat) {
  const root = new Group();
  root.name = `stalk_${side}`;
  root.position.set(...rootPos);
  const segs = [];
  let parent = root;
  for (let i = 0; i < 3; i++) {
    const g = new Group(); // rotates; its child mesh points along +y
    const m = capsule(radii[i], segLen + radii[i] + 0.012, mat, 8); // +0.012 overlap hides joint seams
    m.position.y = segLen / 2;
    g.add(m);
    parent.add(g);
    const next = new Group(); // the next joint; its y moves with the segment's length
    next.position.y = segLen;
    g.add(next);
    segs.push({ group: g, mesh: m, next });
    parent = next;
  }
  // Eyeball at the tip: a flat white disc look (eye-white + a shade crescent) and a loose pupil.
  const eye = new Group();
  eye.name = `eye_${side}`;
  parent.add(eye);
  const eyeMat = new MeshBasicNodeMaterial({ transparent: true, blending: NoBlending, depthWrite: true });
  const crescent = step(0.62, dot(normalLocal, normalize(vec3(0.5, -0.6, 0.6))));
  eyeMat.colorNode = mix(color(COLORS.eyeWhite), color(COLORS.eyeShade), crescent);
  eyeMat.opacityNode = float(ID.eye);
  const ball = new Mesh(new SphereGeometry(eyeR, 32, 20), eyeMat);
  eye.add(ball);
  const pupilR = eyeR * 0.52; // B1: bigger so it reads from the front
  const pupil = new Group();
  pupil.position.z = eyeR * 0.98;
  const pmat = paper(COLORS.pupil, ID.eye + 0.015);
  const disc = new Mesh(new CircleGeometry(pupilR, 24), pmat);
  const glint = new Mesh(new CircleGeometry(pupilR * 0.22, 12), paper('#FFFFFF', ID.eye + 0.025)); // under the 0.03 edge threshold
  glint.position.set(-pupilR * 0.35, pupilR * 0.35, 0.002);
  pupil.add(disc, glint);
  eye.add(pupil);
  const maxOffset = eyeR - pupilR - 0.01; // 0.0615 / 0.0505
  return { side, root, segs, segLen, eye, pupil, eyeR, maxOffset };
}

export { deg, uniform };
