import { DataTexture, LinearFilter, RGBAFormat, type Texture } from 'three';
import { MAP_SIZE } from './world';

const PIXELS = 64;
const PER_TILE = PIXELS / MAP_SIZE;

/** A small picture of the garden from above that says how much lantern light falls where. */
export interface Pools {
  readonly texture: Texture;
  begin(): void;
  /** Colours are light, not paint: 1 is a bright lantern. */
  add(x: number, z: number, radius: number, power: number, red?: number, green?: number, blue?: number): void;
  end(): void;
}

export function createPools(): Pools {
  const light = new Float32Array(PIXELS * PIXELS * 3);
  const bytes = new Uint8Array(PIXELS * PIXELS * 4).fill(0);
  const texture = new DataTexture(bytes, PIXELS, PIXELS, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  let sum = 0;
  let drawn = -1;

  return {
    texture,
    begin() {
      light.fill(0);
      sum = 0;
    },
    add(x, z, radius, power, red = 1, green = 0.6, blue = 0.27) {
      if (power < 0.004) return;
      sum += power * (1 + x * 0.37 + z * 0.73 + radius);
      const [cx, cz, reach] = [(x / MAP_SIZE + 0.5) * PIXELS - 0.5, (z / MAP_SIZE + 0.5) * PIXELS - 0.5, radius * PER_TILE];
      for (let row = Math.max(0, Math.ceil(cz - reach)); row <= Math.min(PIXELS - 1, cz + reach); row += 1) {
        for (let column = Math.max(0, Math.ceil(cx - reach)); column <= Math.min(PIXELS - 1, cx + reach); column += 1) {
          const away = ((column - cx) ** 2 + (row - cz) ** 2) / (reach * reach);
          if (away >= 1) continue;
          const amount = power * (1 - away) ** 2;
          const at = (row * PIXELS + column) * 3;
          light[at]! += red * amount;
          light[at + 1]! += green * amount;
          light[at + 2]! += blue * amount;
        }
      }
    },
    end() {
      // Nothing moved: keep the picture that is already on the graphics card.
      if (Math.abs(sum - drawn) < 0.0005) return;
      drawn = sum;
      for (let i = 0; i < PIXELS * PIXELS; i += 1) {
        for (let c = 0; c < 3; c += 1) bytes[i * 4 + c] = Math.min(255, light[i * 3 + c]! * 160);
      }
      texture.needsUpdate = true;
    },
  };
}
