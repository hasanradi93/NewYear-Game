# How 2027 was built, step by step

Everything happened on one day, 31 December 2026, between 09:13 and midnight (times of Beirut and the owner's computer). Written down on the
same evening from the commits, the reports and the conversation, so that nobody needs the old conversation any more.

The short version: **platform first, publish early, games in parallel, then independent reviews, then repair, then the clip, then order.**

## 1. Understanding and first decisions, 09:13 to 09:30

- The owner sent a [description with 22 chapters](first-description.md): three to five small games, a letter with a wish, a dashboard only for
  the owner, a public website by the evening, everything free, everything ready for the next years.
- First look at the computer and the accounts. A repository did not exist yet, the GitHub and Firebase tools were already signed in.
- Decided at once:
  - One idea that holds everything together: **The Winter Post**. The new year sends a letter; letter, seal, ticket, game, postcard, and even
    the dashboard ("post office") belong to it.
  - Plain TypeScript without a framework, because the letter must open fast inside WhatsApp.
  - Firebase, because it is free without a bank card, has the Google sign-in, and its rules check every record on the server.
  - All music and all pictures made by us, so there is nothing to license.
- 09:20: the owner asked for downloaded helpers in `tools`, to build modern models. Fetched: Blender 4.5.9 as a portable program (checksum
  compared) and three free model packs. In the end no game used the packs, because our own toy world looked better in one style.

## 2. The platform, 09:30 to 10:13

Order of work, and why: the agreement between a game and the platform came first, because five games would be built against it.

1. `shared/game-engine/contract.ts`: a game gets a `GameContext` and calls `complete()`. It knows nothing else.
2. Frame loop, 2D and 3D stage, touch, keyboard, loading of pictures and models.
3. Sound: effects calculated in the browser, songs written as notes, rules of the browsers about sound before the first touch.
4. Blender kit: shapes, materials, thick snow, light, houses, trees, golden numbers. 09:47: the first welcome picture, used unchanged since.
5. Letter, wax seal, ticket, light bulbs for progress, fireworks, wish card, sharing, private statistics.
6. 09:58: the first build. The letter needed 27 KB of code, and every game already had a real page of its own.

Commit `723a984`, 10:13.

## 3. Five games at the same time, 10:13 to 14:38

- Each game got one builder (a helper agent) with the same written brief: the feeling, the gesture, the rules in
  [BUILD-A-GAME.md](../../documentation/guides/BUILD-A-GAME.md), only its own folder, an automatic player at the end. The briefs are
  [here](../../years/2027/notes/plans/README.md). Three builders started at 10:15, two more at 10:50, because memory was short.
- Meanwhile the main work went on: database, dashboard, publishing, tests, documents, clip.
- Every game was accepted in the same way: played to the wish on five screens (small phone, phone, phone on its side, tablet, computer), no
  message in the console, pictures looked at. `testing/looks/games.mjs` does this today.
- Online one by one: The Secret Winter Box 14:03 (`3aefa4e`), The Song of the Stars 14:14 (`a96ad89`), the other three 14:38 (`4570e25`).

## 4. Database, dashboard and publishing, 10:18 to 11:20

1. 10:18: database rules together with their tests. 10:22: the database is live in Belgium. A script without key files
   (`backend/provision/provision.mjs`) sets everything up and can be run again.
2. 10:25: privacy page and the page for lost letters.
3. 10:27: dashboard. First the calculations with unit tests, then the screens, tried with 700 invented visits in a local database.
4. 10:40: **publishing was tried out early, with a website that was not finished.** Reason: the riskiest step should not come last. The public
   repository, the automatic checks and GitHub Pages worked at 10:51.
5. 10:53: the first test visit on the real website. One of five records was refused: the page saved twice within 0.4 seconds, the rules forbid
   that. Since then the website waits 0.45 seconds.
6. 10:54 to 11:20: browser tests in four engines and tests of the dashboard, all on GitHub.

## 5. Order in the folders, 11:23 to 13:25

- 11:23: the owner: a folder `2027` in the root is not good, it should be `years/<year>`. Moved, with a fingerprint of all files before and after
  (`691d1ba`).
- 12:32: the owner: no loose files in the root of a folder. Documents, notes and games got subfolders, and since then
  `npm run check:links` proves that every link still leads somewhere (`95842c6`).

## 6. Trouble with the computer, 12:06 to 13:31

- 12:06: only 0.2 GB free on the disk. Own leftovers were removed: the archive of Blender, its debug file, old test browsers.
- 12:38 to 12:55: a measuring tool for slow phones. Every sound had its own echo; one shared echo brought the moments that block the page from
  32 to 10, and the pictures per second from 38 to 45.
- 12:59: the overloaded computer restarted. All helpers were stopped. Nothing was lost, because all work was already in files. 13:17 to 13:31:
  everything checked and all helpers started again with a short text about what had happened.
- 13:25: the unfinished report of the security review was committed by mistake and was public for a minute. Removed at once (`8af42e8`), the
  weak points were closed 30 minutes later.

## 7. Security review and its repair, 12:05 to 13:58

An independent reviewer tried to break in. Nobody got in, but floods of records could use up the free day. 1 high, 4 medium, 8 low findings,
fixed in `68becdd`. Rules live at 13:44. Details: [reviews and fixes](2027-reviews-and-fixes.md).

## 8. Music that came too late, 14:36 to 15:04

Every phone made its songs from the notes by itself. That took so long that the music came 22 to 36 seconds after "Play". Now the songs are still
written as notes, `npm run songs` saves them as small MP3 files, and a test complains when notes and recording do not fit together
(`921c187`). The music starts together with the game.

## 9. The clip, 11:07 to 15:40

- The clip is a small program: every picture can be drawn for any moment, so no frame is ever lost. 24 beats at 96 beats per minute are
  exactly 15 seconds.
- Real games are filmed with the automatic players while the clock of the page is stopped between two pictures.
- The last picture is a Blender scene with all friends of the five games. It moves like a camera with the help of its depth map.
- Finished 15:40 (`2d00fc6`), after frayed outlines at hats and ears were found by zooming in and repaired.

## 10. Two more independent reviews, 15:04 to 17:02

Two reviewers who had built nothing: one for function, one for look and feel. Together 6 high, 9 medium and 22 low findings. All fixed in one
go, because many of them touched the same screens (`ff55795`, `f9b2244`, `0179776`). The biggest changes: the happy end of a game can
be seen, a lost connection never ends in an empty screen, the right names on a letter that is sent on, and a new version no longer takes files
away from people who are playing.

## 11. Speed and last repairs, 17:02 to 17:50

- 17:10: one browser test failed on GitHub in two engines. The sixth message was sometimes sent before the fifth had arrived. Messages now go
  one after the other.
- 17:22: a measurement on the published website showed that the letter waited for two songs before its seal came. The seal is loaded first now: 6.3
  → 3.0 seconds on a weak connection in the worst case (`0a0ec0e`, tried on a separate branch before publishing).
- 17:32: published. 17:50: all five games played to the wish on the real website.

## 12. The big tidy-up for the next years, 17:56 to 19:06

- The owner played, opened the dashboard, and asked for one more thing: what belongs only to 2027 must not lie in the root.
- On a separate branch, moved into `years/2027/`: clip, preview pictures, 3D scenes, test players, plans, reviews, status. Shared tests and tools read
  the games from the folder of the year and name none of them. Proof: all 93 files of the finished website were identical (`2f3b463`).
- `npm run check:years` guards this order. `/` now changes its address to `/2027/`, so a copied link still opens this letter next year
  (`b6e41c0`).
- 203 browser tests and 11 dashboard tests passed on GitHub before it went online at 18:57 (`df2502a`).

## 13. The evening, from 19:25

- The owner wanted three stories for the evening (8:00, 9:30 and 11:00 pm). The clip got room for several stories, see
  [the guide of the clip](../../years/2027/marketing/README.md). Two helpers built stories 2 and 3 at the same time; both were finished at 20:40. Proof that
  story 1 stayed the same: fingerprints of 16 pictures before and after.
- 20:31: a look into the database showed that Firefox on the computers of GitHub had been counted as a visitor all day. Since then every
  browser that is driven by a program counts as a test, and a script deletes test visits without touching real ones.
- 20:42 to 20:52: everything tested on a separate branch in all browsers, then published (`3e46987`).
- 20:49 to 21:42: a new helper without any explanation read the handover, 16 gaps were repaired.
- 22:02: the owner had tested and said yes, the 578 test records were deleted. One short visit from a computer that was not known before stayed.
- The owner asked whether another Claude would understand next year what is common. That was tried out with a real small 2028
  ([trial](trial-of-2028.md)), the gaps were closed, and everything that lived only on one computer or in one conversation came into this
  repository: this folder, [the memory](../../.memories/README.md), [CLAUDE.md](../../CLAUDE.md) and `npm run setup`.

## What the numbers were at the end

| What | Number |
| --- | --- |
| Games and wishes | 5 and 25 |
| Source files, longest file | about 520, 200 lines |
| Unit tests | 116, among them 53 that look at every song and every year |
| Tests of the database rules | 54 |
| Browser tests on GitHub | phone 53, computer 53, Firefox 46, engine of the iPhone 51, dashboard 11 |
| Loaded for one visit with one game | 1.1 to 1.4 MB |
| Cost | 0 |

## What worked well and should be done again

1. **Agree on the contract first**, then build the games in parallel. No game ever had to wait for another one.
2. **Publish an unfinished website early.** All problems of publishing were solved before they were urgent.
3. **Automatic players.** Because every game can be played by a program, each change could be checked on five screens, and the clip could be
   filmed again and again.
4. **Reviewers who did not build it.** They found what the builder no longer sees: 1 high finding in security, 6 high ones in function and look.
5. **Fingerprints before and after a move.** "Nothing has changed" was proven, not believed.
6. **Everything in files, all the time.** A computer that restarts in the middle cost 20 minutes, not the evening.

What went wrong is just as useful: [mistakes and how they were found](2027-mistakes.md).
