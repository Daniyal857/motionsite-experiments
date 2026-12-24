// Eye physics: aim spring + "googly" loose pupil.
//
// 1. Aim: the cursor's point on a gaze plane in front of the machine is turned into a
//    direction in each eye's local frame; its x/y give a 2D pupil target, clamped to a
//    disc of radius maxOffset. A spring (ζ, ω₀) smooths it: that is where the eye *wants* to look.
// 2. Googly: the pupil is a small mass in a disc. It is pulled toward the aim point by
//    an under-damped spring, pulled down by gravity, pushed by the head's acceleration
//    (a pseudo-force in the accelerating frame) and bounces off the rim with restitution e.
import { Vector3, Matrix4, Quaternion } from 'three/webgpu';
import { Spring2 } from '../../src/lab/spring.js';
import { MOTION } from './palette.js';

const _m = new Matrix4();
const _q = new Quaternion();
const _v = new Vector3();
const _c = new Vector3();

export class EyeRig {
  constructor(eye, { reduced }) {
    this.eye = eye;
    this.reduced = reduced;
    this.aim = new Spring2(reduced ? MOTION.aimReduced : MOTION.aim);
    this.p = { x: 0, y: 0 }; // pupil position (eye-local units)
    this.v = { x: 0, y: 0 };
    this.prevCenter = null;
    this.prevVel = new Vector3();
    this.accel = new Vector3();
    this.dilate = 1;
  }

  reset() {
    this.aim.snap(0, 0);
    this.p.x = this.p.y = this.v.x = this.v.y = 0;
    this.prevCenter = null;
    this.prevVel.set(0, 0, 0);
    this.accel.set(0, 0, 0);
  }

  /** target: world-space point the eye looks at. dt: fixed sub-step. */
  step(target, dt) {
    const { eye } = this;
    const g = eye.group;
    g.updateWorldMatrix(true, false);
    _c.setFromMatrixPosition(g.matrixWorld);

    // World → eye-local direction (rotation only).
    _q.setFromRotationMatrix(_m.extractRotation(g.matrixWorld)).invert();
    _v.copy(target).sub(_c).normalize().applyQuaternion(_q);
    const gain = 1.7; // how far the pupil travels per unit of direction
    let tx = _v.x * gain * eye.maxOffset;
    let ty = _v.y * gain * eye.maxOffset;
    const len = Math.hypot(tx, ty);
    const max = eye.maxOffset;
    if (len > max) (tx *= max / len), (ty *= max / len);
    this.aim.setTarget(tx, ty);
    this.aim.step(dt);
    const ax = this.aim.x.value;
    const ay = this.aim.y.value;

    if (this.reduced) {
      this.p.x = ax;
      this.p.y = ay;
      return;
    }

    // Head acceleration from finite differences of the eye centre (world), in eye space.
    if (this.prevCenter) {
      const vel = _v.copy(_c).sub(this.prevCenter).divideScalar(dt);
      this.accel.copy(vel).sub(this.prevVel).divideScalar(dt);
      this.prevVel.copy(vel);
    } else {
      this.prevCenter = new Vector3();
    }
    this.prevCenter.copy(_c);
    const G = MOTION.googly;
    const a = _v.copy(this.accel).multiplyScalar(-G.inherit);
    const al = a.length();
    if (al > 40) a.multiplyScalar(40 / al); // keep shakes lively, not explosive
    a.y -= G.gravity;
    a.applyQuaternion(_q);

    const w = G.omega;
    const fx = w * w * (ax - this.p.x) - 2 * G.zeta * w * this.v.x + a.x;
    const fy = w * w * (ay - this.p.y) - 2 * G.zeta * w * this.v.y + a.y;
    this.v.x += fx * dt;
    this.v.y += fy * dt;
    this.p.x += this.v.x * dt;
    this.p.y += this.v.y * dt;

    // Rim collision: clamp to the disc and reflect the outward velocity.
    const r = Math.hypot(this.p.x, this.p.y);
    if (r > max) {
      const nx = this.p.x / r;
      const ny = this.p.y / r;
      this.p.x = nx * max;
      this.p.y = ny * max;
      const vn = this.v.x * nx + this.v.y * ny;
      if (vn > 0) {
        this.v.x -= (1 + G.restitution) * vn * nx;
        this.v.y -= (1 + G.restitution) * vn * ny;
      }
    }
  }

  apply(scale = 1) {
    const { pupil } = this.eye;
    pupil.position.x = this.p.x;
    pupil.position.y = this.p.y;
    pupil.scale.setScalar(scale * this.dilate);
  }
}
