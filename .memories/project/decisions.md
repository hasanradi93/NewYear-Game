# Decisions and their reasons

The technical ones are in [ARCHITECTURE.md](../../ARCHITECTURE.md#decisions). Here are the others.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-31 | The world is a miniature toy village at dusk, delivered by post ("The Winter Post") | One idea holds letter, ticket, games, card and dashboard together. It does not look like a template |
| 2026-12-31 | Five games with five different gestures: steer, wipe, look around, turn, trace | A second visit must feel new |
| 2026-12-31 | Every game can be finished, nobody loses | The wish is a present, not a prize |
| 2026-12-31 | The surprise link brings games first that this visitor has not finished yet, and never the same game twice in a row | Random alone repeats too often |
| 2026-12-31 | Names are typed on the card, not before the game | Nothing stands between the link and the game |
| 2026-12-31 | Comments are private messages to the owner | A public guest book needs somebody who watches it on New Year's Eve |
| 2026-12-31 | Years live in `years/<year>/`, with clip, previews, 3D scenes, test players and notes | Wish of the owner. The root stays small for ten years. Checked by `npm run check:years` |
| 2026-12-31 | `/` changes its own address to `/2027/` | Next year `/` opens 2028. Whoever copied the address in 2027 still finds the old letter |
| 2026-12-31 | The web key of Firebase is a GitHub secret, although it is public by design | Key scanners raise alarms otherwise. The key works only on our address |
| 2026-12-31 | Clip words: "Your New Year surprise is waiting!", "A little game. A little magic. A special wish for you.", "Play. Discover. Smile." | Suggested by the owner |
