import { el, svg } from '../utilities/dom';
import { icon, type IconName } from './icons';

const SNOW =
  'M4 13C1 5 9 1 18 2h164c9-1 17 3 14 11-3 7-10 5-14 1s-10-2-14 2c-6 6-16 4-20-2s-10-3-14 0c-8 7-18 5-22-1s-14-3-18 2c-6 6-18 5-22-1s-10-4-14 0c-6 6-16 4-20-1s-12-1-16 3c-6 5-16 4-18-3z';

function snowCap(): SVGElement {
  return svg(
    'svg',
    { class: 'button__snow', viewBox: '0 0 200 21', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svg('path', { d: SNOW, fill: '#b9cdec', transform: 'translate(0 1.8)' }),
    svg('path', { d: SNOW, fill: '#ffffff' }),
  );
}

/** A few snowflakes fly off when a button is pressed. */
function puff(button: HTMLElement): void {
  if (!button.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 7; i += 1) {
    const flake = el('span', { class: 'flake', 'aria-hidden': 'true' });
    flake.style.left = `${10 + Math.random() * 80}%`;
    button.append(flake);
    const x = (Math.random() - 0.5) * 90;
    const y = -18 - Math.random() * 30;
    const steps = [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${x * 0.6}px, ${y}px) scale(1.1)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${x}px, ${y + 46}px) scale(0.5)`, opacity: 0 },
    ];
    flake.animate(steps, { duration: 520 + Math.random() * 260, easing: 'ease-out' }).onfinish = () => flake.remove();
  }
}

export interface ButtonOptions {
  label: string;
  icon?: IconName;
  look?: 'berry' | 'paper';
  small?: boolean;
  onPress(): void;
}

export function button(options: ButtonOptions): HTMLButtonElement {
  const classes = ['button', options.look === 'paper' && 'button--paper', options.small && 'button--small'];
  const node = el(
    'button',
    { type: 'button', class: classes.filter(Boolean).join(' ') },
    snowCap(),
    options.icon ? icon(options.icon) : null,
    el('span', { class: 'button__label' }, options.label),
  );
  node.addEventListener('click', () => {
    node.classList.add('button--pressed');
    setTimeout(() => node.classList.remove('button--pressed'), 480);
    puff(node);
    options.onPress();
  });
  return node;
}

export function setLabel(button: HTMLButtonElement, label: string): void {
  const words = button.querySelector('.button__label');
  if (words) words.textContent = label;
}

export function roundButton(name: IconName, label: string, onPress: () => void): HTMLButtonElement {
  return el('button', { type: 'button', class: 'round-button', 'aria-label': label, title: label, onclick: onPress }, icon(name));
}

export const textButton = (label: string, onPress: () => void): HTMLButtonElement =>
  el('button', { type: 'button', class: 'text-button', onclick: onPress }, label);
