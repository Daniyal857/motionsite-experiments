import { flags } from '../../src/lab/hooks.js';
// Procedural "Tikk" built from rounded boxes. Node names match the planned
// Blender/glTF upgrade (body, roll, slot_out, crank, led, eye_L, eye_R, pupil_L…).
import {
  Group, Mesh, CylinderGeometry, SphereGeometry, CircleGeometry, PlaneGeometry,
  MeshBasicNodeMaterial, MeshStandardNodeMaterial, DoubleSide,
} from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { uniform, uv, step, float, color, mix, smoothstep, normalWorld } from 'three/tsl';
import { COLORS, PAPER_SHADE } from './palette.js';

export const EYE_LAYER = 1;
const deg = Math.PI / 180;

export function buildMachine() {
  // Smooth shading so the dither has gradients to work with (toon bands left large flat areas).
  const toon = (hex) => new MeshStandardNodeMaterial({ color: hex, roughness: 0.75, metalness: 0 });
  const mats = {
    body: toon(COLORS.body),
    bodyDark: toon(COLORS.bodyDark),
    face: toon(COLORS.face),
    rubber: toon(COLORS.rubber),
    paper: toon(COLORS.paper),
    ink: new MeshBasicNodeMaterial({ color: COLORS.ink }),
  };
  const ledLevel = uniform(0.3);
  mats.led = new MeshBasicNodeMaterial();
  mats.led.colorNode = color(COLORS.led).mul(ledLevel.mul(0.75).add(0.25));

  const box = (name, [w, h, d], r, [x, y, z], mat) => {
    const m = new Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);
    m.name = name;
    m.position.set(x, y, z);
    return m;
  };

  // rig pivots at (0, 0.12, 0) so the whole machine sways from just above the feet.
  const rig = new Group();
  rig.name = 'rig';
  rig.position.set(0, 0.12, 0);
  const root = new Group(); // child offset so part positions stay in floor coordinates
  root.position.y = -0.12;
  rig.add(root);

  const body = box('body', [1.6, 2.0, 1.3], 0.22, [0, 1.12, 0], mats.body);
  root.add(body);
  // P5: a dark groove frame so the face plate reads under the dither.
  root.add(box('face_groove', [1.42, 1.76, 0.04], 0.16, [0, 1.14, 0.655], mats.rubber));
  root.add(box('face', [1.36, 1.7, 0.04], 0.14, [0, 1.14, 0.67], mats.face));

  const lid = new Group(); // roll housing yaws a little extra (wobbly lid)
  lid.name = 'roll_housing';
  lid.position.set(0, 2.3, -0.12);
  lid.add(box('housing', [1.3, 0.46, 0.9], 0.18, [0, 0, 0], mats.bodyDark));
  // P1: a lit roll that pokes out past both sides, with dark cores, so it reads as a roll.
  // Fake cylinder shading: cream on top, warm grey toward the front/bottom, so the dither
  // shows bands across the curve (a lit paper colour sat entirely on the white tone).
  const rollMat = new MeshBasicNodeMaterial();
  rollMat.colorNode = mix(color(PAPER_SHADE), color(COLORS.paper), smoothstep(0.2, 0.85, normalWorld.y));
  const roll = new Mesh(new CylinderGeometry(0.3, 0.3, 1.5, 40), rollMat);
  roll.name = 'roll';
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.06, 0); // centre y 2.36
  lid.add(roll);
  for (const sx of [-1, 1]) {
    const core = new Mesh(new CircleGeometry(0.1, 24), mats.ink);
    core.position.set(sx * 0.755, 0.06, 0);
    core.rotation.y = (sx * Math.PI) / 2;
    lid.add(core);
    const axle = new Mesh(new CylinderGeometry(0.05, 0.05, 0.06, 12), mats.ink);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(sx * 0.78, 0.06, 0);
    lid.add(axle);
  }
  // Paper lead: from the roll over the housing's front edge, down into the machine at 60°.
  const lead = new Mesh(new PlaneGeometry(0.8, 0.14), new MeshBasicNodeMaterial({ color: COLORS.paper, side: DoubleSide }));
  lead.name = 'paper_lead';
  lead.rotation.x = -30 * deg;
  lead.position.set(0, 0.17, 0.485);
  lid.add(lead);
  // Holiday party hat on the roll housing (dithered with the rest of the machine).
  const hat = new Group();
  hat.position.set(-0.4, 0.36, 0.1);
  hat.rotation.z = 0.6; // tipped toward the camera side so it stays in frame
  const cone = new Mesh(new CylinderGeometry(0.0, 0.18, 0.3, 20), toon('#E2483C'));
  cone.position.y = 0.15;
  const brim = new Mesh(new CylinderGeometry(0.22, 0.22, 0.06, 20), mats.paper);
  const pom = new Mesh(new SphereGeometry(0.07, 12, 8), mats.paper);
  pom.position.y = 0.31;
  hat.add(cone, brim, pom);
  hat.visible = flags.holiday;
  lid.add(hat);
  root.add(lid);

  root.add(box('slot_out', [1.0, 0.07, 0.1], 0.03, [0, 0.78, 0.66], mats.ink));
  root.add(box('lip', [1.1, 0.04, 0.16], 0.02, [0, 0.73, 0.73], mats.face)); // P6: a lit lower lip
  for (const [x, z] of [[-0.55, -0.42], [0.55, -0.42], [-0.55, 0.42], [0.55, 0.42]]) {
    root.add(box('foot', [0.3, 0.12, 0.3], 0.06, [x, 0.06, z], mats.rubber));
  }

  // Side crank: hub, arm, knob. crank.rotation.x spins it.
  const crank = new Group();
  crank.name = 'crank';
  crank.position.set(0.85, 1.25, 0);
  const hub = new Mesh(new CylinderGeometry(0.12, 0.12, 0.1, 24), mats.bodyDark);
  hub.rotation.z = Math.PI / 2;
  crank.add(hub);
  crank.add(box('crank_arm', [0.06, 0.42, 0.06], 0.03, [0.06, 0.18, 0], mats.bodyDark));
  const knob = new Mesh(new CylinderGeometry(0.07, 0.07, 0.14, 16), mats.face);
  knob.rotation.z = Math.PI / 2;
  knob.position.set(0.1, 0.38, 0);
  crank.add(knob);
  root.add(crank);

  const led = new Mesh(new SphereGeometry(0.06, 16, 12), mats.led);
  led.name = 'led';
  led.scale.setScalar(0.065 / 0.06);
  led.position.set(-0.6, 2.04, 0.665); // visible on the face corner, clear of the big eye
  led.layers.set(EYE_LAYER); // crisp, undithered
  root.add(led);

  // Eyes live on EYE_LAYER: rendered crisp, undithered, on top.
  const eyes = [
    makeEye('L', 0.32, [-0.34, 1.62, 0.7]),
    makeEye('R', 0.24, [0.38, 1.58, 0.7]),
  ];
  for (const e of eyes) root.add(e.group);

  // Ground contact shadow (dithered with the machine).
  const shadowMat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const d = uv().sub(0.5).length().mul(2);
  shadowMat.colorNode = color(COLORS.ink);
  shadowMat.opacityNode = float(1).sub(d).clamp(0, 1).pow(1.5).mul(0.9);
  const shadow = new Mesh(new PlaneGeometry(2.6, 1.9), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;

  return { rig, root, body, lid, crank, led, ledLevel, eyes, shadow, mats, slot: { y: 0.78, z: 0.71 } };
}

function makeEye(side, r, [x, y, z]) {
  const group = new Group();
  group.name = `eye_${side}`;
  group.position.set(x, y, z);

  const whiteMat = new MeshStandardNodeMaterial({ color: COLORS.eyeWhite, roughness: 0.45 });
  const white = new Mesh(new SphereGeometry(r, 48, 24), whiteMat);
  white.scale.z = 0.55;
  const front = r * 0.55;

  const pupilR = r * 0.42;
  const pupil = new Group();
  pupil.name = `pupil_${side}`;
  pupil.position.z = front + 0.004;
  const disc = new Mesh(new CircleGeometry(pupilR, 40), new MeshBasicNodeMaterial({ color: COLORS.ink }));
  // Fake specular: an offset highlight reads well and sells the glossy dome.
  const glint = new Mesh(new CircleGeometry(pupilR * 0.26, 20), new MeshBasicNodeMaterial({ color: '#ffffff' }));
  glint.position.set(-pupilR * 0.35, pupilR * 0.38, 0.002);
  pupil.add(disc, glint);

  // Lid: a body-coloured disc in front of the eye that wipes top → bottom.
  const close = uniform(0);
  const lidMat = new MeshBasicNodeMaterial({ color: COLORS.body, transparent: true, side: DoubleSide });
  lidMat.opacityNode = step(float(1).sub(close), uv().y);
  const lid = new Mesh(new CircleGeometry(r * 1.03, 48), lidMat);
  lid.position.z = front + 0.012;
  lid.renderOrder = 2;

  group.add(white, pupil, lid);
  group.traverse((o) => o.layers.set(EYE_LAYER));

  const maxOffset = r - pupilR - 0.015; // 0.171 / 0.124
  return { side, r, group, pupil, close, maxOffset, front };
}

export { deg };
