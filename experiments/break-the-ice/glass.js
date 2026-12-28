// What the window remembers, on a coarse grid: how frozen, how wet and how warm each spot is.
// Fixed 60 Hz steps, so the same time always gives the same window.
const ROWS = 150;

export function createGlass() {
  const G = { cols: 0, rows: ROWS, data: null, drops: [] };
  let ice, next, wet, heat, cap, words;
  let boxes = [];

  /** boxes: the lines of text, as centre and half size in screen heights. */
  G.resize = (aspect, textBoxes) => {
    G.aspect = aspect;
    G.cols = Math.round(ROWS * aspect);
    const n = G.cols * ROWS;
    [ice, next, wet, heat, cap, words] = Array.from({ length: 6 }, () => new Float32Array(n));
    G.data = new Uint8Array(n * 4);
    boxes = textBoxes;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < G.cols; x++) {
        const px = (x + 0.5) / ROWS;
        const py = (y + 0.5) / ROWS;
        const edge = Math.min(px, aspect - px, py, 1 - py); // distance to the frame
        cap[y * G.cols + x] = 0.8 + 0.28 * Math.exp(-edge * 4.2);
        let near = 9;
        for (const b of boxes) near = Math.min(near, Math.hypot(Math.max(0, Math.abs(px - b.x) - b.w * 0.94) * 0.85, Math.max(0, Math.abs(py - b.y) - b.h * 0.8)));
        // 0 on the words, 1 away from them, with a wandering edge.
        const wander = Math.sin(px * 13 + 1.3) * Math.sin(py * 17) * 0.03 + Math.sin(px * 31) * Math.sin(py * 27 + 2) * 0.018 + Math.sin(px * 71 + py * 40) * Math.sin(py * 83) * 0.01;
        words[y * G.cols + x] = Math.min(1, Math.max(0, near + wander * Math.min(1, near * 14) - 0.002) / 0.12);
      }
    }
  };

  G.fill = () => {
    for (let i = 0; i < ice.length; i++) ice[i] = cap[i] * smooth(words[i]);
  };
  const smooth = (x) => x * x * (3 - 2 * x);

  /** Warmth along a path from a to b. */
  G.warm = (a, b, radius, power) => {
    const { cols } = G;
    const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - radius) * ROWS));
    const x1 = Math.min(cols - 1, Math.ceil((Math.max(a.x, b.x) + radius) * ROWS));
    const y0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - radius) * ROWS));
    const y1 = Math.min(ROWS - 1, Math.ceil((Math.max(a.y, b.y) + radius) * ROWS));
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = dx * dx + dy * dy || 1e-9;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = (x + 0.5) / ROWS - a.x;
        const py = (y + 0.5) / ROWS - a.y;
        const s = Math.min(1, Math.max(0, (px * dx + py * dy) / len));
        const d = Math.hypot(px - dx * s, py - dy * s) / radius;
        if (d < 1) {
          const i = y * cols + x;
          heat[i] = Math.min(1.6, Math.max(heat[i], power * (1 - d) * (1 + d * 0.6)));
        }
      }
    }
  };

  /** One step. speed: how fast it freezes; clear: 0…1, how much the words keep warm. Returns the ice melted. */
  G.step = (dt, speed, clear, random, still) => {
    const { cols } = G;
    let melted = 0;
    let mx = 0;
    let my = 0;
    const cool = Math.exp(-2.6 * dt);
    const dry = Math.exp(-0.22 * dt);
    for (let y = 0, i = 0; y < ROWS; y++) {
      for (let x = 0; x < cols; x++, i++) {
        const v = ice[i];
        const near = ((x ? ice[i - 1] : 1) + (x < cols - 1 ? ice[i + 1] : 1) + (y ? ice[i - cols] : 1) + (y < ROWS - 1 ? ice[i + cols] : 1)) / 4;
        const limit = cap[i] * (1 - clear * (1 - smooth(words[i])));
        const h = heat[i];
        let w = v;
        if (h > 0.05) {
          w = Math.max(0, v - h * 2.6 * dt);
          melted += v - w;
          mx += (v - w) * x;
          my += (v - w) * y;
          wet[i] = Math.min(1, wet[i] + (v - w) * 1.5);
        } else if (v < limit) w = Math.min(limit, v + speed * (0.2 + 0.8 * Math.min(1, near * 1.5)) * dt);
        else w = Math.max(limit, v - 0.75 * dt);
        next[i] = w;
        heat[i] = h * cool;
        wet[i] = Math.max(wet[i] * dry, clear * 0.55 * Math.max(0, 1 - Math.abs(words[i] - 0.2) * 4)); // always a little melt around the words
      }
    }
    [ice, next] = [next, ice];
    // Meltwater gathers into drops that run down, clearing a thin path.
    if (!still && melted > 0.35 && G.drops.length < 26 && random() < Math.min(0.5, melted * 0.05)) {
      const j = () => random() - 0.5;
      G.drops.push({ x: (mx / melted + 0.5) / ROWS + j() * 0.16, y: (my / melted + 0.5) / ROWS - 0.03 + j() * 0.07, r: 0.005 + random() * 0.0065, v: 0, hold: random() * 0.5, sway: random() * 6 });
    }
    for (const d of G.drops) {
      d.hold -= dt;
      if (d.hold < 0) {
        d.v += (d.r * 46 - d.v) * (1 - Math.exp(-5 * dt)); // bigger drops run faster
        if (random() < dt * 0.9) d.hold = 0.12 + random() * 0.5;
      } else d.v *= Math.exp(-9 * dt);
      const y0 = d.y;
      d.y -= d.v * dt;
      d.x += Math.sin(d.y * 60 + d.sway) * d.v * dt * 0.16;
      d.r -= (y0 - d.y) * 0.0075;
      const cx = Math.floor(d.x * ROWS);
      const cy = Math.floor(d.y * ROWS);
      for (let k = -1; k <= 1; k++) {
        const i = cy * cols + cx + k;
        if (cy < 0 || cy >= ROWS || cx + k < 0 || cx + k >= cols) continue;
        ice[i] = Math.max(0, ice[i] - (k ? 1.2 : 5) * dt * Math.min(1, d.v * 12));
        wet[i] = Math.min(1, wet[i] + (k ? 0.8 : 3.5) * dt * Math.min(1, d.v * 12));
      }
    }
    G.drops = G.drops.filter((d) => d.r > 0.0032 && d.y > -0.03);
    return { melted, x: melted ? (mx / melted + 0.5) / ROWS : 0 };
  };

  G.write = () => {
    for (let i = 0, k = 0; i < ice.length; i++, k += 4) {
      G.data[k] = Math.min(255, ice[i] * 230);
      G.data[k + 1] = wet[i] * 255;
      G.data[k + 2] = Math.min(255, heat[i] * 150);
      G.data[k + 3] = 255;
    }
    return G.data;
  };
  G.reset = () => {
    for (const f of [ice, next, wet, heat]) f.fill(0);
    G.drops = [];
  };
  /** Share of the window that is iced, and the ice at one point (for tests). */
  G.amount = () => ice.reduce((a, b) => a + b, 0) / ice.length;
  G.at = (x, y) => ice[Math.min(ROWS - 1, Math.floor(y * ROWS)) * G.cols + Math.min(G.cols - 1, Math.floor(x * ROWS))];
  return G;
}
