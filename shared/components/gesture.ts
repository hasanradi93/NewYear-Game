import type { Gesture } from '../experience/edition';
import { svg } from '../utilities/dom';

const HAND =
  'M9 2.6a2 2 0 0 1 4 0V10l5.6 1.5a2.8 2.8 0 0 1 2 3.1l-.7 4.7a3.6 3.6 0 0 1-3.6 3.1h-5.2a3.6 3.6 0 0 1-2.8-1.3L4 16.3a1.7 1.7 0 0 1 2.5-2.3L9 15.8z';

const line = (d: string, name = 'gesture__line'): SVGElement => svg('path', { d, class: name });
const dot = (x: number, y: number, name = 'gesture__dot'): SVGElement => svg('circle', { cx: x, cy: y, r: 4, class: name });

/** The picture behind the moving hand, one for each way of playing. */
const PICTURES: Record<Gesture, () => SVGElement[]> = {
  steer: () => [line('M22 30l-8 8 8 8'), line('M98 30l8 8-8 8'), line('M18 38h84', 'gesture__line gesture__line--faint')],
  wipe: () => [line('M20 22h62L30 38h60L40 54h52', 'gesture__line gesture__line--wipe')],
  look: () => [
    svg('rect', { x: 14, y: 14, width: 92, height: 44, rx: 6, class: 'gesture__line gesture__line--faint' }),
    line('M34 30l-8 7 8 7'),
    line('M86 30l8 7-8 7'),
  ],
  turn: () => [
    svg('g', { class: 'gesture__tile' }, svg('rect', { x: 40, y: 16, width: 40, height: 40, rx: 7, class: 'gesture__line gesture__line--faint' }), line('M60 16v12q0 8 8 8h12')),
  ],
  trace: () => [line('M22 48L48 20 74 44 100 18', 'gesture__line gesture__line--trace'), dot(22, 48), dot(48, 20), dot(74, 44), dot(100, 18)],
};

/** A tiny animation that shows how to play before anyone reads a word. */
export function gesturePicture(gesture: Gesture): SVGElement {
  return svg(
    'svg',
    { class: `gesture gesture--${gesture}`, viewBox: '0 0 120 76', 'aria-hidden': 'true' },
    ...PICTURES[gesture](),
    svg('g', { class: 'gesture__hand' }, svg('path', { d: HAND, transform: 'translate(-11 -2)' })),
  );
}
