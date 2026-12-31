import { createFireworks, type Fireworks } from '../animations/fireworks';
import { createSnowfall, type Snowfall } from '../animations/snowfall';
import { createTracker, type PlaySource } from '../analytics/tracker';
import sealArt from '../assets/seal.webp';
import { createAudioEngine } from '../audio/audio-engine';
import { auldLangSyne } from '../audio/songs/auld-lang-syne';
import { createTicket } from '../components/ticket';
import { toast } from '../components/toast';
import { createWelcome } from '../components/welcome';
import { brand } from '../configuration/brand';
import { loadImage } from '../game-engine/images';
import { nobody, readNames } from '../sharing/links';
import { detectQuality, prefersReducedMotion } from '../utilities/device';
import { el } from '../utilities/dom';
import { createRandom } from '../utilities/random';
import { wait, whenIdle } from '../utilities/timing';
import { chooseGame, chooseWish } from './chooser';
import type { Edition, EditionGame } from './edition';
import { createGameSession, type GameSession } from './game-session';
import { createGreeting, type Greeting } from './greeting';
import { createProgress } from './progress';

/** The whole journey: letter, ticket, game, fireworks, wish. Every edition uses this same flow. */
export function startExperience(edition: Edition): void {
  const app = document.getElementById('app');
  if (!app) throw new Error('The page is missing its #app element');
  const quality = detectQuality();
  const calm = prefersReducedMotion();
  const random = createRandom();
  const progress = createProgress(edition.year);
  const audio = createAudioEngine();
  const tracker = createTracker(edition.year);
  const slugs = edition.games.map((game) => game.slug);
  let names = readNames(window.location.hash);
  let snow: Snowfall | null = createSnowfall(app, quality, calm);
  let fireworks: Fireworks | null = null;
  let session: GameSession | null = null;
  let greeting: Greeting | null = null;
  const unsupported = new Set<string>();

  app.append(el('p', { class: 'studio' }, brand.studio));
  document.addEventListener('visibilitychange', () => audio.setPaused(document.visibilityState === 'hidden'));

  /** Fetch the code, pictures and music of a game before they are needed. */
  const warmUp = (game: EditionGame): void => {
    void loadImage(game.art).catch(() => undefined);
    void game.load().then((module) => module.preload?.()).catch(() => undefined);
    whenIdle(() => audio.prepare(game.song));
  };

  const setStage = (stage: string): void => {
    app.dataset.stage = stage;
  };

  const showTicket = (game: EditionGame): void => {
    setStage('ticket');
    warmUp(game);
    const current = createGameSession(app, game, audio);
    session = current;
    const view = el('div', { class: 'view ticket-view' });
    const ticket = createTicket(game, async () => {
      ticket.play.disabled = true;
      try {
        await current.ready;
      } catch (error) {
        console.warn(`${game.title} could not start`, error);
        return replaceBroken(game, view);
      }
      audio.play('whoosh');
      audio.music(game.song);
      view.classList.add('ticket-view--leaving');
      setTimeout(() => view.remove(), 500);
      snow?.destroy();
      snow = null;
      setStage('playing');
      tracker.start();
      current.begin();
      const ending = await current.finished;
      if (ending === 'another') return again(null, 'another');
      await celebrate(game, ending);
    });
    view.append(ticket.root);
    app.append(view);
    ticket.root.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    current.ready.catch(() => undefined);
  };

  /** A very old phone may not run every game. Offer another one instead of an error. */
  const replaceBroken = (game: EditionGame, view: HTMLElement): void => {
    unsupported.add(game.slug);
    view.remove();
    session?.destroy();
    if (unsupported.size >= edition.games.length) return toast('Please check your connection and open the link again.');
    toast('That game could not start here, so this is another surprise.');
    const next = chooseGame(edition.games.filter((entry) => !unsupported.has(entry.slug)), progress, random, game.slug);
    tracker.choose(next.slug, 'another');
    showTicket(next);
  };

  const celebrate = async (game: EditionGame, ending: 'completed' | 'skipped'): Promise<void> => {
    setStage('celebrating');
    const wish = chooseWish(game.wishes, progress.seenWishes(game.slug), random);
    progress.recordFinish(game.slug, wish.id);
    tracker.finish(ending, wish.id);
    fireworks ??= createFireworks(app, quality, {
      launch: (pan) => audio.play('rocket', { pan, volume: 0.35 }),
      burst: (pan) => audio.play('firework', { pan, volume: 0.4, pitch: 0.85 + Math.random() * 0.4 }),
    });
    audio.play('fanfare');
    if (!calm) fireworks.show(7);
    const [card] = await Promise.all([
      createGreeting({
        edition, game, wish, names, seal: sealArt, tracker, audio,
        discovered: progress.discovered(slugs),
        onNames: (typed) => { names = typed; },
        onAnother: () => again(null, 'another'),
        onReplay: () => again(game, 'replay'),
        onPick: (slug) => again(edition.games.find((entry) => entry.slug === slug) ?? null, 'another'),
      }),
      wait(calm ? 200 : 1500),
    ]);
    greeting = card;
    audio.music(auldLangSyne, 0.9);
    app.append(card.root);
    setStage('wish');
    setTimeout(() => audio.play('stamp'), calm ? 0 : 650);
    card.root.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    session?.destroy();
    session = null;
    warmUp(chooseGame(edition.games, progress, random, game.slug));
  };

  const again = (wanted: EditionGame | null, how: PlaySource): void => {
    const previous = progress.last;
    const next = wanted ?? chooseGame(edition.games, progress, random, previous);
    greeting?.destroy();
    greeting = null;
    session?.destroy();
    session = null;
    fireworks?.destroy();
    fireworks = null;
    snow ??= createSnowfall(app, quality, calm);
    audio.play('paper');
    audio.music(edition.welcome.song, 0.8);
    tracker.choose(next.slug, how);
    showTicket(next);
  };

  const direct = edition.games.find((game) => game.slug === app.dataset.game);
  const first = direct ?? chooseGame(edition.games, progress, random);
  const welcome = createWelcome(edition, names ?? nobody, sealArt, async () => {
    audio.unlock();
    audio.play('seal');
    audio.play('paper', { delay: 0.42 });
    audio.music(edition.welcome.song, 0.8);
    await welcome.envelope.open(calm);
    welcome.destroy();
    showTicket(first);
  });
  setStage('welcome');
  app.querySelector('.loading')?.remove();
  app.append(welcome.root);
  tracker.choose(first.slug, direct ? 'direct' : 'random');
  whenIdle(() => audio.prepare(edition.welcome.song, ['seal', 'paper', 'whoosh', 'tap']));
  warmUp(first);
}
