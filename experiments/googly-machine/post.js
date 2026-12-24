// One post pass (TSL, so it compiles to WGSL or GLSL):
//  1. Pixelate the machine layer into cells of `cell` device px.
//  2. Ordered dithering: compare the cell's luma, mapped into "tone space", with a 4×4 Bayer
//     threshold, so in-between luma values become a fixed pattern mix of the two nearest tones.
//  3. A dilated silhouette mask paints a clean dark margin, so background glyphs never touch it.
//  4. The eye layer (rendered separately, not dithered) goes on top, crisp.
import { DataTexture, RGBAFormat, NearestFilter, RepeatWrapping, RenderPipeline } from 'three/webgpu';
import {
  Fn, pass, uniform, screenCoordinate, screenSize, luminance, floor, mod, vec2, vec4, float, color, mix, step, max, min, clamp, pow, texture,
} from 'three/tsl';
import { TONES, BANDS, COLORS, PAPER_SHADE } from './palette.js';

function bayerTexture() {
  const m = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const data = new Uint8Array(m.flatMap((v) => {
    const x = Math.round(((v + 0.5) / 16) * 255);
    return [x, x, x, 255];
  }));
  const tex = new DataTexture(data, 4, 4, RGBAFormat);
  tex.minFilter = tex.magFilter = NearestFilter;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createPost(renderer, scene, machineCam, eyeCam) {
  const machinePass = pass(scene, machineCam);
  const eyePass = pass(scene, eyeCam);
  const mTex = machinePass.getTextureNode('output');
  const eTex = eyePass.getTextureNode('output');
  const bayer = texture(bayerTexture());

  const uCell = uniform(3); // device px per dither cell
  const uMargin = uniform(8); // device px of clean margin around the silhouette
  const uDither = uniform(1); // 0 = show the raw render (Theory toggle)

  const edges = [0, ...BANDS, 1];
  const srgbLuma = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  };
  const lShade = srgbLuma(PAPER_SHADE);
  const lPaper = srgbLuma(COLORS.paper);
  const tones = TONES.map((h) => color(h));

  const out = Fn(() => {
    const frag = screenCoordinate.xy;
    const cell = floor(frag.div(uCell));
    const uvCell = cell.add(0.5).mul(uCell).div(screenSize);
    const c = mTex.sample(uvCell);

    // Luma in perceptual (sRGB-ish) space, then into tone space 0..5 using the band edges.
    const l = pow(luminance(c.rgb).max(0), float(1 / 2.2));
    let p = float(0);
    for (let i = 0; i < edges.length - 1; i++) {
      p = p.add(clamp(l.sub(edges[i]).div(edges[i + 1] - edges[i]), 0, 1));
    }
    const b = bayer.sample(mod(cell, 4).add(0.5).div(4)).r; // 0..1
    const idx = floor(p.sub(0.5).add(b));
    // Body materials stop at tone 3: paper white is reserved for paper and the eyes.
    const bodyIdx = min(idx, 3);
    let tone = tones[0];
    for (let k = 1; k < tones.length; k++) tone = mix(tone, tones[k], step(k - 0.5, bodyIdx));

    // Paper is recognised by colour: low saturation and bright (the body is saturated
    // orange, ink and shadows are dark). It gets its own 2-tone dither: shade ↔ paper white.
    const mx = max(max(c.r, c.g), c.b);
    const mn = min(min(c.r, c.g), c.b);
    const sat = mx.sub(mn).div(mx.max(1e-4));
    const isPaper = step(sat, 0.3).mul(step(0.35, l));
    const pp = clamp(l.sub(lShade).div(lPaper - lShade), 0, 1);
    const paperTone = mix(color(PAPER_SHADE), color(COLORS.paper), step(1, floor(pp.add(b))));
    tone = mix(tone, paperTone, isPaper);

    const raw = mTex.sample(screenCoordinate.xy.div(screenSize));
    const machineRgb = mix(raw.rgb, tone, uDither);
    const machineA = mix(raw.a, step(0.5, c.a), uDither);

    // Dilated mask: 8 taps on a ring of radius uMargin.
    let maskA = float(0);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const off = vec2(Math.cos(a), Math.sin(a)).mul(uMargin).div(screenSize);
      maskA = max(maskA, mTex.sample(screenCoordinate.xy.div(screenSize).add(off)).a);
    }

    const e = eTex.sample(screenCoordinate.xy.div(screenSize));
    const base = mix(color(COLORS.bg), machineRgb, machineA);
    const rgb = mix(base, e.rgb, e.a);
    const a = max(max(machineA, step(0.5, maskA)), e.a);
    return vec4(rgb.mul(a), a); // premultiplied for the transparent canvas
  });

  const pipeline = new RenderPipeline(renderer, out());
  return { pipeline, uCell, uMargin, uDither };
}
