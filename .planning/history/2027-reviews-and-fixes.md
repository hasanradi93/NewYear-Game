# The reviews of 2027 and what they changed

Three people who had built nothing looked at the finished work (helpers with a fresh start and a written task). Their complete reports:
[security](../../years/2027/notes/reviews/security-review.md), [function](../../years/2027/notes/reviews/functional-review.md),
[look and feel](../../years/2027/notes/reviews/design-review.md). Speed is in the [overview](../../years/2027/notes/reviews/README.md).
This page tells the story behind them and what to take into the next year.

## How a review was done

1. The reviewer got: the address of a finished build, the rules of the owner, the question to answer, and a file to write into. **Not** the
   opinion of the builder and no list of known problems.
2. The reviewer changed nothing in the product. Every finding needed a way to repeat it and a proof. What was not tried is listed too.
3. The builder repaired, wrote the state of every finding on top of the report, and added a test for each one that could come back.
4. The report went online only **after** the repair (see [mistakes](2027-mistakes.md#publishing)).

| Review | Time | High | Medium | Low | Verdict in one sentence |
| --- | --- | --- | --- | --- | --- |
| Security | 12:05 to 13:38 | 1 | 4 | 8 | Nobody gets in, but floods can use up the free day |
| Function | 15:04 to 16:03 | 4 | 3 | 9 | The games are strong, the weak points are around them |
| Look and feel | 15:04 to 16:06 | 2 | 6 | 13 | Beautiful, but the short moments between the scenes were cut |

## Security: the important ones

| What could happen | Repair | What to keep in mind |
| --- | --- | --- |
| Many messages, or only an open dashboard, use up the free day of the database | The dashboard reads only what is new, at most 500 records, every five minutes | Every new list in the dashboard needs a limit |
| One request stores thousands of records | Fewer than 20 records per request, limits per visit and for uncounted guests | A rule that looks something up costs reading too |
| The pause button was gone exactly when it was needed | It stays when the database does not answer, and `npm run emergency:close` works without the dashboard | An emergency switch must not need the thing that is broken |
| Another website of the same account could read the sign-in | The sign-in lives only in the open page and ends after 12 hours | All GitHub Pages of one account share one address |
| Wrong numbers after a flood | Reading goes on page by page, "After a flood" deletes a chosen time | Try the dashboard with very many records |

## Function: the important ones

| What players would have seen | Repair | Test |
| --- | --- | --- |
| Sara gets a letter from Ali, sends it on, and it still says "from Ali" | "From" becomes the person who got it, "To" is empty | `testing/e2e/troubles.spec.ts` |
| The picture of the card does not load, so the wish never comes | After four seconds the card is painted with a night sky instead | same |
| The connection breaks on the ticket: an empty screen | The ticket stays and offers "Try again" | same, and `boarding.test.ts` |
| A new version is published, and the game of somebody who is playing loses its files | The files of older versions stay online for three days | `tools/publishing/` |
| After a short break in the connection some games never came again | A game is only marked when it fails twice although the website answers | same |
| "Open another letter" could bring the same game | The running game is never the next one | same |
| No sound button on the letter and the card | One button in the same corner from the first to the last screen | same |

## Look and feel: the important ones

| What was missing | Repair |
| --- | --- |
| The happy end of every game was cut away, and nobody saw the fireworks | 3.8 seconds of happy end, a touch brings the card sooner, first rockets early |
| In "Who Hid the New Year?" nobody saw that the village goes on to the sides | The view follows the thief once and comes back, a hand shows the movement |
| The letter disappeared before the ticket came | The paper unfolds and becomes the ticket |
| "Made with love" was hardly visible | Full strength, directly under the card |
| Too much on small phones and on phones held sideways | Shorter words with a name, the hint stands beside the box |
| Nobody understood what names are for | A small live card beside the two fields |

Matters of taste that stayed open: a new envelope before each ticket, the card flying out of the gift in Home Before Midnight, snow on the
buttons of the paper pages. They are in the [ideas](../next-year/ideas.md).

## Found later, without a reviewer

| When | What | How it was found |
| --- | --- | --- |
| 14:31 | A thin black line above the snowman at the end | Looking at the pictures of five screens. The picture moved 20.5 % down, but only 20 % more sky was painted |
| 14:48 | Music 22 to 36 seconds late | Measured by a builder and by the main work independently |
| 17:10 | The sixth message was sometimes lost | A browser test that failed twice on GitHub, on fast engines only |
| 17:22 | The letter waited for two songs before the seal came | Measuring the **published** website with a slow connection |

## For the next year

- Start security as soon as rules and dashboard stand, function and look as soon as all games can be played. Plan **one hour** for each review
  and **one hour** for the repair.
- Give the reviewers a finished build on a port of its own, so that repairs do not disturb them.
- Ask for the first findings after 45 minutes. In 2027 both reviewers were still testing after 54 minutes and had written nothing down.
- What no review could judge: real phones, real WhatsApp and Instagram, sound by ear. That is the job of the owner's friends and family,
  two weeks before New Year's Eve.
