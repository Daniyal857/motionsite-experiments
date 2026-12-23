import { Scene, OrthographicCamera, Mesh, PlaneGeometry, MeshBasicNodeMaterial } from 'three/webgpu';
import { Fn, uniform, uv, vec2, vec3, cos, sin, length, mix } from 'three/tsl';
import gsap from 'gsap';
import { flags, setReady } from '../../src/lab/hooks.js';
import { createRenderer } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import './style.css';

mountChrome({ title: 'Cosine palettes in TSL' });
const stage = document.getElementById('stage');
const caption = document.getElementById('caption');

const created = await createRenderer(stage);
if (!created) {
  showNoGL(stage);
  setReady('none');
} else {
  const { renderer, backend } = created;

  // --- uniforms -----------------------------------------------------------
  const uTime = uniform(0);
  const uMix = uniform(0); // 0 = palette A, 1 = palette B (GSAP drives this)
  const uAspect = uniform(innerWidth / innerHeight);
  addEventListener('resize', () => (uAspect.value = innerWidth / innerHeight));

  // --- TSL: color(t) = a + b * cos(2π(c t + d)) ---------------------------
  const palette = Fn(([t, a, b, c, d]) => a.add(b.mul(cos(c.mul(t).add(d).mul(6.28318)))));

  const A = [vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(1.0, 1.0, 1.0), vec3(0.0, 0.1, 0.2)];
  const B = [vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(1.0, 0.7, 0.4), vec3(0.0, 0.15, 0.2)];

  const colorNode = Fn(() => {
    const p = uv().sub(0.5).mul(vec2(uAspect, 1.0));
    const ripple = sin(p.x.mul(7.0).add(uTime.mul(0.6))).mul(sin(p.y.mul(5.0).sub(uTime.mul(0.4)))).mul(0.08);
    const t = length(p).mul(1.6).sub(uTime.mul(0.12)).add(ripple);
    const k = uMix;
    return palette(t, mix(A[0], B[0], k), mix(A[1], B[1], k), mix(A[2], B[2], k), mix(A[3], B[3], k));
  })();

  const material = new MeshBasicNodeMaterial({ colorNode });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new Mesh(new PlaneGeometry(2, 2), material));

  // --- GSAP: paused tweens seeked from the lab clock (deterministic) -------
  const intro = gsap.timeline({ paused: true });
  intro.fromTo(caption, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.3);
  const blend = gsap.to(uMix, { value: 1, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });

  startLoop(renderer, (time) => {
    if (flags.reducedMotion) {
      // Still frame: intro finished, palettes half-blended.
      intro.progress(1);
      uMix.value = 0.5;
      uTime.value = 2.0;
    } else {
      intro.time(Math.min(time, intro.duration()));
      blend.totalTime(Math.max(time - 1.2, 0));
      uTime.value = time;
    }
    renderer.render(scene, camera);
  });

  // Wait for the first frame to reach the screen before signalling ready.
  requestAnimationFrame(() => setReady(backend));
}
