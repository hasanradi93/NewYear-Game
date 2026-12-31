import { brand } from '../configuration/brand';
import { finePrint } from './fine-print';
import type { EditionGame } from '../experience/edition';
import { el } from '../utilities/dom';
import { button, textButton } from './button';
import { closeDialog, openDialog } from './dialog';
import { icon } from './icons';

export interface WishViewOptions {
  wish: string;
  games: readonly EditionGame[];
  discovered: readonly string[];
  canReact: boolean;
  onShare(): void;
  onSave(): void;
  onCopy(): void;
  onAnother(): void;
  onReplay(): void;
  onLove(): void;
  onPick(slug: string): void;
}

export interface WishView {
  readonly root: HTMLElement;
  /** The place of the card. */
  readonly picture: HTMLImageElement;
  /** Show the card full screen, where it can be saved by hand. */
  enlarge(): void;
}

/** One stamp for every game in the album. Finished games show their picture. */
function stamps(options: WishViewOptions): HTMLElement {
  const items = options.games.map((game, index) => {
    const found = options.discovered.includes(game.slug);
    return el(
      'button',
      {
        type: 'button',
        class: found ? 'stamp stamp--found' : 'stamp',
        'aria-label': found ? `Play ${game.title}` : `Open surprise letter ${index + 1}`,
        title: found ? game.title : 'A surprise',
        onclick: () => options.onPick(game.slug),
      },
      found ? el('img', { src: game.art, alt: '', loading: 'lazy' }) : el('span', { 'aria-hidden': 'true' }, '?'),
    );
  });
  const count = options.discovered.length;
  const text = count === options.games.length ? 'You opened every letter. Thank you for playing!' : `${count} of ${options.games.length} letters opened`;
  return el('div', { class: 'album' }, el('p', {}, text), el('div', { class: 'album__stamps' }, ...items));
}

export function createWishView(options: WishViewOptions): WishView {
  const author = brand.author.split(' ')[0] ?? brand.author;
  const picture = el('img', { class: 'wish__picture', alt: `New Year card: ${options.wish}`, width: 1080, height: 1350 });
  const byHand = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ? 'Right-click the card to save it, or take a screenshot.'
    : 'Press and hold the card to save it, or take a screenshot.';
  const enlarge = (): void => {
    const box = el(
      'dialog',
      { class: 'viewer', 'aria-label': 'Your card', onclick: () => closeDialog(box) },
      el('img', { src: picture.src, alt: picture.alt }),
      el('p', {}, byHand),
    );
    box.addEventListener('close', () => box.remove());
    openDialog(box);
  };

  const card = el('button', { type: 'button', class: 'wish__card', 'aria-label': 'See the card full screen', onclick: enlarge }, picture);
  const action = (name: 'save' | 'copy', label: string, onPress: () => void): HTMLElement =>
    el('button', { type: 'button', class: 'wish__tool', onclick: onPress }, icon(name), label);

  const root = el(
    'section',
    { class: 'view wish' },
    el('h2', { class: 'wish__title', tabindex: '-1' }, 'Your wish has arrived'),
    card,
    el('p', { class: 'wish__signature' }, brand.signature),
    el('p', { class: 'unseen', role: 'status' }, options.wish),
    el(
      'div',
      { class: 'wish__actions' },
      button({ label: 'Send it to someone', icon: 'share', onPress: options.onShare }),
      el('div', { class: 'wish__tools' }, action('save', 'Save picture', options.onSave), action('copy', 'Copy wish', options.onCopy)),
      button({ label: 'Open another letter', icon: 'letter', look: 'paper', onPress: options.onAnother }),
      el(
        'div',
        { class: 'wish__more' },
        textButton('Play this again', options.onReplay),
        options.canReact ? textButton(`Send ${author} some love`, options.onLove) : null,
      ),
    ),
    stamps(options),
    el('footer', { class: 'wish__footer' }, finePrint(), el('p', { class: 'wish__studio' }, brand.studio)),
  );
  return { root, picture, enlarge };
}
