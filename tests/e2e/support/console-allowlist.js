// Known-harmless browser messages. Exact substrings only, each with a reason.
// Adding an entry is reviewed like code.
export const allowlist = [
  {
    text: 'GPU stall due to ReadPixels',
    reason: 'SwiftShader perf warning when tests read canvas pixels; not an app error',
  },
  {
    text: 'Automatic fallback to software WebGL has been deprecated',
    reason: 'Chromium notice on SwiftShader WebGL in headless runs; real GPUs never see it',
  },
  {
    text: 'Instance dropped in popErrorScope',
    reason:
      'Headless Chromium with --enable-unsafe-webgpu drops the Dawn instance soon after the first present (the device-lost issue in the playbook). hello-tsl shows it too after ~4 s; the webgpu project only checks initialisation, pixels are tested on WebGL 2.',
  },
  {
    text: 'Running out of reserved outsideRenderPass queueSerial',
    reason:
      'ANGLE (Vulkan on SwiftShader) "GL Driver Message … Performance" hint, logged when a long seek replay issues many GL calls outside a render pass. A driver performance note in our software renderer, not an app error; seen on pocket-planet (PR #4) with identical pixels.',
  },
];
export const isAllowed = (msg) => allowlist.some((a) => msg.includes(a.text));
