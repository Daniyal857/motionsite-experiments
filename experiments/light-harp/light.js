// Wide blades of light, drawn in one fragment pass (TSL). The seams between blades are the harp's
// strings. Light clings to the left seam of a blade and fills it as far as `fill` reaches; that far
// edge dissolves into film grain, with a second colour leaking out just ahead of it.
import { Color, Vector3, Vector4 } from 'three/webgpu';
import { Fn, uniform, uniformArray, uv, vec2, vec3, vec4, float, floor, fract, sin, abs, max, clamp, mix, dot, exp, atan, smoothstep, length, screenCoordinate, If, int } from 'three/tsl';
import { MAX } from './strings.js';

export function createLight(P) {
  const v4 = () => uniformArray(Array.from({ length: MAX }, () => new Vector4()), 'vec4');
  const U = {
    aspect: uniform(1),
    count: uniform(MAX, 'int'),
    from: uniform(new Vector4()), // vanishing point x, y; angle of string 0; angle between strings
    line: v4(), // start x, start y, direction x, direction y
    body: v4(), // length, sideways bend, light energy, blur from vibration
    fill: v4(), // middle of the light along the blade, half-length, amount, phase
    beat: v4(), // pulse start, pulse travel, pulse strength, hand nearby
    time: uniform(0),
    grain: uniform(1), // grain size in device pixels
    quiet: uniform(new Vector4()), // words: centre and half-size
    ghost: uniform(new Vector3()),
    mark: uniform(new Vector3()),
    key: uniform(new Vector4()), // the key light: x, y, strength; and how far the shot has faded in
    bar: uniform(0.06), // height of the top bar, in screen heights
    px: uniform(0.001), // one device pixel, in screen heights
  };
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, uniform(new Color(v))]));
  // Hash without sine (Dave Hoskins, MIT): no woven patterns, same on every GPU.
  const hash = (p) => {
    const a = fract(vec3(p.x, p.y, p.x).mul(0.1031));
    const b = a.add(dot(a, a.yzx.add(33.33)));
    return fract(b.x.add(b.y).mul(b.z));
  };

  const colorNode = Fn(() => {
    const st = uv();
    const p = vec2(st.x.mul(U.aspect), st.y);
    const v = p.sub(U.from.xy);
    const slot = atan(v.x, v.y).sub(U.from.z).div(U.from.w);
    const last = int(U.count).sub(2);
    // Signed distance from string k (positive on its right), where it is bent to right now.
    const side = (k) => {
      const L = U.line.element(k);
      const B = U.body.element(k);
      const q = p.sub(L.xy);
      const s = clamp(dot(q, L.zw).div(B.x), 0, 1);
      return q.x.mul(L.w).sub(q.y.mul(L.z)).sub(B.y.mul(sin(s.mul(Math.PI))));
    };
    const k = clamp(int(floor(slot)), int(0), last).toVar();
    If(side(k).lessThan(0).and(k.greaterThan(0)), () => {
      k.subAssign(1);
    }).ElseIf(side(k.add(1)).greaterThanEqual(0).and(k.lessThan(last)), () => {
      k.addAssign(1);
    });
    const d = side(k).toVar();
    const wide = d.sub(side(k.add(1))).toVar();
    const u = clamp(d.div(wide), 0, 1).toVar(); // 0 … 1 across the blade

    const L = U.line.element(k);
    const B = U.body.element(k);
    const F = U.fill.element(k);
    const K = U.beat.element(k);
    const en = B.z;
    const s01 = dot(p.sub(L.xy), L.zw).div(B.x);
    const s = s01.sub(0.5).mul(B.x); // along the blade, 0 in the middle, in screen heights

    // Near the words: 1 inside their box, fading out over a wide margin.
    const box = smoothstep(0.26, 0, length(max(abs(p.sub(U.quiet.xy)).sub(U.quiet.zw), 0)));

    // Film grain on CSS-sized cells, so it survives dense phone screens.
    const cell = floor(screenCoordinate.xy.div(U.grain));
    const n = hash(cell).sub(0.5).toVar();
    const n2 = hash(cell.add(411)).sub(0.5).toVar();

    // How far across the blade the light reaches here: a long swell with slow waves in it.
    const b = s.sub(F.x).div(F.y);
    const swell = exp(b.mul(b).mul(-1.15));
    const flow = sin(s.mul(4.6).sub(U.time.mul(0.55)).add(F.w)).mul(0.6).add(sin(s.mul(8.3).add(U.time.mul(0.36)).add(F.w.mul(1.7))).mul(0.25));
    const run = exp(abs(s01.sub(K.x)).sub(K.y).div(0.09).pow(2).negate()).mul(K.z);
    const fill = F.z.mul(swell).mul(flow.mul(0.42).add(1)).add(en.mul(0.36).mul(swell.mul(0.7).add(0.3))).add(run.mul(0.4)).toVar();

    // Shallow focus: sharp in the middle of the shot, the outer blades fall out of focus.
    const off = p.sub(vec2(U.aspect.mul(0.52), 0.5));
    const across = off.x.mul(L.w).sub(off.y.mul(L.z)); // distance from the middle, square to the blades
    const blur = smoothstep(0.34, 0.95, abs(across)).toVar();
    // One key light, high and to one side; everything falls away from it.
    const kd = length(p.sub(U.key.xy).mul(vec2(0.82, 1)));
    const key = exp(kd.mul(kd).mul(-2.6)).mul(U.key.z).toVar();

    // The dissolve: soft and speckled, softer still while the string shakes or out of focus.
    const soft = clamp(fill, 0, 1).mul(0.2).add(0.01).add(B.w.mul(3)).add(blur.mul(0.16));
    const reach = (extra) => smoothstep(soft, soft.negate(), u.sub(fill.add(extra)).add(n.mul(soft).mul(blur.mul(-0.9).add(1.5))));
    const seam = smoothstep(0, blur.mul(0.3).add(U.px.mul(1.6).div(wide)), u); // the sharp side of the blade
    const lit = reach(0).mul(seam).toVar();
    const leak = reach(soft.mul(0.42).add(0.012)).mul(seam).sub(lit).max(0);

    // Satin: a slow shade rolls down the blade, a sheen sits on its curve, and it is darkest where
    // the next blade lies over it.
    const roll = sin(s.mul(3.1).add(u.mul(1.9)).sub(U.time.mul(0.42)).add(F.w.mul(2.3)));
    const shade = smoothstep(-1.05, 0.3, roll.add(n2.mul(0.14)).add(en.mul(0.55)).add(K.w.mul(0.2))).mul(0.8).add(0.2);
    const under = smoothstep(0, 0.42, u.oneMinus()).mul(0.72).add(0.28);
    const quietly = box.mul(-0.45).add(1); // less highlight behind the words
    const sheen = exp(u.sub(0.2).sub(roll.mul(0.05)).div(0.15).pow(2).negate()).mul(shade);
    const heat = shade.mul(u.mul(-0.4).add(1)).mul(key.mul(0.8).add(0.3)).add(en.mul(0.1)).add(run.mul(0.35)).mul(quietly);
    const hot = sheen.mul(key).mul(0.75).add(run.mul(0.35)).mul(box.mul(-0.85).add(1));
    const ramp = mix(mix(C.deep, C.body, smoothstep(0.04, 0.6, heat)), C.pale, smoothstep(0.62, 1.2, heat.add(hot.mul(0.55)).add(n2.mul(0.03))));
    const col = ramp.mul(lit).mul(heat.mul(0.85).add(0.13)).mul(under).mul(en.mul(0.25).add(1)).toVar();
    // The hottest light is added on top, so it can only get brighter, never grey.
    col.addAssign(mix(C.pale, C.hot, 0.5).mul(smoothstep(0.35, 1.2, hot)).mul(lit).mul(under).mul(0.6));
    // One accent, once: the ember belongs to the lower left corner.
    const low = smoothstep(0.6, 0.28, length(p).div(length(vec2(U.aspect, 1))));
    col.addAssign(C.leak.mul(leak).mul(low).mul(shade.mul(0.5).add(0.5)).mul(en.mul(0.4).add(0.85)).mul(blur.mul(-0.6).add(1)));

    // The string itself: a fine bright line on the seam, catching the key light.
    const line = exp(d.sub(U.px.mul(1.2)).div(float(0.0011).add(en.mul(0.0012))).pow(2).negate()).mul(blur.oneMinus());
    col.addAssign(mix(C.pale, C.hot, key).mul(line).mul(clamp(fill.mul(1.3), 0, 1).mul(key.mul(0.8).add(0.12)).add(en.mul(0.7)).add(run).add(0.02)));
    // Light spilling into the dark around it.
    col.addAssign(C.body.mul(exp(u.mul(-5)).mul(swell).mul(en.mul(0.1).add(0.018))));

    // Haze in the air around the light.
    col.addAssign(C.body.mul(exp(kd.mul(-2.4)).mul(U.key.z).mul(0.035)));

    const mapped = col.div(col.mul(0.12).add(1)).mul(U.key.w);
    const vig = smoothstep(0.8, 0.26, length(st.sub(0.5).mul(vec2(1.15, 1))));
    const g = length(p.sub(U.ghost.xy));
    const spot = vec3(1).mul(exp(g.div(0.006).pow(2).negate()).add(exp(g.div(0.024).negate()).mul(0.3))).mul(U.ghost.z).mul(0.7);
    const marker = smoothstep(0.0085, 0.0065, length(p.sub(U.mark.xy))).mul(U.mark.z);
    const all = C.bg.add(mapped.mul(vig)).add(spot).toVar();
    // Behind the words the light may never pass 16.5 % luminance: white text stays above 4.5:1.
    const lum = dot(all, vec3(0.2126, 0.7152, 0.0722));
    // What is taken away is given back as the blade's own colour, so nothing turns grey.
    const keep = float(0.165).div(max(lum, 0.165));
    const own = C.body.mul(float(0.165).div(dot(C.body, vec3(0.2126, 0.7152, 0.0722))));
    all.assign(mix(all, mix(own, all.mul(keep), keep), box));
    // The top of the shot falls into shadow, which also keeps the bar's text readable.
    all.mulAssign(smoothstep(U.bar.mul(0.45), U.bar.mul(2.6), st.y.oneMinus()).mul(0.93).add(0.07));
    return vec4(max(all.add(vec3(1).mul(marker)).add(n.mul(0.008)), 0), 1);
  })();
  return { U, C, colorNode };
}
