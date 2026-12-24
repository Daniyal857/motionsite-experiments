// Colours and numbers from docs/design/googly-v2-concept.md (Designer).
export const TONES = {
  skin: ['#A86A57', '#C98B74', '#E8BBA3'],
  skinDark: ['#8C5544', '#A86A57', '#C98B74'],
  shell: ['#2C437F', '#3E5BA9', '#5F7EC9'],
  shellDark: ['#22355F', '#2C437F', '#3E5BA9'],
  stripe: ['#D9A23A', '#F2C14E', '#F8D98A'],
  leaf: ['#557F47', '#6E9A5B', '#8DB678'],
  farLeafA: ['#93AD7D', '#93AD7D', '#A8BF8E'],
  farLeafB: ['#A8BF8E', '#A8BF8E', '#B8CC9F'],
  drop: ['#8FC7D0', '#BFE3E8', '#FFFFFF'],
  strawberry: ['#B8323A', '#D9444B', '#F07A7A'],
  lettuce: ['#6E9A3F', '#94C25E', '#C4E59A'],
  cloud: ['#E9E0D0', '#FFF8EC', '#FFFFFF'],
};
export const COLORS = {
  vein: '#4F7A43',
  eyeWhite: '#FFF8EC',
  eyeShade: '#E9E0D0',
  pupil: '#1E1B18',
  blush: '#E58F86',
  sky: '#EADFC8',
  cut: '#FFF8EC',
  shadow: '#2B2A24',
  trail: '#FFF8EC',
};

// Layer IDs, written to the colour pass's alpha (0 = sky). Higher = nearer the viewer.
// Edges are drawn where an ID meets a lower one; shadows fall from higher IDs onto lower.
export const ID = {
  farA: 0.15,
  farB: 0.25,
  leaf: 0.4,
  foot: 0.55,
  shell: 0.62,
  head: 0.68,
  stalk: 0.74,
  eye: 0.86,
  drop: 0.92,
  bubble: 0.96,
};

export const LIGHT = [-0.6, 1.0, 0.7];
export const CEL = [0.3, 0.72];

export const MOTION = {
  stalk: [
    { zeta: 0.9, omega: 10 },
    { zeta: 0.7, omega: 14 },
    { zeta: 0.5, omega: 18 },
  ],
  stalkReduced: { zeta: 1, omega: 10 },
  share: [0.5, 0.3, 0.2],
  length: { zeta: 0.6, omega: 16 },
  pupil: { zeta: 0.18, omega: 12, gravity: 4, inherit: 0.8, restitution: 0.5 },
  head: { zeta: 1, omega: 5, yaw: 25, pitchMin: -10, pitchMax: 20 },
  blink: { in: 0.09, out: 0.22, every: 4.5, jitter: 2.0, lag: 0.06, depth: 0.15 },
  poke: { stalksIn: 0.14, bodyIn: 0.22, rock: { zeta: 0.25, omega: 16, v0: 3.5, v0Again: 2.0 }, hide: 1.2, hideJitter: 0.3 },
  drop: { gravity: 9, restitution: 0.35, friction: 2.0, beads: 3, maxBeads: 6, drink: 0.6 },
  creep: { speed: 0.1, near: 0.15, toDrop: 0.2, range: 1.5 },
  parallax: { zeta: 1, omega: 4, x: 0.25, y: 0.12 },
  mood: { lookAround: 8, drowsy: 20, asleep: 32 },
  feed: { race: 0.3, bites: 5, biteEvery: 0.5, max: 3 },
  rain: { duration: 6, rate: 6, maxBeads: 14 },
  sticker: { press: 0.18, admire: 1.0, bend: [-70, -50, -40], peelHold: 0.5, peel: 0.3 },
  // Left to right, biggest (lowest) first: C D E G A, so the demo drip plays the scale upward.
  puddle: { r: [0.27, 0.24, 0.215, 0.19, 0.165], hz: [262, 294, 330, 392, 440], life: 40, z: 0.66, rings: 0.7, watch: 3 },
};

export const CAPTION = {
  title: 'Mind the snail.',
  line: 'Gus is curious about your cursor and frightened of everything else. Poke him, or offer him a drink.',
  hint: '(click the leaf for a dew drop, or feed him)',
};
