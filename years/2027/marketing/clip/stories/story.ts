import type { Score } from '@shared/audio/score';
import type { Ctx } from '../painting/paint';
import type { Cue } from '../sound/soundtrack';

/**
 * Draws the moment `t`, in seconds. The same moment always looks the same, so a film can be made picture by picture.
 * A story that shows filmed games may load the next picture first.
 */
export type Draw = (ctx: Ctx, t: number) => void | Promise<void>;

/** One story of fifteen seconds. Every story has its own folder with its plan, its scenes and its song. */
export interface Story {
  /** The moment for the still picture, in seconds. */
  readonly poster: number;
  readonly song: Score;
  readonly cues: readonly Cue[];
  /** Loads the pictures and gives back the painter of the story. */
  prepare(): Promise<Draw>;
}

/** The stories of the evening, in the order in which they are posted. */
export const stories = {
  letter: () => import('./letter/story').then((file) => file.story),
  thieves: () => import('./thieves/story').then((file) => file.story),
  names: () => import('./names/story').then((file) => file.story),
} satisfies Record<string, () => Promise<Story>>;

export type StoryName = keyof typeof stories;
