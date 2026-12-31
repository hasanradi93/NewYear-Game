# Texts you can paste into a new Claude

Open the folder of the project in Claude Code first (how: [new Claude](../../.memories/handover/new-claude.md)). Claude reads `CLAUDE.md` by
itself. Then copy one block at a time. Change the year when it is not 2028 any more.

**Tip:** one block, one conversation. When something is finished, say *"Write what you learned into `.memories/` and update STATUS and
ROADMAP"*, and start a new conversation for the next block.

## The very first message on a new computer or with a new account

```text
This is my project NewYear-Game. You have never seen it, and the old conversations are gone.
Read CLAUDE.md, then .memories/handover/README.md, .memories/owner/wishes.md and .planning/next-year/calendar.md.
Run "npm ci" and "npm run setup" and help me with everything that is missing on this computer. Never show or commit keys.
Then tell me in simple English: what is this project, what is common for all years, what belongs to one year, and what is the next step
in the calendar. Do not change anything yet.
```

If the answer is right (years live in `years/<year>/`, everything else is common), Claude has understood the project.

## January: learn from the visitors

```text
It is January. Follow the part "January" in .planning/next-year/calendar.md with me. I open the dashboard and tell you the numbers.
Fill in the table there, write three lessons for next year, and tick the points in ROADMAP.md.
No names and no private messages in the repository.
```

## Spring or October: update the libraries

```text
Update the libraries of this project together: look at "npm outdated" and at the open Dependabot requests on GitHub.
Work on a separate branch. Read the release notes of three, vite, firebase and playwright for changes that hurt us.
Then run npm run check, npm run test:rules, npm run test:office and npm run test:e2e, start the browser tests on GitHub for the branch,
and compare pictures of the 3D games before and after. Publish only when everything is green, and tell me what changed.
```

## October: ideas

```text
We start the edition 2028. Read .planning/next-year/ideas.md, the lessons from January in the calendar, and the game briefs in
years/2027/notes/plans/. Then propose:
- three different worlds for 2028 (one picture in words, colours, mood, music), all of them a letter from the new year,
- for the best one five mini-games with five different gestures. At least three gestures must be new. Every game: 45 to 90 seconds, nobody
  can lose, understood in three seconds, at least one without 3D.
- what we could bring back from 2027.
Tell me which one you would take and why. I choose, then you write years/2028/notes/plans/README.md and one brief per game.
```

## October: create the year

```text
Create the edition 2028. Follow documentation/guides/ADD-A-NEW-YEAR.md step by step and keep it hidden (published: false).
Start with the folder, manifest, edition, 5 wishes per game, the look, and one small working game. Read SMALLEST-GAME.md for the first one.
Show me pictures on a phone, a tablet and a computer. Run npm run check and "NYG_YEAR=2028 npm test".
Everything of 2028 goes into years/2028/. If you believe that something in shared/ must change, tell me why first, and prove that 2027
still works.
```

## November: build one game

```text
Build the game <slug> of 2028. Read its brief in years/2028/notes/plans/<slug>.md, documentation/guides/BUILD-A-GAME.md and
documentation/design/ART-DIRECTION.md, and look at one game of 2027 with the same technique.
Work only in years/2028/. Finished means: played to the wish by its automatic player on five screens with five seeds
(NYG_YEAR=2028 node testing/looks/games.mjs <slug>), no message in the console, pause, help and turning the phone work, no file longer than
200 lines. Look at the pictures yourself with a critical eye and improve what looks cheap. Show me the best three pictures.
```

Several games at the same time: *"Build the games A, B and C with one helper each. Give every helper the same written brief and only its own
folder. Not more than three at once, and only one Blender render at a time."*

## December, first week: independent reviews

```text
All games of 2028 are finished. Start two independent reviewers who have built nothing: one for function, one for look and feel. Use the way
of working in .planning/history/2027-reviews-and-fixes.md. They get a finished build on its own port and write into
years/2028/notes/reviews/. If backend/ or admin/ has changed since last year, also a security reviewer; that report is committed only
after the repair. Then repair all findings, add a test for each one that could come back, and tell me what stayed open.
```

## December: real phones

```text
Help me test 2028 on real phones before it is published. Give me a list for my friends: what to open, what to try, what to tell me.
Simple English, ten points at most. The two ways to open the hidden year are in .planning/next-year/calendar.md: try the first one with my own
phone now, step by step, and write down whether it worked.
```

## December: the clip

```text
Make the stories for 2028. Copy years/2027/marketing to years/2028/marketing and follow its README. I need three stories of 15 seconds for three
different times of the evening, 1080 x 1920, with music, with an empty place for the link sticker, and none of them may show another year than 2028.
Check single pictures by zooming in. Tell me which file is for which time and which words to write beside it.
```

## 29 or 30 December: publish

```text
We publish 2028. Go through the lists "Before 2028 is published" and "The day of publishing" in .planning/next-year/calendar.md, one
point after the other, and show me the result of each. Stop and ask me before the push that makes it public. Afterwards check every address on
the real website, that 2027 still works, and that a visit arrives in the database.
```

## When something is broken

```text
Something is wrong with the website: <what you see, on which phone, since when>.
Read .memories/handover/emergency.md. First make sure that people can play again, even if that means going back to the last good version.
Then find the cause, repair it with a test, and explain it to me in simple words.
```
