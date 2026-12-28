// Two passes (TSL). First the evening outside: out-of-focus lights and falling snow, into a small
// picture with blur levels. Then the window: clear glass shows it sharp, ice scatters it.
import { Color, Vector3, Vector4 } from 'three/webgpu';
import { Fn, uniform, uniformArray, texture, uv, vec2, vec3, vec4, float, floor, fract, sin, abs, max, min, clamp, mix, dot, exp, normalize, smoothstep, length, Loop, screenCoordinate, If, int } from 'three/tsl';

export const LAMPS = 46;
export const DROPS = 26;

const hash = (p) => {
  const a = fract(vec3(p.x, p.y, p.x).mul(0.1031));
  const b = a.add(dot(a, a.yzx.add(33.33)));
  return fract(b.x.add(b.y).mul(b.z));
};
const noise = (p) => {
  const i = floor(p);
  const f = fract(p);
  const w = f.mul(f).mul(f.mul(-2).add(3));
  return mix(mix(hash(i), hash(i.add(vec2(1, 0))), w.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), w.x), w.y);
};

export function createLight({ outside, ferns, glass }) {
  const v4 = (n) => uniformArray(Array.from({ length: n }, () => new Vector4()), 'vec4');
  const U = {
    aspect: uniform(1),
    time: uniform(0),
    look: uniform(0), // parallax, −1 … 1
    lamps: v4(LAMPS), // x, y, radius, brightness
    tones: v4(LAMPS), // colour, softness
    drops: v4(DROPS), // x, y, radius, speed
    count: uniform(0, 'int'),
    grain: uniform(1),
    px: uniform(0.001),
    bar: uniform(0.06),
    quiet: uniform(new Vector4()),
    fade: uniform(1),
    fog: uniform(new Vector3()), // breath: x, y, strength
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
    Loop({ start: int(0), end: int(LAMPS), type: 'int' }, ({ i }) => {
      const L = U.lamps.element(i);
      const d = length(p.sub(L.xy)).div(L.z);
      // Out-of-focus lights are flat discs, a little brighter at the rim.
      const disc = smoothstep(1.05, 0.86, d).mul(d.mul(d).mul(0.35).add(0.65));
      const T = U.tones.element(i);
      const soft = exp(d.mul(d).mul(-1.1)).mul(0.62); // behind the words: a glow instead of a disc
      col.addAssign(T.xyz.mul(mix(disc, soft, T.w).add(exp(d.mul(-0.75)).mul(0.1))).mul(L.w));
    });
    // Snow in three depths.
    for (const [scale, speed, size, bright, k] of [[5, 0.09, 0.055, 0.16, 1], [9, 0.075, 0.05, 0.2, 2], [16, 0.055, 0.05, 0.22, 3]]) {
      const q = vec2(p.x.add(sin(U.time.mul(0.23).add(k)).mul(0.03)).add(U.look.mul(0.02 / k)), p.y.add(U.time.mul(speed))).mul(scale);
      const c = floor(q);
      const at = vec2(hash(c.add(k * 17)), hash(c.add(k * 31 + 7))).mul(0.7).add(0.15);
      const f = smoothstep(size * 1.6, size * 0.6, length(fract(q).sub(at))).mul(smoothstep(0.45, 0.6, hash(c.add(k * 53))));
      col.addAssign(vec3(0.75, 0.86, 1).mul(f).mul(bright));
    }
    return vec4(col, 1);
  })();

  // Rendered pictures are stored top row first, so read them flipped.
  const street = (q, blur) => texture(outside, vec2(q.x, q.y.oneMinus())).level(blur).rgb;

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
    const w = vec2(noise(p.mul(vec2(60, 24))).sub(0.5), noise(p.mul(vec2(50, 20)).add(5)).sub(0.5));
    const box = smoothstep(0.2, 0, length(max(abs(p.sub(U.quiet.xy)).sub(U.quiet.zw), 0))).toVar(); // 1 behind the words
    const clear = street(st.add(w.mul(wet).mul(0.022)), wet.mul(1.6)).toVar();
    // Ice scatters whatever light is behind it, and catches the cold sky on its slopes.
    // Four taps with a little jitter hide the square texels of a blurred picture.
    const turn = hash(floor(screenCoordinate.xy.div(U.grain)).add(3)).sub(0.5).mul(0.02);
    const tap = (x, y) => street(st.add(n.xy.mul(0.05)).add(vec2(float(x).add(turn).div(U.aspect), float(y).sub(turn))), float(4));
    const behind = tap(0.014, 0.006).add(tap(-0.006, 0.014)).add(tap(-0.014, -0.006)).add(tap(0.006, -0.014)).mul(0.25);
    const wide = street(st, float(6));
    const sky = clamp(dot(n, normalize(vec3(-0.55, 0.75, 0.42))), 0, 1);
    const ice = behind.mul(1.35).add(wide.mul(0.8)).mul(vec3(0.84, 0.96, 1.12)).add(C.cold.mul(0.13)).add(C.ice.mul(sky.mul(sky).mul(sky).mul(st.y.mul(0.22).add(0.62)))).toVar();
    // Crystal faces that happen to point at a lamp flash its colour.
    const facet = hash(floor(p.mul(520)));
    ice.addAssign(behind.add(C.ice.mul(0.12)).mul(smoothstep(0.965, 1, facet)).mul(2.6));
    ice.mulAssign(body.mul(1.0).add(0.34));
    const cover = clamp(body.mul(0.98).add(thin), 0, 0.96);
    const col = mix(clear, ice, cover).toVar();
    // A bright wet lip where the ice is giving way.
    const lip = fern.mul(fern.oneMinus()).mul(4).mul(G.b.mul(1.4).add(0.12));
    col.addAssign(mix(C.ice, C.warm, clamp(G.b.mul(1.8), 0, 1)).mul(lip).mul(0.3));
    // The hand warms the glass around it.
    const h = length(p.sub(U.hand.xy));
    col.addAssign(C.warm.mul(exp(h.mul(h).mul(-90))).mul(U.hand.z).mul(cover.mul(0.24).add(0.035)));

    // Beads of melt: still, tiny lenses in cells, only where the glass is wet and the ice is gone.
    const cellp = p.mul(62);
    const cell = floor(cellp);
    const br = hash(cell.add(5)).pow(2).mul(0.3).add(0.09);
    const bq = fract(cellp).sub(vec2(hash(cell), hash(cell.add(9))).mul(0.62).add(0.19)).div(br).toVar();
    const bd = length(bq);
    const there = smoothstep(0.16, 0.3, wet.sub(hash(cell.add(13)).mul(0.5))).mul(smoothstep(0.14, 0.04, L)).mul(smoothstep(0.5, 0.56, hash(cell.add(21))));
    const bead = street(st.sub(vec2(bq.x.div(U.aspect), bq.y).mul(0.05)), float(1.5)).mul(1.35).add(C.ice.mul(0.13)).add(C.ice.mul(smoothstep(0.5, 0.15, length(bq.sub(vec2(-0.35, 0.4)))).mul(0.55))).add(C.ice.mul(smoothstep(0.55, 1, bd).mul(max(bq.y.sub(bq.x), 0)).mul(0.4)));
    col.assign(mix(col, bead, smoothstep(1, 0.86, bd).mul(there)));

    // Breath lands as fog first, then the warmth clears it.
    const fogAt = length(p.sub(U.fog.xy));
    col.assign(mix(col, wide.mul(0.9).add(C.ice.mul(0.3)), U.fog.z.mul(smoothstep(0.62, 0.05, fogAt)).mul(0.42)));

    // Drops: small lenses that show the street upside down.
    Loop({ start: int(0), end: int(DROPS), type: 'int' }, ({ i }) => {
      If(i.lessThan(U.count), () => {
        const D = U.drops.element(i);
        const q = p.sub(D.xy).div(D.z);
        const tail = max(q.y, 0).mul(clamp(D.w.mul(3), 0, 0.55));
        const r = length(vec2(q.x.mul(tail.mul(0.5).add(1)), q.y.sub(tail)));
        If(r.lessThan(1), () => {
          const lens = street(st.sub(vec2(q.x.div(U.aspect), q.y).mul(0.16).mul(r.mul(0.6).add(0.5))), float(1));
          const inside = lens.mul(1.7).add(wide.mul(0.25)).add(C.ice.mul(smoothstep(0.7, 1, r).mul(max(q.y.sub(q.x), 0)).mul(0.22))).add(C.ice.mul(smoothstep(0.42, 0.2, length(q.sub(vec2(-0.32, 0.4)))).mul(0.6)));
          col.assign(mix(inside, col, smoothstep(0.86, 1, r)));
        });
      });
    });

    const vig = smoothstep(1.02, 0.3, length(st.sub(0.5).mul(vec2(1.1, 1))));
    const all = col.mul(vig.mul(0.72).add(0.28)).toVar();
    all.assign(all.div(all.mul(0.22).add(1)));
    // The words: lamps melt into a glow there, and stay under 15 % luminance for contrast.
    const lum = dot(all, vec3(0.2126, 0.7152, 0.0722));
    all.mulAssign(mix(float(1), float(0.15).div(max(lum, 0.15)), smoothstep(0.84, 1, box)));
    all.mulAssign(smoothstep(U.bar.mul(0.3), U.bar.mul(2.2), st.y.oneMinus()).mul(0.82).add(0.18));
    all.mulAssign(U.fade);
    const dither = hash(floor(screenCoordinate.xy.div(U.grain))).sub(0.5);
    return vec4(max(all.add(dither.mul(0.008)), 0), 1);
  })();
  return { U, outsideNode, windowNode };
}
