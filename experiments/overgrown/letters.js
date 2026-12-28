// Any word becomes a relief: its letters are drawn once with the page's own font, then turned into a
// distance field (how far each point is from the nearest edge), which gives height, bevel and shape.
export const DEEP = 0.062; // how far the letters stand out, in screen heights
export const BEVEL = 0.016;

// Exact distance transform in one dimension (Felzenszwalb and Huttenlocher).
function pass(f, n, d, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s;
    do {
      const r = v[k];
      s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r);
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}
function transform(grid, w, h) {
  const m = Math.max(w, h);
  const [f, d, z] = [new Float64Array(m), new Float64Array(m), new Float64Array(m + 1)];
  const v = new Int32Array(m);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    pass(f, h, d, v, z);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    pass(f, w, d, v, z);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
}

/** view: { wide, tall } of the ground in screen heights; place: { y, width, height } for the word. */
export function carve(word, view, place) {
  const w = view.wide < 1 ? 560 : 1050; // fine enough for smooth edges, quick enough to follow typing
  const h = Math.round((w * view.tall) / view.wide);
  const unit = w / view.wide; // cells per screen height
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  const font = (s) => `800 ${s}px Inter, system-ui, sans-serif`;
  g.font = font(100);
  if ('letterSpacing' in g) g.letterSpacing = '2px';
  const m = g.measureText(word);
  const type = Math.min((100 * place.width * unit) / m.width, (100 * place.height * unit) / 73);
  g.font = font(type);
  if ('letterSpacing' in g) g.letterSpacing = `${0.02 * type}px`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#fff';
  g.fillText(word, w / 2 + 0.01 * type, h / 2 - place.y * unit + 0.365 * type);
  const px = g.getImageData(0, 0, w, h).data;
  const inside = new Float64Array(w * h);
  const outside = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = px[((h - 1 - y) * w + x) * 4 + 3] / 255; // row 0 at the bottom
      const i = y * w + x;
      outside[i] = a >= 0.5 ? 0 : 1e20;
      inside[i] = a >= 0.5 ? 1e20 : 0;
    }
  }
  transform(inside, w, h);
  transform(outside, w, h);
  const far = new Float32Array(w * h); // + inside, − outside, in screen heights
  for (let i = 0; i < far.length; i++) far[i] = (Math.sqrt(inside[i]) - Math.sqrt(outside[i])) / unit;
  // Alpha: how far outside the letters, over a longer reach, so the shader can skip empty wall.
  // Red: distance. Green: moss cushions, small domes packed side by side. Blue: each cushion's own tint.
  const data = new Uint8Array(w * h * 4);
  const spike = (x, y, k) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const size = Math.min((100 * place.width * unit) / m.width, (100 * place.height * unit) / 73);
  const cell = Math.max(5, unit * 0.034 * Math.min(1, Math.max(0.35, (size / unit) * 2)));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      data[i * 4] = Math.max(0, Math.min(255, (far[i] / 0.08) * 127 + 128));
      data[i * 4 + 3] = Math.max(0, Math.min(255, (-far[i] / 0.3) * 255));
      if (far[i] < -0.03) continue;
      const [cx, cy] = [x / cell, y / cell];
      const [ix, iy] = [Math.floor(cx), Math.floor(cy)];
      let best = 9;
      let tint = 0;
      for (let b = -1; b <= 1; b++) {
        for (let a = -1; a <= 1; a++) {
          const [gx, gy] = [ix + a, iy + b];
          const r = 0.62 + spike(gx, gy, 3) * 0.55;
          const d = Math.hypot(gx + 0.2 + spike(gx, gy, 1) * 0.6 - cx, gy + 0.2 + spike(gx, gy, 2) * 0.6 - cy) / r;
          if (d < best) [best, tint] = [d, spike(gx, gy, 4)];
        }
      }
      data[i * 4 + 1] = 255 * Math.sqrt(Math.max(0, 1 - best * best));
      data[i * 4 + 2] = 255 * tint;
    }
  }
  const at = (x, y) => far[Math.min(h - 1, Math.max(0, Math.floor((y / view.tall + 0.5) * h))) * w + Math.min(w - 1, Math.max(0, Math.floor((x / view.wide + 0.5) * w)))];
  return { w, h, data, at, size: size / unit };
}
export const rise = (d) => {
  const t = Math.min(1, Math.max(0, d / BEVEL));
  return DEEP * Math.sqrt(1 - (1 - t) ** 2);
};
