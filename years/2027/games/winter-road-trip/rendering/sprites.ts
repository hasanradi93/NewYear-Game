import { confettiSprite, flakeSprite, glowSprite, sparkSprite } from '@shared/animations/sprites';
import { CanvasTexture, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial } from 'three';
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

const FRAGMENT = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vTint;
varying float vAdd;
void main() {
  vec4 ink = texture2D(uAtlas, vUv) * vTint.a;
  gl_FragColor = vec4(ink.rgb * vTint.rgb, ink.a * (1.0 - vAdd));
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
  const spots = dynamic(limit, 4);
  const tints = dynamic(limit, 4);
  const kinds = dynamic(limit, 3);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('aSpot', spots);
  geometry.setAttribute('aTint', tints);
  geometry.setAttribute('aKind', kinds);
  const atlas = paintAtlas();
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...world.uniforms, uAtlas: { value: atlas } },
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  const lists = [spots, tints, kinds];
  let count = 0;

  return {
    mesh,
    atlas,
    begin() {
      count = 0;
    },
    add(name, x, y, d, size, red, green, blue, strength, add = 1, turn = 0) {
      if (count >= limit || strength <= 0.004 || size <= 0) return;
      put(spots.array, count * 4, x, y, d, turn);
      put(tints.array, count * 4, red, green, blue, strength);
      put(kinds.array, count * 3, SPRITE[name], size, add);
      count += 1;
    },
    end() {
      geometry.instanceCount = count;
      mesh.visible = count > 0;
      for (const attribute of lists) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    },
  };
}

const dynamic = (count: number, width: number): InstancedBufferAttribute => {
  const attribute = new InstancedBufferAttribute(new Float32Array(count * width), width);
  attribute.setUsage(DynamicDrawUsage);
  return attribute;
};

function put(array: ArrayLike<number> & { [index: number]: number }, at: number, a: number, b: number, c: number, d?: number): void {
  array[at] = a;
  array[at + 1] = b;
  array[at + 2] = c;
  if (d !== undefined) array[at + 3] = d;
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
