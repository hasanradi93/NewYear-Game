import type { Tracker } from '../analytics/tracker';
import type { AudioEngine } from '../audio/audio-engine';
import { createLoveSheet } from '../components/love-sheet';
import { createShareSheet } from '../components/share-sheet';
import { toast } from '../components/toast';
import { createWishView, type WishView } from '../components/wish-view';
import { loadImage } from '../game-engine/images';
import { copyText, saveCard } from '../sharing/actions';
import { cardToBlob, paintCard } from '../sharing/card-painter';
import { editionLink, type Names } from '../sharing/links';
import type { Edition, EditionGame, Wish } from './edition';

export interface GreetingOptions {
  edition: Edition;
  game: EditionGame;
  wish: Wish;
  names: Names;
  seal: string;
  discovered: readonly string[];
  tracker: Tracker;
  audio: AudioEngine;
  onNames(names: Names): void;
  onAnother(): void;
  onReplay(): void;
  onPick(slug: string): void;
}

export interface Greeting extends WishView {
  destroy(): void;
}

/** The greeting card and everything a player can do with it. */
export async function createGreeting(options: GreetingOptions): Promise<Greeting> {
  const { edition, game, wish, tracker, audio } = options;
  let names = options.names;
  const [art, seal] = await Promise.all([loadImage(game.art), loadImage(options.seal)]);

  const paint = async (): Promise<Blob> =>
    cardToBlob(await paintCard({ art, seal, wish: wish.text, names, year: edition.year, accent: game.accent }));
  let card = paint();
  let url = '';
  const show = async (): Promise<void> => {
    const latest = card;
    const next = URL.createObjectURL(await latest);
    if (latest !== card) return URL.revokeObjectURL(next);
    view.setCard(next);
    if (url) URL.revokeObjectURL(url);
    url = next;
  };

  const fileName = `new-year-${edition.year}-wish.jpg`;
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
        wish: wish.text,
        names,
        card: () => card,
        onNames(typed) {
          names = typed;
          options.onNames(typed);
          card = paint();
          void show();
        },
        onAction: (name) => tracker.act(name),
      }).open();
    },
    async onSave() {
      const result = await saveCard(await card, fileName);
      if (result === 'cancelled') return;
      tracker.act('save-card');
      if (result === 'saved') return toast('Your card is saved');
      view.root.querySelector<HTMLButtonElement>('.wish__card')?.click();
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
  await show();

  return {
    ...view,
    destroy() {
      view.root.remove();
      if (url) URL.revokeObjectURL(url);
    },
  };
}
