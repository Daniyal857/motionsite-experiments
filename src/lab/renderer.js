import { WebGPURenderer } from 'three/webgpu';
import { flags } from './hooks.js';

function hasWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/**
 * Creates a three.js WebGPURenderer: WebGPU when available, WebGL 2 otherwise
 * (or when ?webgl is set). Returns null when neither is usable (or ?nogl).
 */
export async function createRenderer(canvasParent, options = {}) {
  if (flags.nogl) return null;
  const webgpu = !flags.webgl && 'gpu' in navigator && !!(await navigator.gpu.requestAdapter().catch(() => null));
  if (!webgpu && !hasWebGL2()) return null;

  const renderer = new WebGPURenderer({
    antialias: true,
    forceWebGL: !webgpu,
    // Needed for deterministic screenshots of the WebGL backend.
    preserveDrawingBuffer: flags.freeze,
    ...options,
  });
  try {
    await renderer.init();
  } catch (err) {
    console.warn('[lab] renderer init failed', err);
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  canvasParent.appendChild(renderer.domElement);
  addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

  const backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  return { renderer, backend };
}
