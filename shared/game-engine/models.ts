import type { AnimationClip, Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface Model {
  readonly scene: Group;
  readonly animations: AnimationClip[];
}

const loader = new GLTFLoader();

/** Load one .glb model. Files come from our own site only. */
export async function loadModel(url: string): Promise<Model> {
  const { scene, animations } = await loader.loadAsync(url);
  return { scene, animations };
}

export async function loadModels<K extends string>(urls: Record<K, string>): Promise<Record<K, Model>> {
  const names = Object.keys(urls) as K[];
  const models = await Promise.all(names.map((name) => loadModel(urls[name])));
  return Object.fromEntries(names.map((name, index) => [name, models[index]])) as Record<K, Model>;
}
