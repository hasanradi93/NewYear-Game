import type { Names } from '../sharing/links';
import { el, svg } from '../utilities/dom';
import { wait } from '../utilities/timing';

/** The folded paper, 300 wide and 200 high. The yearly clip paints the same shapes. */
export const PAPER = {
  back: 'M8 0h284a8 8 0 0 1 8 8v184a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8z',
  sides: 'M0 6l138 104q12 9 24 0L300 6v186a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z',
  pocket: 'M3 197L136 96q14-10 28 0l133 101q-2 3-6 3H9q-4 0-6-3z',
  flap: 'M4 0h292q6 2 1 7L163 118q-13 10-26 0L3 7Q-2 2 4 0z',
  lowerEdge: 'M0 190h300v2a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z',
  /** Red and blue air-mail stripes along the lower edge. Every second one is blue. */
  stripes: Array.from({ length: 19 }, (_, i) => `M${i * 17 - 8} 201l7-8h8l-7 8z`),
} as const;

const shape = (name: 'back' | 'sides' | 'pocket' | 'flap', extra: SVGElement[] = []): SVGElement =>
  svg('svg', { class: `envelope__${name}`, viewBox: '0 0 300 200', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { d: PAPER[name] }), ...extra);

/** The stripes, cut to the rounded corners. */
function stripes(): SVGElement[] {
  const marks = PAPER.stripes.map((d, i) => svg('path', { d, class: i % 2 ? 'envelope__stripe envelope__stripe--blue' : 'envelope__stripe' }));
  const edge = svg('clipPath', { id: 'envelope-edge' }, svg('path', { d: PAPER.lowerEdge }));
  return [edge, svg('g', { 'clip-path': 'url(#envelope-edge)' }, ...marks)];
}

/** Longer names are written smaller, on two lines when needed. */
const LONG_NAME = 13;

export interface Envelope {
  readonly root: HTMLElement;
  /** The sheet of paper inside. */
  readonly paper: HTMLElement;
  /** Break the seal, lift the flap and let the letter slide out. */
  open(calm: boolean): Promise<void>;
}

/** A letter from the new year, closed with a wax seal. */
export function createEnvelope(names: Names, sealArt: string, onPress: () => void): Envelope {
  const half = (side: 'left' | 'right'): HTMLElement =>
    el('img', { class: `seal__half seal__half--${side}`, src: sealArt, alt: '', width: 132, height: 132, draggable: 'false' });

  const seal = el(
    'button',
    { type: 'button', class: 'seal', 'aria-label': 'Open your New Year letter', onclick: onPress },
    half('left'),
    half('right'),
  );

  const paper = el('div', { class: 'envelope__letter', 'aria-hidden': 'true' });
  const name = names.to || 'you';
  const root = el(
    'div',
    { class: 'envelope' },
    shape('back'),
    paper,
    shape('sides'),
    shape('pocket', stripes()),
    el(
      'p',
      { class: 'envelope__names' },
      el('span', { class: name.length > LONG_NAME ? 'envelope__to envelope__to--long' : 'envelope__to' }, `For ${name}`),
      names.from ? el('span', { class: 'envelope__from' }, `from ${names.from}`) : null,
    ),
    shape('flap'),
    seal,
  );

  return {
    root,
    paper,
    async open(calm) {
      seal.disabled = true;
      root.classList.add('envelope--broken');
      await wait(calm ? 60 : 380);
      root.classList.add('envelope--open');
      await wait(calm ? 60 : 720);
      root.classList.add('envelope--empty');
      await wait(calm ? 60 : 420);
    },
  };
}
