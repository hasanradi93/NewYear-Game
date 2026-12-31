# Ideas for the next years

A box of ideas, not a plan. Nothing here is decided. New ideas come in at any time, one line each. When a year begins, choose, write the plan into
`years/<year>/notes/plans/`, and strike out here what was used.

## Worlds

The frame stays: a letter from the new year, a seal, a game, a card with a wish. The world inside changes. 2027 was "The Winter Post", a toy village at
dusk.

| World | Picture in one sentence | Colours and sound |
| --- | --- | --- |
| The Glass Winter | Every game lives inside a snow globe on a shelf, and one shake wakes it | Deep green, copper, glass bells |
| The Night Train | The new year arrives by train; every game is one wagon | Dark blue, brass, wheels and a slow waltz |
| The Bakery at Midnight | Gingerbread, sugar snow, an oven that glows; the wish lies under a cake | Cinnamon, cream, plucked strings |
| The Lighthouse | Boats with wishes look for the harbour in a snowstorm | Black sea, warm light, accordion |
| The Workshop of Clocks | Little mechanics repair the clock before midnight | Wood, gold, ticking as the beat of the music |

The trial of 2028 used the name "The Glass Winter" only as an example.

## Gestures that were not used yet

2027 used: steer, wipe, look around, turn tiles, trace. Every new gesture needs [three small additions](../../documentation/guides/COMMON-OR-YEAR.md#a-new-gesture).

| Gesture | A game with it |
| --- | --- |
| Tap in time | Ring the bells together with the melody. Too early or too late sounds funny, never wrong |
| Hold and let go | Blow up a hot-air balloon, or pull a catapult that throws snow on roofs |
| Stack | Build a tower of presents that wobbles, and the fox catches what falls |
| Two fingers | Open a curtain, a gift box or a book |
| Draw a shape | Fold paper and cut a snowflake. It falls as snow afterwards and appears on the card |
| Sort and hand over | A post office: every animal wants its own letter |

Not good for this project: the microphone, tilting the phone, or the camera. Browsers ask for permission, and inside Instagram it often fails.

## Small things that would be lovely

- Friends of 2027 (the mice, the fox, the snowman, the red car) appear for a second somewhere in the new world.
- The card flies out of the great gift in Home Before Midnight.
- A new envelope lands before every next ticket. Snow lies on the buttons of the paper pages.
- One new game for an old year, as a surprise for people who come back.

## Bigger things, only with the owner's decision

| Idea | What it needs |
| --- | --- |
| Arabic and French words | All sentences in one place per language, text from right to left, the card and its fonts, every wish written again by a person |
| A wish wall: visitors leave a sentence, the owner approves it | A second state for messages in the database rules, somebody who reads them on New Year's Eve |
| The address `razov.tech` | The owner says so. Then the DNS of the domain, the address in the Pages settings of GitHub, `customDomain.active` in `shared/configuration/brand.ts`, and `backend/provision/provision.mjs` once more, so that the sign-in accepts the new address. Old links must go on working |
| Better protection against robots (Firebase App Check) | Loads Google code for every player, so the privacy page changes. Free only up to a monthly limit |

## What the platform could do better

- A game does not know the year in which it is played. An optional `year` in `GameContext` would let favourites come back with the right number.
- The tile "Came back" in the dashboard counts visits over all years. In 2028, people who played in 2027 count as coming back. That is
  interesting, but the word should say so.
- The welcome text leaves the middle of the picture free for the golden year. A world without golden numbers needs its own `look.css` for that.
- The stories: a second and a third one of the same evening need less work when all pictures are planned on one day.
