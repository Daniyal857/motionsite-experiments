// Paper-cutout post pass (TSL, fragment-only, so it runs on WebGL 2).
// The colour pass carries each layer's ID in alpha (see world.js):
//  • hand-cut wobble: every lookup is offset by 2D value noise (1.5 px, 1 cycle / 40 px);
//    the noise seed changes at 8 fps, so edges "boil" like stop-motion while motion stays 60 fps.
//  • cut edge: a pixel whose neighbour (within `edge` px) has a lower ID is on the nearer
//    layer's rim → paint the white card core #FFF8EC.
//  • drop shadow: a pixel is shadowed when, offset toward the light, a nearer layer covers it;
//    9 taps around the offset give a soft edge (28 % #2B2A24).
//  • paper grain: screen-fixed fibre noise, ±4 % luminance, so cutouts slide "under" it.
import { RenderPipeline } from 'three/webgpu';
import {
  Fn, pass, uniform, screenCoordinate, screenSize, vec2, vec3, vec4, float, floor, fract, sin, dot, mix, step, max, min, color, abs,
} from 'three/tsl';
import { COLORS } from './palette.js';

const hash = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));

// Smooth value noise.
const vnoise = (p) => {
  const i = floor(p);
  const f = fract(p);
  const u = f.mul(f).mul(f.mul(-2).add(3));
  const a = hash(i);
  const b = hash(i.add(vec2(1, 0)));
  const c = hash(i.add(vec2(0, 1)));
  const d = hash(i.add(vec2(1, 1)));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
};

export function createCutout(renderer, scene, camera) {
  // No MSAA: resolving 4 samples would average layer IDs at silhouettes (and cost 4× bandwidth).
  const scenePass = pass(scene, camera, { samples: 0 });
  const tex = scenePass.getTextureNode('output');

  const U = {
    px: uniform(1), // device px per CSS px
    edge: uniform(2), // CSS px
    wobble: uniform(1.5), // CSS px
    seed: uniform(0), // changes at boil fps
    shadowOffset: uniform(vec2(6, 8)), // CSS px, light from top-left
    shadowAlpha: uniform(0.28),
    grain: uniform(0.04),
    view: uniform(0), // 0 final, 1 IDs, 2 edges, 3 shadows (Theory "show passes")
  };

  const out = Fn(() => {
    const frag = screenCoordinate.xy;
    const css = frag.div(U.px);
    // Hand-cut wobble: per-pixel offset from two noise channels, re-seeded at 8 fps.
    const n = vec2(vnoise(css.div(40).add(U.seed.mul(17.3))), vnoise(css.div(40).add(U.seed.mul(9.1)).add(31.7)));
    const off = n.sub(0.5).mul(2).mul(U.wobble).mul(U.px);
    // Sample at pixel centres: linear filtering would blend neighbouring IDs into false in-between
    // IDs (that caused dark specks along edges).
    const at = (dpx) => tex.sample(floor(frag.add(off).add(dpx)).add(0.5).div(screenSize));

    const c = at(vec2(0, 0));
    const id = c.a;

    // Cut edge: at least 2 of the 4 neighbours (radius = edge) belong to a farther layer,
    // so single stray pixels never make an edge; drawn on the nearer layer's side.
    const r = U.edge.mul(U.px);
    let farther = float(0);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      farther = farther.add(step(at(vec2(x, y).mul(r)).a.add(0.03), id));
    }
    const diag = float(0)
      .add(step(at(vec2(0.7, 0.7).mul(r)).a.add(0.03), id))
      .add(step(at(vec2(-0.7, -0.7).mul(r)).a.add(0.03), id));
    const isEdge = step(1.5, farther.add(diag.mul(0.5))).mul(step(0.01, id));

    // Drop shadow: a nearer layer, shifted by the offset toward the light, covers this pixel.
    const so = U.shadowOffset.mul(U.px);
    let cover = float(0);
    // 13 taps: centre + two rings, for a smoother penumbra.
    const taps = [[0, 0]];
    for (let k = 0; k < 6; k++) taps.push([Math.cos((k / 6) * Math.PI * 2) * 0.6, Math.sin((k / 6) * Math.PI * 2) * 0.6]);
    for (let k = 0; k < 6; k++) taps.push([Math.cos(((k + 0.5) / 6) * Math.PI * 2) * 1.2, Math.sin(((k + 0.5) / 6) * Math.PI * 2) * 1.2]);
    for (const [x, y] of taps) {
      const s = at(so.negate().add(vec2(x, y).mul(U.px.mul(5)))).a; // offset is down-right, so look up-left
      cover = cover.add(step(id.add(0.03), s));
    }
    const shadow = cover.div(taps.length).mul(U.shadowAlpha);

    const sky = color(COLORS.sky);
    let rgb = mix(sky, c.rgb, step(0.01, id));
    rgb = mix(rgb, color(COLORS.shadow), shadow);
    rgb = mix(rgb, color(COLORS.cut), isEdge);

    // Paper grain: fibre-ish noise (fine hash + stretched streaks at ~12°), fixed to the screen.
    const fine = hash(floor(css));
    const streak = vnoise(vec2(css.x.mul(0.98).add(css.y.mul(0.2)), css.y.mul(0.98).sub(css.x.mul(0.2)).mul(0.08)).mul(0.5));
    const g = fine.mul(0.6).add(streak.mul(0.4)).sub(0.5).mul(2).mul(U.grain);
    rgb = rgb.mul(g.add(1));

    // "Show passes" views for the Theory drawer.
    const idView = vec3(id);
    const edgeView = mix(vec3(0.1), vec3(1), isEdge);
    const shView = vec3(float(1).sub(shadow.mul(3)));
    rgb = mix(rgb, idView, step(0.5, U.view).mul(step(U.view, 1.5)));
    rgb = mix(rgb, edgeView, step(1.5, U.view).mul(step(U.view, 2.5)));
    rgb = mix(rgb, shView, step(2.5, U.view));
    return vec4(rgb, 1);
  });

  const pipeline = new RenderPipeline(renderer, out());
  return { pipeline, U };
}

export { abs, min };
