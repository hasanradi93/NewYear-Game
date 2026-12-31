// Story 2: "Who Hid the New Year?", played by a script. The scenes `theft` and `midnight` show the whole square.
// The scene `search` comes closer: it makes the films of the three finds between them.

/** The search runs a little faster than in the game. */
const HURRY = 1.3;
/** The middle of the tower and of the four hiding places, in points of the village (see village.json of the game). */
const PLACE = { tower: [938, 457], swan: [282, 583], doughnut: [770, 511], lamp: [1261, 562], sled: [1702, 602] };

/** A slow start and a slow end, like a real finger. */
const soft = (part) => part * part * (3 - 2 * part);

/** Turns the view until the place `x` of the village is in the middle of the screen. */
async function lookAt({ hand, frames, state, view }, x, steps, speed = 1) {
  const y = view.height * 0.65;
  for (;;) {
    const { camera } = await state();
    const way = (camera.x - x) * camera.scale;
    if (Math.abs(way) < 3) return;
    const dx = Math.sign(way) * Math.min(Math.abs(way), view.width * 0.8);
    const from = view.width / 2 - dx / 2;
    await hand.down({ x: from, y });
    await frames(steps, (part) => hand.move({ x: from + dx * soft(part), y }), speed);
    // The finger rests for a moment, so the view does not roll on.
    await frames(4, () => hand.move({ x: from + dx, y }), speed);
    await hand.up();
    if (Math.abs(way - dx) < 3) return;
  }
}

/** Presses a hiding place. */
async function press({ frames, hand, state, view }, [x, y]) {
  const { camera, found } = await state();
  await hand.down({ x: view.width / 2 + (x - camera.x) * camera.scale, y: y * camera.scale });
  await frames(3, undefined, HURRY);
  await hand.up();
  await frames(1, undefined, HURRY);
  if ((await state()).found === found) throw new Error(`There is no number at ${x}, ${y}`);
}

/** Goes to a hidden number, presses it and waits until it hangs on the tower. The camera rolls only if there is a `film`. */
async function find(stage, place, { film = '', side = 0 } = {}) {
  const { frames, roll, state } = stage;
  const before = (await state()).home;
  const [x] = PLACE[place];
  roll(false);
  await lookAt(stage, x + side, 5);
  if (film) {
    roll(film);
    await lookAt(stage, x, 12, HURRY);
  }
  await press(stage, PLACE[place]);
  if (film) await frames(47, undefined, HURRY);
  roll(false);
  while ((await state()).home === before) await frames(3);
}

/** This number hides the year in a swan, a doughnut, a street lamp and a sledge. */
const game = { game: 'find-missing-year', seed: 7, settle: 50 };
/** The whole square, without the small sign at the top: the story paints its own large one. */
const square = { size: { width: 540, height: 665 }, changes: [{ file: 'hiding/little-sign.ts', from: 'if (lowered <= 0) return;', to: 'return;' }] };

export const film = {
  sharpness: 2,
  scenes: {
    search: {
      ...game,
      size: { width: 540, height: 960 },
      async direct(stage) {
        await stage.frames(80);
        await find(stage, 'swan', { film: 'swan', side: 150 });
        await find(stage, 'doughnut', { film: 'doughnut', side: -120 });
        await find(stage, 'sled', { film: 'sledge', side: -140 });
      },
    },
    theft: {
      ...game,
      ...square,
      exact: true,
      async direct({ frames, roll }) {
        roll();
        await frames(78);
      },
    },
    midnight: {
      ...game,
      ...square,
      async direct(stage) {
        const { frames, roll } = stage;
        await frames(84);
        for (const place of ['swan', 'doughnut', 'sled']) await find(stage, place);
        // The lamp and the tower are both in the picture, so the number flies through it from side to side.
        await lookAt(stage, (PLACE.tower[0] + PLACE.lamp[0]) / 2 + 20, 8);
        await frames(20);
        roll();
        await frames(10, undefined, HURRY);
        await press(stage, PLACE.lamp);
        await frames(86, undefined, HURRY);
        // Midnight: the party has its natural speed.
        await frames(170);
      },
    },
  },
};
