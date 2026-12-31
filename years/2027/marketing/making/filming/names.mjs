// Story 3: a quiet night. A finger draws a heart from star to star, and later a bird writes 2027 into the sky.

/** 120 beats per minute and 30 pictures per second. */
const BEAT = 15;
/** Every star of the heart sounds one note of "Should auld acquaintance be forgot". Here are their beats. */
const NOTES = [0.5, 1, 2.5, 3, 4, 5, 6.5, 7];
/** The finale of the story lasts from beat 21 to 30. The numbers shine with the last chord, at beat 25. */
const [FINALE, SHINE, END] = [21, 25, 30];

/** The game believes that something covers the top of the screen, and keeps room for the words of the story. */
async function keepRoomForWords({ page, view, frames }) {
  await page.addStyleTag({ content: ':root { --safe-top: 217px !important; }' });
  await page.setViewportSize({ width: view.width, height: view.height - 40 });
  await frames(2);
  await page.setViewportSize(view);
  await frames(2);
}

/** Plays quickly until `done` says that it is time to film. */
async function playUntil({ hand, frames, state }, done) {
  let pressed = false;
  for (;;) {
    const now = await state();
    if (done(now)) break;
    if (now.target) {
      await (pressed ? hand.move(now.target) : hand.down(now.target));
      pressed = true;
    } else if (pressed) {
      await hand.up();
      pressed = false;
    }
    await frames(2);
  }
  if (pressed) await hand.up();
}

const smooth = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/** The finger reaches every star exactly on its beat. */
async function drawHeart({ hand, frames, state }) {
  let finger = null;
  let time = 0;
  for (const beat of NOTES) {
    const steps = Math.round(beat * BEAT) - time;
    time += steps;
    const { target } = await state();
    if (!finger) {
      await frames(steps - 1);
      await hand.down(target);
      await frames(1);
      finger = target;
      continue;
    }
    // A star answers before the finger is quite there, so the way ends just inside its reach.
    const from = finger;
    const [dx, dy] = [target.x - from.x, target.y - from.y];
    const way = 1 - (target.reach - 1.5) / Math.hypot(dx, dy);
    await frames(steps, async (t) => {
      const far = smooth(t) * way;
      finger = { x: from.x + dx * far, y: from.y + dy * far };
      await hand.move(finger);
    });
  }
  await frames(4);
  await hand.up();
  // The heart closes and fills with light, a little faster than in the game. Then it beats behind the letters.
  await frames(24, undefined, 1.5);
  await frames(FINALE * BEAT - time - 20);
}

async function night(stage) {
  const { frames, roll } = stage;
  await keepRoomForWords(stage);
  await playUntil(stage, (now) => now.picture === 2 && now.phase === 'tracing');
  // The stars of the heart light up one after another.
  await frames(48);
  roll('heart');
  await drawHeart(stage);
  roll(false);
  await playUntil(stage, (now) => now.phase === 'finale');
  // The bird has left. Now it comes back.
  await frames(31);
  roll('year');
  await frames((SHINE - FINALE) * BEAT, undefined, 1.985);
  await frames((END - SHINE) * BEAT + 3);
}

export const film = {
  /** The snow in front ends early. The story paints more snow below it, so the friends sit above the link. */
  size: { width: 540, height: 800 },
  /** Two points of the picture for every point of the page. */
  sharpness: 2,
  scenes: {
    night: {
      game: 'magical-wish',
      seed: 5,
      direct: night,
      // The heart and the numbers stay in the sky for longer than in the game.
      changes: [
        { file: 'magical-wish/story/story.ts', from: 'index === 3 ? .4 : .9', to: 'index === 2 ? 6 : .4' },
        { file: 'magical-wish/story/finale.ts', from: 'const REST = 1.5', to: 'const REST = 6' },
      ],
    },
  },
};
