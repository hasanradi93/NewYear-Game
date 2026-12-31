import { confettiSprite, flakeSprite, glowSprite, sparkSprite } from '@shared/animations/sprites';
import { createFlatCrowd, PICTURE_FRAGMENT } from '@shared/game-engine/flat-crowd';
import { CanvasTexture, type Mesh } from 'three';
import { BEND, type World } from './world';

/** Pictures in the small atlas below, from left to right. */
export const SPRITE = { glow: 0, spark: 1, snow: 2, paper: 3 } as const;
export type SpriteName = keyof typeof SPRITE;

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // x, height, distance, turn
attribute vec4 aTint; // red, green, blue, strength
attribute vec3 aKind; // picture, size, 1 adds light and 0 covers
varying vec2 vUv;
varying vec4 vTint;
varying float vAdd;
${BEND}
void main() {
  vec4 seen = viewMatrix * vec4(bend(vec3(aSpot.xy, -aSpot.z)), 1.0);
  float c = cos(aSpot.w), s = sin(aSpot.w);
  seen.xy += mat2(c, s, -s, c) * position.xy * aKind.y;
  vUv = vec2((position.x + 0.5 + aKind.x) * 0.25, position.y + 0.5);
  vTint = aTint;
  // Weaker far away, and gone before the camera flies through a halo.
  vTint.a *= (1.0 - smoothstep(70.0, 118.0, -seen.z) * 0.8) * smoothstep(0.6, 1.6, -seen.z / aKind.y);
  vAdd = aKind.z;
  gl_Position = projectionMatrix * seen;
  // Clouds of snow count as a little closer than they are, so the ground does not cut them.
  vec4 closer = projectionMatrix * vec4(seen.xy, min(-0.4, seen.z + aKind.y * 0.8 * (1.0 - vAdd)), 1.0);
  gl_Position.z = closer.z / closer.w * gl_Position.w;
}`;

/** Flat pictures that always face the player: lights, sparks, puffs of snow, confetti. Add them again every frame. */
export interface Sprites {
  readonly mesh: Mesh;
  readonly atlas: CanvasTexture;
  begin(): void;
  /** Colours are 0 to 1 as seen on screen. `add` 1 makes light, 0 covers what is behind. */
  add(name: SpriteName, x: number, y: number, d: number, size: number, red: number, green: number, blue: number, strength: number, add?: number, turn?: number): void;
  end(): void;
}

export function createSprites(world: World, limit: number): Sprites {
  const atlas = paintAtlas();
  const look = { vertexShader: VERTEX, fragmentShader: PICTURE_FRAGMENT, uniforms: { ...world.uniforms, uAtlas: { value: atlas } } };
  const { mesh, lists: [spots, tints, kinds], show } = createFlatCrowd(limit, { aSpot: 4, aTint: 4, aKind: 3 }, look, 10);
  let count = 0;

  return {
    mesh,
    atlas,
    begin() {
      count = 0;
    },
    add(name, x, y, d, size, red, green, blue, strength, add = 1, turn = 0) {
      if (count >= limit || strength <= 0.004 || size <= 0) return;
      spots?.setXYZW(count, x, y, d, turn);
      tints?.setXYZW(count, red, green, blue, strength);
      kinds?.setXYZ(count, SPRITE[name], size, add);
      count += 1;
    },
    end: () => show(count),
  };
}

/** The four pictures next to each other. Colours come later, so they are painted white. */
function paintAtlas(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  [glowSprite('255, 255, 255'), sparkSprite('255, 255, 255'), flakeSprite(), confettiSprite('#ffffff')].forEach((picture, index) => {
    ctx?.drawImage(picture, index * 64 + 1, 1, 62, 62);
  });
  const texture = new CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  texture.generateMipmaps = false;
  return texture;
}
