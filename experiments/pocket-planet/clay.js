// Matte clay shading in TSL (unlit node material; lighting computed here so every object
// shares one model and it runs on the WebGL 2 backend):
//   wrap diffuse   (N·L + w) / (1 + w), key ×0.8 to offset the wrap gain
//   terminator     a warm, more saturated band where the light wraps past 90°
//   rim            cool light from behind the sun separates silhouettes from the night sky
//   jitter         low-frequency displacement along the normal; on characters its seed
//                  steps at 12 fps ("boil"), like re-sculpted stop-motion clay
// Plus the Fresnel atmosphere shell and the sky dome with procedural stars.
import { MeshBasicNodeMaterial, BackSide, AdditiveBlending } from 'three/webgpu';
import {
  Fn, uniform, color, vec3, vec4, float, dot, normalize, max, clamp, smoothstep, pow, mix, normalWorld, positionWorld, cameraPosition,
  positionLocal, normalLocal, mx_noise_float, fract, sin, floor, length, exp, step,
} from 'three/tsl';

export const PALETTE = {
  fur: '#4A3B47',
  belly: '#B08B93',
  nose: '#F28C9B',
  ink: '#1B1420',
  scarf: '#E9B44C',
  planet: '#7FA86E',
  soil: '#B4724E',
  pebble: '#C9BBA8',
  moss: '#5E8F5A',
  sprout: '#A8D46F',
  bud: '#F6E27A',
  glow: '#9CFFD0',
  atmDay: '#7FD3FF',
  atmTerm: '#FF9E6B',
  atmNight: '#5B3FA8',
  skyTop: '#0E1430',
  skyBottom: '#05060C',
};

// Shared lighting uniforms (driven by the weather dial).
export const LIGHT = {
  sun: uniform(vec3(-0.5, 0.6, 0.62)), // direction toward the sun (world)
  sunColor: uniform(color('#FFE2B8')),
  sunIntensity: uniform(2.2 * 0.8),
  hemiSky: uniform(color('#2A3566')),
  hemiGround: uniform(color('#7FA86E')),
  hemiIntensity: uniform(0.5), // night fill: darkest meadow no darker than ~#2E4A35
  rimColor: uniform(color('#9FB8E6')), // desaturated: separates without a vinyl edge
  rimIntensity: uniform(0.45),
  night: uniform(0), // 0 day … 1 deep night
  boil: uniform(0), // character jitter seed (12 fps)
};

/**
 * Clay material.
 * opts: { w, terminator, jitter, boil (bool), haze (planet aerial haze), emissive (node), glossy,
 *         base (colour node instead of hex: the ground's latitude zones),
 *         fill (camera-relative warm face fill, Dibble only, so his front never reads olive) }
 */
export function clay(hex, opts = {}) {
  const { w = 0.4, terminator = 0.45, sat = 1.35, jitter = 0.004, freq = 3, boil = false, haze = 0, glossy = false, fill = false, base: baseNode = null } = opts;
  const m = new MeshBasicNodeMaterial();
  if (jitter > 0) {
    const seed = boil ? LIGHT.boil.mul(13.7) : float(0);
    const n = mx_noise_float(positionLocal.mul(freq).add(seed));
    m.positionNode = positionLocal.add(normalLocal.mul(n.mul(jitter)));
  }
  const base = baseNode ?? color(hex);
  m.colorNode = Fn(() => {
    const N = normalize(normalWorld);
    const V = normalize(cameraPosition.sub(positionWorld));
    const L = normalize(LIGHT.sun);
    const ndl = dot(N, L);
    const wrap = clamp(ndl.add(w).div(1 + w), 0, 1);
    // Terminator band: rises over [0, w] and falls over [w, 2w] of (N·L + w).
    const x = ndl.add(w);
    const band = smoothstep(0, w, x).sub(smoothstep(w, 2 * w, x));
    // Warmer, more saturated band colour (≈ saturation `sat`, value 1.10).
    const k = (sat - 1) * 0.5;
    const warm = base.mul(vec3(1 + k, 1, 1 - k * 0.9)).mul(1.1);
    const hemi = mix(LIGHT.hemiGround, LIGHT.hemiSky, N.y.mul(0.5).add(0.5)).mul(LIGHT.hemiIntensity);
    let c = base.mul(LIGHT.sunColor.mul(wrap.mul(LIGHT.sunIntensity)).add(hemi));
    c = c.add(warm.mul(band.mul(terminator)).mul(LIGHT.sunIntensity.mul(0.45)));
    // Cool rim from opposite the sun, 30° above: separates the character from the sky.
    const rimDir = normalize(L.negate().add(vec3(0, 0.6, 0)));
    const fres = pow(float(1).sub(max(dot(N, V), 0)), 3);
    c = c.add(LIGHT.rimColor.mul(fres.mul(max(dot(N, rimDir), 0).add(0.2)).mul(LIGHT.rimIntensity).mul(0.6)));
    if (fill) c = c.add(base.mul(color('#FFE2B8')).mul(max(dot(N, V), 0).mul(0.35)));
    if (glossy) {
      // The wet nose tip: the only glint in the scene.
      const H = normalize(L.add(V));
      c = c.add(LIGHT.sunColor.mul(pow(max(dot(N, H), 0), 40).mul(0.35)));
    }
    if (haze > 0) {
      const tint = mix(color(PALETTE.atmNight), color(PALETTE.atmDay), clamp(ndl.mul(0.5).add(0.5), 0, 1));
      c = mix(c, tint, pow(float(1).sub(max(dot(N, V), 0)), 3).mul(haze));
    }
    return c;
  })();
  return m;
}

/** Fresnel atmosphere shell (back faces, additive). */
export function atmosphere(intensity) {
  const m = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, blending: AdditiveBlending, depthWrite: false });
  m.colorNode = Fn(() => {
    const N = normalize(normalWorld); // back face: points away from the viewer on the visible rim
    const V = normalize(cameraPosition.sub(positionWorld));
    // |N·V|: three may flip back-face normals, so don't rely on the sign.
    const d = dot(N, V).abs();
    // Broad glow that fades out at the shell's silhouette (edge fade 0.3) and toward the centre.
    const glow = pow(float(1).sub(d), 4).mul(smoothstep(0, 0.45, d)).mul(2.6);
    // Light by the shell's radial direction (sign-safe).
    const ndl = dot(normalize(positionWorld), normalize(LIGHT.sun));
    const tint = mix(color(PALETTE.atmNight), color(PALETTE.atmDay), clamp(ndl.mul(0.5).add(0.5), 0, 1));
    const term = float(1).sub(smoothstep(0, 0.05, ndl.abs())); // a thin sliver at the day/night limb
    const col = mix(tint, color(PALETTE.atmTerm), term.mul(0.6));
    const k = mix(float(0.75), float(0.4), LIGHT.night).mul(intensity);
    return col.mul(glow).mul(k);
  })();
  return m;
}

/** Sky dome: dusk-navy gradient plus hashed stars that twinkle. */
export function sky(time, starBoost) {
  const m = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false });
  const hash3 = (p) => fract(sin(dot(p, vec3(127.1, 311.7, 74.7))).mul(43758.5453));
  m.colorNode = Fn(() => {
    const dir = normalize(positionLocal);
    const g = mix(color(PALETTE.skyBottom), color(PALETTE.skyTop), smoothstep(-0.6, 0.8, dir.y));
    // Stars: one candidate per cell on a 3D grid over the unit sphere.
    const cell = floor(dir.mul(70));
    const h = hash3(cell);
    const local = fract(dir.mul(70)).sub(0.5);
    const r = length(local);
    const on = step(0.985, h);
    const tw = sin(time.mul(h.mul(0.9).add(0.7)).add(h.mul(40))).mul(0.2).add(0.8);
    const star = on.mul(exp(r.mul(r).mul(-90))).mul(tw).mul(starBoost);
    return g.add(vec3(star));
  })();
  return m;
}

export { vec4 };
