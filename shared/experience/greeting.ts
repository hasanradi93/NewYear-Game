import type { Tracker } from '../analytics/tracker';
import type { AudioEngine } from '../audio/audio-engine';
import { createLoveSheet } from '../components/love-sheet';
import { createShareSheet } from '../components/share-sheet';
import { toast } from '../components/toast';
import { createWishView } from '../components/wish-view';
import { loadImage } from '../game-engine/images';
import { copyText, saveCard } from '../sharing/actions';
import { cardToBlob, paintCard } from '../sharing/card-painter';
import { editionLink, isNamed, type Names } from '../sharing/links';
import { createBlobPicture } from '../utilities/blob-picture';
import { withTimeout } from '../utilities/timing';
import type { Edition, EditionGame, Wish } from './edition';

export interface GreetingOptions {
  edition: Edition;
  game: EditionGame;
  wish: Wish;
  /** The names in the letter that this player opened. */
  received: Names;
  /** The names for the letter that this player sends. */
  sending: Names;
  seal: string;
  discovered: readonly string[];
  tracker: Tracker;
  audio: AudioEngine;
  onNames(names: Names): void;
  onAnother(): void;
  onReplay(): void;
  onPick(slug: string): void;
}

export interface Greeting {
  readonly root: HTMLElement;
  destroy(): void;
}

/** The wish is what counts. A picture that does not arrive in time is left out, in ms. */
const PATIENCE = 4000;
const inTime = (url: string): Promise<HTMLImageElement | null> => withTimeout(loadImage(url).catch(() => null), PATIENCE, null);

/** The greeting card and everything a player can do with it. */
export async function createGreeting(options: GreetingOptions): Promise<Greeting> {
  const { edition, game, wish, received, tracker, audio } = options;
  let sending = options.sending;
  const [art, seal] = await Promise.all([inTime(game.art), inTime(options.seal)]);

  const painted = new Map<string, Promise<Blob>>();
  const card = (names: Names): Promise<Blob> => {
    const key = `${names.to}\n${names.from}`;
    const known = painted.get(key);
    if (known) return known;
    const next = paintCard({ art, seal, wish: wish.text, names, year: edition.year, accent: game.accent }).then(cardToBlob);
    painted.set(key, next);
    return next;
  };
  /** A letter with names stays the letter of this player. Without names the card shows what is being written. */
  const own = (): Promise<Blob> => card(isNamed(received) ? received : sending);

  const view = createWishView({
    wish: wish.text,
    games: edition.games,
    discovered: options.discovered,
    canReact: tracker.connected,
    onShare() {
      audio.play('paper');
      createShareSheet({
        year: edition.year,
        slug: game.slug,
        names: sending,
        card,
        onNames(typed) {
          sending = typed;
          options.onNames(typed);
          if (!isNamed(received)) void picture.show(own());
        },
        onAction: (name) => tracker.act(name),
      }).open();
    },
    async onSave() {
      const result = await saveCard(await own(), `new-year-${edition.year}-wish.jpg`);
      if (result === 'cancelled') return;
      tracker.act('save-card');
      if (result === 'hold') return view.enlarge();
      toast(result === 'download' ? 'Your card is on its way to your downloads' : 'Your card is ready');
    },
    async onCopy() {
      const text = `${wish.text}\n\nHappy New Year ${edition.year} ✨\n${editionLink(edition.year)}`;
      const done = await copyText(text);
      if (done) tracker.act('copy-wish');
      toast(done ? 'Wish copied' : 'Copying is blocked here. Take a screenshot instead.');
    },
    onAnother: options.onAnother,
    onReplay: options.onReplay,
    onPick: options.onPick,
    onLove: () => createLoveSheet(tracker).open(),
  });
  const picture = createBlobPicture(view.picture);
  await picture.show(own());

  return {
    root: view.root,
    destroy() {
      view.root.remove();
      picture.destroy();
    },
  };
}
