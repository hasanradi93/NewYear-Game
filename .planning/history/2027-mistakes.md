# Mistakes of 2027 and how they were found

Not to blame anybody, but because each of them will come again if nobody knows it. The technical details are in
[traps](../../.memories/project/traps.md).

## Planning

| Mistake | How it showed | What to do next time |
| --- | --- | --- |
| Everything was built on the last day | A restart of the computer at 12:59 could have ended the project | Ideas in October, games in November ([calendar](../next-year/calendar.md)) |
| The structure for many years was thought about too late | The owner asked three times: `years/`, subfolders, only common things in the root. Each time everything had to move | The structure is ready now. `check:years` and `check:links` guard it |
| Real phones were never tried | Nobody had them at hand. Every report says so | Two phones in the second week of December |
| A year that is not published could not be tested | Only found by the [trial of 2028](trial-of-2028.md): the tests looked at 2027 without a word | Repaired: `NYG_YEAR=2028` |

## Publishing

| Mistake | How it showed | Repair |
| --- | --- | --- |
| The unfinished security report went online with a commit, for about a minute | The list of files of the commit was read again right after the push | Removed, and the weak points closed first. **Look at `git status` before `git add`, and never add a folder in which somebody else is writing** |
| Every publishing took away the files of people who were playing | Review of function, High 4 | Older files stay for three days |
| Three things worked at home but not on GitHub | Red tests after the first push | The preview server must listen on `127.0.0.1`, Java 21 or newer is needed, and "201" beside "140 visitors" was read as one number by a test |
| A push stops the running tests of the push before | Results were missing | Look at the results first, then push again |

## Speed

| Mistake | How it showed | Repair |
| --- | --- | --- |
| Songs were calculated on the phone while the game was already running | Music 22 to 36 seconds late | `npm run songs` saves them as files |
| Eleven sounds built eleven echo rooms | 32 blocked moments in ten seconds, measured with a slowed processor | One room for all |
| Two songs were loaded before the small picture of the seal | Only on the published website with a slow connection, never at home | The seal comes with the page |
| A download of 78 MB ran during a measurement | Numbers that made no sense | Measure only when nothing else runs, and repeat a strange number |

## Pictures

| Mistake | How it showed | Repair |
| --- | --- | --- |
| A black line above the snowman | Comparing pictures of five screens | Movement and painted sky use the same number |
| The mice had no heads in the family picture | Looking at the first quick render | The head is a second group. Collect all new objects |
| Frayed hats and ears in the clip | Zooming into single pictures | The depth map is saved without loss and read without smoothing |

## Testing

| Mistake | How it showed | What to do |
| --- | --- | --- |
| A message "page crashed" was first reported as repeated, but it had happened only once | Reading the output again | Say "seen once" until it was seen twice |
| Tests failed only because the computer was full | The same tests passed alone | Read the error first, then repeat **alone**. Never make a test softer because of a full computer |
| Limits of time that were too short stopped good tests | The database tests ended after 110 seconds without a result | A stopped test is not a failed test and not a passed one |
| Tests that waited for the wrong thing | A letter that always floats is never "still" for the test tool; a note for the first message was taken for the second | Wait for what the player waits for |
| One more file was changed after the last type check | The type check of the whole project complained later | After the **last** change, run all checks once more, not only the one that seems to fit |
| A test pressed a button that had been replaced in the meantime | One failing test after a good repair | Hold on to one button, not to "the first one" |

## Working on the computer

| Mistake | How it showed | What to do |
| --- | --- | --- |
| Searching all folders | Commands that never ended: `tools/vendor` holds Blender with thousands of files | `git grep`, `git ls-files` |
| Too many renders, browsers and builds at once | Everything became slow, then the restart | One render at a time (the script queues them), at most three browsers |
| Renaming a folder that an editor holds open | "Access denied" | Use another name, or close the editor |
| Stopping a program only by its first process | Its children went on, for example the local database | `backend/tests/stop-local-database.mjs`, or stop exactly the process that listens on the port |
| Renaming a folder while helpers were writing into it | A shortcut was needed for some minutes | Tell the helpers first, move, compare fingerprints, then remove the shortcut |

## Talking with the owner

| Mistake | How it showed | What to do |
| --- | --- | --- |
| "Personal letter" was explained in technical words | Nobody could know from that what it is good for | One example with names: "Send your mother this link. She reads: Mama, a surprise is waiting for you" |
| The clip was finished, but mentioned only in passing | A good question of the owner in the evening: which file? | Name every result with a link and one sentence about what to do with it |
| Knowledge stayed in the conversation | The owner asked what happens with another computer and another account | [The handover](../../.memories/handover/README.md) |
