import type { AudioEngine } from '../audio/audio-engine';
import { roundButton } from './button';
import { icon } from './icons';

/** One switch for all sound. It stays in the same corner from the letter to the card. */
export function createSoundSwitch(audio: Pick<AudioEngine, 'muted' | 'setMuted'>): HTMLButtonElement {
  const show = (): void => {
    root.replaceChildren(icon(audio.muted ? 'soundOff' : 'soundOn'));
    root.setAttribute('aria-pressed', String(!audio.muted));
  };
  const root = roundButton('soundOn', 'Sound', () => {
    audio.setMuted(!audio.muted);
    show();
  });
  root.classList.add('sound-switch');
  show();
  return root;
}
