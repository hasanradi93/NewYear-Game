import { createFireworks } from '../animations/fireworks';
import type { AudioEngine } from '../audio/audio-engine';
import type { QualityTier } from '../utilities/device';
import { el } from '../utilities/dom';

export interface CelebrationOptions {
  host: HTMLElement;
  audio: AudioEngine;
  quality: QualityTier;
  /** Less motion: no fireworks. */
  calm: boolean;
  /** The player finished the game, so there is a happy end to look at. */
  happyEnd: boolean;
  /** The game has fireworks of its own, so these begin a little later. */
  afterOthers: boolean;
}

export interface Celebration {
  /** Resolves when the happy end was seen long enough, or sooner with a tap. */
  readonly seen: Promise<void>;
  /** The card is here: darken everything behind it. The last rockets still burst above the dark. */
  dim(): void;
  destroy(): void;
}

/** How long the last picture of a game stays before the card covers it, in ms. */
const HAPPY_END = 3800;
const SHORT_END = 1500;
/** The last taps of the game itself do not mean impatience, in ms. */
const TOO_SOON = 1100;

/** Someone who still holds a steering key or presses the sound button is not in a hurry. */
function isImpatient(event: Event): boolean {
  if (event instanceof KeyboardEvent) return !event.repeat && ['Enter', ' ', 'Escape'].includes(event.key);
  return !(event.target instanceof Element && event.target.closest('button'));
}

/** Fireworks over the last picture of the game, and the change from there to the card. */
export function createCelebration({ host, audio, quality, calm, happyEnd, afterOthers }: CelebrationOptions): Celebration {
  const shade = el('div', { class: 'shade' });
  host.append(shade);
  const fireworks = calm
    ? null
    : createFireworks(host, quality, {
        launch: (pan) => audio.play('rocket', { pan, volume: 0.35 }),
        burst: (pan) => audio.play('firework', { pan, volume: 0.4, pitch: 0.85 + Math.random() * 0.4 }),
      });
  const first = window.setTimeout(() => fireworks?.show(happyEnd ? 5.2 : 3), afterOthers && happyEnd ? 1000 : 0);

  const began = performance.now();
  let hurry: (event: Event) => void = () => undefined;
  const seen = new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, happyEnd && !calm ? HAPPY_END : SHORT_END);
    hurry = (event) => {
      if (performance.now() - began < TOO_SOON || !isImpatient(event)) return;
      window.clearTimeout(timer);
      resolve();
    };
  });
  document.addEventListener('pointerdown', hurry);
  document.addEventListener('keydown', hurry);
  const stopListening = (): void => {
    document.removeEventListener('pointerdown', hurry);
    document.removeEventListener('keydown', hurry);
  };
  void seen.then(stopListening);

  return {
    seen,
    dim() {
      shade.classList.add('shade--on');
    },
    destroy() {
      window.clearTimeout(first);
      stopListening();
      fireworks?.destroy();
      shade.classList.remove('shade--on');
      window.setTimeout(() => shade.remove(), 700);
    },
  };
}
