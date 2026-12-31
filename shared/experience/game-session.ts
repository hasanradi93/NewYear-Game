import type { AudioEngine } from '../audio/audio-engine';
import { button, textButton } from '../components/button';
import { createHud } from '../components/hud';
import { createSheet, type Sheet } from '../components/sheet';
import type { GameInstance } from '../game-engine/contract';
import { detectQuality, isQa, prefersReducedMotion } from '../utilities/device';
import { el } from '../utilities/dom';
import { createRandom } from '../utilities/random';
import type { EditionGame } from './edition';

export type Ending = 'completed' | 'skipped' | 'another';

export interface GameSession {
  /** The game is loaded and its first picture is drawn. */
  readonly ready: Promise<void>;
  readonly finished: Promise<Ending>;
  begin(): void;
  /** The game has ended. Its last picture stays alive, but there is nothing left to press. */
  rest(): void;
  /** The last picture fades away, then everything is cleaned up. */
  leave(): void;
  destroy(): void;
}

/** Runs one game from loading to its ending, with pause, help and clean-up. */
export function createGameSession(app: HTMLElement, game: EditionGame, audio: AudioEngine): GameSession {
  const host = el('main', { class: 'play-area', 'aria-label': game.title });
  app.append(host);
  let instance: GameInstance | null = null;
  let closed = false;
  let playing = false;
  let paused = false;
  let note: Sheet | null = null;
  let end: (ending: Ending) => void = () => undefined;
  const finished = new Promise<Ending>((resolve) => { end = resolve; });

  const pause = (value: boolean): void => {
    if (!playing || value === paused || !instance) return;
    paused = value;
    if (value) instance.pause();
    else instance.resume();
  };
  const onVisibility = (): void => {
    const away = document.visibilityState === 'hidden';
    pause(away || document.querySelector('dialog[open]') !== null);
  };
  document.addEventListener('visibilitychange', onVisibility);

  const help = (): void => {
    pause(true);
    let choice: Ending | null = null;
    const choose = (ending: Ending | null): void => {
      choice = ending;
      sheet.close();
    };
    const sheet = createSheet('How to play', [
      el('p', { class: 'sheet__lead' }, game.howTo),
      button({ label: 'Keep playing', icon: 'play', onPress: () => choose(null) }),
      button({ label: 'Open another letter', icon: 'letter', look: 'paper', small: true, onPress: () => choose('another') }),
      textButton('Just show me my wish', () => choose('skipped')),
    ], () => {
      note = null;
      if (choice) end(choice);
      else pause(false);
    });
    note = sheet;
    sheet.open();
  };

  const hud = createHud(help);
  hud.root.hidden = true;
  app.append(hud.root);

  const load = async (): Promise<void> => {
    const seed = Number(new URLSearchParams(window.location.search).get('seed')) || undefined;
    const module = await game.load();
    if (closed) return;
    const created = await module.default({
      host,
      hud,
      audio,
      random: createRandom(seed),
      reducedMotion: prefersReducedMotion(),
      quality: detectQuality(),
      complete: () => end('completed'),
    });
    if (closed) return created.destroy();
    instance = created;
    if (isQa()) Object.assign(window, { __game: { slug: game.slug, inspect: () => created.inspect() } });
    host.classList.add('play-area--visible');
  };

  const destroy = (): void => {
    closed = true;
    document.removeEventListener('visibilitychange', onVisibility);
    hud.destroy();
    instance?.destroy();
    instance = null;
    host.remove();
  };

  return {
    ready: load(),
    finished,
    begin() {
      if (playing || !instance) return;
      playing = true;
      hud.root.hidden = false;
      instance.start();
      onVisibility();
    },
    rest() {
      note?.close();
      hud.root.classList.add('hud--over');
    },
    leave() {
      pause(true);
      host.classList.remove('play-area--visible');
      window.setTimeout(destroy, 1000);
    },
    destroy,
  };
}
