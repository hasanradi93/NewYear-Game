# Trial: a small 2028, one year early

31 December 2026, 19:27 to 20:25. The owner asked: *"How will next year's Claude understand what is common and can be used again? Check again whether
it works, or whether some folders must go under the years."* An opinion is not an answer, so it was tried out.

## How it was tried

1. A throwaway copy of the project beside the real one (`git worktree`), so the real folder and the website were never touched.
2. [ADD-A-NEW-YEAR.md](../../documentation/guides/ADD-A-NEW-YEAR.md) followed word for word, as somebody who sees the project for the first time.
   Every place where the guide was wrong, silent or needed knowledge from somewhere else was written down.
3. The result: "The Glass Winter", with one new tiny game (*Wake the Snow Globe*, five taps, 88 lines of code), a new gesture, a new song, own
   colours, own pictures, and one favourite of 2027 that came back.
4. Then the copy was thrown away. The tiny game is kept as an example: [SMALLEST-GAME.md](../../documentation/guides/SMALLEST-GAME.md).

## The answer

**Yes, it works, and no folder has to move.** Not one line of the letter, the card, the engine, the dashboard, the database rules, the privacy page
or the page builder had to be changed for the new year. Outside `years/2028/` only this was needed:

| File | Change | Every year? |
| --- | --- | --- |
| `shared/configuration/editions.ts` | one line for 2028, `currentYear = 2028` | yes |
| `shared/experience/edition.ts`, `shared/components/gesture.ts`, `shared/styles/gesture.css` | three small additions for the new gesture "tap" | only when a game has a new gesture |

![The letter, ticket, game and card of the trial year 2028, the privacy page, the page for 2029, and the unchanged letter of 2027](pictures/trial-of-2028.webp)

From left to right: the letter of 2028 with its own colours (the welcome picture is only a recoloured one of 2027), ticket, the tiny game, the card with "Happy
New Year 2028", the privacy page and the page for `/2029/`, both with the new picture by themselves (their frames stay red and blue), and the letter of 2027, exactly as before.

## What was proven

| Question | Result |
| --- | --- |
| Does `/` open the new year? | Yes, and its preview for chats belongs to 2028 |
| Do all addresses exist? | `/2028/`, both games, `/2027/` and its five games, each with a preview picture |
| Is 2027 still the same? | Yes. Its own pictures, its own songs, its own colours. The look of 2028 is loaded only by pages of 2028 |
| Can the games of 2027 still be played? | Yes, all five were played to the wish by their automatic players, on the website where 2028 was the current year |
| Do privacy page and lost-letter page change by themselves? | Yes, both wear the picture of 2028, and `/2029/` says "The 2029 letter is still being written" |
| Does the dashboard know the new year? | Yes, it stands in the list of years without any change |
| Does the database script find it? | Yes, it reads both manifests. It was **not** run against the real database |
| Can a favourite come back? | Almost. The Song of the Stars was played in 2028 from its old folder, with new wishes, but it still writes "2027" into the sky ([what to do](../../documentation/guides/ADD-A-NEW-YEAR.md#to-bring-back-a-favourite)) |
| Can a year stay hidden until it is ready? | Yes. With `published: false` the normal build has no `/2028/`; with `NYG_YEAR=2028` the tests build and play it, and `/` stays 2027 |
| Automatic checks | Length, right folder, secrets, links, unit tests: clean. Types: one mistake in the changed page builder setting was found only after the trial, see [mistakes](2027-mistakes.md#testing). Browser tests with 2028 as the current year: 22 of 22 on a phone |
| Did the repairs change anything for the players of 2027? | No. The website built with the changed settings was compared with the published state: all 93 files are identical |

## What was wrong, and is repaired

| Found | What would have happened next year | Repair |
| --- | --- | --- |
| A year with `published: false` could not be opened, not even at home, and the tests played 2027 instead without a word | Somebody sets `published: true` only to work on it, and one push later everybody sees an unfinished year | `npm run dev` shows all years, `NYG_YEAR=2028` tests a hidden one, on GitHub too |
| After the change to 2028 nobody would play the games of 2027 any more | A repair in `shared/` breaks an old year and nobody notices | GitHub plays the games of all older years after every push |
| The test for songs knew only the two folders of 2027 | A new song without a recording, and the music is silent or late | `tools/audio/songs.test.ts` finds every song of every year |
| Nothing checked whether a year is complete | A missing preview, a wish that is too long, a game without automatic player | `tools/quality/editions.test.ts` |
| A test refused wish names such as `globe-1` | Red tests for a correct year | The same rule as in the database |
| A test needed at least one 3D game | A crash in a year without 3D | The test is left out in that case |
| The golden year in the 3D building kit was 2027 when nobody said another one | A picture with the wrong year | The year must be named |
| Blender was found only on Windows, and one graphics switch too | Trouble on a Mac or Linux computer | Both look at the system |
| The guide did not mention: a new gesture, own colours, exact names of the welcome pictures, names of the wish files, the version, lists of links | An hour of searching each | [The guide](../../documentation/guides/ADD-A-NEW-YEAR.md) and [COMMON-OR-YEAR.md](../../documentation/guides/COMMON-OR-YEAR.md) |
| Git's no-reply address was stored only in the settings of one computer | The private address of the owner in public commits from the new computer | `npm run setup` sets it |

## What the trial did not show

- Whether five new games are good. The example has no story and no pictures of its own.
- The real database and the real website. Both were left alone.
- The two new jobs at GitHub (a hidden year, and the games of older years). They were written and read again, but run for the first time with the next push, and
  "games of 2027" only when 2028 is published.
- Real phones.
- The clip of a new year. Its guide is in [marketing](../../years/2027/marketing/README.md).
- How the libraries look in autumn 2027. Update them early, in October, and let all tests run ([calendar](../next-year/calendar.md)).

## A new Claude reads the handover

On the same evening, 20:49 to 21:26, a second test: a helper without any explanation got only the public repository and the
[first message](../next-year/prompts.md#the-very-first-message-on-a-new-computer-or-with-a-new-account). It cloned, installed and started the project, explained it to the owner
correctly, and answered seven questions (a green 2028, an old game again, a hidden year, a white page at 23:10, a new Google account, the keys, folders to move) from the
documents alone. "Which folders would you move into the year?" Its answer: none.

It also found 16 gaps, all repaired on the same evening. The biggest: `npm run dev` answered only at `localhost` and not at the address in the documents, PowerShell
refuses `npm` on a new Windows, favourites still show "2027", and nobody had written down what to do when only one friend sees a white page.

## Do it again

After bigger changes in `shared/` or `tools/`, or when the guide has changed, one hour is enough:

```bash
git worktree add --detach ../trial main          # a second folder with the same project
cd ../trial && npm ci                            # then follow the guide with one tiny game
cd - && git worktree remove --force ../trial     # throw it away
```
