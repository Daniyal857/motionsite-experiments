// Smooth noise read from one small picture instead of being computed: a single texture fetch in
// place of four hashes, which is most of the cost of a painterly shader. Repeats every 256 units.
import { DataTexture, LinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three/webgpu';
import { floor, fract, texture } from 'three/tsl';

const SIZE = 256;
let map = null;
function noiseMap() {
  if (map) return map;
  const data = new Uint8Array(SIZE * SIZE * 4);
  let s = 90721; // fixed, so every visit and every test sees the same noise
  for (let i = 0; i < data.length; i++) {
    s = (s * 16807) % 2147483647;
    data[i] = s >> 7;
  }
  map = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
/** 0 … 1, smooth, one hill per unit. */
export const noise = (p) => {
  const f = fract(p);
  return texture(noiseMap(), floor(p).add(f.mul(f).mul(f.mul(-2).add(3))).add(0.5).div(SIZE)).level(0).r;
};
