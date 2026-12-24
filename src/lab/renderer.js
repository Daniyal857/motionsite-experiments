import { WebGPURenderer } from 'three/webgpu';
import { flags, lab, setReady, setError } from './hooks.js';

function hasWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/**
 * Creates a three.js WebGPURenderer: WebGPU when available, WebGL 2 otherwise
 * (or when ?webgl is set).
 * Returns { renderer, backend }, or { error } when ?webgpu is set and WebGPU is
 * unavailable, or null when neither backend is usable (or ?nogl): show the fallback.
 */
export async function createRenderer(canvasParent, options = {}) {
  if (flags.nogl) {
    lab.backendReason = '?nogl';
    return null;
  }
  const adapter = !flags.webgl && 'gpu' in navigator ? await navigator.gpu.requestAdapter().catch(() => null) : null;
  const webgpu = !!adapter;
  if (flags.webgpu && !webgpu) return { error: '?webgpu: no WebGPU adapter' };
  if (!webgpu && !hasWebGL2()) {
    lab.backendReason = 'no WebGPU adapter and no WebGL 2 context';
    return null;
  }
  lab.backendReason = flags.webgl ? '?webgl' : webgpu ? '' : 'no WebGPU adapter';

  const renderer = new WebGPURenderer({
    antialias: true,
    forceWebGL: !webgpu,
    ...options,
  });
  try {
    await renderer.init();
  } catch (err) {
    return { error: `renderer init failed: ${err?.message ?? err}` };
  }

  // three can fall back to WebGL inside init() if the WebGPU device fails: honour ?webgpu.
  if (flags.webgpu && !renderer.backend.isWebGPUBackend) return { error: '?webgpu: WebGPU device init failed (fell back)' };

  const device = renderer.backend.device;
  if (device) {
    device.addEventListener('uncapturederror', (e) => lab.errors.push(`GPU: ${e.error?.message}`));
    device.lost.then((info) => info.reason !== 'destroyed' && lab.errors.push(`GPU device lost: ${info.message}`));
  }

  // Fixed pixel ratio under ?freeze so screenshots match across machines.
  renderer.setPixelRatio(flags.freeze ? 1 : Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.dataset.labCanvas = ''; // the experiment's WebGL canvas (pages may add 2D canvases)
  canvasParent.appendChild(renderer.domElement);
  addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

  // Counters are reset per lab step (see clock.js), not per browser frame,
  // so __lab.stats() describes the last rendered frame even when the clock is held.
  renderer.info.autoReset = false;
  lab.stats = () => {
    const { render, memory } = renderer.info;
    return {
      calls: render.drawCalls,
      triangles: render.triangles,
      points: render.points,
      lines: render.lines,
      geometries: memory.geometries,
      textures: memory.textures,
    };
  };

  const backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  return { renderer, backend };
}

/**
 * The usual experiment boot: renderer or fallback or error.
 * Returns { renderer, backend } only when the experiment should run.
 */
export async function boot(stage, showFallback, options) {
  const created = await createRenderer(stage, options);
  if (!created) {
    showFallback(stage);
    setReady('none');
    return null;
  }
  if (created.error) {
    // Visitors get the same graceful message; tests see data-lab-ready="error".
    if (!flags.webgpu) showFallback(stage);
    setError(created.error);
    return null;
  }
  return created;
}
