// Raymarched SDF sculpture in TSL (compiles to WGSL or GLSL; runs on the WebGL 2 fallback).
//
// Signed distance functions give, for any point p, the distance to the nearest surface
// (negative inside). Sphere tracing steps along a ray by exactly that distance: nothing can
// be closer, so the step is always safe. min() of two SDFs is their union; the polynomial
// smooth-min blends them over a width k, which is what makes the forms melt.
import {
  Fn, uniform, vec2, vec3, vec4, float, length, abs, max, min, clamp, dot, normalize, cross, pow, exp, mix, sin, cos,
  smoothstep, Loop, Break, If, uv, color,
} from 'three/tsl';

export const MAX_STEPS = 96;
export const MAX_SHADOW = 24;

export function createUniforms() {
  return {
    sphere: uniform(vec3(-2.1, 0, 0)),
    torus: uniform(vec3(0, 0, 0)),
    torusRot: uniform(0), // radians, about x
    box: uniform(vec3(2.1, 0, 0)),
    boxRot: uniform(0), // radians, about y
    pull: uniform(vec2(0, 0)),
    k: uniform(0.1),
    wobble: uniform(0),
    time: uniform(0),
    iri: uniform(0),
    yaw: uniform(0),
    pitch: uniform(0),
    aspect: uniform(1),
    steps: uniform(80),
    shadowSteps: uniform(16),
    aoSamples: uniform(5),
    heatmap: uniform(0),
    fade: uniform(1),
  };
}

export function createSdfColor(U) {
  // --- primitives ---------------------------------------------------------------
  const sdSphere = (p, r) => length(p).sub(r);
  const sdTorus = (p, R, r) => length(vec2(length(p.xz).sub(R), p.y)).sub(r);
  const sdRoundBox = (p, b, r) => {
    const q = abs(p).sub(b).add(r);
    return length(max(q, 0)).add(min(max(q.x, max(q.y, q.z)), 0)).sub(r);
  };
  const rotX = (p, a) => vec3(p.x, p.y.mul(cos(a)).add(p.z.mul(sin(a))), p.z.mul(cos(a)).sub(p.y.mul(sin(a))));
  const rotY = (p, a) => vec3(p.x.mul(cos(a)).sub(p.z.mul(sin(a))), p.y, p.x.mul(sin(a)).add(p.z.mul(cos(a))));

  // Quadratic smooth-min (Inigo Quilez): never above min(a, b), so marching can't overshoot.
  const smin = (a, b, k) => {
    const kk = max(k, 1e-4);
    const h = max(kk.sub(abs(a.sub(b))), 0).div(kk);
    return min(a, b).sub(h.mul(h).mul(kk).mul(0.25));
  };

  const map = Fn(([p0]) => {
    const p = p0.sub(vec3(U.pull, 0));
    // A gentle breathing wobble in the liquid hold (amplitude driven by the timeline).
    const w = sin(p.x.mul(3.1).add(U.time.mul(1.7))).mul(sin(p.y.mul(2.7).sub(U.time.mul(1.3)))).mul(U.wobble);
    const a = sdSphere(p.sub(U.sphere), 0.9);
    const b = sdTorus(rotX(p.sub(U.torus), U.torusRot), 0.85, 0.28);
    const c = sdRoundBox(rotY(p.sub(U.box), U.boxRot), vec3(0.65), 0.18);
    return smin(smin(a, b, U.k), c, U.k).add(w);
  });

  // Normal from the SDF gradient: the tetrahedron trick needs 4 evaluations instead of 6.
  const calcNormal = Fn(([p]) => {
    const e = float(0.0015);
    const k1 = vec3(1, -1, -1);
    const k2 = vec3(-1, -1, 1);
    const k3 = vec3(-1, 1, -1);
    const k4 = vec3(1, 1, 1);
    return normalize(
      k1.mul(map(p.add(k1.mul(e))))
        .add(k2.mul(map(p.add(k2.mul(e)))))
        .add(k3.mul(map(p.add(k3.mul(e)))))
        .add(k4.mul(map(p.add(k4.mul(e))))),
    );
  });

  // Soft shadow: march toward the light; the closest near-miss darkens (k = 8 penumbra).
  const softShadow = Fn(([ro, rd]) => {
    const res = float(1).toVar();
    const t = float(0.02).toVar();
    Loop({ start: 0, end: MAX_SHADOW }, ({ i }) => {
      If(float(i).greaterThanEqual(U.shadowSteps), () => {
        Break();
      });
      const h = map(ro.add(rd.mul(t)));
      res.assign(min(res, h.mul(8).div(t)));
      t.addAssign(clamp(h, 0.02, 0.25));
      If(res.lessThan(0.002).or(t.greaterThan(6)), () => {
        Break();
      });
    });
    return clamp(res, 0, 1);
  });

  // Ambient occlusion: sample the SDF along the normal; less room = more occluded.
  const ambientOcc = Fn(([p, n]) => {
    const occ = float(0).toVar();
    const sca = float(1).toVar();
    Loop({ start: 0, end: 5 }, ({ i }) => {
      If(float(i).greaterThanEqual(U.aoSamples), () => {
        Break();
      });
      const hr = float(i).add(1).mul(0.08);
      const d = map(p.add(n.mul(hr)));
      occ.addAssign(hr.sub(d).mul(sca));
      sca.mulAssign(0.85);
    });
    return clamp(float(1).sub(occ.mul(0.6).mul(1.5)), 0, 1);
  });

  const ramp = (x) => {
    // 3-stop iridescence ramp #7CF2C8 → #B69CFF → #FFB86B, wrapping back to the first stop.
    const f = x.fract();
    const a = color('#7CF2C8');
    const b = color('#B69CFF');
    const c = color('#FFB86B');
    const ab = mix(a, b, smoothstep(0, 0.5, f));
    const abc = mix(ab, c, smoothstep(0.5, 0.85, f));
    return mix(abc, a, smoothstep(0.85, 1, f));
  };

  return Fn(() => {
    // Camera on a sphere of radius 6 around the origin, yaw/pitch from the pointer.
    const ro = vec3(sin(U.yaw).mul(cos(U.pitch)), sin(U.pitch), cos(U.yaw).mul(cos(U.pitch))).mul(6);
    const fwd = normalize(ro.negate());
    const right = normalize(cross(fwd, vec3(0, 1, 0)));
    const up = cross(right, fwd);
    const q = uv().sub(0.5).mul(vec2(U.aspect, 1)).mul(2);
    const fov = Math.tan((35 * Math.PI) / 360);
    const rd = normalize(fwd.add(right.mul(q.x.mul(fov))).add(up.mul(q.y.mul(fov))));

    // Background: flat --bg with a radial vignette.
    const vig = smoothstep(0.4, 1.4, length(q));
    const bg = mix(color('#0B0D10'), color('#06070A'), vig);
    const col = vec3(bg).toVar();

    // Early-out: does the ray hit the cluster's bounding sphere? (r 3.2: the box corners at
    // x = ±2.1 reach ~2.8 from the centre; the concept's 2.2 clipped them.)
    const oc = ro.sub(vec3(U.pull, 0));
    const bq = dot(oc, rd);
    const disc = bq.mul(bq).sub(dot(oc, oc).sub(3.2 * 3.2));
    const steps = float(0).toVar();

    If(disc.greaterThan(0), () => {
      const t = max(bq.negate().sub(disc.sqrt()), 0).toVar();
      const tFar = bq.negate().add(disc.sqrt());
      const hit = float(0).toVar();
      Loop({ start: 0, end: MAX_STEPS }, ({ i }) => {
        If(float(i).greaterThanEqual(U.steps), () => {
        Break();
      });
        const d = map(ro.add(rd.mul(t)));
        steps.addAssign(1);
        If(d.lessThan(t.mul(0.001)), () => {
          hit.assign(1);
          Break();
        });
        // The wobble term breaks the SDF's Lipschitz bound (|∇f| ≈ 1 + 4.1·wobble), so shorten
        // steps by the same factor to keep the march from overshooting.
        t.addAssign(d.div(U.wobble.mul(4.1).add(1)));
        If(t.greaterThan(tFar), () => {
        Break();
      });
      });

      If(hit.greaterThan(0.5), () => {
        const p = ro.add(rd.mul(t));
        const n = calcNormal(p);
        const v = rd.negate();
        const L = normalize(vec3(-0.4, 0.8, 0.5));
        const H = normalize(L.add(v));
        const ndl = max(dot(n, L), 0);
        const sh = softShadow(p.add(n.mul(0.01)), L);
        const ao = ambientOcc(p, n);
        const fres = pow(float(1).sub(max(dot(n, v), 0)), 3);
        const albedo = color('#15181D');
        const diffuse = albedo.mul(ndl.mul(sh).mul(0.9).add(0.25).mul(ao));
        const spec = pow(max(dot(n, H), 0), 64).mul(0.6).mul(sh);
        // Thin-film-ish iridescence: hue from the Fresnel term, so colour lives on rims and curvature.
        const iri = ramp(fres.mul(0.9).add(U.iri)).mul(fres.mul(0.85)).mul(ao);
        col.assign(diffuse.add(iri).add(vec3(spec)));
      });
    });

    // "Show step count" heatmap: steps 0 → max mapped #14171C → #FFB86B.
    const heat = mix(color('#14171C'), color('#FFB86B'), steps.div(U.steps));
    const out = mix(col, heat, U.heatmap);
    return vec4(mix(bg, out, U.fade), 1);
  })();
}

