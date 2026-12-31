import { Color, Vector2, Vector3, Vector4, type IUniform, type Texture } from 'three';
import { BOW, type Route } from '../landscape/route';

type Uniforms = Record<string, IUniform>;

/** Values that every material in the scene shares. They are written once per frame. */
export interface World {
  readonly uniforms: Uniforms & {
    uAt: IUniform<number>;
    uTime: IUniform<number>;
    uPath: IUniform<Vector4>;
    /** The car: x, height, distance, direction. */
    uCar: IUniform<Vector4>;
    uBeam: IUniform<number>;
    uDome: IUniform<Color>;
    uBounce: IUniform<Color>;
    uKey: IUniform<Color>;
    uFog: IUniform<Color>;
    uFogRange: IUniform<Vector2>;
    /** How far the horizon lies below the eye, because the planet is round. */
    uDip: IUniform<number>;
  };
  /** Move the bent world so that this distance is level and straight ahead. */
  follow(d: number): void;
  /** From road coordinates to the scene, the same way the shaders do it. */
  toScene(x: number, y: number, d: number, out: Vector3): Vector3;
}

export function createWorld(route: Route, lights: Texture): World {
  const uniforms = {
    uRoad: { value: route.texture },
    uRoadFirst: { value: route.first },
    uLights: { value: lights },
    uAt: { value: 0 },
    uTime: { value: 0 },
    uPath: { value: new Vector4() },
    uCar: { value: new Vector4() },
    uBeam: { value: 1 },
    uDome: { value: new Color() },
    uBounce: { value: new Color() },
    uKey: { value: new Color() },
    uKeyFrom: { value: new Vector3(-0.42, 0.5, 0.76).normalize() },
    uFog: { value: new Color() },
    uFogRange: { value: new Vector2(24, 132) },
    uDip: { value: 0.2 },
  };
  return {
    uniforms,
    follow(d) {
      uniforms.uAt.value = d;
      uniforms.uPath.value.set(route.side(d), route.heading(d), route.height(d), route.slope(d));
    },
    toScene(x, y, d, out) {
      const ahead = d - uniforms.uAt.value;
      const path = uniforms.uPath.value;
      return out.set(x + route.side(d) - path.x - path.y * ahead, y + route.height(d) - path.z - path.w * ahead - BOW * ahead * ahead, -d);
    },
  };
}

/** Vertex shader part: lays the straight road over hills, around corners and over the round planet. */
export const BEND = /* glsl */ `
uniform sampler2D uRoad;
uniform float uRoadFirst, uAt, uTime;
uniform vec4 uPath;
vec3 roadAt(float d) {
  float t = clamp(d - uRoadFirst, 0.0, 1248.0);
  int i = int(t);
  return mix(texelFetch(uRoad, ivec2(i, 0), 0).xyz, texelFetch(uRoad, ivec2(i + 1, 0), 0).xyz, t - float(i));
}
vec3 bend(vec3 p) {
  float ahead = -p.z - uAt;
  vec3 road = roadAt(-p.z);
  p.x += road.x - uPath.x - uPath.y * ahead;
  p.y += road.y - uPath.z - uPath.w * ahead - ${BOW} * ahead * ahead;
  return p;
}
`;

/** Fragment shader part: sky light, a warm key light, lamps on the snow, headlights and haze. */
export const LIGHT = /* glsl */ `
uniform vec3 uDome, uBounce, uKey, uKeyFrom, uFog;
uniform vec4 uCar;
uniform vec2 uFogRange;
uniform float uBeam;
uniform sampler2D uLights;
// Strong light stays colourful: a lamp paints the snow peach, never plain white.
vec3 soften(vec3 colour) {
  float strong = max(colour.r, max(colour.g, colour.b));
  float eased = strong < 0.6 ? strong : 0.6 + 0.4 * (1.0 - exp((0.6 - strong) * 1.9));
  colour *= eased / max(strong, 0.001);
  return mix(colour, vec3(eased), 0.24 * smoothstep(0.9, 2.6, strong));
}
vec3 lampLight(vec3 place) {
  return texture2D(uLights, vec2(place.x / 64.0 + 0.5, -place.z / 128.0)).rgb * 1.9 * exp(-max(place.y, 0.0) * 0.16);
}
float headlights(vec3 place) {
  vec2 q = vec2(place.x - uCar.x, -place.z - uCar.z);
  float c = cos(uCar.w), s = sin(uCar.w);
  float ahead = q.y * c - q.x * s - 1.7;
  float side = q.x * c + q.y * s;
  float wide = 0.42 + max(ahead, 0.0) * 0.17;
  vec2 lamp = vec2(side - 0.62, side + 0.62) / wide;
  float pool = exp(-lamp.x * lamp.x * 1.6) + exp(-lamp.y * lamp.y * 1.6);
  return uBeam * pool * smoothstep(-0.2, 2.2, ahead) * exp(-ahead * 0.085) * exp(-max(place.y - 1.2, 0.0) * 0.8);
}
vec3 daylight(vec3 n) {
  return mix(uBounce, uDome, n.y * 0.5 + 0.5) + uKey * max(dot(n, uKeyFrom), 0.0);
}
// Near a lamp the blue of the evening gives way to its warm light.
vec3 eveningLight(vec3 n, vec3 lamps) {
  return daylight(n) * (1.0 - 0.52 * min(lamps.r, 1.0)) + lamps;
}
vec3 haze(vec3 colour, float far) {
  float t = clamp((far - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
  return mix(soften(colour), uFog, t * (0.35 + t * (1.95 - 1.3 * t)) * 0.94);
}
`;
