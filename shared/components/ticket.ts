import type { EditionGame } from '../experience/edition';
import { el } from '../utilities/dom';
import { button, setLabel } from './button';
import { gesturePicture } from './gesture';

export type TicketState = 'ready' | 'waiting' | 'offline';

export interface Ticket {
  readonly root: HTMLElement;
  show(state: TicketState): void;
  /** Begin at the place of the sheet of paper, as if the letter unfolds into the ticket. */
  unfoldFrom(paper: DOMRect): void;
}

/** Nobody should wonder whether Play was pressed, in ms. */
const SOON = 350;
const SLOW = 8000;

/** The surprise inside the letter: which game it is and how to play it, in one glance. */
export function createTicket(game: EditionGame, onPlay: () => void): Ticket {
  const note = el('p', { class: 'ticket__note', role: 'status' });
  let waiting = false;
  let timers: number[] = [];
  const play = button({ label: 'Play', icon: 'play', onPress: () => waiting || onPlay() });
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
      note,
      play,
    ),
  );
  return {
    root,
    show(state) {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers = [];
      waiting = state === 'waiting';
      play.setAttribute('aria-disabled', String(waiting));
      note.textContent = state === 'offline' ? 'There is no connection right now. Your game waits for you here.' : '';
      if (!waiting) return setLabel(play, state === 'offline' ? 'Try again' : 'Play');
      timers = [
        window.setTimeout(() => setLabel(play, 'Just a moment…'), SOON),
        window.setTimeout(() => { note.textContent = 'Your connection is slow, but the game is on its way.'; }, SLOW),
      ];
    },
    unfoldFrom(paper) {
      const scale = paper.width / root.offsetWidth;
      const middle = root.offsetLeft + root.offsetWidth / 2;
      root.style.setProperty('--x', `${paper.left + paper.width / 2 - middle}px`);
      root.style.setProperty('--y', `${paper.top - root.offsetTop}px`);
      root.style.setProperty('--scale', scale.toFixed(3));
      root.style.setProperty('--fold', `${Math.max(0, 100 - (100 * paper.height) / (root.offsetHeight * scale)).toFixed(1)}%`);
      root.classList.add('ticket--unfold');
    },
  };
}
