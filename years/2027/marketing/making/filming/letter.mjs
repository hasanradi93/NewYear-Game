// Story 1: one moment of every game, as a photo in landscape shape.

/** Two beats of the story, and a little more for the moment in which the next photo lands. */
const pictures = 46;

export const film = {
  /** The window inside a photo (see clip/stories/letter/cards.ts). */
  size: { width: 828, height: 598 },
  /** `from` is in seconds after the start of the game. `zoom` comes closer to the point `at`, given in parts of the width and the height. */
  scenes: {
    'winter-road-trip': { game: 'winter-road-trip', seed: 5, from: 21.6, pictures },
    'hidden-under-snow': { game: 'hidden-under-snow', seed: 5, from: 13, pictures },
    'find-missing-year': { game: 'find-missing-year', seed: 5, from: 8, pictures, zoom: 1.35, at: [0.5, 0.6] },
    'secret-winter-box': { game: 'secret-winter-box', seed: 5, from: 12, pictures, zoom: 1.38, at: [0.5, 1] },
    'magical-wish': { game: 'magical-wish', seed: 5, from: 23.2, pictures },
  },
};
