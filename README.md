# NewYear-Game

**A little game. A little magic. A special wish for you.**

Every year a new letter arrives. Break the seal, play a small winter game for about a minute, and receive a New Year wish on a
postcard that you can send to someone you love.

**Open the letter: <https://hasanradi93.github.io/NewYear-Game/>**

| Link | What it opens |
| --- | --- |
| [`/`](https://hasanradi93.github.io/NewYear-Game/) | The letter of the current year |
| [`/2027/`](https://hasanradi93.github.io/NewYear-Game/2027/) | The 2027 edition, a surprise game |
| [`/2027/winter-road-trip/`](https://hasanradi93.github.io/NewYear-Game/2027/winter-road-trip/) | Home Before Midnight |
| [`/2027/hidden-under-snow/`](https://hasanradi93.github.io/NewYear-Game/2027/hidden-under-snow/) | Wake the Snowman |
| [`/2027/find-missing-year/`](https://hasanradi93.github.io/NewYear-Game/2027/find-missing-year/) | Who Hid the New Year? |
| [`/2027/secret-winter-box/`](https://hasanradi93.github.io/NewYear-Game/2027/secret-winter-box/) | The Secret Winter Box |
| [`/2027/magical-wish/`](https://hasanradi93.github.io/NewYear-Game/2027/magical-wish/) | The Song of the Stars |
| `/admin/` | The post office: statistics, only for the owner |

Add names and the letter opens just for them: `/2027/#to=Sara&from=Ali`. Names stay in the link and are never sent anywhere.

## Run it

```bash
npm ci             # the packages
npm run setup      # is this computer ready? Says what is missing
npm run dev        # http://127.0.0.1:5270/NewYear-Game/
npm run check      # file length, right folder, secrets, links, types and unit tests
npm run build      # the finished website in dist/
```

No framework and no server of our own: TypeScript, Canvas, WebGL and Web Audio on GitHub Pages, with a free Firebase database for
the statistics. All music and sounds are written in code.

## Find your way

New here, new computer, or a new Claude? [CLAUDE.md](CLAUDE.md) is the short version, [the handover](.memories/handover/README.md) the complete one.

| Folder | What is inside |
| --- | --- |
| `years/2027/` | **Everything** that belongs to one year: games, wishes, music, pictures, clip, tests, notes. Next year: `years/2028/` |
| `shared/` | What every year reuses: the letter, the card, sound, animation, sharing, statistics |
| `admin/` | The owner's dashboard |
| `backend/` | Database rules, their tests and the setup script |
| `tools/` | Page builder, 3D building kit, picture tools, quality checks |
| `testing/` | Browser tests for every year |
| `documentation/` | [How it is built](ARCHITECTURE.md), [how to add a year](documentation/guides/ADD-A-NEW-YEAR.md), [what is common and what belongs to a year](documentation/guides/COMMON-OR-YEAR.md) and more |
| `.planning/` | [How it was made, step by step, and the plan for the next year](.planning/README.md) |
| `.memories/` | [What we know](.memories/README.md): wishes, decisions, traps, accounts, emergency |

Made with love by Hassan Radi · RAZOV.tech Solutions · [Licence](LICENSE.md)
