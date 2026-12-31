import type { Song } from '../audio/score';
import type { CreateGame } from '../game-engine/contract';

/** The movement shown on the ticket, so players understand the game before reading. */
export type Gesture = 'steer' | 'wipe' | 'look' | 'turn' | 'trace';

/** Plain facts about a game. No images or code, so build tools can read it too. */
export interface GameFacts {
  /** Also the last part of the game's own link. Never change it after publishing. */
  readonly slug: string;
  readonly title: string;
  /** Shown in WhatsApp and social previews. */
  readonly teaser: string;
  /** One short line that explains the whole game. */
  readonly howTo: string;
  readonly gesture: Gesture;
  /** The game cannot run at all without 3D graphics. Such a game is never the surprise on a device without them. */
  readonly needs3d?: boolean;
  /** The game ends with fireworks of its own. Those of the platform then begin a little later. */
  readonly ownFireworks?: boolean;
}

export interface EditionFacts {
  readonly year: number;
  readonly name: string;
  readonly headline: string;
  /** The same in fewer words, for a letter that begins with a name and for link previews. */
  readonly shortHeadline: string;
  readonly description: string;
  readonly games: readonly GameFacts[];
}

export interface Wish {
  /** Stored in statistics. Never reuse an id for a different text. */
  readonly id: string;
  readonly text: string;
}

export interface EditionGame extends GameFacts {
  /** Key art, 1080 by 810. Used on the ticket, the greeting card and link previews. */
  readonly art: string;
  /** Main colour of the greeting card details. */
  readonly accent: string;
  readonly song: Song;
  readonly wishes: readonly Wish[];
  load(): Promise<GameModule>;
}

export interface GameModule {
  readonly default: CreateGame;
  /** Optional: fetch pictures and models early, while the player is still opening the letter. */
  readonly preload?: () => Promise<unknown>;
}

export interface Edition extends Omit<EditionFacts, 'games'> {
  readonly games: readonly EditionGame[];
  readonly welcome: {
    readonly portrait: string;
    readonly landscape: string;
    readonly song: Song;
  };
}
