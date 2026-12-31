import type { GameHud } from '../game-engine/contract';
import { el, svg } from '../utilities/dom';
import { roundButton } from './button';

export interface Hud extends GameHud {
  readonly root: HTMLElement;
  setMuted(muted: boolean): void;
  destroy(): void;
}

const COLOURS = ['#ffd27a', '#ff7466', '#7fd6b0', '#8fbcff'];

/** A string of bulbs. Each step of the game switches one on. */
function lightString(total: number): { root: SVGElement; bulbs: SVGElement[] } {
  const gap = 24;
  const width = gap * total;
  const sag = (x: number): number => 5 + 7 * Math.sin((x / width) * Math.PI);
  const bulbs: SVGElement[] = [];
  let wire = `M0 5`;
  for (let x = 6; x <= width; x += 6) wire += `L${x} ${sag(x).toFixed(1)}`;
  const root = svg('svg', { class: 'lights', viewBox: `0 0 ${width} 32`, 'aria-hidden': 'true' }, svg('path', { d: wire, class: 'lights__wire' }));
  for (let i = 0; i < total; i += 1) {
    const x = gap * (i + 0.5);
    const y = sag(x);
    const colour = COLOURS[i % COLOURS.length] ?? '#ffd27a';
    const bulb = svg(
      'g',
      { class: 'lights__bulb', transform: `translate(${x} ${y.toFixed(1)})` },
      svg('path', { d: 'M-2.6 0h5.2v3.5h-5.2z', class: 'lights__cap' }),
      svg('path', { d: 'M0 3.2c5 0 5.5 5 3.4 8.4Q1.8 14.4 0 15.4-1.8 14.4-3.4 11.6-5.5 8.2 0 3.2z', class: 'lights__glass', fill: colour }),
    );
    (bulb as SVGElement).style.color = colour;
    bulbs.push(bulb);
    root.append(bulb);
  }
  return { root, bulbs };
}

export function createHud(options: { muted: boolean; onMute(): void; onHelp(): void }): Hud {
  const lights = el('div', { class: 'hud__lights', role: 'img', 'aria-label': 'Progress' });
  const sound = roundButton(options.muted ? 'soundOff' : 'soundOn', 'Sound', options.onMute);
  const hint = el('p', { class: 'hud__hint', role: 'status', hidden: true });
  const root = el('div', { class: 'hud' }, el('div', { class: 'hud__bar' }, roundButton('help', 'Help', options.onHelp), lights, sound), hint);

  let bulbs: SVGElement[] = [];
  let timer = 0;

  return {
    root,
    setProgress(done, total) {
      if (bulbs.length !== total) {
        const next = lightString(total);
        bulbs = next.bulbs;
        lights.replaceChildren(next.root);
      }
      bulbs.forEach((bulb, index) => bulb.classList.toggle('lights__bulb--on', index < done));
      lights.setAttribute('aria-label', `Progress: ${done} of ${total}`);
    },
    hint(text, seconds = 4) {
      window.clearTimeout(timer);
      hint.hidden = !text;
      if (!text) return;
      hint.textContent = text;
      hint.classList.remove('hud__hint--in');
      void hint.offsetWidth;
      hint.classList.add('hud__hint--in');
      timer = window.setTimeout(() => {
        hint.hidden = true;
      }, seconds * 1000);
    },
    setMuted(muted) {
      const next = roundButton(muted ? 'soundOff' : 'soundOn', 'Sound', options.onMute);
      sound.replaceChildren(...next.childNodes);
      sound.setAttribute('aria-pressed', String(muted));
    },
    destroy() {
      window.clearTimeout(timer);
      root.remove();
    },
  };
}
