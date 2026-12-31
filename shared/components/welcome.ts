import type { Edition } from '../experience/edition';
import type { Names } from '../sharing/links';
import { el } from '../utilities/dom';
import { createEnvelope, type Envelope } from './envelope';
import { finePrint } from './fine-print';

export interface Welcome {
  readonly root: HTMLElement;
  readonly envelope: Envelope;
  destroy(): void;
}

const two = (value: number): string => String(value).padStart(2, '0');

export function countdownText(year: number, now = new Date()): string {
  const left = new Date(year, 0, 1).getTime() - now.getTime();
  if (left <= 0) return `Happy New Year ${year}!`;
  const seconds = Math.floor(left / 1000);
  const days = Math.floor(seconds / 86400);
  if (days > 1) return `${days} days until ${year}`;
  return `${year} begins in ${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}

export function createWelcome(edition: Edition, names: Names, sealArt: string, onOpen: () => void): Welcome {
  const envelope = createEnvelope(names, sealArt, onOpen);
  const clock = el('p', { class: 'welcome__clock' });
  const tick = (): void => {
    clock.textContent = countdownText(edition.year);
  };
  tick();
  const timer = window.setInterval(tick, 1000);
  const sentence = edition.headline.replace('New Year', 'New\u00a0Year');
  const headline = names.to ? sentence.charAt(0).toLowerCase() + sentence.slice(1) : sentence;
  const root = el(
    'section',
    { class: 'view welcome' },
    el('div', { class: 'welcome__words' }, el('h1', {}, names.to ? el('span', { class: 'welcome__name' }, `${names.to},`) : null, headline), clock),
    el('div', { class: 'welcome__letter' }, envelope.root, el('p', { class: 'welcome__prompt', 'aria-hidden': 'true' }, 'Tap the seal to open')),
    finePrint(),
  );
  return {
    root,
    envelope,
    destroy() {
      window.clearInterval(timer);
      root.remove();
    },
  };
}
