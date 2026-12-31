import { flakeSprite, glowSprite, sparkSprite } from '@shared/animations/sprites';
import { TAU } from '@shared/utilities/math';
import { BufferAttribute, CanvasTexture, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, type Vector3 } from 'three';

/** Pictures in the small atlas, from left to right. */
const PICTURES = ['glow', 'spark', 'snow', 'star', 'bokeh'] as const;
export type Picture = (typeof PICTURES)[number];
export type Tint = readonly [red: number, green: number, blue: number];

export const GOLD: Tint = [1, 0.66, 0.25];
export const AMBER: Tint = [1, 0.5, 0.06];
export const PALE: Tint = [1, 0.9, 0.68];
export const ICE: Tint = [0.72, 0.84, 1];
export const WHITE: Tint = [0.93, 0.96, 1];

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // place, turn
attribute vec4 aTint; // colour, strength
attribute vec3 aKind; // picture, size, 1 adds light and 0 covers
varying vec2 vUv;
varying vec4 vTint;
varying float vAdd;
void main() {
  vec4 seen = viewMatrix * vec4(aSpot.xyz, 1.0);
  // Half its size nearer to the eye, at the same spot on the screen: so the ground never cuts a light in two.
  seen.xyz *= 1.0 - aKind.y * 0.6 / max(1.0, -seen.z);
  float c = cos(aSpot.w), s = sin(aSpot.w);
  seen.xy += mat2(c, s, -s, c) * position.xy * aKind.y;
  vUv = vec2((position.x + 0.5 + aKind.x) / ${PICTURES.length.toFixed(1)}, position.y + 0.5);
  vTint = aTint;
  vAdd = aKind.z;
  gl_Position = projectionMatrix * seen;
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

/** Flat pictures that always face the player: lights, sparks, puffs of snow. They are added again every frame. */
export interface Sprites {
  readonly mesh: Mesh;
  readonly atlas: CanvasTexture;
  begin(): void;
  /** `add` 1 makes light, 0 covers what is behind. */
  add(picture: Picture, x: number, y: number, z: number, size: number, tint: Tint, strength: number, add?: number, turn?: number): void;
  at(picture: Picture, place: Vector3, size: number, tint: Tint, strength: number): void;
  end(): void;
}

export function createSprites(limit: number): Sprites {
  const dynamic = (width: number): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(limit * width), width).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
  const [spots, tints, kinds] = [dynamic(4), dynamic(4), dynamic(3)];
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('aSpot', spots);
  geometry.setAttribute('aTint', tints);
  geometry.setAttribute('aKind', kinds);
  const atlas = paintAtlas();
  const mesh = new Mesh(geometry, new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uAtlas: { value: atlas } },
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  let count = 0;

  const add: Sprites['add'] = (picture, x, y, z, size, tint, strength, light = 1, turn = 0) => {
    if (count >= limit || strength <= 0.004 || size <= 0) return;
    const [a, b, c] = [spots.array, tints.array, kinds.array];
    a[count * 4] = x;
    a[count * 4 + 1] = y;
    a[count * 4 + 2] = z;
    a[count * 4 + 3] = turn;
    b[count * 4] = tint[0];
    b[count * 4 + 1] = tint[1];
    b[count * 4 + 2] = tint[2];
    b[count * 4 + 3] = strength;
    c[count * 3] = PICTURES.indexOf(picture);
    c[count * 3 + 1] = size;
    c[count * 3 + 2] = light;
    count += 1;
  };

  return {
    mesh,
    atlas,
    add,
    at: (picture, place, size, tint, strength) => add(picture, place.x, place.y, place.z, size, tint, strength),
    begin() {
      count = 0;
    },
    end() {
      geometry.instanceCount = count;
      mesh.visible = count > 0;
      for (const [attribute, width] of [[spots, 4], [tints, 4], [kinds, 3]] as const) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * width);
        attribute.needsUpdate = true;
      }
    },
  };
}

/** All pictures next to each other. Colours come later, so they are painted white. */
function paintAtlas(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURES.length * 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    [glowSprite('255, 255, 255'), sparkSprite('255, 255, 255'), flakeSprite()].forEach((picture, index) => ctx.drawImage(picture, index * 64 + 1, 1, 62, 62));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const [reach, a] = [i % 2 === 0 ? 29 : 14, (i / 10) * TAU - Math.PI / 2];
      ctx.lineTo(3.5 * 64 + Math.cos(a) * reach, 32 + Math.sin(a) * reach);
    }
    ctx.fill();
    const soft = ctx.createRadialGradient(4.5 * 64, 32, 0, 4.5 * 64, 32, 30);
    soft.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
    soft.addColorStop(0.72, 'rgba(255, 255, 255, 0.72)');
    soft.addColorStop(0.86, 'rgba(255, 255, 255, 0.9)');
    soft.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = soft;
    ctx.fillRect(4 * 64, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  texture.generateMipmaps = false;
  return texture;
}
