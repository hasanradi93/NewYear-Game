import type { ThreeStage } from '@shared/game-engine/three-stage';
import type { Object3D } from 'three';

/** Rest when a portion of work is done, so the page keeps moving while the world is built. */
export type Breathe = () => Promise<void>;

/**
 * Work in short turns with the page. A rest is only as long as one picture,
 * because somebody may already have pressed "Play" and is waiting for us.
 */
export function createTurns(portion = 40): Breathe {
  let started = performance.now();
  return async () => {
    if (performance.now() - started < portion) return;
    await new Promise<void>((resolve) => { setTimeout(resolve); });
    started = performance.now();
  };
}

/**
 * Draw every model once, one after the other, while the letter is still closed.
 * The graphics card then knows all of them, and nothing stutters when it first appears on the road.
 */
export async function warmUp({ scene, camera, renderer }: ThreeStage, breathe: Breathe): Promise<void> {
  const drawn: Object3D[] = [];
  scene.traverse((node) => {
    if ('geometry' in node) drawn.push(node);
  });
  renderer.compile(scene, camera);
  for (const one of drawn) one.visible = false;
  for (const one of drawn) {
    await breathe();
    one.visible = true;
    renderer.render(scene, camera);
    one.visible = false;
  }
  for (const one of drawn) one.visible = true;
}
