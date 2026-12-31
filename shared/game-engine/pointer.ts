export interface PointerPoint {
  /** Position inside the target, in CSS pixels. */
  x: number;
  y: number;
  /** Movement since the previous point. */
  dx: number;
  dy: number;
}

export interface PointerHandlers {
  down?(point: PointerPoint): void;
  /** Called for every sampled point, so fast strokes stay smooth. */
  move?(point: PointerPoint, pressed: boolean): void;
  up?(point: PointerPoint): void;
  /** A press that barely moved. */
  tap?(point: PointerPoint): void;
}

const TAP_DISTANCE = 12;
/** Children and older people often press slowly, in ms. */
const TAP_TIME = 1200;

/** One-finger, mouse and pen input as a single simple stream. Returns a function that stops it. */
export function trackPointer(target: HTMLElement, handlers: PointerHandlers): () => void {
  let activeId: number | null = null;
  let last = { x: 0, y: 0 };
  let start = { x: 0, y: 0, time: 0 };
  let travelled = 0;
  target.style.touchAction = 'none';

  const locate = (event: PointerEvent): PointerPoint => {
    const box = target.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    return { x, y, dx: x - last.x, dy: y - last.y };
  };

  const down = (event: PointerEvent): void => {
    if (activeId !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    activeId = event.pointerId;
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      // The pointer already left; the up event will tidy the state.
    }
    const point = locate(event);
    point.dx = 0;
    point.dy = 0;
    last = { x: point.x, y: point.y };
    start = { x: point.x, y: point.y, time: performance.now() };
    travelled = 0;
    handlers.down?.(point);
  };

  const move = (event: PointerEvent): void => {
    const pressed = event.pointerId === activeId;
    if (activeId !== null && !pressed) return;
    const samples = event.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length > 0 ? samples : [event]) {
      const point = locate(sample);
      last = { x: point.x, y: point.y };
      travelled = Math.max(travelled, Math.hypot(point.x - start.x, point.y - start.y));
      handlers.move?.(point, pressed);
    }
  };

  const up = (event: PointerEvent): void => {
    if (event.pointerId !== activeId) return;
    activeId = null;
    const point = locate(event);
    handlers.up?.(point);
    const quick = performance.now() - start.time < TAP_TIME;
    if (event.type === 'pointerup' && quick && travelled < TAP_DISTANCE) handlers.tap?.(point);
  };

  target.addEventListener('pointerdown', down);
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', up);
  return () => {
    target.removeEventListener('pointerdown', down);
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', up);
    target.removeEventListener('pointercancel', up);
  };
}
