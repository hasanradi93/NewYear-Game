import { PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer, type Object3D, type Mesh, type Material, type Texture } from 'three';
import type { QualityTier } from '../utilities/device';
import { measure, watchSize, type Viewport } from './viewport';

export interface ThreeStage {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly view: Viewport;
  /** Runs now and after every size change. */
  onResize(listener: (view: Viewport) => void): void;
  /** Draw a frame. Pass dt so the stage can keep the game smooth. */
  render(dt: number): void;
  destroy(): void;
}

const MAX_SCALE: Record<QualityTier, number> = { high: 2, medium: 1.5, low: 1 };
/** Lower the resolution when frames take longer than this on average (seconds). */
const SLOW_FRAME = 1 / 42;
/** Every device stutters while a game begins (new pictures, first sounds). That says nothing about its speed. */
const WARM_UP = 3;

/** A full-size WebGL scene that lowers its own resolution on slow phones. */
export function createThreeStage(host: HTMLElement, quality: QualityTier): ThreeStage {
  const renderer = new WebGLRenderer({ antialias: quality !== 'low', powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.domElement.classList.add('stage');
  host.append(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 200);
  const view = measure(host, MAX_SCALE[quality]);
  const listeners = new Set<(view: Viewport) => void>();
  let reduction = 1;
  let average = 1 / 60;
  let settle = 0;
  let age = 0;

  const resize = (): void => {
    Object.assign(view, measure(host, MAX_SCALE[quality]));
    renderer.setPixelRatio(Math.max(0.75, view.scale * reduction));
    renderer.setSize(view.width, view.height, false);
    camera.aspect = view.width / view.height;
    camera.updateProjectionMatrix();
    for (const listener of listeners) listener(view);
  };
  resize();
  const unwatch = watchSize(host, resize);

  const adapt = (dt: number): void => {
    age += dt;
    if (age < WARM_UP) return;
    average += (dt - average) * 0.04;
    settle += dt;
    if (settle < 2 || average < SLOW_FRAME || reduction <= 0.55) return;
    reduction *= 0.82;
    settle = 0;
    average = 1 / 60;
    renderer.setPixelRatio(Math.max(0.75, view.scale * reduction));
  };

  return {
    renderer,
    scene,
    camera,
    view,
    onResize(listener) {
      listeners.add(listener);
      listener(view);
    },
    render(dt) {
      adapt(dt);
      renderer.render(scene, camera);
    },
    destroy() {
      unwatch();
      listeners.clear();
      release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/** Free the graphics memory of an object and everything inside it. */
export function release(root: Object3D): void {
  root.traverse((node) => {
    const mesh = node as Partial<Mesh>;
    mesh.geometry?.dispose();
    const materials = ([] as Material[]).concat(mesh.material ?? []);
    for (const material of materials) {
      for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
      material.dispose();
    }
  });
  root.clear();
}
