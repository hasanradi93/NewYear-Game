import { BufferAttribute, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, type ShaderMaterialParameters } from 'three';

/** Many small flat pictures drawn in one go: lights, sparks, puffs of snow, shadows. Written again for every frame. */
export interface FlatCrowd {
  readonly mesh: Mesh;
  /** The numbers of every picture, in the order in which the attributes were given. */
  readonly lists: readonly InstancedBufferAttribute[];
  /** Show the first `count` pictures. Call it once per frame, after writing the lists. */
  show(count: number): void;
}

/**
 * `attributes` says how many numbers each picture has per name, for example `{ aSpot: 4, aTint: 4 }`.
 * The corners of a picture are at -0.5 and 0.5. More `rows` let it follow uneven ground.
 * The shader decides per pixel between adding light and covering: colour times strength, and how much of the background stays.
 */
export function createFlatCrowd(
  limit: number,
  attributes: Readonly<Record<string, number>>,
  look: ShaderMaterialParameters,
  order: number,
  rows = 1,
): FlatCrowd {
  const geometry = new InstancedBufferGeometry();
  const corners: number[] = [];
  const triangles: number[] = [];
  for (let row = 0; row <= rows; row += 1) {
    corners.push(-0.5, row / rows - 0.5, 0, 0.5, row / rows - 0.5, 0);
    if (row > 0) triangles.push(row * 2 - 2, row * 2 - 1, row * 2 + 1, row * 2 - 2, row * 2 + 1, row * 2);
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  geometry.setIndex(triangles);
  const lists = Object.entries(attributes).map(([name, width]) => {
    const list = new InstancedBufferAttribute(new Float32Array(limit * width), width);
    list.setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, list);
    return list;
  });
  const material = new ShaderMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, ...look });
  const mesh = new Mesh(geometry, material);
  // The pictures are placed in the shader, so three.js cannot know whether they are in view.
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  return {
    mesh,
    lists,
    show(count) {
      geometry.instanceCount = count;
      mesh.visible = count > 0;
      for (const list of lists) {
        list.clearUpdateRanges();
        list.addUpdateRange(0, count * list.itemSize);
        list.needsUpdate = true;
      }
    },
  };
}

/**
 * The usual pixel shader: one picture out of `uAtlas`, in the colour and strength of `vTint`.
 * `vAdd` 1 adds light, 0 covers what is behind.
 */
export const PICTURE_FRAGMENT = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vTint;
varying float vAdd;
void main() {
  vec4 ink = texture2D(uAtlas, vUv) * vTint.a;
  gl_FragColor = vec4(ink.rgb * vTint.rgb, ink.a * (1.0 - vAdd));
}`;
