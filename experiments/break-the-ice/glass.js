// What the window remembers, on a coarse grid: how frozen, wet, warm and fogged each spot is.
// Fixed 60 Hz steps, so the same time always gives the same window.
const ROWS = 200;
const UNIT = (150 / ROWS) ** 2; // melted ice is counted per area, whatever the grid

// Smooth random hills, −1 … 1, for edges that wander like real breath and real ice.
const spike = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const hills = (x, y) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  let u = x - i;
  let v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const a = spike(i, j) + (spike(i + 1, j) - spike(i, j)) * u;
  const b = spike(i, j + 1) + (spike(i + 1, j + 1) - spike(i, j + 1)) * u;
  return (a + (b - a) * v) * 2 - 1;
};

const ragged = (px, py) => hills(px * 5.5 + 3, py * 5.5) * 0.55 + hills(px * 15, py * 15 + 8) * 0.3 + hills(px * 38, py * 38) * 0.15;
const smooth = (x) => x * x * (3 - 2 * x);

export function createGlass() {
  const G = { cols: 0, rows: ROWS, data: null, drops: [] };
  let ice, next, wet, heat, cap, words, fog, torn, warmth;
  let boxes = [];

  /** boxes: the lines of text, as centre and half size in screen heights. */
  G.resize = (aspect, textBoxes) => {
    G.aspect = aspect;
    G.cols = Math.round(ROWS * aspect);
    const n = G.cols * ROWS;
    [ice, next, wet, heat, cap, words, fog, torn, warmth] = Array.from({ length: 9 }, () => new Float32Array(n));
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
        torn[y * G.cols + x] = ragged(px, py);
        // 0 on the words, 1 away from them, with a wandering edge.
        const wander = Math.sin(px * 13 + 1.3) * Math.sin(py * 17) * 0.03 + Math.sin(px * 31) * Math.sin(py * 27 + 2) * 0.018 + Math.sin(px * 71 + py * 40) * Math.sin(py * 83) * 0.01;
        words[y * G.cols + x] = Math.min(1, Math.max(0, near + wander * Math.min(1, near * 14) - 0.002) / 0.12);
        warmth[y * G.cols + x] = smooth(words[y * G.cols + x]);
      }
    }
  };

  G.fill = () => {
    for (let i = 0; i < ice.length; i++) ice[i] = cap[i] * warmth[i];
  };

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
        const d = Math.sqrt((px - dx * s) ** 2 + (py - dy * s) ** 2) / radius;
        if (d < 1) {
          const i = y * cols + x;
          heat[i] = Math.min(1.6, Math.max(heat[i], power * (1 - d) * (1 + d * 0.6)));
        }
      }
    }
  };

  const around = (p, r, fn) => {
    const { cols } = G;
    for (let y = Math.max(0, Math.floor((p.y - r) * ROWS)); y <= Math.min(ROWS - 1, Math.ceil((p.y + r) * ROWS)); y++) {
      for (let x = Math.max(0, Math.floor((p.x - r) * ROWS)); x <= Math.min(cols - 1, Math.ceil((p.x + r) * ROWS)); x++) {
        const px = (x + 0.5) / ROWS;
        const py = (y + 0.5) / ROWS;
        const d = Math.sqrt((px - p.x) ** 2 + (py - p.y) ** 2) / r;
        if (d < 1) fn(y * cols + x, d, px, py);
      }
    }
  };
  /** Breath settles as fog, thinner toward a wandering edge; never on the warm words themselves. */
  G.mist = (p, r, amount) => around(p, r, (i, d) => (fog[i] = Math.min(1, fog[i] + amount * Math.max(0, Math.min(1, (1 - d + torn[i] * 0.34) * 2.2)) * (0.22 + 0.78 * words[i]))));
  /** Warm breath: the ice gives way in a wandering patch, not a circle. */
  G.thaw = (p, r, power) => around(p, r * 1.3, (i, d) => (heat[i] = Math.max(heat[i], power * Math.max(0, Math.min(1, (1 - d * 1.3 + torn[i] * 0.42) * 2.4)))));
  /** A fingertip wipes a thin clear line through fog. */
  G.rub = (a, b, r) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (r * 0.5)));
    for (let k = 0; k <= n; k++) around({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }, r, (i, d) => {
      fog[i] *= Math.min(1, Math.max(0, d * 1.6 - 0.6));
      wet[i] = Math.max(wet[i], (1 - d) * 0.5);
    });
  };
  G.fogAt = (x, y) => fog[Math.min(ROWS - 1, Math.max(0, Math.floor(y * ROWS))) * G.cols + Math.min(G.cols - 1, Math.max(0, Math.floor(x * ROWS)))] || 0;
  /** A knock: ice within reach lets go, with a torn outline. Returns how much fell. */
  G.crack = (p, r) => {
    let fell = 0;
    around(p, r, (i, d, px, py) => {
      if (d + ragged(px * 2.6, py * 2.6) * 0.75 > 0.72) return;
      fell += ice[i];
      ice[i] = 0;
      wet[i] = Math.max(wet[i], 0.25);
    });
    return fell * UNIT;
  };

  // Water on a cold pane. Beads sit where they condense, held by the glass. They swallow each other
  // where they touch, and one that grows too heavy lets go: it runs in fits and starts, takes every
  // bead in its way, and leaves a wet line that breaks up into tiny beads again.
  const born = [];
  const MOST = 220;
  G.bead = (x, y, r, random) => {
    if (G.drops.length >= MOST) return;
    G.drops.push({ x, y, r, v: 0, stop: 0, left: 0.02, heavy: 0.0064 + random() * 0.0032, seed: random(), side: random() * 6.3 });
  };
  G.water = (dt, random) => {
    for (let k = 0; k < born.length; k += 2) {
      // Mostly specks, some beads, now and then a full drop.
      const u = random();
      const v = random();
      G.bead(born[k], born[k + 1], u < 0.64 ? 0.001 + v * 0.0013 : u < 0.9 ? 0.0023 + v * 0.0034 : 0.0056 + v * 0.0058, random);
    }
    const D = G.drops;
    const { cols } = G;
    for (const d of D) {
      const cx = Math.min(cols - 1, Math.max(0, Math.floor(d.x * ROWS)));
      const cy = Math.min(ROWS - 1, Math.max(0, Math.floor(d.y * ROWS)));
      const i = cy * cols + cx;
      const frozen = ice[i] > 0.3;
      if (d.r > d.heavy) {
        d.stop -= dt;
        // The heavier, the faster; ice in the way holds it back.
        const want = d.stop > 0 ? 0 : Math.min(0.4, 0.045 * (d.r / 0.0067) ** 2.3) * (0.85 + d.seed * 0.3) * (frozen ? 0.35 : 1);
        d.v += (want - d.v) * (1 - Math.exp(-(want > d.v ? 4 : 11) * dt));
        if (d.stop < -0.15 && random() < dt * 1.5) d.stop = 0.08 + random() ** 2 * 0.7;
        const go = d.v * dt;
        d.y -= go;
        d.side += go * 38;
        // Water follows water: an older wet track pulls the runner in.
        const track = (wet[cx + 2 < cols ? i + 2 : i] - wet[cx > 1 ? i - 2 : i]) * 0.35;
        d.x += (track + Math.sin(d.side) * 0.16 + Math.sin(d.side * 2.7 + d.seed * 9) * 0.1) * go;
        d.r = Math.cbrt(Math.max(0, d.r ** 3 - go * 0.0000022)); // the trail costs it water
        d.left -= go;
        if (d.left < 0) {
          d.left = 0.012 + random() * 0.034;
          G.bead(d.x + (random() - 0.5) * d.r * 0.7, d.y + d.r * 2.1, 0.0011 + random() ** 2 * 0.0016, random);
        }
        // The clear track is as wide as the drop, with soft edges, so it never shows the grid.
        const push = Math.min(1, d.v * 9) * dt;
        const half = 0.6 + d.r * ROWS * 0.55;
        for (let k = -2; k <= 2; k++) {
          if (cx + k < 0 || cx + k >= cols) continue;
          const near = Math.min(1, Math.max(0, half + 0.5 - Math.abs(cx + k + 0.5 - d.x * ROWS)));
          if (!near) continue;
          ice[i + k] = Math.max(0, ice[i + k] - 5.5 * near * push);
          fog[i + k] *= 1 - Math.min(1, 26 * near * push);
          wet[i + k] = Math.min(1, wet[i + k] + 4 * near * push);
        }
      } else {
        d.v *= Math.exp(-14 * dt);
        if (d.r > 0.0024) d.r += dt * wet[i] * 0.0011; // meltwater running down the glass feeds it
        d.r -= dt * (frozen ? 0.0009 : 0.000045); // small ones dry up, or freeze into the ice again
      }
    }
    // Touching beads become one.
    for (let a = 0; a < D.length; a++) {
      const p = D[a];
      if (p.gone) continue;
      for (let b = a + 1; b < D.length; b++) {
        const q = D[b];
        if (q.gone) continue;
        const reach = (p.r + q.r) * 0.92;
        const dx = p.x - q.x;
        if (dx > reach || dx < -reach) continue;
        const dy = p.y - q.y;
        if (dx * dx + dy * dy > reach * reach) continue;
        const [big, small] = p.r >= q.r ? [p, q] : [q, p];
        const [m, n] = [big.r ** 3, small.r ** 3];
        big.x += ((small.x - big.x) * n) / (m + n);
        if (big.v < 0.02) big.y += ((small.y - big.y) * n) / (m + n);
        big.r = Math.cbrt(m + n);
        big.v = Math.max(big.v, small.v * 0.8);
        big.gulp = 1; // it wobbles for a moment
        small.gone = true;
        if (small === p) break;
      }
    }
    for (const d of D) d.gulp = (d.gulp ?? 0) * Math.exp(-7 * dt);
    G.drops = D.filter((d) => !d.gone && d.r > 0.0009 && d.y > -0.03);
  };

  /** One step. speed: how fast it freezes; clear: 0…1, how much the words keep warm. Returns the ice melted. */
  G.step = (dt, speed, clear, random, still) => {
    const { cols } = G;
    born.length = 0;
    let melted = 0;
    let mx = 0;
    let my = 0;
    const cool = Math.exp(-2.6 * dt);
    const dry = Math.exp(-0.22 * dt);
    for (let y = 0, i = 0; y < ROWS; y++) {
      for (let x = 0; x < cols; x++, i++) {
        const v = ice[i];
        const near = ((x ? ice[i - 1] : 1) + (x < cols - 1 ? ice[i + 1] : 1) + (y ? ice[i - cols] : 1) + (y < ROWS - 1 ? ice[i + cols] : 1)) / 4;
        const limit = cap[i] * (1 - clear * (1 - warmth[i]));
        const h = heat[i];
        let w = v;
        if (h > 0.05) {
          w = Math.max(0, v - h * 2.6 * dt);
          if (!still && w < 0.12 && v - w > 0.002 && random() < 0.007) born.push((x + random()) / ROWS, (y + random()) / ROWS);
          melted += v - w;
          mx += (v - w) * x;
          my += (v - w) * y;
          wet[i] = Math.min(1, wet[i] + (v - w) * 1.5);
        } else if (v < limit) w = Math.min(limit, v + speed * (0.2 + 0.8 * Math.min(1, near * 1.5)) * Math.max(0, 1 - fog[i] * 2.4) * dt);
        else w = Math.max(limit, v - 0.75 * dt);
        next[i] = w;
        fog[i] = Math.max(0, fog[i] - (0.042 + (w > 0.12 ? 0.25 : 0)) * dt); // fog lifts in under half a minute
        heat[i] = h * cool;
        wet[i] = Math.max(wet[i] * dry, clear * 0.55 * Math.max(0, 1 - Math.abs(words[i] - 0.2) * 4)); // always a little melt around the words
      }
    }
    [ice, next] = [next, ice];
    [melted, mx, my] = [melted * UNIT, mx * UNIT, my * UNIT];
    if (!still) G.water(dt, random);
    return { melted, x: melted ? (mx / melted + 0.5) / ROWS : 0 };
  };

  G.write = () => {
    for (let i = 0, k = 0; i < ice.length; i++, k += 4) {
      G.data[k] = Math.min(255, ice[i] * 230);
      G.data[k + 1] = wet[i] * 255;
      G.data[k + 2] = Math.min(255, heat[i] * 150);
      G.data[k + 3] = fog[i] * 255;
    }
    return G.data;
  };
  G.reset = () => {
    for (const f of [ice, next, wet, heat, fog]) f.fill(0);
    G.drops = [];
  };
  /** Total fog (for tests). */
  G.fogged = () => fog.reduce((a, b) => a + b, 0) / fog.length;
  /** Share of the window that is iced, and the ice at one point (for tests). */
  G.amount = () => ice.reduce((a, b) => a + b, 0) / ice.length;
  G.at = (x, y) => ice[Math.min(ROWS - 1, Math.floor(y * ROWS)) * G.cols + Math.min(G.cols - 1, Math.floor(x * ROWS))];
  return G;
}
