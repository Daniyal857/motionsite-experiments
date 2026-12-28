// Frost ferns, grown once per window size and drawn into one picture:
//   red   = thickness of the ice
//   green = when this point freezes (0 first … 1 last), so raising one number makes ferns grow
// Real window frost does the same: a stem races ahead, barbs leave it at a steep angle, and each
// barb grows barbs of its own.
export const ROWS = 900;

export function drawFerns(aspect, random) {
  const H = ROWS;
  const W = Math.min(2048, Math.round(H * aspect));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d', { willReadFrequently: false });
  g.fillStyle = 'rgb(0,255,0)';
  g.fillRect(0, 0, W, H);
  g.lineCap = 'round';

  const strokes = [];
  const reach = H * Math.min(1, 0.62 + aspect * 0.12);
  // One curving line. Barbs leave it on both sides, curl forward, and carry finer barbs themselves.
  const grow = (x, y, a, len, t0, wide, bend, depth) => {
    const step = [6, 5, 4][depth];
    const n = Math.max(2, Math.round(len / step));
    let skip = 0;
    let drift = 0;
    for (let i = 0; i < n; i++) {
      const s = i / n;
      drift += (random() - 0.5) * 0.012;
      a += bend * (0.4 + s * 1.5) + drift * (depth ? 0.4 : 1);
      const nx = x + Math.cos(a) * step;
      const ny = y + Math.sin(a) * step;
      const t = t0 + ((i * step) / reach) * 0.8;
      strokes.push([x, y, nx, ny, wide * (1 - s * 0.85), t, depth]);
      if (depth < 2 && i > 1 && --skip < 0) {
        skip = depth === 0 ? (random() < 0.4 ? 1 : 0) : random() < 0.5 ? 1 : 0;
        const plume = depth === 0 ? len * 0.4 * Math.sin(Math.PI * (0.06 + 0.92 * s ** 0.85)) ** 1.1 : len * 0.34 * (1 - s) ** 0.8;
        for (const side of [-1, 1]) {
          if (random() < 0.16) continue;
          const l = plume * (0.45 + random() * 0.85);
          if (l > 5) grow(nx, ny, a + side * (0.86 + random() * 0.24), l, t + 0.01 + random() * 0.02, wide * 0.6, -side * (0.006 + random() * 0.012), depth + 1);
        }
      }
      x = nx;
      y = ny;
    }
  };
  // Stems start all round the frame, all sizes, most of them swept the same way by a draught.
  const around = 2 * (W + H);
  const count = Math.round(around / 105);
  for (let k = 0; k < count; k++) {
    let d = ((k + random()) / count) * around;
    let x;
    let y;
    let a;
    if (d < W) [x, y, a] = [d, H + 8, -Math.PI / 2];
    else if ((d -= W) < H) [x, y, a] = [W + 8, H - d, Math.PI];
    else if ((d -= H) < W) [x, y, a] = [W - d, -8, Math.PI / 2];
    else [x, y, a] = [-8, d - W, 0];
    const big = random() ** 1.7;
    const sweep = random() < 0.72 ? 1 : -1;
    grow(x, y, a + sweep * (0.25 + random() * 0.6), reach * (0.16 + 0.78 * big), 0.02 + random() * 0.07, 1.7 + big * 1.5, -sweep * (0.002 + random() * 0.009), 0);
  }
  // Small crystals start anywhere, late: they fill the gaps and crowd the edge of the clear patch.
  for (let k = 0; k < (W * H) / 9000; k++) {
    const [x, y, a] = [random() * W, random() * H, random() * 6.283];
    const arms = random() < 0.5 ? 2 : 3;
    const size = 14 + random() ** 2 * 60;
    const t = 0.34 + random() * 0.34;
    for (let m = 0; m < arms; m++) grow(x, y, a + (m * 6.283) / arms, size * (0.6 + random() * 0.5), t, 1.1, (random() - 0.5) * 0.01, 1);
  }
  // Later ice lies under earlier ice, so the first to freeze always wins the pixel.
  strokes.sort((p, q) => q[5] - p[5]);
  const paint = (scale, level) => {
    for (const [x, y, nx, ny, w, t, depth] of strokes) {
      const h = Math.round(255 * level * (depth === 0 ? 1 : depth === 1 ? 0.82 : 0.62));
      g.strokeStyle = `rgb(${h},${Math.min(250, Math.round(t * 255))},0)`;
      g.lineWidth = Math.max(0.9, w * scale);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();
    }
  };
  paint(3, 0.3);
  paint(1, 1);
  return canvas;
}
