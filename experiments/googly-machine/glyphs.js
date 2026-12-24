// Background glyph field on a Canvas 2D layer behind the WebGL canvas.
// A smooth animated scalar field + a per-cell random threshold (stochastic, so it
// shimmers organically), plus a glow around the cursor and a ripple ring on landing.
// Updates at 12 fps on purpose (stepped look); static under reduced motion.
const RAMP = ' .·:-=+*#%';
const CELL = 12;

export class GlyphField {
  constructor(parent, { rand, reduced }) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'glyphs';
    this.canvas.setAttribute('aria-hidden', 'true');
    parent.prepend(this.canvas);
    this.g = this.canvas.getContext('2d');
    this.reduced = reduced;
    this.rand = rand;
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
        const x = i * 0.11;
        const y = j * 0.11;
        // Domain-warped sines: cheap, smooth, slowly drifting (period ~8 s).
        const wx = x + 0.9 * Math.sin(y * 0.7 + t * 0.35);
        const wy = y + 0.9 * Math.cos(x * 0.6 - t * 0.28);
        let v = 0.5 + 0.25 * Math.sin(wx * 1.3 + t * 0.4) + 0.25 * Math.cos(wy * 1.1 - t * 0.3);
        v = v * v * 0.55; // keep it mostly dark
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
        const idx = Math.min(RAMP.length - 1, Math.floor(v * 10 + (jitter[j * cols + i] - 0.5) * 1.6 + boost));
        if (idx <= 0) continue;
        g.fillStyle = styles[idx];
        g.fillText(RAMP[idx], cx, cy);
      }
    }
  }
}
