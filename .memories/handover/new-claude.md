# A new Claude, or a new Claude account

A new Claude knows nothing about this project. It does not need the old conversations: everything important was written into this repository.
The old Claude had also kept no private notes about it on the computer (checked on 31 December 2026, the folder was empty).

## Give it access, in four steps

1. **Prepare the computer** first: [new-computer.md](new-computer.md).
2. **Open the project folder** `NewYear-Game` in Claude Code, in VS Code or in a terminal, signed in with the new Claude account. Claude reads
   [CLAUDE.md](../../CLAUDE.md) by itself. Other assistants find the same through [AGENTS.md](../../AGENTS.md).
3. **You** sign in to GitHub (`gh auth login`) and Firebase (`firebase login`) on that computer. Claude uses these programs with your sign-in.
   **Never give Claude a password, a code from your phone or a key**, also when it asks.
4. **Paste the [very first message](../../.planning/next-year/prompts.md#the-very-first-message-on-a-new-computer-or-with-a-new-account).** Claude then
   prepares the computer, reads the four documents that matter at the start, and explains the project. It changes nothing of the project itself.

## Did it understand? Five questions

| Ask | A good answer |
| --- | --- |
| Where do you put the games of 2028? | `years/2028/games/`, and nothing of 2028 anywhere else |
| Do we need a new dashboard for 2028? | No. There is one for all years, it finds the new year in the list |
| The letter should be green in 2028. What do you change? | `years/2028/styles/look.css`, not `shared/` |
| Can people still play 2027 then? | Yes, at `/2027/`. GitHub plays its games after every push |
| Where is the key of the database? | Not in the repository. `npm run setup` brings the public web key back, and no secret key exists |

A wrong answer? Say: *"Read documentation/guides/COMMON-OR-YEAR.md and answer again."*

## How to work together

- One topic per conversation. At the end: *"Write what you learned into `.memories/`, update STATUS and ROADMAP, commit and push."*
- Claude may decide small technical things alone. You decide about money, about deleting data, about what goes online, and about taste.
- Ask for proof: pictures from a phone, the names of the tests, the real website. "It should work" is not a proof.
- Several helpers at once make sense for separate games and for reviews. Not more than three at the same time on a normal computer.
- On New Year's Eve: no big changes. Only repairs that you have seen with your own eyes.

## If Claude and the repository say different things

1. The code and the real website are right about what **is**.
2. [wishes.md](../owner/wishes.md) is right about what the owner **wants**, until the owner says something else. Then the new wish is written there.
3. Documents can be old. Whoever finds a wrong sentence corrects it at once.
