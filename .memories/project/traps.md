# Traps

## The years

- Tests, tools and pictures look at `currentYear`. Working on another year? Say it every time: `NYG_YEAR=2028`. In PowerShell: `$env:NYG_YEAR = '2028'`,
  and it stays until the window is closed.
- Never set `published: true` only to see a year. `npm run dev` shows hidden years too, and one push later everybody would see it. The only exception:
  friends test the finished year in December ([calendar](../../.planning/next-year/calendar.md#real-phones-before-it-is-published)).
- **Every game of 2027 shows the number 2027 somewhere**: in the snow, in the sky, on the gate, in the box, on the tower. Such a game cannot simply come
  back in another year ([what to do](../../documentation/guides/ADD-A-NEW-YEAR.md#to-bring-back-a-favourite)).
- A game with a new `slug` needs its name in the database: run `backend/provision/provision.mjs` again. Otherwise its plays are refused, silently.
- A new gesture needs its movement in `shared/styles/gesture.css`. The type check does not notice when it is missing: the hand simply stands still.
- An own look (`styles/look.css`) must be loaded **after** the common style sheet in `index.html`.

## Building and testing

- `NYG_STEADY=1 npm run dev` stops automatic reloads. Without it, saving a file reloads the page in the middle of a browser test.
- `npm run dev` was stopped, but the port is still busy: in Git Bash on Windows the server can live on. Close it in the Task Manager (Node.js).
- After changing a `manifest.ts`, restart `npm run dev`. The page builder reads it once at the start.
- A page that is hidden or in the background gets no animation frames. A browser test must keep its page in front.
- While Blender renders, the graphics card is busy and pages can take 10 to 40 seconds. Measure speed only when nothing renders.
- `page.context().newCDPSession` exists only in Chromium. For fingers in every browser use `testing/tools/finger.mjs`.
- Dashboard filters: find them by role (`combobox`), not by label. The label contains all options.
- A short note such as "Sent" stays for 2.6 seconds. A test that sends twice may see the note of the first time. Wait for something else too.
- Big downloads in the background (reports from GitHub, for example) make every speed measurement of the published website useless.
- Windows keeps child processes of `npx` and `firebase` alive. `backend/tests/stop-local-database.mjs` stops the local database.
- `npm run test:rules` and `npm run office:local` use the same ports (8085, 9099). Run one at a time.
- When the computer is at 100 %, even starting Chrome can take three minutes, and tests fail that are fine. Read the error, then repeat the test alone. With
  a lower priority it starves completely.
- Changing `vite.config.ts` or a file that it reads (such as `shared/configuration/editions.ts`) restarts `npm run dev`. Not while the clip is filmed or
  songs are recorded.
- Search with `git grep` and `git ls-files`, never through all folders: `tools/vendor` holds Blender with thousands of files.
- A second copy of the project for an experiment: `git worktree add --detach ../trial main`. If you linked `node_modules` into it, remove **the link** first
  (`cmd /c rmdir trial\node_modules`), otherwise deleting the copy deletes the real packages too.
- `npm run check:secrets` also complains about addresses such as the one for `git` over SSH. Write the `https://` address.

## Publishing

- Every publish replaces the whole website. Files have new names each time, so a page from before the publish asks for files that are gone.
  `tools/publishing/keep-older-files.ts` keeps them for three days with the help of `assets/older-files.json`. If that list is ever lost,
  the next publish keeps nothing, so choose a quiet hour for it. Any other wrong answer of the website stops the publishing: start it again.
- Chrome loads a script again after a failed try. Other browsers may remember the failure until the page is reloaded. That is why
  "Try again" reloads the page when the second try fails too.

## Loading

- The browser asks for everything at once and shares a slow line among all files, whatever their priority says. Two songs of 300 KB made the
  letter wait up to three seconds for its seal of 14 KB. What people need first comes with the page (`<link rel="preload">` in
  `years/<year>/index.html`). Music and games start loading after the seal (end of `shared/experience/experience.ts`).
- `node testing/performance/measure.mjs <game> --net` shows how long a phone with a weak connection waits for the letter.

## Sound

- A `ConvolverNode` (echo) stops a small phone for about a tenth of a second when it is created. There is one for all effects and notes
  and one per song. Never create one per sound.
- **Never let a player's device record a whole song while the player waits.** It took 3 to 17 seconds on a fast computer, so the music came
  half a minute late. Songs are sound files now (`npm run songs`); recording on the device is only the backup.
- An `OfflineAudioContext` carries every note along from its first moment, also those that sound much later. `suspend()` and writing the
  notes in portions made it 3 to 5 times faster. Firefox has no `suspend()` there.
- Setting up a song creates thousands of small audio parts. `createBreather` in `shared/utilities/timing.ts` cuts such work into
  portions of 6 ms. `node testing/performance/blame.mjs <game>` shows which code blocks the page.

## Database

- The rules refuse two changes of one play within 0.4 seconds. The website waits 0.45 seconds between two saves.
- Quotas start again at midnight in California, 10:00 in Beirut.
- `?qa=1` marks test visits, and so does every browser that is driven by a program (`navigator.webdriver`). The dashboard hides them.
- The browser tests answer all records themselves, but Firefox and the engine of the iPhone send the last one while the page closes
  (`keepalive`), and Playwright cannot catch that. About 30 marked records per run reach the real database.
- Deleting test visits: `backend/provision/clear-visits.mjs` knows the phones and computers that were there before the start, so the owner
  can test later too. First without `--delete`, then ask the owner. Afterwards the owner presses **Sign out** in the dashboard once, because it
  remembers visits in the browser and only asks for newer ones.

## Pictures

- Blender: `bpy.context.view_layer.update()` before asking where something is.
- A mouse of `models/mice/mouse.py` keeps its head in a second group. Collect all new objects, as `scenes/clip/finale.py` does.
- Moving a flat picture by its depth map (`years/2027/marketing/clip/painting/backdrop.ts`): the depth map must be saved without loss and read
  without smoothing, otherwise all outlines fray. Zoom into hats and ears before you publish a clip.
- A clip is painted without the graphics card (`making/make-clip.mjs`). On a busy computer the card lost pictures, and the film got a black moment.
  Look at every finished video: 450 pictures, none of them black, less than 16 MB.
- Hundreds of filmed pictures loaded at once crash the browser. `clip/painting/film.ts` loads them one by one.
- While a game is filmed, the clock of the page stands still. On a busy computer it stops too late, so `making/filming/camera.mjs` tries again.
- `ffmpeg` in a script needs `-nostdin`, or it waits for the keyboard forever.
- After changes in `tools/modeling/kit` or `models`: `bash tools/modeling/render.sh 2027/checks/load_all` loads all scenes in ten seconds and names the
  broken ones. Do it for every year.
- Rendering runs one scene at a time (`tools/modeling/render.sh` queues them). A stuck queue: delete `tools/modeling/out/.render-lock`.
