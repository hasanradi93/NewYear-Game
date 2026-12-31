import { BackSide, BufferAttribute, BufferGeometry, Color, Group, Mesh, Points, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { RandomSource } from '@shared/utilities/random';
import type { World } from '../rendering/world';

const DOME = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  vec4 seen = viewMatrix * vec4(position * 180.0 + cameraPosition, 1.0);
  gl_Position = projectionMatrix * seen;
}`;

const AIR = /* glsl */ `
uniform vec3 uLow, uMiddle, uHigh, uTop, uMoon;
uniform float uAurora, uTime, uDip;
varying vec3 vDirection;
void main() {
  vec3 way = normalize(vDirection);
  float h = way.y + uDip; // 0 is the visible horizon
  vec3 colour = mix(uLow, uMiddle, smoothstep(0.02, 0.2, h));
  colour = mix(colour, uHigh, smoothstep(0.16, 0.38, h));
  colour = mix(colour, uTop, smoothstep(0.34, 0.85, h));
  float near = max(dot(way, uMoon), 0.0);
  colour += vec3(1.0, 0.86, 0.66) * (0.26 * pow(near, 160.0) + 0.09 * pow(near, 16.0));
  // The moon: a soft paper disc with a few round shadows.
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uMoon));
  vec2 disc = vec2(dot(way, right), dot(way, cross(uMoon, right))) / 0.034;
  float face = (1.0 - smoothstep(0.96, 1.04, length(disc))) * step(0.0, dot(way, uMoon));
  float spots = (1.0 - smoothstep(0.26, 0.34, length(disc - vec2(-0.3, 0.25)))) + (1.0 - smoothstep(0.17, 0.24, length(disc - vec2(0.35, -0.1)))) + (1.0 - smoothstep(0.12, 0.18, length(disc - vec2(-0.05, -0.5))));
  colour = mix(colour, vec3(1.0, 0.93, 0.78) * (1.0 - 0.10 * spots), face);
  // Northern lights on the last hill.
  float bow = way.x * 2.2 + sin(way.x * 5.0 + uTime * 0.12) * 0.35;
  float curtain = h - 0.27 - 0.06 * sin(bow * 3.0 + uTime * 0.2) - 0.03 * sin(bow * 9.0 - uTime * 0.33);
  float rays = 0.65 + 0.35 * sin(way.x * 46.0 + sin(way.x * 17.0 + uTime * 0.4) * 2.0);
  float shine = smoothstep(-0.015, 0.02, curtain) * exp(-max(curtain, 0.0) * 9.0) * rays;
  colour += uAurora * shine * mix(vec3(0.10, 0.62, 0.42), vec3(0.42, 0.22, 0.62), clamp(curtain * 4.5, 0.0, 1.0));
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;

/** Where the moon hangs: to the side, and above the visible horizon. */
const MOON = { side: 0.1, up: 0.265 } as const;

const STAR_VERTEX = /* glsl */ `
attribute vec3 aStar; // size, phase, colour
uniform float uTime, uHeading, uDensity, uDip;
varying vec2 vLight;
void main() {
  float c = cos(uHeading), s = sin(uHeading);
  vec3 way = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
  way.y -= uDip;
  gl_Position = projectionMatrix * viewMatrix * vec4(way * 170.0 + cameraPosition, 1.0);
  gl_PointSize = aStar.x * uDensity;
  vLight = vec2(0.65 + 0.35 * sin(uTime * (0.8 + aStar.z * 2.2) + aStar.y), aStar.z);
}`;

const STAR_FRAGMENT = /* glsl */ `
uniform float uStars;
varying vec2 vLight;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  float light = (1.0 - smoothstep(0.1, 1.0, away)) * vLight.x * uStars;
  gl_FragColor = vec4(mix(vec3(1.0, 0.92, 0.78), vec3(0.80, 0.90, 1.0), vLight.y) * light, light);
  #include <colorspace_fragment>
}`;

export interface Sky {
  readonly root: Group;
  readonly uniforms: { uLow: { value: Color }; uMiddle: { value: Color }; uHigh: { value: Color }; uTop: { value: Color }; uAurora: { value: number }; uStars: { value: number }; uHeading: { value: number } };
  /** The far sky turns the other way when the road turns. */
  update(heading: number, density: number): void;
}

export function createSky(world: World, random: RandomSource, stars: number): Sky {
  const moon = new Vector3();
  const uniforms = {
    uTime: world.uniforms.uTime,
    uDip: world.uniforms.uDip,
    uLow: { value: new Color() },
    uMiddle: { value: new Color() },
    uHigh: { value: new Color() },
    uTop: { value: new Color() },
    uMoon: { value: moon },
    uAurora: { value: 0 },
    uStars: { value: 1 },
    uHeading: { value: 0 },
    uDensity: { value: 1 },
  };
  const dome = new Mesh(new SphereGeometry(1, 24, 16), new ShaderMaterial({ vertexShader: DOME, fragmentShader: AIR, uniforms, side: BackSide, depthWrite: false }));
  const far = new Points(starField(random, stars), new ShaderMaterial({ vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, uniforms, transparent: true, depthWrite: false }));
  dome.frustumCulled = false;
  far.frustumCulled = false;
  dome.renderOrder = 5;
  const root = new Group();
  root.add(dome, far);
  return {
    root,
    uniforms,
    update(heading, density) {
      uniforms.uHeading.value = heading;
      uniforms.uDensity.value = density;
      // Late at night it stands high above the family tree.
      const late = uniforms.uAurora.value;
      const angle = MOON.side - 0.24 * late - heading * 0.7;
      moon.set(Math.sin(angle), MOON.up + 0.17 * late - uniforms.uDip.value, -Math.cos(angle)).normalize();
    },
  };
}

function starField(random: RandomSource, count: number): BufferGeometry {
  const places = new Float32Array(count * 3);
  const looks = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const up = random.range(0.16, 0.98);
    const around = random.range(0, Math.PI * 2);
    const flat = Math.sqrt(1 - up * up);
    places.set([Math.cos(around) * flat, up, Math.sin(around) * flat], i * 3);
    looks.set([random.next() ** 3 * 4.6 + 1.6, random.range(0, 6.28), random.next()], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(places, 3));
  geometry.setAttribute('aStar', new BufferAttribute(looks, 3));
  return geometry;
}
