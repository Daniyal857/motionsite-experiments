// Damped springs with the designer-friendly parameterisation:
//   ζ (zeta): damping ratio. <1 overshoots, 1 = critically damped (fastest, no overshoot), >1 creeps.
//   ω₀ (omega): natural angular frequency in rad/s. Settle time ≈ 4 / (ζ·ω₀) seconds.
// x'' = ω₀²(target − x) − 2ζω₀·x'   (semi-implicit Euler: stable for UI-sized steps)

export class Spring {
  constructor({ zeta = 1, omega = 12, value = 0 } = {}) {
    this.zeta = zeta;
    this.omega = omega;
    this.value = value;
    this.velocity = 0;
    this.target = value;
  }
  step(dt) {
    const { zeta, omega } = this;
    const a = omega * omega * (this.target - this.value) - 2 * zeta * omega * this.velocity;
    this.velocity += a * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
  snap(v = this.target) {
    this.value = this.target = v;
    this.velocity = 0;
  }
}

/** Same spring on a 2-vector ({x, y}). */
export class Spring2 {
  constructor(opts = {}) {
    this.x = new Spring(opts);
    this.y = new Spring(opts);
  }
  setTarget(x, y) {
    this.x.target = x;
    this.y.target = y;
  }
  step(dt) {
    this.x.step(dt);
    this.y.step(dt);
  }
  snap(x, y) {
    this.x.snap(x);
    this.y.snap(y);
  }
}
