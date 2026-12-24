// Background glyph field on a Canvas 2D layer behind the WebGL canvas.
// A smooth animated scalar field + a per-cell random threshold (stochastic, so it
// shimmers organically), plus a glow around the cursor and a ripple ring on landing.
// Updates at 12 fps on purpose (stepped look); static under reduced motion.
const RAMP = ' .·:-=+*#%';
const CELL = 12;

// Smooth 2D value noise with quintic interpolation (P10: no blocky patches).
function makeNoise(rand) {
  const N = 256;
  const perm = new Uint8Array(N * 2);
  const vals = new Float32Array(N);
  for (let i = 0; i < N; i++) (perm[i] = i), (vals[i] = rand());
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < N; i++) perm[N + i] = perm[i];
  const q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const X = xi & 255;
    const Y = yi & 255;
    const v00 = vals[perm[X + perm[Y]]];
    const v10 = vals[perm[X + 1 + perm[Y]]];
    const v01 = vals[perm[X + perm[Y + 1]]];
    const v11 = vals[perm[X + 1 + perm[Y + 1]]];
    const u = q(xf);
    const v = q(yf);
    return (v00 * (1 - u) + v10 * u) * (1 - v) + (v01 * (1 - u) + v11 * u) * v;
  };
}

export class GlyphField {
  constructor(parent, { rand, reduced }) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'glyphs';
    this.canvas.setAttribute('aria-hidden', 'true');
    parent.prepend(this.canvas);
    this.g = this.canvas.getContext('2d');
    this.reduced = reduced;
    this.rand = rand;
    this.noise = makeNoise(rand);
    this.last = -1;
    this.pointer = null; // CSS px
    this.ripple = null; // { x, y, t0 }
    this.opacity = 1;
    // Colours from #2A2F38 (faint) to #4A5260 (bright): contrast stays ≤ 2.2:1 on #0B0D10.
    this.styles = Array.from({ length: RAMP.length }, (_, i) => {
      const k = i / (RAMP.length - 1);
      const mix = (a, b) => Math.round(a + (b - a) * k);
      return `rgb(${mix(0x2a, 0x4a)} ${mix(0x2f, 0x52)} ${mix(0x38, 0x60)})`;
    });
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(devicePixelRatio, 2);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cols = Math.ceil(this.w / CELL);
    this.rows = Math.ceil(this.h / CELL);
    this.jitter = new Float32Array(this.cols * this.rows).map(() => this.rand());
    this.last = -1;
  }

  /** time in seconds (lab clock). Redraws at most 12 times per second. */
  draw(time) {
    const frame = this.reduced ? 0 : Math.floor(time * 12);
    if (frame === this.last) return;
    this.last = frame;
    const t = frame / 12;
    const { g, cols, rows, jitter, styles } = this;
    const buckets = (this.buckets ??= Array.from({ length: RAMP.length }, () => []));
    g.clearRect(0, 0, this.w, this.h);
    g.globalAlpha = this.opacity;
    g.font = `10px ui-monospace, Menlo, monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const p = this.pointer;
    const glowR = 180;
    const rip = this.ripple;
    const ripR = rip ? Math.min(1, (t - rip.t0) / 0.5) * 600 : -1;
    const ripA = rip ? Math.max(0, 1 - (t - rip.t0) / 0.6) : 0;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        // Two octaves of drifting value noise (gain 0.5), period of change ~8 s.
        const x = i * 0.06 + t * 0.05;
        const y = j * 0.06 - t * 0.03;
        let v = (this.noise(x, y) + 0.5 * this.noise(x * 2.1 + 17, y * 2.1 - t * 0.08)) / 1.5;
        v = v * v * 0.6; // keep it mostly dark
        const cx = i * CELL + CELL / 2;
        const cy = j * CELL + CELL / 2;
        let boost = 0;
        if (p) {
          const d = Math.hypot(cx - p.x, cy - p.y) / glowR;
          if (d < 1) boost += 3 * (1 - d * d * (3 - 2 * d));
        }
        if (ripA > 0) {
          const d = Math.abs(Math.hypot(cx - rip.x, cy - rip.y) - ripR);
          if (d < 40) boost += 3 * ripA * (1 - d / 40);
        }
        // Cap at '=' (step 5) outside the cursor glow and ripple.
        const cap = boost > 0.2 ? RAMP.length - 1 : 5;
        const idx = Math.min(cap, Math.floor(v * 10 + (jitter[j * cols + i] - 0.5) * 1.6 + boost));
        if (idx <= 0) continue;
        buckets[idx].push(cx, cy);
      }
    }
    // One fillStyle change per level instead of per glyph.
    for (let k = 1; k < buckets.length; k++) {
      const b = buckets[k];
      if (!b.length) continue;
      g.fillStyle = styles[k];
      const ch = RAMP[k];
      for (let n = 0; n < b.length; n += 2) g.fillText(ch, b[n], b[n + 1]);
      b.length = 0;
    }
  }
}
