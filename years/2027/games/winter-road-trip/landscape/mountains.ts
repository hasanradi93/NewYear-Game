import type { RandomSource } from '@shared/utilities/random';
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, type IUniform } from 'three';
import { LIGHT, type World } from '../rendering/world';

const VERTEX = /* glsl */ `
attribute vec2 aRidge; // height from 0 to 1, haze of this row of mountains
uniform float uHeading, uDip;
varying vec3 vNormal;
varying vec2 vRidge;
void main() {
  float c = cos(uHeading), s = sin(uHeading);
  mat2 turn = mat2(c, s, -s, c);
  vec3 place = position, n = normal;
  place.xz = turn * place.xz;
  n.xz = turn * n.xz;
  vNormal = n;
  vRidge = aRidge;
  place.y -= uDip * length(place.xz);
  gl_Position = projectionMatrix * viewMatrix * vec4(place + cameraPosition, 1.0);
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vNormal;
varying vec2 vRidge;
${LIGHT}
void main() {
  vec3 n = normalize(vNormal);
  vec3 snow = mix(vec3(0.30, 0.44, 0.86), vec3(0.74, 0.84, 1.0), smoothstep(0.42, 0.95, vRidge.x));
  vec3 colour = snow * (daylight(n) + uKey * 0.5 * max(-n.x, 0.0));
  float veil = mix(0.9, vRidge.y, smoothstep(0.0, 0.55, vRidge.x));
  gl_FragColor = vec4(mix(colour, uFog, veil), 1.0);
  #include <colorspace_fragment>
}`;

const AROUND = 264;
const UP = 6;

/** A round world of peaks: sharp tops, soft valleys. Always positive, at most about 1. */
const peaks = (angle: number, waves: readonly { often: number; size: number; phase: number }[]): number =>
  waves.reduce((sum, { often, size, phase }) => sum + size * (1 - Math.abs(Math.sin(angle * often * 0.5 + phase))) ** 1.25, 0);

/** Soft blue mountains all around, far away. They turn with the road but never come closer. */
export function createMountains(world: World, random: RandomSource, heading: IUniform<number>): Mesh {
  const positions: number[] = [];
  const ridges: number[] = [];
  const index: number[] = [];
  const layer = (radius: number, low: number, high: number, haze: number): void => {
    const waves = [[7, 0.6], [16, 0.3], [35, 0.12]].map(([often, size]) => ({ often: often!, size: size!, phase: random.range(0, 6.28) }));
    const start = positions.length / 3;
    for (let i = 0; i <= AROUND; i += 1) {
      const angle = (i / AROUND) * Math.PI * 2;
      const top = low + (high - low) * peaks(angle, waves) ** 1.2;
      for (let k = 0; k <= UP; k += 1) {
        const t = k / UP;
        const fold = Math.sin(angle * 30 + waves[1]!.phase) * 6 * t * (1 - t) + Math.sin(angle * 58 + t * 2) * 2 * (1 - t);
        const reach = radius - (1 - t) * 46 + fold;
        positions.push(Math.sin(angle) * reach, k === 0 ? -70 : top * t ** 1.25, -Math.cos(angle) * reach);
        ridges.push(t, haze);
        if (i === 0 || k === 0) continue;
        const here = start + i * (UP + 1) + k;
        const left = here - (UP + 1);
        index.push(left - 1, here - 1, here, left - 1, here, left);
      }
    }
  };
  layer(176, 13, 46, 0.42);
  layer(150, 5, 25, 0.2);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('aRidge', new BufferAttribute(new Float32Array(ridges), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...world.uniforms, uHeading: heading } }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return mesh;
}
