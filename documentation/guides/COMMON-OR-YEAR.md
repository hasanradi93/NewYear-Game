# What is common, what belongs to a year

**One rule:** if it would look or sound different next year, it belongs in `years/<year>/`. Everything else is common and is used again by
every year. `npm run check:years` stops the publishing when something is in the wrong place.

This was not only decided, it was tried out: on 31 December 2026 a small 2028 was built in a throwaway copy, with nothing but the guide.
What was tried and what was found: [trial of 2028](../../.planning/history/trial-of-2028.md).

## The folders in the root

| Folder | Common? | Why | What a new year changes there |
| --- | --- | --- | --- |
| `years/<year>/` | no | Games, wishes, songs, pictures, previews, 3D scenes, clip, test players, notes of **one** year | everything, in its own new folder |
| `shared/` | yes | The letter, the seal, the ticket, the card, fireworks, sharing, sound, statistics, and the engine of the games | one line in `configuration/editions.ts` |
| `admin/` | yes | One dashboard for all years, with a year filter. A second one would need a second address and could not compare years | nothing |
| `backend/` | yes | One database. It has a separate drawer for every year (`editions/2027`, `editions/2028`) and the same rules for all | nothing, only run the script |
| `privacy/`, `404.html` | yes | One promise about privacy for everybody. Both pages wear the picture of the current year by themselves | nothing |
| `public/` | yes | The icon in the browser tab: the wax seal with a star, no year on it | nothing |
| `testing/` | yes | The tests read the games from the folder of the year, no test names a game | only the list of links in its README |
| `tools/` | yes | Page builder, song recorder, picture tools, 3D kit (houses, trees, snow, lamps), checks, setup of a new computer | nothing |
| `documentation/` | yes | How it is built, how to add a year, the style | new ideas, if there are any |
| `.memories/`, `.planning/` | yes | What we learned and planned over all years | new lessons |
| `.github/`, `.vscode/` | yes | Automatic checks and publishing, settings of the editor | nothing |

**Why not put a copy of `shared/` or `admin/` into every year?** Then a mistake in the letter would have to be repaired in every copy, and
ten years would mean ten dashboards. With one common copy, 2027 gets every repair for free.

## The only lines outside `years/` that change for a new year

1. `shared/configuration/editions.ts`: one line for the year, and later `currentYear`.
2. `package.json` and `package-lock.json`: the version, for example `2028.0.0` (one command changes both: `npm version 2028.0.0 --no-git-tag-version`).
3. The lists of links in [README.md](../../README.md) and [testing/README.md](../../testing/README.md).
4. [ROADMAP.md](../../ROADMAP.md), [CHANGELOG.md](../../CHANGELOG.md), and the link to the newest STATUS in [CLAUDE.md](../../CLAUDE.md) and in
   [the memory](../../.memories/README.md).

## When a year wants something that the common parts cannot do

### Its own colours or another style of the letter

Never edit `shared/styles/` for one year, because 2027 would change too. Make `years/2028/styles/look.css` and load it in
`years/2028/index.html`, directly after the common style sheet:

```html
<link rel="stylesheet" href="../../shared/styles/index.css">
<link rel="stylesheet" href="./styles/look.css">
```

```css
/* The names of all colours are in shared/styles/tokens.css. Night and berry each have three: change all of them, or a button goes from red to green. */
:root {
  --night-900: #08201f;
  --night-800: #0d3b38;
  --night-600: #1f6f66;
  --berry: #0f7a6d;
  --berry-light: #23a08f;
  --berry-dark: #0a4f47;
}
```

Only the pages of 2028 load it. The colour of the browser bar is the line `theme-color` in the same `index.html`. The text on the letter
leaves the middle of the welcome picture free, because in 2027 the golden year stands there. Keep it there or move the text in `look.css`.

`look.css` does not reach these places. They keep red and blue, unless you give the year [a choice there](#something-else-such-as-another-seal-or-another-card):

- the wish card, because it is painted as a picture that people save and send (`shared/sharing/card-painter.ts`),
- the privacy page and the page for lost letters. They take the new welcome picture by themselves, but not the colours.

### A new gesture

Today there are `steer`, `wipe`, `look`, `turn` and `trace`. The list is common and grows. A new one, for example `tap`, needs three things:

1. the word in `Gesture` in `shared/experience/edition.ts`,
2. a small picture in `shared/components/gesture.ts` (the type check reminds you),
3. the movement of the hand in `shared/styles/gesture.css`, as `.gesture--tap .gesture__hand` (**nothing reminds you of this one**).

### Something else, such as another seal or another card

Add an **optional** field to `Edition` in `shared/experience/edition.ts`, and let the common part do what it does today when the field is
missing. So older years stay as they are.

### A better common part

Welcome! But 2027 must stay playable. GitHub plays the games of all older published years after every push ("games of 2027" in the browser
tests). At home: `NYG_YEAR=2027 npm run test:e2e -- games`.

## Things that look like 2027 but are common on purpose

- The words "letter", "seal", "post office" and "Happy New Year": this is the frame of the tradition. People should recognise it every year.
- *Auld Lang Syne* under the wish card: an old song, not a song of 2027.
- The sounds of snow, toys and animals in `shared/audio/effects/`, and the houses, trees and gifts in `tools/modeling/models/village/`: a
  box of building blocks for every year. The mice, the fox, the snowman and the red car belong to 2027 and are in its folder.
- `createRandom(2027)` in the card painter: only a starting number for the grain of the paper. Another number would change every card.
