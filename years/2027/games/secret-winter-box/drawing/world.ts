import { Color, DataTexture, LinearFilter, RGBAFormat, RepeatWrapping, Vector2, Vector3, Vector4, type IUniform, type Texture } from 'three';

/** The light map covers this many tiles in both directions, with the middle of the box in its middle. */
export const MAP_SIZE = 10;

/** Values every material shares. They are written once per frame. */
export interface World {
  readonly uniforms: Record<string, IUniform> & {
    uTime: IUniform<number>;
    /** Extra half width and half depth of the box, compared with the model for 4 by 4 tiles. */
    uGrow: IUniform<Vector2>;
    /** The lantern of the fox: place and brightness. */
    uLamp: IUniform<Vector4>;
    /** 0 is a sleeping garden, 1 is the big celebration. */
    uJoy: IUniform<number>;
    /** Warm light that pours out while the lid opens. */
    uBurst: IUniform<number>;
    uNoise: IUniform<Texture>;
  };
  destroy(): void;
}

export function createWorld(pools: Texture): World {
  const noise = createNoise();
  return {
    uniforms: {
      uTime: { value: 0 },
      uGrow: { value: new Vector2(-0.5, -0.5) },
      uLamp: { value: new Vector4(0, 0.6, 0, 0) },
      uJoy: { value: 0 },
      uBurst: { value: 0 },
      uPools: { value: pools },
      uNoise: { value: noise },
      uDome: { value: new Color('#8fa4f0').multiplyScalar(0.98) },
      uBounce: { value: new Color('#5a5fb4').multiplyScalar(0.62) },
      uKey: { value: new Color('#ffdcb8').multiplyScalar(0.88) },
      uKeyFrom: { value: new Vector3(-0.5, 0.78, 0.42).normalize() },
    },
    destroy: () => noise.dispose(),
  };
}

/** Soft random values that repeat, for wood grain, velvet and glitter. */
function createNoise(): Texture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  let state = 2027;
  for (let i = 0; i < data.length; i += 1) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    data[i] = (state >>> 16) & 255;
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Vertex shader part: makes the box wider or deeper without touching its corners and carvings. */
export const STRETCH = /* glsl */ `
uniform vec2 uGrow;
float slide(float at) { return sign(at) * clamp((abs(at) - 0.62) / 1.08, 0.0, 1.0); }
vec3 stretchBox(vec3 p) {
  p.x += slide(p.x) * uGrow.x;
  p.z += slide(p.z) * uGrow.y;
  return p;
}
vec3 stretchLid(vec3 p) {
  p.x += slide(p.x) * uGrow.x;
  p.y += clamp((p.y - 1.95) / 1.15, 0.0, 1.0) * uGrow.y * 2.0;
  return p;
}
`;

/**
 * Fragment shader part: night sky from above, warm light from the room, lanterns, and the fox with its lamp.
 * DUSK says how much of the sky and the room a thing gets: the garden is dim, so its lanterns matter.
 */
export const LIGHT = /* glsl */ `
#ifndef DUSK
#define DUSK vec3(1.0)
#endif
uniform vec3 uDome, uBounce, uKey, uKeyFrom;
uniform vec4 uLamp;
uniform float uTime, uJoy, uBurst;
uniform sampler2D uPools, uNoise;
vec3 poolAt(vec3 place) {
  return texture2D(uPools, place.xz / ${MAP_SIZE.toFixed(1)} + 0.5).rgb * exp(-max(place.y, 0.0) * 1.15);
}
vec3 lightOn(vec3 place, vec3 n, float soft) {
  vec3 light = mix(uBounce, uDome, n.y * 0.5 + 0.5);
  light += uKey * max(0.0, (dot(n, uKeyFrom) + soft) / (1.0 + soft));
  light *= mix(DUSK, vec3(0.90, 0.76, 0.72), uJoy * 0.24);
  // Close to a lantern the blue of the evening gives way, so lit snow turns golden and not white.
  vec3 pool = poolAt(place);
  light *= 1.0 - vec3(0.02, 0.22, 0.62) * min(1.0, pool.r * 2.4);
  light += pool * (0.62 + 0.38 * n.y) * 1.3;
  vec3 way = uLamp.xyz - place;
  float far = dot(way, way);
  light += vec3(1.0, 0.60, 0.25) * uLamp.w * (0.35 + 0.65 * max(0.0, dot(n, way / sqrt(far + 0.0001)))) / (0.55 + 7.0 * far);
  light += vec3(1.0, 0.62, 0.28) * uJoy * (0.13 + 0.1 * n.y);
  return light;
}
vec3 finish(vec3 colour) {
  colour *= 0.86;
  return (colour * (2.51 * colour + 0.03)) / (colour * (2.43 * colour + 0.59) + 0.14);
}
`;
