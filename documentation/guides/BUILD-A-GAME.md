# How to build a mini-game

One game is one folder: `years/<year>/games/<slug>/`. It knows nothing about other games, the letter, the wish or the
database. The platform gives it a [GameContext](../../shared/game-engine/contract.ts) and waits for `complete()`.

Never made one before? Look at [the smallest game that works](SMALLEST-GAME.md) first, 88 lines.

```
years/<year>/games/<slug>/
  index.ts        creates the game, connects the pieces, exports default CreateGame
  assets/         only files used by this game: .webp .glb .json
  story/          one folder per topic, one job per file: story/, player/, sky/, rendering/ ...
```

Only `index.ts` lies loose in the folder of a game. Everything else has a subfolder with a name that says what is inside.

## The rules every game follows

1. **Understandable in three seconds** without reading. One gesture ([a new one](COMMON-OR-YEAR.md#a-new-gesture)). Forgiving targets (at least
   48 px).
2. **No way to lose.** Mistakes are funny and cost a moment, never progress.
3. **45 to 90 seconds** for a new player, and a clear end: `hud.setProgress(done, total)` lights the bulbs.
4. **Help arrives by itself**: nothing happens for 6 to 10 seconds → something in the world wiggles or glows. When there is more to see
   beside the screen, show it: move the view once, or use `hud.hint('Slide to look around', 5, 'look')` with the moving hand.
5. **An ending worth waiting for**: 2 to 3 seconds of celebration inside the game, then `complete()` once. The last picture stays about
   four seconds more, under the fireworks of the platform, so keep it moving after `complete()`. A game with fireworks of its own gets
   `ownFireworks: true` in the manifest.
6. **Portrait phones first**, then landscape, tablet and desktop. Nothing important in the top 64 px or bottom 90 px. On a
   phone on its side the hint stands in the lower left corner instead.
7. Works with touch, mouse **and keyboard** (`trackKeyboard`).
8. Respects `reducedMotion` and `quality` (fewer particles, simpler effects on `low`).
9. `pause()` stops the loop and sounds, `resume()` continues, `destroy()` leaves nothing behind.
10. All randomness that affects play comes from `context.random`, so `?seed=5` gives the same game again.
11. `inspect()` returns what a test needs: `phase`, progress and the screen position of the next useful target.
12. A game that cannot run without WebGL gets `needs3d: true` in `years/<year>/configuration/manifest.ts`. Devices without 3D
    graphics are then never surprised with it.
13. No text drawn inside the game except shapes that are part of the world (numbers, signs).
14. **Never paint a fixed year.** If the year appears, prepare all ten digits, so that the game can come back in another year. The games of 2027 did not,
    and each of them ends up with a "2027".

## Size and speed

- Game code at most 60 KB compressed (without three.js). Pictures and models together at most 700 KB.
- 60 frames per second on a normal phone. Draw big pictures once to an offscreen canvas. No new objects per frame.
- Loading happens while the letter is still closed. Work in portions of a few milliseconds (`createBreather`), so nothing freezes.
- 3D: at most 80 draw calls and 150 000 triangles in view. Use `InstancedMesh` for anything that repeats.
- No source file longer than 200 lines. Split by job, not by line count.

## What you can use

| Need | Use |
| --- | --- |
| Frame loop, sizes, touch, keys | `shared/game-engine/`: `loop`, `canvas-stage`, `three-stage`, `pointer`, `keyboard` |
| Pictures and models | `images`, `atlas` (packed sprites), `models` (.glb) |
| Movement | `shared/animations/`: `timeline` (pauses with the game), `easing`, `particles`, `sprites`, `snowfall`, `fireworks` |
| Sound | `context.audio`: `play('sparkle')`, `note('C5')`, `loop('engine')`. Names in `shared/audio/effects/` |
| Numbers, chance, waiting | `shared/utilities/` |

Import only from `@shared/...` and your own folder. The song and the wishes of the game are connected in
`years/<year>/configuration/edition.ts`; a game does not start music itself.

## Making pictures and models

Blender is in `tools/vendor` (see [tools/README.md](../../tools/README.md)). Scenes are Python files, so every picture can be made again.

- **Render a scene**: add `years/<year>/modeling/scenes/<game>/<name>.py` with `run(out, **options)`, then
  `bash tools/modeling/render.sh <year>/<game>/<name> width=1200 height=900 samples=48`. Pictures land in `tools/modeling/out/`.
  The script queues itself: only one render runs at a time.
- **Building blocks**: `kit/shapes.py`, `kit/materials.py`, `kit/snow.py`, `kit/stage.py`, all in `tools/modeling/`.
  Finished things that every year can use (houses, trees, lamps, gifts) are in `tools/modeling/models/village/`. The things of one game
  have a folder in the year, like `years/2027/modeling/models/road/`. Both are imported the same way: `from models.road import car`.
- **2D pictures with transparent background**: `kit/sprites.py` renders each object alone with the same light and scale,
  then `node tools/art/pack-sprites.mjs <recipe.json>` packs them into one `.webp` and a `.json` for `loadAtlas`.
- **3D models**: `kit/export.py` joins, simplifies, paints soft shadows into the points and saves a `.glb`,
  then `node tools/modeling/pack-models.mjs years/<year>/games/<slug>/assets car.glb` makes it small.
  Look at models with `node testing/tools/look-models.mjs <name> <model.glb>`.
- **Backgrounds**: render once, then `node tools/art/publish.mjs <recipe.json>` crops and compresses.
- Keep recipes in `years/<year>/games/<slug>/assets/*.recipe.json`.

Every game also needs:

- `assets/art.webp`, 1080 × 810: the picture on the ticket and on the wish card. The most beautiful picture of the game.
- `years/<year>/previews/<slug>.jpg`, 1200 × 630, about 90 KB: shown when the link is shared.

## Trying it

`npm run dev`, then open `http://127.0.0.1:5270/NewYear-Game/<year>/<slug>/?qa=1`. This works for years that are not published yet, too.

- `?qa=1` adds `window.__game.inspect()` and marks the visit as a test in the statistics.
- `?seed=5` repeats the same random choices. `?quality=low` tries the light version.

[testing/tools/browser.mjs](../../testing/tools/browser.mjs) opens real browsers in phone, tablet and desktop size:

```js
import { open, startGame } from '../tools/browser.mjs';
const { page, shot, problems, close } = await open('2028/<slug>/?qa=1&seed=5', 'phone');
await startGame(page);
const state = await page.evaluate(() => window.__game.inspect());
await shot('my-picture');   // testing/tmp/my-picture.jpg
await close();
```

Each game has a **test player** in `years/<year>/tests/players/<slug>.mjs` that wins with real taps and drags:

```js
/** Plays the game to the end with real input. Resolves when the wish appears. */
export async function play(page) { ... }
```

**Pictures of the whole game on five screens**, played by its test player: `node testing/looks/games.mjs <slug>` (another year: `NYG_YEAR=2028`). With
`--idle` nobody touches the screen for 20 seconds: does the game show by itself what to do? Look at the pictures with a critical eye.

## Before it is finished

- A person who never saw it understands what to do within three seconds.
- Played to the end on phone, landscape phone, tablet and desktop, without console messages.
- Pause, help, rotate the phone in the middle, leave and return.
- The test player wins with five different seeds.
- `npx tsc --noEmit` is clean and no file is longer than 200 lines.
