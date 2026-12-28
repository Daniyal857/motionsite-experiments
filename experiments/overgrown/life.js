// How alive each patch is, 0…1, on a coarse grid. Hands plant; living patches creep into the next.
// Fixed 60 Hz steps, so the same time always gives the same garden.
const ROWS = 120;
export function createLife() {
  const G = { rows: ROWS, cols: 0 };
  let a, b, bed;
  G.resize = (view, carved) => {
    G.view = view;
    G.cols = Math.round((ROWS * view.wide) / view.tall);
    const n = G.cols * ROWS;
    [a, b, bed] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    G.data = new Uint8Array(n * 4);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < G.cols; x++) bed[y * G.cols + x] = carved.at(((x + 0.5) / G.cols - 0.5) * view.wide, ((y + 0.5) / ROWS - 0.5) * view.tall) > -0.03 ? 1 : 0;
  };
  const cell = (x, y) => [(x / G.view.wide + 0.5) * G.cols, (y / G.view.tall + 0.5) * ROWS];
  /** Plant along a path; never lifts a patch above `top`. */
  G.plant = (p, q, radius, amount, top) => {
    const [ax, ay] = cell(p.x, p.y);
    const [bx, by] = cell(q.x, q.y);
    const r = (radius / G.view.tall) * ROWS;
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy || 1e-9;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= Math.min(ROWS - 1, Math.max(ay, by) + r); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.min(G.cols - 1, Math.max(ax, bx) + r); x++) {
        const s = Math.min(1, Math.max(0, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / len));
        const d = Math.hypot(x + 0.5 - ax - dx * s, y + 0.5 - ay - dy * s) / r;
        const i = y * G.cols + x;
        if (d < 1 && bed[i] && a[i] < top) a[i] = Math.min(top, a[i] + amount * (1 - d * d));
      }
    }
  };
  G.step = (dt) => {
    const w = G.cols;
    for (let y = 0, i = 0; y < ROWS; y++) {
      for (let x = 0; x < w; x++, i++) {
        const near = Math.max(x ? a[i - 1] : 0, x < w - 1 ? a[i + 1] : 0, y ? a[i - w] : 0, y < ROWS - 1 ? a[i + w] : 0);
        b[i] = bed[i] && near > a[i] ? Math.min(1, a[i] + (near - a[i]) * 0.55 * dt) : a[i];
      }
    }
    [a, b] = [b, a];
  };
  G.at = (x, y) => {
    const [cx, cy] = cell(x, y);
    return a[Math.min(ROWS - 1, Math.max(0, Math.floor(cy))) * G.cols + Math.min(G.cols - 1, Math.max(0, Math.floor(cx)))];
  };
  G.fill = (v) => a.forEach((_, i) => (a[i] = bed[i] * v));
  G.write = () => {
    for (let i = 0; i < a.length; i++) G.data[i * 4] = a[i] * 255;
  };
  G.amount = () => a.reduce((s, v) => s + v, 0) / bed.reduce((s, v) => s + v, 0);
  return G;
}
