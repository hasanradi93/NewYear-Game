import type { EditionGame } from '../experience/edition';
import { el } from '../utilities/dom';
import { button } from './button';
import { gesturePicture } from './gesture';

export interface Ticket {
  readonly root: HTMLElement;
  readonly play: HTMLButtonElement;
}

/** The surprise inside the letter: which game it is and how to play it, in one glance. */
export function createTicket(game: EditionGame, onPlay: () => void): Ticket {
  const play = button({ label: 'Play', icon: 'play', onPress: onPlay });
  play.classList.add('ticket__play');
  const root = el(
    'section',
    { class: 'ticket', 'aria-labelledby': 'ticket-title' },
    el('div', { class: 'ticket__art' }, el('img', { src: game.art, alt: '', width: 1080, height: 810, draggable: 'false' })),
    el(
      'div',
      { class: 'ticket__body' },
      el('h2', { id: 'ticket-title', class: 'ticket__title', tabindex: '-1' }, game.title),
      el('div', { class: 'ticket__how' }, gesturePicture(game.gesture), el('p', {}, game.howTo)),
      play,
    ),
  );
  return { root, play };
}
