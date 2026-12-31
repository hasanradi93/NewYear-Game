# Handover: start here

For the owner on a new computer, for a new Claude that knows nothing, and for anybody who helps. Written on 31 December 2026, because the computer
**and** the Claude account were going to change. Goal: nothing important exists only on one computer or in one old conversation.

## The project in one minute

- A yearly present: a letter as a link, a small winter game, a wish on a card. 2027 was the first year: <https://hasanradi93.github.io/NewYear-Game/>
- `years/<year>/` holds everything of one year. **All other folders are common and are used again every year**
  ([table with reasons](../../documentation/guides/COMMON-OR-YEAR.md), [proof](../../.planning/history/trial-of-2028.md)).
- GitHub checks and publishes every push to `main` by itself. The database is a free Firebase project. Nothing costs money.

## Read in this order

| | Document | Minutes |
| --- | --- | --- |
| 1 | [CLAUDE.md](../../CLAUDE.md): the short rules | 3 |
| 2 | [New computer](new-computer.md): get everything running | 5, plus the downloads |
| 3 | [New Claude](new-claude.md): give a new account access, first message to paste | 3 |
| 4 | [Accounts](accounts.md): which account owns what | 3 |
| 5 | [Wishes of the owner](../owner/wishes.md) and [traps](../project/traps.md) | 10 |
| 6 | [What is not in the repository](not-in-the-repository.md), and why | 3 |
| 7 | [Emergency](emergency.md): when something is broken **now** | when needed |
| 8 | [Calendar](../../.planning/next-year/calendar.md) and [prompts](../../.planning/next-year/prompts.md) for the next year | 10 |

## Before you give the old computer away

- [ ] `git status` in the project folder says "nothing to commit", and `git push` says "Everything up-to-date"
- [ ] <https://github.com/hasanradi93/NewYear-Game> shows today's files, also the folders `.planning` and `.memories`
- [ ] The project was opened on the **new** computer, `npm run setup` says that everything is there, and `npm run dev` shows the letter
- [ ] You can sign in to GitHub and to Google on the new computer, **with the second factor** (phone or codes). Without that nobody can publish or open
      the dashboard
- [ ] Exported statistics (CSV) that you want to keep are on the new computer. They are private and not in this repository
- [ ] On the old computer: `gh auth logout`, `firebase logout`, and sign out of Claude

Only when all boxes are ticked, delete the old folder.

## Is the new computer really ready? A test of five minutes

```bash
npm run setup          # everything "ok", or a clear sentence about what is missing
npm run check          # clean
npm run dev            # http://127.0.0.1:5270/NewYear-Game/ : play one game to the wish
```

Then change one word in a document, commit with `[skip ci]` in the message, push, and look at it on GitHub. If that works, publishing works too.
