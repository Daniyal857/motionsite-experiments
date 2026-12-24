import { flags } from '../../src/lab/hooks.js';
// Colours and numbers from docs/design/googly-machine-concept.md (Designer).
export const COLORS = {
  body: '#FF6A3D',
  bodyDark: '#C8502E',
  face: '#FF8A5B',
  rubber: '#3A1E1A',
  ink: '#0B0D10',
  paper: '#F4EEE2',
  eyeWhite: '#F4EEE2',
  led: '#7CF2C8',
  bg: '#0B0D10',
};
// 5-tone dither palette and luma band edges (sRGB luma).
export const TONES = ['#0B0D10', '#3A1E1A', '#C8502E', '#FF8A5B', '#F4EEE2'];
export const BANDS = [0.12, 0.32, 0.55, 0.8];
// Paper only (roll, lead, ticket): dithers between this shade and paper white, never into orange.
export const PAPER_SHADE = '#B9AE9C';

export const MOTION = {
  aim: { zeta: 0.85, omega: 18 },
  aimReduced: { zeta: 1, omega: 12 },
  googly: { zeta: 0.22, omega: 14, gravity: 3.0, inherit: 0.6, restitution: 0.45 },
  body: { zeta: 1, omega: 6, maxYaw: 10, maxPitch: 6, restPitch: 4, restRoll: -2 },
  blink: { close: 0.07, hold: 0.03, open: 0.11, every: 3.6, jitter: 1.4, double: 0.15, smallDelay: 0.04 },
  breathe: { period: 2.8, scaleY: 0.012, scaleX: 0.006 },
  print: { anticipation: 0.09, feedBase: 0.42, feedPerUnit: 0.38, steps: 8, shake: 0.015, shakeRot: 0.8, shakeHz: 30, tearDelay: 0.3, gravity: 6 },
};

const HOLIDAY_LINES = [
  'HAPPY HOLIDAYS! (I PRINTED IT MYSELF.)',
  'HO HO HO. RECEIPT ATTACHED.',
  "SEASON'S GREETINGS. PAPER LOW.",
  'NO. 1225: ONE (1) HOLIDAY CHEER.',
  'I ASKED FOR MORE PAPER. GOT SOCKS.',
];
export const TICKET_LINES = [
  ...(flags.holiday ? HOLIDAY_LINES : []),
  'I SAW THAT.',
  'CLICK RECEIVED. THANK YOU.',
  'YOUR CURSOR IS LOVELY TODAY.',
  'PRINTING… SOMETHING.',
  'PAPER LOW (JOKE).',
  'NO. 0042 — NOTHING TO REPORT.',
  'I WAS NOT ASLEEP.',
];
