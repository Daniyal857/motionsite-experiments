// Draw-a-ticket (docs/design/play-features.md §1): the scratch pad.
// A drawing is a list of marks in 0..1 pad space:
//   stroke { c, pts: [[x, y], …] }   stamp { c, stamp, x, y }     c = crayon index
import { flags } from '../../src/lab/hooks.js';

export const CRAYONS = ['#0B0D10', '#C8502E', '#FF8A5B'];
// What goes on the ticket: nudged so each crayon sits mid-band on its dither tone (0, 2, 3).
export const PRINT_INKS = ['#0B0D10', '#D65F38', '#FFA47A'];
const PEN = 0.042; // of the pad: about 1.8 dither cells on the ticket, so lines survive the print
const STAMP = 0.075; // half-size

const star = (n, inner) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
  const r = i % 2 ? inner : 1;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
const poly = (g, pts) => (g.beginPath(), pts.forEach(([x, y]) => g.lineTo(x, y)), g.closePath(), g.fill());
const STAMPS = {
  dot: (g) => (g.beginPath(), g.arc(0, 0, 0.7, 0, 7), g.fill()),
  ring: (g) => (g.beginPath(), g.arc(0, 0, 0.75, 0, 7), g.stroke()),
  star: (g) => poly(g, star(5, 0.45)),
  heart: (g) => {
    g.beginPath();
    g.moveTo(0, 0.9);
    g.bezierCurveTo(-1.6, -0.2, -0.8, -1.2, 0, -0.45);
    g.bezierCurveTo(0.8, -1.2, 1.6, -0.2, 0, 0.9);
    g.fill();
  },
  smile: (g) => {
    g.beginPath();
    g.arc(0, -0.1, 0.8, 0.3, Math.PI - 0.3);
    g.stroke();
    for (const x of [-0.45, 0.45]) (g.beginPath(), g.arc(x, -0.6, 0.22, 0, 7), g.fill());
  },
  squiggle: (g) => {
    g.beginPath();
    for (let x = -1; x <= 1.01; x += 0.1) g.lineTo(x, Math.sin(x * 6) * 0.45);
    g.stroke();
  },
  ...(flags.holiday && {
    snowflake: (g) => {
      g.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        g.moveTo(-Math.cos(a), -Math.sin(a));
        g.lineTo(Math.cos(a), Math.sin(a));
      }
      g.stroke();
    },
  }),
};
const STAMP_NAMES = Object.keys(STAMPS);

/** Draws marks into a square of `size` px at (0, 0) of the current transform. */
export function drawMarks(g, marks, size, inks) {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  for (const m of marks) {
    g.fillStyle = g.strokeStyle = inks[m.c] ?? inks[0];
    if (m.stamp) {
      g.save();
      g.translate(m.x * size, m.y * size);
      g.scale(STAMP * size, STAMP * size);
      g.lineWidth = 0.5;
      (STAMPS[m.stamp] ?? STAMPS.dot)(g);
      g.restore();
      continue;
    }
    g.lineWidth = PEN * size;
    g.beginPath();
    m.pts.forEach(([x, y]) => g.lineTo(x * size, y * size));
    if (m.pts.length === 1) g.lineTo(m.pts[0][0] * size + 0.01, m.pts[0][1] * size); // a tap makes a dot
    g.stroke();
  }
  g.restore();
}

const COMMENTS = [
  [0, ['BLANK. BOLD.']],
  [3, ['MINIMALIST.', 'ONE LINE. GENIUS.', 'LESS IS MORE.']],
  [12, ['NICE CAT.', 'IS THAT ME?', 'I LOVE IT.', 'FRIDGE-WORTHY.']],
  [Infinity, ['A MASTERPIECE.', 'SO MUCH DETAIL.', 'I NEED A BIGGER TICKET.']],
];
export function commentFor(marks, rnd) {
  const pool = COMMENTS.find(([max]) => marks.length <= max)[1];
  return pool[Math.floor(rnd() * pool.length)];
}

// The ticket Tikk prints by himself to show what the pencil is for: a wonky face.
export const DEMO = [
  { c: 0, pts: Array.from({ length: 25 }, (_, i) => [0.5 + 0.36 * Math.cos(i / 3.8), 0.5 + 0.34 * Math.sin(i / 3.8)]) },
  { c: 1, pts: [[0.36, 0.38], [0.37, 0.42]] },
  { c: 1, pts: [[0.62, 0.36], [0.62, 0.42]] },
  { c: 0, pts: [[0.32, 0.6], [0.42, 0.69], [0.56, 0.7], [0.68, 0.58]] },
];

const icon = (d, extra = '') => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/>${extra}</svg>`;
const PRINTER = icon('M5 9V4h14v5M5 17H3v-8h18v8h-2M7 13h10v8H7z');

/** Builds the dialog. onPrint(marks, canvas) runs when Print is pressed. */
export function createPad({ opener, onPrint, onToggle, onBusy, canPrint, sound }) {
  const root = document.createElement('div');
  root.className = 'pad-wrap';
  root.hidden = true;
  root.innerHTML = `
    <div class="pad" role="dialog" aria-modal="true" aria-label="Drawing pad">
      <button type="button" class="pad-tool pad-close" aria-label="Close">${icon('M6 6l12 12M18 6L6 18')}</button>
      <div class="pad-area" tabindex="0" role="application" aria-label="Drawing area. Arrow keys move, Space stamps, S changes the stamp, 1 to 3 change the crayon, Enter prints.">
        <canvas width="512" height="512" aria-hidden="true"></canvas>
      </div>
      <div class="pad-tools">
        ${['Black', 'Rust', 'Peach'].map((n, i) => `<button type="button" class="pad-crayon" aria-label="${n} crayon" aria-pressed="${i === 0}" style="--c:${CRAYONS[i]}"></button>`).join('')}
        <span class="pad-gap"></span>
        <button type="button" class="pad-tool" data-do="undo" aria-label="Undo">${icon('M8 5L4 9l4 4M4 9h9a6 6 0 0 1 0 12h-3')}</button>
        <button type="button" class="pad-tool" data-do="clear" aria-label="Clear">${icon('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5')}</button>
        <button type="button" class="pad-print" aria-label="Print your drawing">${PRINTER}</button>
      </div>
    </div>`;
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const area = $('.pad-area');
  const canvas = $('canvas');
  const g = canvas.getContext('2d');
  const crayons = [...root.querySelectorAll('.pad-crayon')];
  const printBtn = $('.pad-print');

  let marks = [];
  let crayon = 0;
  let stroke = null; // { id, mark }
  let cursor = null; // keyboard crosshair on a 16×16 grid
  let stamp = 0;

  const paint = () => {
    g.fillStyle = '#F4EEE2';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = 'rgb(185 174 156 / 0.45)';
    for (let i = 1; i < 5; i++) for (let j = 1; j < 5; j++) (g.beginPath(), g.arc((i * 512) / 5, (j * 512) / 5, 3, 0, 7), g.fill());
    drawMarks(g, marks, 512, CRAYONS);
    if (cursor) {
      const x = ((cursor[0] + 0.5) / 16) * 512;
      const y = ((cursor[1] + 0.5) / 16) * 512;
      g.globalAlpha = 0.35;
      drawMarks(g, [{ c: crayon, stamp: STAMP_NAMES[stamp], x: x / 512, y: y / 512 }], 512, CRAYONS);
      g.globalAlpha = 1;
      g.strokeStyle = '#0B0D10';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x - 12, y);
      g.lineTo(x + 12, y);
      g.moveTo(x, y - 12);
      g.lineTo(x, y + 12);
      g.stroke();
    }
  };
  const pick = (i) => {
    crayon = i;
    crayons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    sound.play('pick');
    paint();
  };
  const undo = () => {
    if (!marks.pop()) return;
    sound.play('undo');
    paint();
  };
  const clear = () => {
    if (!marks.length) return;
    marks = [];
    sound.play('crumple');
    if (!flags.reducedMotion) canvas.animate([{ transform: 'scale(0.96)' }, { transform: 'none' }], 200);
    paint();
  };

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const c = (v) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000;
    return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)];
  };
  area.addEventListener('pointerdown', (e) => {
    if (stroke || e.button) return;
    area.setPointerCapture(e.pointerId);
    cursor = null;
    stroke = { id: e.pointerId, mark: { c: crayon, pts: [at(e)] }, time: e.timeStamp };
    marks.push(stroke.mark);
    paint();
  });
  area.addEventListener('pointermove', (e) => {
    if (stroke?.id !== e.pointerId) return;
    const pts = stroke.mark.pts;
    let moved = 0;
    for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const p = at(ev);
      const last = pts.at(-1);
      const d = Math.hypot(p[0] - last[0], p[1] - last[1]);
      if (d < 0.006) continue;
      pts.push(p);
      moved += d;
    }
    const speed = moved / Math.max(0.004, (e.timeStamp - stroke.time) / 1000); // pads per second
    stroke.time = e.timeStamp;
    if (moved) (sound.loop('scratch', { gain: Math.min(0.12, 0.03 + speed * 0.04), f: 3000 }), paint());
  });
  const lift = (e) => stroke?.id === e.pointerId && (stroke = null);
  area.addEventListener('pointerup', lift);
  area.addEventListener('pointercancel', lift);

  crayons.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  $('[data-do="undo"]').addEventListener('click', undo);
  $('[data-do="clear"]').addEventListener('click', clear);
  $('.pad-close').addEventListener('click', () => close());
  root.addEventListener('pointerdown', (e) => e.target === root && close());
  // The second tap of a double-tap on the pencil lands on the pad that just opened: swallow it.
  // Only in the same spot, so a quick first stroke elsewhere still counts.
  let opened = null; // { x, y, time } of the tap that opened the pad
  for (const type of ['pointerdown', 'click']) {
    root.addEventListener(type, (e) => {
      if (opened && performance.now() - opened.time < 500 && Math.hypot(e.clientX - opened.x, e.clientY - opened.y) < 30) (e.stopPropagation(), e.preventDefault());
    }, { capture: true });
  }

  const print = () => {
    if (!canPrint()) return onBusy();
    cursor = null;
    stroke = null;
    paint();
    const done = marks;
    const from = canvas.getBoundingClientRect();
    marks = [];
    close();
    onPrint(done, canvas, from);
  };
  printBtn.addEventListener('click', print);

  root.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the page's own shortcuts (P, T) must not fire while drawing
    if (e.key === 'Escape') return close();
    if (e.key === 'Tab') {
      const f = [...root.querySelectorAll('button, .pad-area')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      return f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
    if (e.metaKey || e.ctrlKey || e.altKey || document.activeElement !== area) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (move) cursor = (cursor ?? [8, 8]).map((v, i) => Math.max(0, Math.min(15, v + move[i])));
    else if (e.key === ' ') {
      cursor ??= [8, 8];
      marks.push({ c: crayon, stamp: STAMP_NAMES[stamp], x: (cursor[0] + 0.5) / 16, y: (cursor[1] + 0.5) / 16 });
      sound.play('tock');
    } else if (e.key === 's' || e.key === 'S') (stamp = (stamp + 1) % STAMP_NAMES.length), (cursor ??= [8, 8]);
    else if ('123'.includes(e.key)) pick(Number(e.key) - 1);
    else if (e.key === 'Backspace') undo();
    else if (e.key === 'Delete') clear();
    else if (e.key === 'Enter') return (e.preventDefault(), print());
    else return;
    e.preventDefault();
    paint();
  });
  area.addEventListener('focus', () => {
    if (area.matches(':focus-visible')) (cursor ??= [8, 8]), paint();
  });

  const pad = { isOpen: () => !root.hidden };
  const close = () => {
    if (root.hidden) return;
    root.hidden = true;
    onToggle(false);
    opener.focus({ preventScroll: true });
  };
  pad.open = (tap) => {
    root.hidden = false;
    opened = tap?.detail ? { x: tap.clientX, y: tap.clientY, time: performance.now() } : null; // detail 0 = keyboard
    paint();
    pad.sync();
    onToggle(true);
    area.focus({ preventScroll: true });
  };
  pad.close = close;
  pad.sync = () => printBtn.setAttribute('aria-disabled', String(!canPrint()));
  return pad;
}
