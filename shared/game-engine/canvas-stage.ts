import type { QualityTier } from '../utilities/device';
import { measure, watchSize, type Viewport } from './viewport';

export interface CanvasStage {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly view: Viewport;
  /** Runs now and after every size change. */
  onResize(listener: (view: Viewport) => void): void;
  /** Reset the transform so drawing uses CSS pixels, and clear the frame. */
  begin(): void;
  destroy(): void;
}

const MAX_SCALE: Record<QualityTier, number> = { high: 2, medium: 1.75, low: 1.25 };

/** A full-size, sharp 2D canvas that follows its host. */
export function createCanvasStage(host: HTMLElement, quality: QualityTier, opaque = false): CanvasStage {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage';
  host.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: !opaque });
  if (!ctx) throw new Error('Canvas is not available in this browser');

  const listeners = new Set<(view: Viewport) => void>();
  const view = measure(host, MAX_SCALE[quality]);

  const resize = (): void => {
    Object.assign(view, measure(host, MAX_SCALE[quality]));
    canvas.width = Math.round(view.width * view.scale);
    canvas.height = Math.round(view.height * view.scale);
    for (const listener of listeners) listener(view);
  };
  resize();
  const unwatch = watchSize(host, resize);

  return {
    canvas,
    ctx,
    view,
    onResize(listener) {
      listeners.add(listener);
      listener(view);
    },
    begin() {
      ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, view.width, view.height);
    },
    destroy() {
      unwatch();
      listeners.clear();
      canvas.width = 0;
      canvas.height = 0;
      canvas.remove();
    },
  };
}
