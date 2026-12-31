# Decisions and their reasons

The technical ones are in [ARCHITECTURE.md](../../ARCHITECTURE.md#decisions). Here are the others. All of them are from 2026-12-31, the day on which the first year was
built. The whole story: [step by step](../../.planning/history/2027-step-by-step.md).

## The present

| Decision | Why |
| --- | --- |
| The world is a miniature toy village at dusk, delivered by post ("The Winter Post") | One idea holds letter, ticket, games, card and dashboard together. It does not look like a template |
| The frame (letter, seal, card, "post office") stays for all years, the world inside changes | People should recognise the tradition, and the platform does not have to be built again |
| Five games with five different gestures: steer, wipe, look around, turn, trace | A second visit must feel new |
| Every game can be finished, nobody loses | The wish is a present, not a prize |
| The surprise link brings games first that this visitor has not finished yet, and never the same game twice in a row | Random alone repeats too often |
| Names are typed on the card, not before the game | Nothing stands between the link and the game |
| Comments are private messages to the owner | A public guest book needs somebody who watches it on New Year's Eve |
| *Auld Lang Syne* plays under every card | Old, free, and everybody knows it. The other songs change every year |
| Clip words: "Your New Year surprise is waiting!", "A little game. A little magic. A special wish for you.", "Play. Discover. Smile." | Suggested by the owner |

## The years

| Decision | Why |
| --- | --- |
| Years live in `years/<year>/`, with clip, previews, 3D scenes, test players and notes | Wish of the owner. The root stays small for ten years. Checked by `npm run check:years` |
| `shared/`, `admin/`, `backend/`, `privacy/`, `public/`, `testing/`, `tools/` stay in the root and are common | One repair helps all years, one dashboard compares them. Checked twice, the second time by building a small 2028 ([trial](../../.planning/history/trial-of-2028.md)) |
| `/` changes its own address to `/2027/` | Next year `/` opens 2028. Whoever copied the address in 2027 still finds the old letter |
| A hidden year (`published: false`) opens with `npm run dev` and in its own tests, but is never in the normal build | Work for months on `main` without showing it by accident |
| GitHub plays the games of all older years after every push | A better letter must not break an old year. The time grows with the years: with five old years think about playing only two of them each time |
| A year changes the look with its own `styles/look.css`, never in `shared/styles/` | Otherwise 2027 changes too |

## The repository

| Decision | Why |
| --- | --- |
| The web key of Firebase is a GitHub secret, although it is public by design | Key scanners raise alarms otherwise. The key works only on our address |
| `.env.local` is not in the repository, `npm run setup` brings it back | The owner wanted everything inside **and** no keys inside. The script reads the key from our own website, where it is public anyway |
| The attack scripts of the security review are not published | Nobody needs a ready-made attack on this website. The tests of the rules repeat every attack that matters |
| The old conversation is not published | It is private. Its content is in `.planning/` and `.memories/` |
| The first description is published, without the private address | It is the source of every decision, and the old conversation will be gone |
| `CLAUDE.md` is short and only points to other documents | A new Claude reads it every time. Long rules are read badly |
