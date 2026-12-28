// Two passes (TSL). First the evening outside: out-of-focus lights and falling snow, into a small
// picture with blur levels. Then the window: clear glass shows it sharp, ice scatters it.
import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Vector3, Vector4, BufferAttribute } from 'three/webgpu';
import { noise } from '../../src/lab/noise.js';
import { Fn, uniform, texture, uv, attribute, positionGeometry, varying, vec2, vec3, vec4, float, floor, fract, sin, abs, max, min, clamp, mix, dot, exp, normalize, smoothstep, length, screenCoordinate, If } from 'three/tsl';

export const LAMPS = 46;
export const DROPS = 220;
export const FLAKES = 18;

const hash = (p) => {
  const a = fract(vec3(p.x, p.y, p.x).mul(0.1031));
  const b = a.add(dot(a, a.yzx.add(33.33)));
  return fract(b.x.add(b.y).mul(b.z));
};
export function createLight({ outside, ferns, glass }) {
  const U = {
    aspect: uniform(1),
    time: uniform(0),
    look: uniform(0), // parallax, −1 … 1
    grain: uniform(1),
    px: uniform(0.001),
    bar: uniform(0.06),
    quiet: uniform(new Vector4()),
    fade: uniform(1),
    car: uniform(new Vector4()), // passing headlights: x, y, direction, strength
    walk: uniform(new Vector3()), // someone with an umbrella: x, step, strength
    sky: uniform(0), // northern lights, for those who wait
    dim: uniform(1), // the street holds its breath too
    seed: uniform(0),
    ring: uniform(new Vector4()), // a knock: x, y, age, strength
    hand: uniform(new Vector3()), // x, y, warmth
  };
  const C = Object.fromEntries(Object.entries({ night: '#02050D', dusk: '#0A1A3A', glow: '#7A4A12', ice: '#D3E6FF', cold: '#4F86D0', warm: '#FFB066' }).map(([k, v]) => [k, uniform(new Color(v))]));

  const outsideNode = Fn(() => {
    const st = uv();
    const p = vec2(st.x.mul(U.aspect), st.y);
    const col = mix(C.dusk, C.night, smoothstep(0.1, 0.95, st.y)).toVar();
    // The street's glow, low and to the right.
    const g = length(p.sub(vec2(U.aspect.mul(0.64), 0.16)).mul(vec2(0.62, 1.15)));
    col.addAssign(C.glow.mul(exp(g.mul(g).mul(-9))).mul(0.3));
    // Dusk still hangs behind the roofs, so the houses stand out as shapes.
    col.addAssign(vec3(0.05, 0.062, 0.115).mul(smoothstep(0.86, 0.34, p.y)));
    // Two rows of houses, out of focus. Windows sit in even rows; one goes on or off now and then.
    for (const [row, wideHouse, base, vary, move, px, py, dim] of [[1, 0.27, 0.5, 0.2, 0.008, 0.0225, 0.031, 0.3], [2, 0.36, 0.34, 0.17, 0.02, 0.03, 0.041, 0.42]]) {
      const x = p.x.add(U.look.mul(move)).add(row * 3.71);
      const house = floor(x.div(wideHouse));
      const within = fract(x.div(wideHouse)).mul(wideHouse); // from the house's left wall
      const roof = float(base).add(hash(vec2(house, row)).mul(vary));
      const gable = max(float(0.045).sub(abs(within.sub(wideHouse / 2)).mul(0.42)), 0).mul(hash(vec2(house, row + 9)).greaterThan(0.45).select(float(1), float(0)));
      const wall = smoothstep(roof.add(gable).add(0.007), roof.add(gable).sub(0.007), p.y).mul(smoothstep(0, 0.006, within)).mul(smoothstep(wideHouse, wideHouse - 0.006, within));
      const shell = mix(vec3(0.02, 0.026, 0.05), vec3(0.0075, 0.0105, 0.021), row - 1);
      col.assign(mix(col, shell, wall));
      // Windows: whole columns only, and none near a wall or the roof.
      const n = Math.floor((wideHouse - 0.05) / px);
      const wx = within.sub((wideHouse - n * px) / 2).div(px);
      const wy = roof.sub(0.022).sub(p.y).div(py);
      const c = vec2(floor(wx), floor(wy));
      const inside = wx.greaterThan(0).and(wx.lessThan(n)).and(wy.greaterThan(0)).select(float(1), float(0));
      const f = vec2(abs(fract(wx).sub(0.5)), abs(fract(wy).sub(0.5)));
      const pane = smoothstep(0.36, 0.1, length(vec2(max(f.x.sub(0.08), 0), max(f.y.sub(0.12), 0)))); // soft, rounded
      const id = c.add(vec2(house.mul(17), row * 40));
      const mood = hash(id.add(floor(U.time.div(23).add(hash(id).mul(9))).mul(3)));
      const on = smoothstep(0.5, 0.56, mood).mul(hash(id.add(5)).mul(0.65).add(0.35));
      const tone = mix(vec3(1, 0.53, 0.2), vec3(0.36, 0.56, 1), smoothstep(0.76, 0.78, hash(vec2(house, row + 21)).mul(0.6).add(hash(id.add(77)).mul(0.4))));
      col.addAssign(tone.mul(pane).mul(on).mul(inside).mul(wall).mul(dim));
    }
    // Wet road.
    const road = smoothstep(0.25, 0.13, p.y);
    col.assign(mix(col, vec3(0.012, 0.016, 0.032).add(C.glow.mul(exp(g.mul(-2.2)).mul(0.24))), road.mul(0.85)));
    // Northern lights over the roofs.
    const hem = sin(p.x.mul(2.6).add(U.time.mul(0.11))).mul(0.07).add(sin(p.x.mul(6.1).sub(U.time.mul(0.17))).mul(0.03)).add(0.63);
    const up = st.y.sub(hem);
    const fold = sin(p.x.mul(2.6).add(U.time.mul(0.11)).add(1.2)).mul(0.5).add(0.5); // brighter where the curtain turns
    const rays = noise(vec2(p.x.mul(34).add(sin(p.x.mul(5).add(U.time.mul(0.3))).mul(4)), U.time.mul(0.35))).mul(0.6).add(0.4);
    const curtain = smoothstep(-0.03, 0.035, up).mul(exp(max(up, 0).mul(-5.5))).mul(rays).mul(fold.mul(0.75).add(0.25));
    col.addAssign(mix(vec3(0.1, 0.85, 0.48), vec3(0.42, 0.18, 0.9), smoothstep(0.02, 0.26, up)).mul(curtain).mul(U.sky).mul(0.5));

    // Snow in three depths.
    for (const [scale, speed, size, bright, k] of [[5, 0.09, 0.055, 0.16, 1], [9, 0.075, 0.05, 0.2, 2], [16, 0.055, 0.05, 0.22, 3]]) {
      const q = vec2(p.x.add(sin(U.time.mul(0.23).add(k)).mul(0.03)).add(U.look.mul(0.02 / k)), p.y.add(U.time.mul(speed))).mul(scale);
      const c = floor(q);
      const at = vec2(hash(c.add(k * 17)), hash(c.add(k * 31 + 7))).mul(0.7).add(0.15);
      const f = smoothstep(size * 1.6, size * 0.6, length(fract(q).sub(at))).mul(smoothstep(0.45, 0.6, hash(c.add(k * 53))));
      col.addAssign(vec3(0.75, 0.86, 1).mul(f).mul(bright));
    }
    col.mulAssign(U.dim);

    // A car goes by: two soft discs, their glow, a faint streak from the lens, light on the road.
    const cx = p.x.sub(U.car.x);
    const cy = p.y.sub(U.car.y);
    const lampAt = (o) => {
      const d = length(vec2(cx.sub(o), cy)).div(0.045);
      return smoothstep(1.05, 0.8, d).mul(0.9).add(exp(d.mul(-0.62)).mul(0.5));
    };
    const beam = lampAt(-0.055).add(lampAt(0.055)).add(exp(abs(cy).mul(-150)).mul(exp(abs(cx).mul(-5))).mul(0.3)).add(exp(cx.mul(cx).mul(-60)).mul(smoothstep(0, -0.02, cy)).mul(exp(cy.mul(9))).mul(0.4));
    col.addAssign(vec3(1, 0.78, 0.46).mul(beam).mul(U.car.w).mul(0.62));

    return vec4(col, 1);
  })();

  // Rendered pictures are stored top row first, so read them flipped. The camera drifts a little
  // toward the street and leans with the hand; the window itself stays put.
  const street = (q, blur) => {
    const c = q.sub(0.5).mul(sin(U.time.mul(0.31)).mul(0.008).add(0.97)).add(0.5).add(vec2(U.look.mul(0.007), 0));
    return texture(outside, vec2(c.x, c.y.oneMinus())).level(blur).rgb;
  };

  const windowNode = Fn(() => {
    const st = uv();
    const p = vec2(st.x.mul(U.aspect), st.y);
    const G = texture(glass, st);
    const F = texture(ferns, st);
    const e = vec2(float(1.2 / 900).div(U.aspect), 1.2 / 900);
    const slope = vec2(texture(ferns, st.add(vec2(e.x, 0))).r.sub(texture(ferns, st.sub(vec2(e.x, 0))).r), texture(ferns, st.add(vec2(0, e.y))).r.sub(texture(ferns, st.sub(vec2(0, e.y))).r));
    const L = G.r.mul(255 / 230).toVar();
    const wet = G.g;

    // Ferns freeze in the order they grew; between them a fine rime fills in later.
    const fern = smoothstep(F.g, F.g.add(0.05), L).mul(smoothstep(0.02, 0.4, F.r)).toVar();
    const speck = noise(p.mul(420)).mul(0.6).add(noise(p.mul(170)).mul(0.4)).toVar();
    const cloud = noise(p.mul(9)).mul(0.6).add(noise(p.mul(23)).mul(0.4));
    const late = cloud.mul(0.42).add(0.14);
    const rime = smoothstep(late, late.add(0.4), L).mul(speck.mul(0.7).add(0.3)).toVar();
    const thin = smoothstep(0.015, 0.22, L).mul(cloud.mul(0.4).add(0.34)); // a mist of frost between the crystals
    const body = max(fern.mul(F.r.mul(0.55).add(0.45)), rime.mul(0.5)).toVar();
    const n = normalize(vec3(slope.mul(-1.25).mul(fern).add(vec2(speck.sub(0.5), noise(p.mul(420).add(9)).sub(0.5)).mul(0.5).mul(rime.add(0.15))), 1)).toVar();

    // Clear glass. Meltwater bends the view a little.
    const w = vec2(0).toVar();
    If(wet.greaterThan(0.02), () => {
      w.assign(vec2(noise(p.mul(vec2(60, 24))).sub(0.5), noise(p.mul(vec2(50, 20)).add(5)).sub(0.5)));
    });
    const box = smoothstep(0.2, 0, length(max(abs(p.sub(U.quiet.xy)).sub(U.quiet.zw), 0))).toVar(); // 1 behind the words
    const clear = street(st.add(w.mul(wet).mul(0.022)), wet.mul(1.4).add(0.75)).toVar();
    // Ice scatters whatever light is behind it, and catches the cold sky on its slopes.
    // Four taps with a little jitter hide the square texels of a blurred picture.
    const turn = hash(floor(screenCoordinate.xy.div(U.grain)).add(3)).sub(0.5).mul(0.02);
    const tap = (x, y) => street(st.add(n.xy.mul(0.05)).add(vec2(float(x).add(turn).div(U.aspect), float(y).sub(turn))), float(4));
    const cover = clamp(body.mul(0.98).add(thin).mul(mix(float(1.06), float(0.8), smoothstep(0.55, 1, st.y))), 0, 0.96).toVar();
    const h = length(p.sub(U.hand.xy));
    const wide = street(st, float(6)).toVar();
    const col = clear.toVar();
    // Most of the work is the ice, so clear and unfogged glass skips it.
    If(cover.add(G.a).greaterThan(0.004), () => {
    const behind = tap(0.014, 0.006).add(tap(-0.006, 0.014)).add(tap(-0.014, -0.006)).add(tap(0.006, -0.014)).mul(0.25).toVar();
    const sky = clamp(dot(n, normalize(vec3(-0.55, 0.75, 0.42))), 0, 1);
    const ice = behind.mul(1.35).add(wide.mul(0.8)).mul(vec3(0.84, 0.96, 1.12)).add(C.cold.mul(0.13)).add(C.ice.mul(sky.mul(sky).mul(sky).mul(st.y.mul(0.22).add(0.62)))).toVar();
    // Crystal faces that happen to point at a lamp flash its colour.
    const facet = hash(floor(p.mul(520)));
    ice.addAssign(behind.add(C.ice.mul(0.12)).mul(smoothstep(0.965, 1, facet)).mul(2.6));
    ice.mulAssign(body.mul(1.0).add(0.34));
    // Headlights rake through the crystals; a lamp in the room warms the near corner.
    const pass_ = exp(p.x.sub(U.car.x).pow(2).mul(-26)).mul(U.car.w);
    ice.addAssign(vec3(1, 0.76, 0.46).mul(pass_).mul(body.mul(0.13).add(sky.mul(fern).mul(0.3)).add(smoothstep(0.93, 1, facet).mul(0.45))));
    ice.addAssign(C.warm.mul(exp(length(p.sub(vec2(U.aspect.mul(0.06), -0.05))).mul(-2.6))).mul(sky.mul(0.16).add(0.05)));
    // A knock sends one ring through the pane.
    const kd = length(p.sub(U.ring.xy));
    const wave = exp(kd.sub(U.ring.z.mul(1.1)).div(0.03).pow(2).negate()).mul(U.ring.w);
    ice.addAssign(C.ice.mul(wave).mul(0.35));
    col.assign(mix(clear, ice, cover));
    // A bright wet lip where the ice is giving way.
    const lip = fern.mul(fern.oneMinus()).mul(4).mul(G.b.mul(1.4).add(0.12));
    col.addAssign(mix(C.ice, C.warm, clamp(G.b.mul(1.8), 0, 1)).mul(lip).mul(0.3));
    // Fog on the clear glass: soft, a little uneven, thin where a finger has been.
    const mist = G.a.mul(cloud.mul(0.3).add(0.78)).mul(speck.mul(0.12).add(0.94));
    col.assign(mix(col, wide.mul(1.15).add(behind.mul(0.35)).add(C.ice.mul(0.17)), clamp(mist.mul(0.6), 0, 0.6).mul(cover.oneMinus().mul(0.8).add(0.2))));
    // The rim of a wiped line catches the light.
    const gx = texture(glass, st.add(vec2(float(0.004).div(U.aspect), 0))).a.sub(texture(glass, st.sub(vec2(float(0.004).div(U.aspect), 0))).a);
    const gy = texture(glass, st.add(vec2(0, 0.004))).a.sub(texture(glass, st.sub(vec2(0, 0.004))).a);
    col.addAssign(C.ice.mul(clamp(gx.sub(gy), 0, 1)).mul(0.16));
    });
    // The hand warms the glass around it.
    col.addAssign(C.warm.mul(exp(h.mul(h).mul(-90))).mul(U.hand.z).mul(cover.mul(0.24).add(0.035)));

    // The window's own frame, far out of focus, holds the picture.
    const side = min(min(p.x, U.aspect.sub(p.x)), min(p.y, st.y.oneMinus()));
    col.mulAssign(smoothstep(-0.035, 0.05, side).mul(0.9).add(0.1));
    const vig = smoothstep(1.02, 0.3, length(st.sub(0.5).mul(vec2(1.1, 1))));
    const all = col.mul(vig.mul(0.72).add(0.28)).toVar();
    all.assign(all.div(all.mul(0.22).add(1)));
    const dither = hash(floor(screenCoordinate.xy.div(U.grain)).add(U.seed.mul(37))).sub(0.5); // film grain, 24 a second
    all.assign(max(all.add(dither.mul(all.x.add(all.y).mul(0.045).add(0.01))), 0)); // before the cap, so no grain breaks it
    // The words: lamps melt into a glow there, and stay under 15 % luminance for contrast.
    const lum = dot(all, vec3(0.2126, 0.7152, 0.0722));
    all.mulAssign(mix(float(1), float(0.15).div(max(lum, 0.15)), smoothstep(0.84, 1, box)));
    all.mulAssign(smoothstep(U.bar.mul(0.3), U.bar.mul(2.2), st.y.oneMinus()).mul(0.82).add(0.18));
    all.mulAssign(U.fade);
    return vec4(all, 1);
  })();
  // --- Things on and in front of the glass: small quads, so they cost only the pixels they cover. ---
  const quads = (n, material) => {
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('place', new InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('extra', new InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.instanceCount = 0;
    const m = new Mesh(g, material);
    m.frustumCulled = false;
    return m;
  };
  const place = attribute('place', 'vec4');
  const extra = attribute('extra', 'vec4');
  const toScreen = (p) => vec4(p.x.div(U.aspect).mul(2).sub(1), p.y.mul(2).sub(1), 0, 1);
  const soft = (o) => new MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, ...o });

  // Lamps on the street. place: x, y, radius, brightness. extra: colour, softness.
  const glow = soft({ blending: AdditiveBlending });
  const REACH = 5.2; // radii; the glow has faded out by then
  const spread = positionGeometry.xy.mul(REACH);
  glow.vertexNode = toScreen(place.xy.add(spread.mul(place.z)));
  glow.colorNode = Fn(() => {
    const T = varying(extra);
    const d = length(varying(spread)).toVar();
    // Out-of-focus lights are flat discs, a little brighter at the rim.
    const disc = smoothstep(1.05, 0.86, d).mul(d.mul(d).mul(0.35).add(0.65));
    const haze = exp(d.mul(d).mul(-1.1)).mul(0.62); // behind the words: a glow instead of a disc
    return vec4(T.xyz.mul(mix(disc, haze, T.w).add(exp(d.mul(-0.75)).mul(0.1).mul(smoothstep(REACH, REACH * 0.6, d)))).mul(varying(place.w)).mul(U.dim), 1);
  })();
  const lamps = quads(LAMPS, glow);
  lamps.renderOrder = 1;
  // Their reflections on the wet road.
  const wetRoad = soft({ blending: AdditiveBlending });
  const across = positionGeometry.x.mul(2.4);
  const low = positionGeometry.y.mul(0.1).add(0.1);
  wetRoad.vertexNode = toScreen(vec2(place.x.add(across.mul(place.z.mul(0.8).add(0.006))), low));
  wetRoad.colorNode = Fn(() => {
    const down = float(0.2).sub(varying(low));
    const a = varying(across);
    return vec4(varying(extra).xyz.mul(exp(a.mul(a).negate())).mul(smoothstep(0, 0.03, down)).mul(exp(down.mul(-9))).mul(varying(place.w)).mul(0.075).mul(U.dim), 1);
  })();
  const shine = quads(0, wetRoad);
  shine.geometry = lamps.geometry;
  shine.renderOrder = 1;
  // Someone walks home under an umbrella.
  const figure = soft({});
  const body_ = positionGeometry.xy.mul(vec2(0.08, 0.125)).add(vec2(0, 0.04));
  figure.vertexNode = toScreen(vec2(U.walk.x, abs(sin(U.walk.y)).mul(0.004).add(0.155)).add(body_));
  figure.colorNode = Fn(() => {
    const q = varying(body_).toVar();
    const legs = smoothstep(0.012, 0.004, abs(q.x.sub(sin(U.walk.y).mul(max(q.y.negate().add(0.02), 0)).mul(0.5)))).mul(smoothstep(-0.075, -0.066, q.y)).mul(smoothstep(0.03, 0.02, q.y));
    const coat = smoothstep(0.004, -0.004, length(vec2(q.x, max(abs(q.y.sub(0.02)).sub(0.035), 0))).sub(0.02));
    const headOf = smoothstep(0.004, -0.004, length(q.sub(vec2(0.002, 0.087))).sub(0.0125));
    const cap = smoothstep(0.004, -0.004, length(q.sub(vec2(0.004, 0.095)).mul(vec2(1, 1.25))).sub(0.062)).mul(smoothstep(0.098, 0.106, q.y));
    return vec4(vec3(0.006, 0.008, 0.016).add(C.glow.mul(cap.mul(smoothstep(0.1, 0.16, q.y)).mul(0.25))), clamp(legs.add(coat).add(headOf).add(cap), 0, 1).mul(U.walk.z).mul(0.94));
  })();
  const walker = new Mesh(new PlaneGeometry(2, 2), figure);
  walker.frustumCulled = false;
  walker.renderOrder = 2;

  // The same edge of frame, dark bar and calm words as the window behind them.
  const settle = (col, p) => {
    const st = vec2(p.x.div(U.aspect), p.y);
    const lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    const inWords = smoothstep(0.02, 0, length(max(abs(p.sub(U.quiet.xy)).sub(U.quiet.zw), 0)));
    const vig = smoothstep(1.02, 0.3, length(st.sub(0.5).mul(vec2(1.1, 1)))).mul(0.6).add(0.4);
    return col.mul(mix(float(1), float(0.16).div(max(lum, 0.16)), inWords)).mul(vig).mul(smoothstep(U.bar.mul(0.3), U.bar.mul(2.2), p.y.oneMinus()).mul(0.82).add(0.18)).mul(U.fade);
  };

  // Drops. place: x, y, radius, how fast it runs. extra: seed, wobble.
  const water = soft({});
  const long = clamp(place.w.mul(2.6), 0, 1); // a runner stretches: round belly, tapering tail
  const reachOut = vec2(1.15, long.mul(0.85).add(1.15));
  const off = positionGeometry.xy.mul(reachOut).add(vec2(0, long.mul(0.7)));
  const where = place.xy.add(off.mul(place.z));
  water.vertexNode = toScreen(where);
  water.colorNode = Fn(() => {
    const q = varying(off).toVar();
    const run = varying(long);
    const r0 = varying(place.z);
    const seed = varying(extra.x);
    const gulp = varying(extra.y);
    const p = varying(where);
    const st = vec2(p.x.div(U.aspect), p.y);
    // Outline: never a perfect circle. Sitting drops sag a little; runners pull out behind.
    const up = max(q.y, 0);
    q.x.mulAssign(up.mul(run).mul(0.62).add(1).add(gulp.mul(0.12)));
    q.y.assign(mix(q.y.mul(1.06), q.y.div(run.mul(1.35).add(1)), smoothstep(0, 0.1, q.y)));
    const a = q.x.mul(2.3).add(seed.mul(40));
    const edge = sin(a).mul(0.055).add(sin(q.y.mul(3.1).add(seed.mul(71))).mul(0.06)).mul(run.mul(-0.7).add(1)).add(0.94);
    const r = length(q).div(edge).toVar();
    const dome = r.mul(r).mul(0.72).add(0.2); // flat in the middle, steep at the rim
    // A lens: what is above shows below, and the whole street fits inside.
    const lens = street(st.sub(vec2(q.x.div(U.aspect), q.y).mul(dome).mul(0.21)), float(2));
    const around = street(st, float(5));
    const top = smoothstep(-0.2, 0.9, q.y.sub(q.x.mul(0.25)));
    const col = lens.mul(1.35).add(around.mul(0.6)).add(C.ice.mul(0.012)).toVar();
    // Rim: thin shade above, light gathered along the belly.
    const rim = smoothstep(0.62, 0.98, r);
    col.mulAssign(rim.mul(top).mul(-0.72).add(1));
    col.addAssign(around.mul(1.5).add(C.ice.mul(0.07)).mul(rim).mul(top.oneMinus()).mul(0.9));
    // The room's lamp: a thin warm crescent under the top edge, and its light gathered at the foot.
    const big = smoothstep(0.0028, 0.007, r0);
    col.addAssign(vec3(1, 0.69, 0.43).mul(smoothstep(0.1, 0.0, abs(r.sub(0.8)))).mul(smoothstep(0.35, 0.95, q.y)).mul(big).mul(0.2));
    // One soft reflection of the room's window, only on drops big enough to hold it.
    const glint = smoothstep(0.2, 0.02, length(q.sub(vec2(-0.27, 0.36)).mul(vec2(1, 1.35))));
    col.addAssign(C.ice.mul(glint).mul(smoothstep(0.0012, 0.005, r0)).mul(0.55));
    const alpha = smoothstep(1, 0.88, r).mul(smoothstep(0.0008, 0.0016, r0));
    return vec4(settle(col, p), alpha.mul(0.96));
  })();
  const drops = quads(DROPS, water);
  drops.renderOrder = 1;

  // Flakes knocked loose. place: x, y, turn, size. extra: index.
  const chip = soft({});
  const at = place.xy.add(positionGeometry.xy.mul(place.w).mul(1.5));
  chip.vertexNode = toScreen(at);
  chip.colorNode = Fn(() => {
    const o = varying(positionGeometry.xy.mul(1.5));
    const turn = varying(place.z);
    const k = varying(extra.x);
    const p = varying(at);
    const c1 = sin(turn.add(Math.PI / 2));
    const s1 = sin(turn);
    const q = vec2(o.x.mul(c1).add(o.y.mul(s1)), o.y.mul(c1).sub(o.x.mul(s1)));
    const thin = abs(sin(turn.mul(1.7).add(k))).mul(0.6).add(0.4); // it tumbles
    const e = max(abs(q.x).div(thin), max(abs(q.y).mul(1.2), abs(q.x).div(thin).add(abs(q.y)).mul(0.78)));
    const glint = smoothstep(0.55, 1, sin(turn.mul(2.3).add(k.mul(1.9))));
    const col = street(vec2(p.x.div(U.aspect), p.y), float(4.5)).mul(1.6).add(C.ice.mul(noise(p.mul(420)).mul(0.22).add(0.3).add(glint.mul(0.5))));
    return vec4(settle(col, p), smoothstep(1, 0.88, e).mul(0.92));
  })();
  const flakes = quads(FLAKES, chip);
  flakes.renderOrder = 2;

  return { U, outsideNode, windowNode, lamps, shine, walker, drops, flakes };
}
