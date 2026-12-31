import { trackKeyboard } from '@shared/game-engine/keyboard';
import { trackPointer } from '@shared/game-engine/pointer';
import type { Viewport } from '@shared/game-engine/viewport';
import { clamp, damp, TAU } from '@shared/utilities/math';
import type { LookCamera } from './camera';

/** A press that moves less than this is a tap, however slow the finger is. In CSS pixels. */
const TAP_DISTANCE = 10;
/** How fast the arrow keys look around, in CSS pixels per second. */
const KEY_SPEED = 620;

export interface ControlOptions {
  host: HTMLElement;
  view: Viewport;
  camera: LookCamera;
  /** `generous` is a tap by the keyboard: it may miss a little. */
  onTap(x: number, y: number, generous: boolean): void;
  /** Would a tap here do something special? Used for the mouse cursor. */
  isSpecial(x: number, y: number): boolean;
}

export interface Controls {
  enabled: boolean;
  /** Where the ring of the keyboard is, or null while no keys are used. */
  readonly ring: { x: number; y: number } | null;
  resize(): void;
  update(dt: number): void;
  /** The golden ring of the keyboard. Only visible while keys are used. */
  draw(ctx: CanvasRenderingContext2D, time: number): void;
  destroy(): void;
}

/** Finger, mouse, wheel and keyboard, all turned into "look around" and "tap here". */
export function createControls({ host, view, camera, onTap, isSpecial }: ControlOptions): Controls {
  const ring = { x: view.width / 2, y: view.height * 0.6, shown: 0, beat: 0 };
  let start = { x: 0, y: 0 };
  let travelled = 0;
  let pressed = false;

  const cursor = (name: string): void => {
    if (host.style.cursor !== name) host.style.cursor = name;
  };

  const stopPointer = trackPointer(host, {
    down(point) {
      if (!controls.enabled) return;
      pressed = true;
      start = { x: point.x, y: point.y };
      travelled = 0;
      ring.shown = 0;
      camera.grab();
    },
    move(point, held) {
      if (!controls.enabled) return;
      if (!held) {
        cursor(isSpecial(point.x, point.y) ? 'pointer' : 'grab');
        return;
      }
      if (!pressed) return;
      travelled = Math.max(travelled, Math.hypot(point.x - start.x, point.y - start.y));
      if (travelled >= TAP_DISTANCE) cursor('grabbing');
      camera.drag(point.dx, point.dy);
    },
    up(point) {
      if (!pressed) return;
      pressed = false;
      cursor('grab');
      camera.release(travelled >= TAP_DISTANCE);
      if (controls.enabled && travelled < TAP_DISTANCE) onTap(point.x, point.y, false);
    },
  });

  const onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    if (!controls.enabled) return;
    const lines = event.deltaMode === 1 ? 32 : 1;
    camera.push((event.deltaX + event.deltaY) * lines, 0);
  };
  host.addEventListener('wheel', onWheel, { passive: false });

  const keyboard = trackKeyboard((key) => {
    if (!controls.enabled) return;
    if (key === 'action' && ring.shown > 0) {
      ring.beat = 1;
      onTap(ring.x, ring.y, true);
    }
    ring.shown = 6;
  });

  const controls: Controls = {
    enabled: false,
    get ring() { return ring.shown > 0 ? { x: Math.round(ring.x), y: Math.round(ring.y) } : null; },
    resize() {
      ring.x = view.width / 2;
      ring.y = clamp(ring.y, 80, view.height - 40);
    },
    update(dt) {
      ring.beat = Math.max(0, ring.beat - dt * 3);
      ring.shown = Math.max(0, ring.shown - dt);
      if (!controls.enabled) return;
      const dx = Number(keyboard.held('right')) - Number(keyboard.held('left'));
      const dy = Number(keyboard.held('down')) - Number(keyboard.held('up'));
      if (dx === 0 && dy === 0) return;
      ring.shown = 6;
      const step = KEY_SPEED * dt;
      const before = camera.x;
      if (dx) camera.push(dx * step, 0);
      // The ring stays in the middle until the village ends, then it walks on alone.
      if (dx && camera.x === before) ring.x = clamp(ring.x + dx * step * 0.6, 30, view.width - 30);
      else if (dx) ring.x = damp(ring.x, view.width / 2, 6, dt);
      ring.y += dy * step * 0.6;
      const high = 90;
      const low = view.height - 40;
      if (ring.y < high || ring.y > low) camera.push(0, dy * step * 0.6);
      ring.y = clamp(ring.y, high, low);
    },
    draw(ctx, time) {
      if (ring.shown <= 0) return;
      const radius = 30 + Math.sin(time * 4) * 2 - ring.beat * 9;
      ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
      ctx.globalAlpha = Math.min(1, ring.shown * 2);
      for (const [colour, wide] of [['rgba(30, 28, 80, 0.45)', 8], ['#ffd98a', 4]] as const) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    destroy() {
      stopPointer();
      keyboard.destroy();
      host.removeEventListener('wheel', onWheel);
      host.style.cursor = '';
    },
  };
  return controls;
}
