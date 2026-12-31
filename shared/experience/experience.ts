import { createSnowfall, type Snowfall } from '../animations/snowfall';
import { createTracker, type PlaySource } from '../analytics/tracker';
import sealArt from '../assets/seal.webp';
import { createAudioEngine } from '../audio/audio-engine';
import { auldLangSyne } from '../audio/songs/auld-lang-syne';
import { createSoundSwitch } from '../components/sound-switch';
import { createTicket } from '../components/ticket';
import { toast } from '../components/toast';
import { createWelcome } from '../components/welcome';
import { brand } from '../configuration/brand';
import { loadImage } from '../game-engine/images';
import { lastingPath, readNames, type Names } from '../sharing/links';
import { detectQuality, prefersReducedMotion } from '../utilities/device';
import { el } from '../utilities/dom';
import { createRandom } from '../utilities/random';
import { whenIdle } from '../utilities/timing';
import { createBoarder, type Boarder } from './boarding';
import { createCelebration, type Celebration } from './celebration';
import { chooseWish } from './chooser';
import type { Edition, EditionGame } from './edition';
import { createGameSession, type Ending, type GameSession } from './game-session';
import { createGreeting, type Greeting } from './greeting';
import { createProgress } from './progress';
import { createSurprises } from './surprises';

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
  const surprises = createSurprises(edition.games, progress, random);
  const { pathname, search, hash } = window.location;
  window.history.replaceState(null, '', `${lastingPath(pathname, edition.year)}${search}${hash}`);
  const received = readNames(hash);
  /** Whoever got this letter is the one who sends the next. */
  let sending: Names = { to: '', from: received.to };
  let snow: Snowfall | null = createSnowfall(app, quality, calm);
  let boarder: Boarder | null = null;
  let party: Celebration | null = null;
  let greeting: Greeting | null = null;
  let current: EditionGame;
  let upcoming: EditionGame | null = null;
  /** Pictures stay in memory, so a ticket never waits for its own. */
  const arts = new Map<string, HTMLImageElement>();

  app.append(createSoundSwitch(audio), el('p', { class: 'studio' }, brand.studio));
  document.addEventListener('visibilitychange', () => audio.setPaused(document.visibilityState === 'hidden'));
  // Another personal letter was opened in this tab.
  window.addEventListener('hashchange', () => window.location.reload());

  /** Fetch the code, pictures and music of a game before they are needed. */
  const warmUp = (game: EditionGame): void => {
    void loadImage(game.art).then((image) => arts.set(game.slug, image)).catch(() => undefined);
    void game.load().then((module) => module.preload?.()).catch(() => undefined);
    whenIdle(() => audio.prepare(game.song));
  };

  const setStage = (stage: string): void => {
    app.dataset.stage = stage;
  };
  const focusTitle = (view: HTMLElement): void => view.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });

  /** The old scene moves away softly while the next one arrives. */
  const dismiss = (view: HTMLElement, remove: () => void = () => view.remove()): void => {
    view.inert = true;
    view.classList.add('view--leaving');
    window.setTimeout(remove, calm ? 0 : 480);
  };

  const showTicket = (game: EditionGame, paper?: DOMRect): void => {
    setStage('ticket');
    current = game;
    upcoming = null;
    warmUp(game);
    const crew = createBoarder(() => createGameSession(app, game, audio));
    boarder = crew;
    let interrupted = false;
    const view = el('div', { class: 'view ticket-view' });
    const ticket = createTicket(game, async () => {
      ticket.show('waiting');
      const result = await crew.board();
      ticket.show(result === 'offline' ? 'offline' : 'ready');
      if (result === 'offline') interrupted = true;
      else if (result !== 'broken') await play(game, result, view);
      // Some browsers remember a failed download until the page is opened again.
      else if (interrupted) window.location.reload();
      else await replaceBroken(game, view);
    });
    view.append(ticket.root);
    app.append(view);
    if (paper && !calm) ticket.unfoldFrom(paper);
    focusTitle(view);
  };

  const play = async (game: EditionGame, session: GameSession, ticket: HTMLElement): Promise<void> => {
    audio.play('whoosh');
    audio.music(game.song);
    dismiss(ticket);
    snow?.destroy();
    snow = null;
    setStage('playing');
    tracker.start();
    session.begin();
    const ending = await session.finished;
    if (ending === 'another') again(null, 'another');
    else await celebrate(game, ending);
  };

  /** A very old phone may not run every game. Offer another one instead of an error, and the wish in any case. */
  const replaceBroken = async (game: EditionGame, ticket: HTMLElement): Promise<void> => {
    dismiss(ticket);
    if (!surprises.giveUpOn(game)) {
      toast('The games cannot start here, but your wish can still arrive.');
      tracker.start();
      return celebrate(game, 'skipped');
    }
    toast('That game could not start here, so this is another surprise.');
    const next = surprises.next(game.slug);
    tracker.choose(next.slug, 'another');
    showTicket(next);
  };

  const celebrate = async (game: EditionGame, ending: Exclude<Ending, 'another'>): Promise<void> => {
    setStage('celebrating');
    boarder?.session?.rest();
    const wish = chooseWish(game.wishes, progress.seenWishes(game.slug), random);
    progress.recordFinish(game.slug, wish.id);
    tracker.finish(ending, wish.id);
    audio.play('fanfare');
    party = createCelebration({ host: app, audio, quality, calm, happyEnd: ending === 'completed', afterOthers: game.ownFireworks === true });
    const making = createGreeting({
      edition, game, wish, received, sending, seal: sealArt, tracker, audio,
      discovered: progress.discovered(slugs),
      onNames: (typed) => { sending = typed; },
      onAnother: () => again(null, 'another'),
      onReplay: () => again(game, 'replay'),
      onPick: (slug) => again(edition.games.find((entry) => entry.slug === slug) ?? null, 'another'),
    });
    try {
      [greeting] = await Promise.all([making, party.seen]);
    } catch (error) {
      console.warn('The card could not be painted', error);
      toast('Your card could not be painted, so this is another surprise.');
      return again(null, 'another');
    }
    party.dim();
    boarder?.session?.leave();
    audio.music(auldLangSyne, 0.9);
    app.append(greeting.root);
    setStage('wish');
    window.setTimeout(() => audio.play('stamp'), calm ? 0 : 650);
    focusTitle(greeting.root);
    const next = surprises.next(game.slug);
    upcoming = next;
    window.setTimeout(() => warmUp(next), 1400);
  };

  const again = (wanted: EditionGame | null, how: PlaySource): void => {
    const next = wanted ?? upcoming ?? surprises.next(current.slug);
    if (greeting) dismiss(greeting.root, greeting.destroy);
    greeting = null;
    boarder?.destroy();
    party?.destroy();
    party = null;
    snow ??= createSnowfall(app, quality, calm);
    audio.play('paper');
    audio.music(edition.welcome.song, 0.8);
    tracker.choose(next.slug, how);
    showTicket(next);
  };

  const direct = edition.games.find((game) => game.slug === app.dataset.game);
  const first = direct ?? surprises.next();
  const welcome = createWelcome(edition, received, sealArt, async () => {
    audio.unlock();
    audio.play('seal');
    audio.play('paper', { delay: 0.42 });
    audio.music(edition.welcome.song, 0.8);
    await welcome.envelope.open(calm);
    showTicket(first, welcome.envelope.paper.getBoundingClientRect());
    dismiss(welcome.root, welcome.destroy);
  });
  setStage('welcome');
  app.querySelector('.loading')?.remove();
  app.append(welcome.root);
  tracker.choose(first.slug, direct ? 'direct' : 'random');
  // On a slow line the seal must not wait behind the music, because without it nobody knows where to tap.
  void loadImage(sealArt).catch(() => undefined).then(() => {
    whenIdle(() => audio.prepare(edition.welcome.song, ['seal', 'paper', 'whoosh', 'tap']));
    warmUp(first);
  });
}
