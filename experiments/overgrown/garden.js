// The wall (one shader: relief letters in plaster, sunlight through leaves) and the plants on it
// (instanced blades and flowers that ask the life map how big they are).
import { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Vector3, Vector4 } from 'three/webgpu';
import { Fn, uniform, uniformArray, texture, uv, exp, screenCoordinate, attribute, positionGeometry, positionWorld, varying, vec2, vec3, vec4, float, floor, fract, sin, cos, abs, max, clamp, mix, dot, sqrt, normalize, smoothstep, length, Loop, If, Break, int } from 'three/tsl';
import { noise } from '../../src/lab/noise.js';
import { DEEP, BEVEL, rise } from './letters.js';

export const TILT = 0.52; // the wall is seen from a little below, so plants stand out from it
export const IVY = 13;

const hash = (p) => {
  const a = fract(vec3(p.x, p.y, p.x).mul(0.1031));
  const b = a.add(dot(a, a.yzx.add(33.33)));
  return fract(b.x.add(b.y).mul(b.z));
};
export function createGarden({ shape, life, relief, lightMap, blades, flowers, drops }) {
  const U = {
    view: uniform(new Vector4(1, 1, 0, 0)), // wide, tall
    time: uniform(0),
    wind: uniform(1),
    hand: uniform(new Vector3()), // x, y, strength
    fade: uniform(1),
    sun: uniform(new Vector3(-0.74, 0.5, 0.45)),
    gold: uniform(1), // sunlight: below 1 under a cloud, above 1 just after rain
    rain: uniform(0),
    soak: uniform(0), // how wet the plaster has become; dries slowly
    wave: uniform(new Vector4(0, 0, 9, 0)), // the bloom that spreads after rain: x, y, radius
    calm: uniform(new Vector4()), // words on the wall: centre and half size; no leaf shadows there
    calm2: uniform(new Vector4()),
    aspect: uniform(1),
    look: uniform(0),
    free: uniform(new Vector4()), // screen areas the branch must not cover
    free2: uniform(new Vector4()),
    ivy: uniformArray(Array.from({ length: IVY }, () => new Vector4()), 'vec4'), // x, y, turn, size
  };
  const c = (h) => uniform(new Color(h));
  const C = { warm: c('#FBEBCF'), cool: c('#DDE2DC'), shade: c('#8396BC'), sun: c('#FFD29A'), deep: c('#24391A'), moss: c('#4F7B22'), olive: c('#7D9A33'), tip: c('#DCE584'), stalk: c('#C8803A'), daisy: c('#FFFBEF'), poppy: c('#FF8E78'), rose: c('#D9503F'), eye: c('#7A2420'), corn: c('#93A8F5'), yolk: c('#FFB81F') };
  const uvOf = (p) => vec2(p.x.div(U.view.x).add(0.5), p.y.div(U.view.y).add(0.5));
  const mapAt = (p) => texture(shape, uvOf(p)).level(0);
  const lifeAt = (p) => texture(life, uvOf(p)).level(0).r;
  const farOf = (m) => m.r.sub(128 / 255).mul((255 / 127) * 0.08);
  const stone = (d) => {
    const t = clamp(d.div(BEVEL), 0, 1).oneMinus();
    return sqrt(t.mul(t).oneMinus().max(0)).mul(DEEP);
  };
  // Letters, plus the moss on them: cushions rise where there is life. Worked out once a frame into a
  // small picture (relief), and the sunlight that reaches each place into another (lightMap): the wall
  // and every plant then only have to look.
  const flip = (q) => vec2(q.x, q.y.oneMinus()); // rendered pictures are stored top row first
  const height = (p) => texture(relief, flip(uvOf(p))).level(0).r;
  const heightOf = (p) => {
    const m = mapAt(p);
    const d = farOf(m);
    return stone(d).add(m.g.mul(smoothstep(0.12, 0.5, lifeAt(p))).mul(smoothstep(-0.004, 0.006, d)).mul(m.b.mul(0.8).add(0.6)).mul(0.0145));
  };
  const boxOf = (p, b) => smoothstep(0.09, 0, length(max(abs(p.sub(b.xy)).sub(b.zw), 0)));
  // Sunlight through a tree somewhere behind us: layers of soft holes, drifting with the wind.
  const dapple = (p) => texture(lightMap, flip(uvOf(p))).level(0).g;
  const dappleOf = (p) => {
    const sway = vec2(sin(U.time.mul(0.47)), sin(U.time.mul(0.35).add(1))).mul(0.045);
    const a = noise(p.mul(2.6).add(sway.mul(1.8)).add(3));
    const b = noise(vec2(p.x.mul(0.8).sub(p.y.mul(0.6)), p.x.mul(0.6).add(p.y.mul(0.8))).mul(7.5).add(sway.mul(6)).add(11));
    const d = noise(vec2(p.x.mul(0.5).add(p.y.mul(0.87)), p.y.mul(0.5).sub(p.x.mul(0.87))).mul(17).add(sway.mul(12)).add(23));
    const leaves = smoothstep(0.37, 0.53, a.mul(0.5).add(b.mul(0.32)).add(d.mul(0.18)));
    return mix(leaves, float(1), max(boxOf(p, U.calm), boxOf(p, U.calm2)).mul(0.92));
  };

  const here = () => uv().sub(0.5).mul(U.view.xy);
  const flat = (node) => {
    const m = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    m.colorNode = node;
    m.vertexNode = vec4(positionGeometry.xy.mul(2), 0, 1);
    const q = new Mesh(new PlaneGeometry(1, 1), m);
    q.frustumCulled = false;
    return q;
  };
  const reliefPass = flat(Fn(() => vec4(heightOf(here()), 0, 0, 1))());
  // Low sun, long shadows, softer the further they fall; and the leaves the light comes through.
  const lightPass = flat(Fn(() => {
    const p = here().toVar();
    const top = DEEP + 0.02;
    const open = float(1).toVar();
    If(mapAt(p).a.mul(0.3).lessThan(0.24), () => {
      const z = height(p).toVar();
      const jitter = hash(p.mul(1900)).sub(0.5).toVar();
      Loop({ start: int(1), end: int(26), type: 'int' }, ({ i }) => {
        const t = float(i).add(jitter).mul(0.0068);
        const high = z.add(U.sun.z.mul(t)).add(0.0025).toVar();
        // Above every letter, or already dark: nothing more to learn.
        If(high.greaterThan(top + 0.004).or(open.lessThan(0.02)), () => {
          Break();
        });
        const gap = high.sub(height(p.add(U.sun.xy.mul(t))));
        open.assign(open.min(clamp(gap.div(t.mul(0.13)).add(1), 0, 1)));
      });
    });
    return vec4(open, dappleOf(p), 0, 1);
  })());

  // --- Wall ---
  const wall = new MeshBasicNodeMaterial();
  wall.depthWrite = false;
  wall.colorNode = Fn(() => {
    const p0 = positionWorld.xy;
    // Walk down the line of sight until it meets the relief.
    const top = DEEP + 0.02;
    const z = float(top).toVar();
    const lean = Math.tan(TILT);
    const N = 26;
    // Most of the wall is empty: nothing to climb there, and further out no letter can shade it either.
    const empty = mapAt(p0).a.mul(0.3).toVar();
    If(empty.greaterThan(top * lean + 0.012), () => {
      z.assign(0);
    }).Else(() => {
      Loop({ start: int(0), end: int(N), type: 'int' }, () => {
        If(height(vec2(p0.x, p0.y.sub(z.mul(lean)))).greaterThanEqual(z), () => {
          Break();
        });
        z.subAssign(top / N);
      });
    });
    z.assign(max(z, 0));
    const p = vec2(p0.x, p0.y.sub(z.mul(lean))).toVar();
    const e = 0.0021;
    const r = vec2(p.x.mul(0.8).sub(p.y.mul(0.6)), p.x.mul(0.6).add(p.y.mul(0.8)));
    const grit = noise(r.mul(610)).sub(0.5).mul(0.7).add(noise(r.mul(9)).sub(0.5).mul(0.9));
    const n = normalize(vec3(height(p.sub(vec2(e, 0))).sub(height(p.add(vec2(e, 0)))).add(noise(r.mul(400)).sub(0.5).mul(0.0005)), height(p.sub(vec2(0, e))).sub(height(p.add(vec2(0, e)))).add(noise(r.mul(400).add(7)).sub(0.5).mul(0.0005)), 2 * e)).toVar();
    const sunlit = texture(lightMap, flip(uvOf(p))).level(0);
    const m = mapAt(p);
    const d = farOf(m);
    const grown = lifeAt(p);
    const near = smoothstep(-0.05, 0.0, d.add(z.mul(-0.6))).mul(smoothstep(0.02, 0, z)); // darkness in the corner where letter meets wall
    const lit = clamp(dot(n, U.sun), 0, 1).mul(sunlit.r).mul(sunlit.g.mul(0.86).add(0.14)).mul(U.gold);
    const sky = n.z.mul(0.3).add(0.62).add(n.y.mul(0.14)).add(n.x.mul(0.06));
    // Plaster: warm by the sun, cooler away from it, darker when wet.
    const across = smoothstep(-0.9, 1, p.x.div(U.aspect).mul(1.5).sub(p.y.mul(0.8)));
    const plaster = mix(C.warm, C.cool, across).mul(grit.mul(0.045).add(1)).toVar();
    // Each drop leaves a dark spot that spreads; in the end they touch. They dry from the edge in.
    If(U.soak.greaterThan(0.005), () => {
      // Rain is never even: some places soak early, others stay dry for long.
      const patch = noise(p.mul(3.1).add(5)).mul(0.5).add(noise(p.mul(8.3).add(17)).mul(0.32)).add(noise(p.mul(21)).mul(0.18)).toVar();
      const early = smoothstep(0.3, 0.7, patch).toVar();
      const w = p.add(vec2(noise(p.mul(95)), noise(p.mul(95).add(31))).sub(0.5).mul(0.0048)).toVar(); // ragged edges
      const field_ = float(0).toVar();
      for (const [scale, k, share] of [[29, 1, 0.55], [53, 2, 0.8], [88, 3, 0.9]]) {
        const g = vec2(w.x.mul(0.8).sub(w.y.mul(0.6)).add(k * 0.37), w.x.mul(0.6).add(w.y.mul(0.8))).mul(scale);
        const cell = floor(g);
        const from = hash(cell.add(k * 19)).mul(0.5).add(early.oneMinus().mul(0.55)); // when its drop falls
        const o = fract(g).sub(vec2(hash(cell.add(k * 7)), hash(cell.add(k * 11))).mul(0.5).add(0.25));
        const large = hash(cell.add(k * 23));
        const R = smoothstep(from, from.add(0.3), U.soak).mul(large.mul(large).mul(0.3).add(0.12)).mul(hash(cell.add(k * 29)).lessThan(share).select(float(1), float(0)));
        const near = clamp(length(o).div(R.mul(1.7).add(0.0001)).oneMinus(), 0, 1);
        field_.addAssign(near.mul(1.35));
      }
      // Neighbours flow together where their edges meet; the ground between them darkens last.
      field_.addAssign(smoothstep(early.oneMinus().mul(0.75).add(0.15), early.oneMinus().mul(0.75).add(0.75), U.soak).mul(0.62));
      const wetAt = smoothstep(0.42, 0.72, field_).mul(sunlit.g.mul(0.3).add(0.7));
      plaster.mulAssign(mix(vec3(1), vec3(0.8, 0.785, 0.76), wetAt));
    });
    // Moss: every cushion has its own green, light on top and dark between.
    const furry = noise(r.mul(420)).mul(0.5).add(noise(r.mul(230)).mul(0.5));
    const green = mix(mix(C.deep, C.moss, smoothstep(0.1, 0.75, m.g.mul(0.8).add(furry.mul(0.35)))), C.olive, m.b.mul(0.75).mul(m.g)).mul(m.g.mul(0.75).add(0.35)).mul(U.soak.mul(-0.25).add(1));
    const cover = smoothstep(0.16, 0.42, grown.add(m.g.sub(0.5).mul(0.2))).mul(smoothstep(-0.004, 0.005, d.add(m.g.mul(0.004))));
    const base = mix(plaster, green, cover);
    const col = base.mul(C.shade.mul(sky).mul(0.6).add(C.sun.mul(lit).mul(2.35))).toVar();
    col.mulAssign(near.mul(0.42).oneMinus());
    // Light that bounces off warm plaster and moss into the shadows.
    col.addAssign(base.mul(C.sun).mul(near.mul(0.08)));
    // Focus falls off toward the edges of the shot: the grain goes first.
    return vec4(col.mul(U.fade), 1);
  })();
  const plane = new Mesh(new PlaneGeometry(1, 1), wall);
  plane.renderOrder = -1;

  // --- Shared by all plants ---
  const spot = attribute('spot', 'vec4'); // x, y, height of the wall there, when it sprouts
  const habit = attribute('habit', 'vec4'); // turn, size, kind or tint, lean
  const size = () => smoothstep(spot.w, spot.w.add(0.2), lifeAt(spot.xy));
  const breeze = (p) => sin(U.time.mul(1.5).add(p.x.mul(7)).add(p.y.mul(4))).mul(0.6).add(sin(U.time.mul(2.9).add(p.x.mul(19))).mul(0.25)).mul(U.wind);
  const push = (p) => {
    const d = p.sub(U.hand.xy);
    const r = length(d);
    return d.div(r.add(0.001)).mul(smoothstep(0.13, 0.0, r)).mul(U.hand.z);
  };
  // Plants near the lit side of a letter are brighter than those on the far side, so it keeps its form.
  const lightOn = (p) => {
    const e = 0.014;
    const h = (q) => stone(farOf(mapAt(q)));
    const slope = vec2(h(p.sub(vec2(e, 0))).sub(h(p.add(vec2(e, 0)))), h(p.sub(vec2(0, e))).sub(h(p.add(vec2(0, e))))).div(DEEP);
    return dapple(p).mul(0.8).add(0.2).mul(clamp(dot(slope, U.sun.xy).mul(0.75).add(0.85), 0.22, 1.6)).mul(U.gold);
  };
  const rainAt = (p) => U.rain.mul(smoothstep(U.wave.z, U.wave.z.add(0.08), length(p.sub(U.wave.xy)))); // the wave ends the rain as it passes

  // --- Moss fibres (and, now and then, a stalk with its spore capsule): a curved strip. ---
  const strip = new BufferGeometry();
  strip.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.42, 0.4, 0, 0.42, 0.4, 0, -0.3, 0.78, 0, 0.3, 0.78, 0, 0, 1, 0]), 3));
  strip.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  const fibre = new MeshBasicNodeMaterial({ side: DoubleSide });
  const t = positionGeometry.y;
  const isStalk = () => smoothstep(1.5, 1.6, habit.z);
  fibre.positionNode = Fn(() => {
    const g = size();
    const stalk = isStalk();
    const dir = vec2(cos(habit.x), sin(habit.x));
    const across = vec2(dir.y.negate(), dir.x);
    const bend = t.mul(t);
    const long = habit.y.mul(g);
    const out = dir.mul(habit.w.mul(t).add(bend.mul(habit.w).mul(0.7))).add(vec2(0.35, 0.12).mul(breeze(spot.xy)).mul(bend).mul(stalk.mul(0.5).add(0.2))).add(push(spot.xy).mul(bend).mul(1.4));
    const slim = mix(habit.y.mul(0.17).add(0.0009), float(0.0011).add(smoothstep(0.55, 0.75, t).mul(0.0034)), stalk);
    const q = spot.xy.add(out.mul(long)).add(across.mul(positionGeometry.x).mul(slim).mul(smoothstep(0, 0.05, g)));
    const cushion = mapAt(spot.xy).g.mul(smoothstep(0.12, 0.5, lifeAt(spot.xy))).mul(mapAt(spot.xy).b.mul(0.8).add(0.6)).mul(0.013);
    return vec3(q, spot.z.add(cushion).sub(0.002).add(long.mul(t).mul(bend.mul(-0.3).add(1))));
  })();
  fibre.colorNode = Fn(() => {
    const tint = varying(habit.z);
    const h = varying(t);
    const p = varying(spot.xy);
    const own = varying(mapAt(spot.xy).b);
    const stalk = smoothstep(1.5, 1.6, tint);
    const foot = smoothstep(0, 0.7, h).mul(0.7).add(0.3);
    const wet = rainAt(p);
    const body = mix(mix(C.deep, mix(C.moss, C.olive, own), smoothstep(0, 0.6, h)), C.tip, smoothstep(0.5, 1.2, h.mul(0.85).add(tint.mul(0.35))).mul(wet.mul(-0.45).add(1)));
    const hue = mix(body, mix(C.stalk.mul(0.55), C.stalk.mul(1.25), smoothstep(0.55, 0.8, h)), stalk);
    const light = varying(lightOn(spot.xy)); // once per corner, not per pixel
    // Low sun shines through thin leaves from behind.
    const through = C.tip.mul(h.mul(h)).mul(light).mul(0.42);
    // Dew: a few tips hold a drop that catches the sun, slowly, one after another.
    const dew = smoothstep(0.86, 1, h).mul(smoothstep(0.93, 0.96, tint)).mul(stalk.oneMinus()).mul(sin(U.time.mul(0.9).add(p.x.mul(61)).add(p.y.mul(47))).mul(0.5).add(0.5).pow(6)).mul(light);
    return vec4(hue.mul(foot).mul(C.shade.mul(0.52).add(C.sun.mul(light).mul(1.75))).add(through.mul(foot)).add(C.sun.mul(dew).mul(2.2)).mul(U.fade), 1);
  })();

  // --- Flowers: eight petals round a button. Position = (along the petal, across it, which petal). ---
  const verts = [];
  const index = [];
  for (let k = 0; k < 8; k++) {
    const o = verts.length / 3;
    for (const a of [0.12, 0.45, 0.78, 1]) for (const b of [-1, 0, 1]) verts.push(a, b, k);
    for (let r = 0; r < 3; r++) for (let s = 0; s < 2; s++) index.push(o + r * 3 + s, o + r * 3 + s + 1, o + r * 3 + s + 3, o + r * 3 + s + 1, o + r * 3 + s + 4, o + r * 3 + s + 3);
  }
  const mid = verts.length / 3;
  verts.push(0, 0, 9);
  for (let k = 0; k <= 10; k++) verts.push(k / 10, 1, 9);
  for (let k = 0; k < 10; k++) index.push(mid, mid + 1 + k, mid + 2 + k);
  const head = new BufferGeometry();
  head.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
  head.setIndex(index);
  const bloom = new MeshBasicNodeMaterial({ side: DoubleSide });
  const isPoppy = () => smoothstep(0.5, 0.6, habit.z).mul(smoothstep(1.6, 1.5, habit.z));
  const isCorn = () => smoothstep(1.5, 1.6, habit.z);
  bloom.positionNode = Fn(() => {
    const g = size().toVar();
    const poppy = isPoppy();
    const corn = isCorn();
    const a = positionGeometry.x;
    const b = positionGeometry.y;
    const button = smoothstep(8.5, 8.6, positionGeometry.z);
    const wide_ = g.mul(rainAt(spot.xy).mul(-0.62).add(1)).toVar(); // how far open: rain folds the petals
    const R = habit.y.mul(g);
    const turn = habit.x.add(positionGeometry.z.mul(mix(float(Math.PI / 4), float((Math.PI * 2) / 5), poppy))); // coral has five petals, the others eight
    const wide = sin(a.pow(mix(float(0.9), float(1.5), corn)).mul(2.75)).add(0.06).mul(mix(mix(float(0.27), float(0.56), poppy), float(0.33), corn));
    const cup = a.mul(a).mul(mix(mix(float(0.16), float(0.72), poppy), float(0.42), corn)).add(wide_.oneMinus().mul(a).mul(1.25));
    const spare = mix(float(1), smoothstep(4.6, 4.4, positionGeometry.z), poppy);
    const notch = poppy.mul(smoothstep(0.7, 1, a)).mul(b.abs().oneMinus()).mul(0.24).oneMinus();
    const flat = vec2(cos(turn), sin(turn)).mul(a).mul(notch).add(vec2(sin(turn).negate(), cos(turn)).mul(b).mul(wide));
    const petal = vec3(flat.mul(spare).mul(wide_.mul(0.62).add(0.38)), cup.sub(b.mul(b).mul(0.08)).add(mix(float(0), positionGeometry.z.mod(2).mul(0.06), poppy)));
    const ring = a.mul(6.2832);
    const dome = vec3(vec2(cos(ring), sin(ring)).mul(b).mul(mix(mix(float(0.27), float(0.23), poppy), float(0.24), corn)), mix(float(0.24), float(0.06), b));
    const h = mix(petal, dome, button);
    // Heads turn toward the sun, each a little differently, and nod in the breeze.
    const tx = U.sun.x.mul(0.42).add(sin(habit.x.mul(5)).mul(0.28));
    const ty = U.sun.y.mul(0.3).sub(0.12).add(cos(habit.x.mul(7)).mul(0.24));
    const nod = breeze(spot.xy).mul(0.0075).mul(g);
    const lift = habit.w.mul(g);
    const at = vec3(spot.xy.add(vec2(tx, ty).mul(lift).mul(0.5)).add(push(spot.xy).mul(0.03)).add(vec2(nod, nod.mul(0.4))), spot.z.add(0.008).add(lift));
    const face = vec3(h.x.add(h.z.mul(tx)), h.y.add(h.z.mul(ty)), h.z.sub(h.x.mul(tx)).sub(h.y.mul(ty)));
    return at.add(face.mul(R));
  })();
  bloom.colorNode = Fn(() => {
    const kind = varying(habit.z);
    const a = varying(positionGeometry.x);
    const b = varying(positionGeometry.y);
    const button = varying(smoothstep(8.5, 8.6, positionGeometry.z));
    const which = varying(positionGeometry.z.mul(Math.PI / 4).add(habit.x));
    const p = varying(spot.xy);
    const poppy = smoothstep(0.5, 0.6, kind).mul(smoothstep(1.6, 1.5, kind));
    const corn = smoothstep(1.5, 1.6, kind);
    const hue = mix(mix(C.daisy, mix(C.rose, C.poppy, smoothstep(0.2, 0.9, a)), poppy), C.corn, corn);
    const vein = abs(sin(b.mul(9))).mul(0.08);
    // Petals on the sunny side glow, those behind are in the flower's own shade.
    const side = cos(which).mul(U.sun.x).add(sin(which).mul(U.sun.y)).mul(-0.24).add(0.96);
    const petal = hue.mul(smoothstep(0, 0.75, a).mul(0.42).add(0.6)).mul(vein.oneMinus()).mul(side);
    const heart = mix(mix(C.yolk, C.eye, poppy), C.yolk.mul(1.02), corn).mul(b.mul(-0.35).add(1.05));
    const light = varying(lightOn(spot.xy)); // once per corner, not per pixel
    return vec4(mix(petal, heart, button).mul(C.shade.mul(0.62).add(C.sun.mul(light).mul(1.16))).mul(U.fade), 1);
  })();

  // --- Rain. We look down on the garden, so a drop starts large and near us, shrinks as it falls away,
  // and lands: a ring and a few beads thrown up. Each instance lives through one drop after another. ---
  const spotOf = attribute('seed', 'vec2');
  const LIFE = 1.15; // seconds between two drops of one instance
  const FALL = 0.27; // of which it falls for this share
  const clock = U.time.div(LIFE).add(spotOf.y);
  const turnNo = floor(clock);
  const phase = fract(clock);
  const land = vec2(hash(vec2(spotOf.x, turnNo)), hash(vec2(turnNo.add(9), spotOf.x))).sub(0.5).mul(vec2(U.aspect.mul(1.04), 1.18));
  const ground = height(land).toVar();
  const onScreen = (q, z) => vec2(q.x, q.y.mul(Math.cos(TILT)).add(z.mul(Math.sin(TILT)))); // heights, 0 in the middle
  const clip = (s) => vec4(s.x.div(U.aspect).mul(2), s.y.mul(2), 0, 1);
  const rainMaterial = () => new MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false });
  const down = vec2(0.03, -0.42); // straight below our eye
  const falling = rainMaterial();
  falling.vertexNode = Fn(() => {
    const end = onScreen(land, ground).toVar();
    const near = (h) => float(1).div(h.oneMinus()); // how much larger at height h, our eye being at 1
    const h = clamp(phase.div(FALL).oneMinus(), 0, 1).mul(0.74).toVar();
    const tail = clamp(h.add(0.07), 0, 0.8);
    const a = down.add(end.sub(down).mul(near(h)));
    const b = down.add(end.sub(down).mul(near(tail)));
    const dir = normalize(b.sub(a).add(vec2(0, 0.0001)));
    const k = positionGeometry.y.add(0.5);
    const thick = mix(near(h), near(tail), k).mul(0.0012);
    const alive = phase.lessThan(FALL).select(float(1), float(0));
    return clip(mix(a, b, k).add(vec2(dir.y, dir.x.negate()).mul(positionGeometry.x.mul(2)).mul(thick)).mul(alive).add(alive.oneMinus().mul(9)));
  })();
  falling.colorNode = Fn(() => {
    const q = varying(positionGeometry.xy);
    const far = varying(clamp(phase.div(FALL), 0, 1));
    const across = smoothstep(0.5, 0.12, abs(q.x));
    const along = smoothstep(-0.5, -0.38, q.y).mul(smoothstep(0.5, -0.3, q.y)); // bright head, fading tail
    return vec4(vec3(0.93, 0.96, 1), across.mul(along).mul(far.mul(0.42).add(0.3)).mul(smoothstep(0, 0.15, far)).mul(U.rain).mul(U.fade));
  })();
  const splash = rainMaterial();
  const SPLASH = 0.021;
  const since = clamp(phase.sub(FALL).div(0.34), 0, 1);
  const hits = phase.greaterThan(FALL).and(phase.lessThan(FALL + 0.34)).select(float(1), float(0));
  splash.vertexNode = clip(onScreen(land, ground).add(positionGeometry.xy.mul(2).mul(SPLASH)).mul(hits).add(hits.oneMinus().mul(9)));
  splash.colorNode = Fn(() => {
    const q = varying(positionGeometry.xy.mul(2)).toVar();
    const u = varying(since);
    const id = varying(hash(vec2(spotOf.x.add(3), turnNo)));
    const soft = varying(smoothstep(0.2, 0.5, lifeAt(land)).mul(smoothstep(-0.01, 0.01, farOf(mapAt(land))))); // moss swallows the ring
    const out = u.oneMinus().mul(u.oneMinus()).oneMinus();
    const flat = length(q.mul(vec2(1, 1 / Math.cos(TILT))));
    const ring = smoothstep(0.085, 0.02, abs(flat.sub(out.mul(0.62).mul(id.mul(0.5).add(0.6))))).mul(u.oneMinus().pow(1.6)).mul(soft.mul(-0.7).add(1));
    const beads = float(0).toVar();
    for (let k = 0; k < 4; k++) {
      const a = id.mul(40).add(k * 1.7);
      const reach = fract(id.mul(17 + k * 5)).mul(0.45).add(0.3);
      const at = vec2(cos(a), sin(a).mul(0.8)).mul(reach).mul(out).add(vec2(0, u.mul(u.oneMinus()).mul(1.9)));
      beads.addAssign(smoothstep(0.075, 0.03, length(q.sub(at))));
    }
    const hit = smoothstep(0.2, 0, flat).mul(smoothstep(0.25, 0, u));
    return vec4(vec3(0.95, 0.98, 1), clamp(ring.mul(0.6).add(beads.mul(u.oneMinus()).mul(0.75)).add(hit.mul(0.5)), 0, 0.9).mul(U.rain).mul(U.fade));
  })();
  const seeds = new Float32Array(drops * 2);
  for (let i = 0; i < drops; i++) [seeds[i * 2], seeds[i * 2 + 1]] = [i + 1, (i * 0.618034) % 1];
  const shower = [falling, splash].map((material, i) => {
    const g = new InstancedBufferGeometry();
    const q = new PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute('position', q.getAttribute('position'));
    g.setAttribute('seed', new InstancedBufferAttribute(seeds, 2));
    g.instanceCount = drops;
    const m = new Mesh(g, material);
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 7 - i;
    return m;
  });

  // --- In front of it all: ivy far out of focus, sun haze, rain, a lens. ---
  const lens = new MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false });
  lens.colorNode = Fn(() => {
    const st = uv();
    const p = vec2(st.x.mul(U.aspect), st.y);
    const col = vec3(0).toVar();
    const alpha = float(0).toVar();
    const over = (rgb, a) => {
      col.assign(mix(col, rgb, a.div(max(a.add(alpha.mul(a.oneMinus())), 0.0001))));
      alpha.assign(a.add(alpha.mul(a.oneMinus())));
    };
    // Falling light from the upper left, and corners that sink a little.
    const corner = smoothstep(0.42, 1.0, length(st.sub(0.5).mul(vec2(1.25, 1.15))));
    over(vec3(0.075, 0.09, 0.1), corner.mul(0.62).add(U.gold.oneMinus().max(0).mul(0.16)));
    const glare = exp(length(p.sub(vec2(U.aspect.mul(-0.02), 1.06))).mul(-1.9)).mul(U.gold);
    over(vec3(1, 0.79, 0.5), glare.mul(0.4));
    // A branch close to the lens: long leaves, far out of focus. It keeps clear of the words.
const clearOf = (b) => smoothstep(0.1, 0, length(max(abs(p.sub(b.xy)).sub(b.zw), 0)));
    const room = max(clearOf(U.free), clearOf(U.free2)).oneMinus();
    Loop({ start: int(0), end: int(IVY), type: 'int' }, ({ i }) => {
      const L = U.ivy.element(i);
      const o = p.sub(L.xy.add(vec2(U.look.mul(-0.018), 0))).div(L.w).toVar();
      If(dot(o, o).lessThan(1.35), () => {
      const cs = cos(L.z);
      const sn = sin(L.z);
      const q = vec2(o.x.mul(cs).add(o.y.mul(sn)), o.y.mul(cs).sub(o.x.mul(sn))); // x along the leaf, 0 at its stalk
      const wide = sin(clamp(q.x, 0, 1).mul(Math.PI).pow(0.8)).mul(0.2).add(0.004);
      const away = max(abs(q.y.sub(q.x.mul(q.x).mul(0.12))).sub(wide), max(q.x.negate(), q.x.sub(1)));
      const leaf = smoothstep(0.1, -0.11, away);
      const lit = smoothstep(-0.16, 0.16, q.y.mul(cs).add(q.x.mul(sn).mul(0.25)));
      over(mix(vec3(0.02, 0.042, 0.014), vec3(0.17, 0.23, 0.05), lit.mul(U.gold.mul(0.85))), leaf.mul(0.9).mul(room));
      });
    });
    const grain = hash(floor(screenCoordinate.xy).add(floor(U.time.mul(24)).mul(17))).sub(0.5);
    over(grain.greaterThan(0).select(vec3(1), vec3(0)), abs(grain).mul(0.05));
    return vec4(col, alpha.mul(U.fade));
  })();
  lens.positionNode = positionGeometry;
  lens.vertexNode = vec4(positionGeometry.xy.mul(2), 0, 1);
  const front = new Mesh(new PlaneGeometry(1, 1), lens);
  front.frustumCulled = false;
  front.renderOrder = 9;

  // --- A butterfly: two wings that beat. ---
  const wing = [[0, 0.02], [0.22, 0.4], [0.62, 0.62], [0.86, 0.42], [0.72, 0.1], [0.5, -0.02], [0.66, -0.3], [0.46, -0.56], [0.2, -0.42], [0, -0.16]];
  const wv = [];
  const wi = [];
  for (const s of [-1, 1]) {
    const o = wv.length / 3;
    for (const [x, y] of wing) wv.push(x * s, y, 0);
    for (let k = 1; k < wing.length - 1; k++) wi.push(o, o + k, o + k + 1);
  }
  const wings = new BufferGeometry();
  wings.setAttribute('position', new BufferAttribute(new Float32Array(wv), 3));
  wings.setIndex(wi);
  U.fly = uniform(new Vector4(0, 0, 0, 0)); // x, y, turn, height above the wall
  U.beat = uniform(0);
  const flyer = new MeshBasicNodeMaterial({ side: DoubleSide });
  flyer.positionNode = Fn(() => {
    const g = positionGeometry;
    const open = cos(U.beat);
    const q = vec2(g.x.mul(open), g.y).mul(0.026);
    const cs = cos(U.fly.z);
    const sn = sin(U.fly.z);
    return vec3(q.x.mul(cs).sub(q.y.mul(sn)).add(U.fly.x), q.x.mul(sn).add(q.y.mul(cs)).add(U.fly.y), U.fly.w.add(abs(g.x).mul(sin(U.beat)).mul(0.026)));
  })();
  flyer.colorNode = Fn(() => {
    const g = varying(positionGeometry.xy);
    const rim = smoothstep(0.62, 0.82, length(g.sub(vec2(0, 0.02))));
    const body = smoothstep(0.05, 0.02, abs(g.x));
    const spotOn = smoothstep(0.11, 0.07, length(vec2(abs(g.x).sub(0.52), g.y.sub(0.36))));
    const hue = mix(mix(vec3(1, 0.72, 0.2), vec3(1, 0.88, 0.52), smoothstep(0.5, 0.1, abs(g.x))), vec3(0.09, 0.055, 0.03), max(max(rim, body), spotOn));
    return vec4(hue.mul(C.shade.mul(0.5).add(C.sun.mul(U.gold).mul(1.15))).mul(U.fade), 1);
  })();
  const butterfly = new Mesh(wings, flyer);
  butterfly.frustumCulled = false;
  butterfly.visible = false;
  butterfly.renderOrder = 5;

  const field = (shape_, material, n) => {
    const g = new InstancedBufferGeometry();
    g.index = shape_.index;
    g.setAttribute('position', shape_.getAttribute('position'));
    g.setAttribute('spot', new InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('habit', new InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.instanceCount = 0;
    const m = new Mesh(g, material);
    m.frustumCulled = false;
    return m;
  };
  const mossMesh = field(strip, fibre, blades);
  const flowerMesh = field(head, bloom, flowers);

  /** Scatter seeds over the carved word. Returns the flowers, so they can ring when they open. */
  const sow = (carved, random, view) => {
    const box = { x: view.wide / 2, y0: 9, y1: -9 };
    for (let y = -view.tall / 2; y < view.tall / 2; y += 0.006) for (let x = -view.wide / 2; x < view.wide / 2; x += 0.012) if (carved.at(x, y) > 0) [box.y0, box.y1] = [Math.min(box.y0, y), Math.max(box.y1, y)];
    const taken = [];
    const scatter = (mesh, n, edge, make, apart) => {
      const S = mesh.geometry.getAttribute('spot');
      const T = mesh.geometry.getAttribute('habit');
      let k = 0;
      for (let tries = 0; k < n && tries < n * 40; tries++) {
        const x = (random() - 0.5) * view.wide;
        const y = box.y0 - 0.03 + random() * (box.y1 - box.y0 + 0.06);
        const d = carved.at(x, y);
        if (d < -edge || (d < 0 && random() < 0.55)) continue;
        const r = make(d, x, y);
        if (!r) continue;
        // Flowers keep their distance, so petals never cut through each other.
        if (apart) {
          if (taken.some((q) => Math.hypot(q.x - x, q.y - y) < (q.r + r[2]) * apart)) continue;
          taken.push({ x, y, r: r[2] });
        }
        S.setXYZW(k, x, y, rise(d), r[0]);
        T.setXYZW(k, r[1], r[2], r[3], r[4]);
        k++;
      }
      mesh.geometry.instanceCount = k;
      S.needsUpdate = T.needsUpdate = true;
      return k;
    };
    const scale = Math.min(1, Math.max(0.3, carved.size * 2.05)); // smaller words get finer plants, so letters stay open
    scatter(mossMesh, blades, -0.001 * scale, (d) => {
      const when = 0.05 + random() * 0.42;
      const free = Math.min(1, 0.45 + d / (0.016 * scale)); // near an edge plants keep to themselves
      if (random() < 0.017) return [0.3 + random() * 0.24, random() * 6.283, (0.016 + random() * 0.014) * scale, 2, 0.3 + random() * 0.5];
      return [when, random() * 6.283, (0.0036 + random() ** 2 * 0.0062) * scale, random(), (0.35 + random() * 0.9) * free];
    });
    // Flowers grow in small families, sizes mixed, one kind leading.
    const homes = [];
    const n = scatter(flowerMesh, flowers, -0.005 * scale, (d, x, y) => {
      let home = homes.find((q) => Math.hypot(q.x - x, q.y - y) < 0.062 * scale);
      if (!home) {
        if (homes.length > 7 + (view.wide * 14) / scale) return null;
        home = { x, y, kind: random() < 0.46 ? 0 : random() < 0.45 ? 1 : 2 };
        homes.push(home);
      }
      const kind = random() < 0.8 ? home.kind : Math.floor(random() * 3);
      return [0.52 + random() * 0.26, random() * 6.283, (kind === 1 ? 0.0178 : kind === 2 ? 0.0128 : 0.0182) * (0.55 + random() * 0.8) * scale, kind, (0.01 + random() * 0.018) * scale];
    }, 0.8);
    const S = flowerMesh.geometry.getAttribute('spot');
    return Array.from({ length: n }, (_, i) => ({ x: S.getX(i), y: S.getY(i), at: S.getW(i) + 0.1, open: false }));
  };
  return { U, reliefPass, lightPass, plane, mossMesh, flowerMesh, front, butterfly, shower, sow };
}
