// A receipt strip: fed out of the slot along a curling path, then torn off and dropped.
// The bend is done on the CPU (33 rows × 2 vertices), which runs the same on both backends.
// Path from the slot exit, by arc length s: straight for 0.25, then a downward arc of
// radius R (the curl), then straight down. Arc length is preserved, so the paper never stretches.
import { Mesh, PlaneGeometry, CanvasTexture, SRGBColorSpace, MeshBasicNodeMaterial, DoubleSide, Vector3 } from 'three/webgpu';
import { COLORS } from './palette.js';
import { drawMarks, PRINT_INKS } from './pad.js';

const SEG = 32;
const WIDTH = 0.8;
const STRAIGHT = 0.12;
const R = 0.6;
const EXIT = 0.45; // radians: the strip leaves the slot already angled down ~26°

function paperTexture(text, length, marks) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = Math.round(256 * (length / WIDTH));
  const g = c.getContext('2d');
  g.fillStyle = COLORS.paper;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = COLORS.ink;
  g.font = 'bold 34px ui-monospace, Menlo, monospace';
  g.textBaseline = 'top';
  // Shrink the type if one word is wider than the strip.
  const widest = Math.max(...text.split(' ').map((w) => g.measureText(w).width));
  if (widest > c.width - 40) g.font = `bold ${Math.floor((34 * (c.width - 40)) / widest)}px ui-monospace, Menlo, monospace`;
  // The bend turns the strip ~180° about x, so we see its back: flipY = false makes the
  // canvas top sit at the slot and read top → bottom down the hanging strip.
  const words = text.split(' ');
  let line = '';
  let y = 70; // clear of the curl
  for (const w of words) {
    if (g.measureText(line + w).width > c.width - 40) {
      g.fillText(line.trim(), 20, y);
      y += 40;
      line = '';
    }
    line += w + ' ';
  }
  g.fillText(line.trim(), 20, y);
  // P8: a rule and a dashed tear line, chunky enough to survive 3 px dithering.
  y += 50;
  g.fillRect(20, y, c.width - 40, 6);
  const tear = c.height - 30;
  for (let x = 10; x < c.width - 10; x += 28) g.fillRect(x, tear, 16, 6);
  // A drawing sits below the comment, on the part of the strip that hangs flat toward the viewer.
  if (marks) {
    const size = c.width - 28;
    g.translate(14, tear - 14 - size);
    drawMarks(g, marks, size, PRINT_INKS);
  }
  const tex = new CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class Ticket {
  constructor({ text, length, slot, marks = null }) {
    this.length = length;
    this.slot = slot;
    this.feed = 0; // 0..1 of the length out of the slot
    this.free = false; // torn off and falling
    this.vel = new Vector3();
    this.spin = 0;
    this.age = 0;
    const geo = new PlaneGeometry(WIDTH, length, 1, SEG);
    this.base = geo.attributes.position.array.slice();
    // Unlit: the paper stays on the two brightest/darkest tones, so the text survives the dither.
    const mat = new MeshBasicNodeMaterial({ color: '#ffffff', map: paperTexture(text, length, marks), side: DoubleSide });
    this.mesh = new Mesh(geo, mat);
    this.mesh.name = 'ticket';
    this.layout();
  }

  /** Re-bend the strip for the current feed amount. */
  layout() {
    const pos = this.mesh.geometry.attributes.position;
    const out = this.feed * this.length;
    const { y: y0, z: z0 } = this.slot;
    for (let i = 0; i < pos.count; i++) {
      const x = this.base[i * 3];
      const vy = this.base[i * 3 + 1]; // +length/2 at the leading edge
      const u = this.length / 2 - vy; // distance from the leading edge
      const s = out - u; // arc length beyond the slot exit
      let y;
      let z;
      if (s < STRAIGHT) {
        y = y0 - Math.max(s, 0) * Math.sin(EXIT);
        z = z0 + s * Math.cos(EXIT); // s < 0: still inside the machine (hidden)
      } else {
        // Arc of radius R continuing from angle EXIT down to vertical, then straight down.
        const sy = y0 - STRAIGHT * Math.sin(EXIT);
        const sz = z0 + STRAIGHT * Math.cos(EXIT);
        const arcLen = R * (Math.PI / 2 - EXIT);
        const th = EXIT + Math.min(s - STRAIGHT, arcLen) / R;
        // Tangent (cos θ, −sin θ), dθ/ds = 1/R  ⇒  z = R(sin θ − sin θ₀), y = R(cos θ − cos θ₀).
        z = sz + R * (Math.sin(th) - Math.sin(EXIT));
        y = sy + R * (Math.cos(th) - Math.cos(EXIT));
        if (s - STRAIGHT > arcLen) y -= s - STRAIGHT - arcLen;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere();
  }

  /** Tear off: from here the strip is a rigid body falling under gravity. */
  tear(vx, gravity) {
    this.free = true;
    // Re-centre the geometry so it spins about its own middle.
    const geo = this.mesh.geometry;
    geo.computeBoundingBox();
    const c = geo.boundingBox.getCenter(new Vector3());
    geo.translate(-c.x, -c.y, -c.z);
    this.mesh.position.add(c);
    this.gravity = gravity;
    this.vel.set(vx, 0.4, 0.3);
    this.spin = vx * 1.2;
  }

  stepFree(dt) {
    this.vel.y -= this.gravity * dt;
    this.mesh.position.addScaledVector(this.vel, dt);
    this.mesh.rotation.z += this.spin * dt;
    this.mesh.rotation.x = Math.max(this.mesh.rotation.x - 0.6 * dt, -0.45);
    this.age += dt;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.map.dispose();
    this.mesh.material.dispose();
  }
}
