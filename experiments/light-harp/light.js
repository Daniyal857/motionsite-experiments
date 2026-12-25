// All the light in one fragment pass (TSL). The strings share a vanishing point, so a pixel's angle
// from it says which strings are near: only those six are drawn, however many the harp has.
import { Color, Vector3, Vector4 } from 'three/webgpu';
import { Fn, uniform, uniformArray, uv, vec2, vec3, vec4, float, floor, fract, sin, cos, abs, max, clamp, mix, dot, exp, sqrt, atan, smoothstep, length, Loop, select, screenCoordinate, If, int } from 'three/tsl';
import { MAX } from './strings.js';

export function createLight(P) {
  const v4 = () => uniformArray(Array.from({ length: MAX }, () => new Vector4()), 'vec4');
  const col = (c) => uniform(new Color(c));
  const U = {
    aspect: uniform(1),
    count: uniform(MAX, 'int'),
    vp: uniform(-0.5),
    spread: uniform(0.6),
    line: v4(), // start x, start y, direction x, direction y
    body: v4(), // length, bow + sway, energy, resting level
    wave: v4(), // spindle half-width of each mode, –
    beat: v4(), // pulse start, pulse travel, pulse strength, –
    reveal: uniform(1),
    seed: uniform(0),
    quiet: uniform(new Vector4()), // words: centre and half-size
    hush: uniform(0.84),
    ghost: uniform(new Vector3()), // the idle demo's point of light: x, y, strength
    mark: uniform(new Vector3()), // keyboard marker: x, y, on
    calm: uniform(1), // light per string on small screens, where they sit close together
    glow: uniform(0), // total energy, lights the ground
  };
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, col(v)]));

  const colorNode = Fn(() => {
    const st = uv();
    const p = vec2(st.x.mul(U.aspect), st.y);
    const v = p.sub(vec2(U.aspect.mul(0.5), U.vp));
    const slot = atan(v.x, v.y).div(U.spread).mul(0.5).add(0.5).mul(float(U.count).sub(1)); // 0 … n−1
    const first = int(floor(slot)).sub(2);
    const light = vec3(0).toVar();

    Loop({ start: int(0), end: int(6), type: 'int' }, ({ i }) => {
      const j = first.add(i).toVar();
      If(j.greaterThanEqual(0).and(j.lessThan(U.count)), () => {
        const L = U.line.element(j);
        const B = U.body.element(j);
        const A = U.wave.element(j);
        const K = U.beat.element(j);
        const q = p.sub(L.xy);
        const s = dot(q, L.zw).div(B.x);
        const a = clamp(s, 0, 1).mul(Math.PI);
        const s1 = sin(a);
        const s2 = s1.mul(cos(a)).mul(2);
        const s3 = s1.mul(float(3).sub(s1.mul(s1).mul(4)));
        const d = q.x.mul(L.w).sub(q.y.mul(L.z)).sub(B.y.mul(s1));
        const en = B.z;
        const env = sqrt(A.x.mul(s1).pow(2).add(A.y.mul(s2).pow(2)).add(A.z.mul(s3).pow(2)));
        const inward = select(L.z.greaterThan(0.0001), d.negate(), d); // + toward the centre of the harp

        // Light fades toward the top; the last string neighbour fades out before the loop ends.
        const near = smoothstep(2.9, 1.7, abs(slot.sub(float(j))));
        const cut = smoothstep(U.reveal.mul(1.02), U.reveal.mul(1.02).sub(0.035), s);
        const rise = smoothstep(-0.08, 0.42, s).mul(float(0.6).add(U.calm.oneMinus())).add(float(0.4).sub(U.calm.oneMinus())).mul(mix(float(1), float(0.62), clamp(s, 0, 1)));
        const on = near.mul(cut).mul(rise);

        // The wire: a hair of light, with a cool ghost on the inside and a warm one outside.
        const split = float(0.0014).add(en.mul(0.0024));
        const hair = (x, w) => exp(x.div(w).pow(2).negate());
        const w = float(0.00105).add(en.mul(0.0007));
        const rest = B.w;
        const core = hair(d, w).mul(rest.mul(0.6).add(en.mul(1.1)));
        const cool = hair(inward.sub(split).sub(env), w.mul(1.4)).mul(rest.mul(0.05).add(en.mul(0.36)));
        const warm = hair(inward.add(split).add(env), w.mul(1.4)).mul(rest.mul(0.05).add(en.mul(0.29)));
        const edge = hair(abs(d).sub(env), w.mul(1.15)).mul(en).mul(smoothstep(0.0004, 0.003, env));

        // The spindle: a sheet between the two edges, brighter at them, as a fast swing looks.
        const r = abs(d).div(env.add(0.0006));
        const sheet = smoothstep(1.04, 0.94, r).mul(float(0.2).add(r.pow(4).mul(0.42))).mul(en).mul(smoothstep(0.0006, 0.004, env));
        const across = clamp(inward.div(env.add(0.0006)).mul(0.5).add(0.5), 0, 1);
        const prism = mix(mix(C.warm, C.body, smoothstep(0, 0.3, across)), C.cool, smoothstep(0.8, 1.05, across));

        // Halo, and the pulse that runs from the finger to both ends.
        const halo = exp(abs(d).div(float(0.006).add(en.mul(0.018).mul(U.calm))).negate()).mul(rest.mul(0.15).add(en.mul(0.3).mul(U.calm)).mul(smoothstep(1.02, 0.55, s)));
        const run = exp(abs(s.sub(K.x)).sub(K.y).div(0.06).pow(2).negate()).mul(K.z);
        const spark = exp(abs(d).div(0.006).negate()).mul(run).mul(1.6).add(hair(abs(d).sub(env), w.mul(2)).mul(run));
        // A bead of light where the string meets the arch.
        const tip = exp(length(vec2(d, s.sub(1).mul(B.x))).div(0.0032).pow(2).negate()).mul(rest.mul(0.8).add(en)).mul(smoothstep(0.97, 1, U.reveal)).mul(near);

        const sum = mix(C.rest, C.core, smoothstep(0.05, 0.5, en)).mul(core).add(C.core.mul(spark)).add(mix(C.body, C.core, 0.45).mul(edge.mul(0.8))).add(C.cool.mul(cool)).add(C.warm.mul(warm)).add(prism.mul(sheet)).add(mix(C.body, C.deep, clamp(abs(d).mul(30), 0, 1)).mul(halo));
        light.addAssign(sum.mul(on).add(C.core.mul(tip)));
      });
    });

    // The words sit in a pool of quiet with no visible edge.
    const o = p.sub(U.quiet.xy).div(U.quiet.zw);
    const box = smoothstep(0.13, 0, length(max(abs(p.sub(U.quiet.xy)).sub(U.quiet.zw), 0)));
    const calm = exp(o.x.pow(2).add(o.y.pow(2)).pow(1.7).negate().mul(0.2)).mul(U.hush);
    const ground = exp(length(vec2(p.x.sub(U.aspect.mul(0.5)).div(U.aspect), p.y.add(0.12)).mul(vec2(1.7, 1.5))).pow(2).mul(-3.2));
    const bg = mix(C.low, C.high, st.y).add(C.ground.mul(ground).mul(float(0.75).add(U.glow.mul(0.9))).mul(U.reveal));
    const lit = light.mul(calm.oneMinus());
    // Soft shoulder so overlapping light turns brighter, never flat white. Dither hides banding.
    const mapped = lit.div(lit.mul(0.28).add(1));
    const cell = screenCoordinate.xy.add(U.seed.mul(5.588));
    const noise = fract(fract(dot(cell, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5);
    const g = length(p.sub(U.ghost.xy));
    const dot2 = C.core.mul(exp(g.div(0.006).pow(2).negate()).add(exp(g.div(0.022).negate()).mul(0.3))).mul(U.ghost.z).mul(0.8);
    const marker = C.cool.mul(smoothstep(0.0085, 0.0065, length(p.sub(U.mark.xy)))).mul(U.mark.z);
    const all = bg.add(mapped).add(dot2).toVar();
    // Behind the words the light may never pass 12.5 % luminance: that keeps the text above 4.5:1.
    const lum = dot(all, vec3(0.2126, 0.7152, 0.0722));
    all.mulAssign(mix(float(1), float(0.125).div(max(lum, 0.125)), box));
    return vec4(max(all.add(marker).add(noise.mul(0.006)), 0), 1);
  })();
  return { U, colorNode };
}
