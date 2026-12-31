# Reviews of the 2027 edition

| Review | State |
| --- | --- |
| [Security](security-review.md) | done, one high, four medium and eight low findings, fixes listed in the report |
| [Function](functional-review.md), on phone, tablet and computer | done, four high, three medium and nine low findings, all fixed |
| [Look and feel](design-review.md) | done, two high, six medium and thirteen low findings, all fixed; some matters of taste stay open |
| Speed | measured on the published website, see below. Not yet measured on a real phone |

## Speed on the published website (31 December 2026)

Measured with `testing/performance/measure.mjs`: the size of a phone, processor slowed down four times, connection slowed down to a weak
4G (4 Mbit/s, 120 ms), the first eight seconds of play.

| Game | Loaded in total | Wait after Play | Pictures per second | Slow pictures (5 of 100) |
| --- | --- | --- | --- | --- |
| Home Before Midnight | 1.3 MB | 0.7 s | 56 | 17 ms |
| Wake the Snowman | 1.4 MB | 0.1 s | 54 | 33 ms |
| Who Hid the New Year? | 1.4 MB | 0.3 s | 44 | 50 ms |
| The Secret Winter Box | 1.3 MB | 0.2 s | 46 | 50 ms |
| The Song of the Stars | 1.1 MB | 1.0 s | 58 | 17 ms |

**How far to trust these numbers.** The computer was fully busy with other work, so a quiet one should do better. But only the processor was
slowed down, not the graphics card, so a cheap phone may draw fewer pictures. Only a real phone can tell.

### The letter

The measurement found that the letter waited for music. Two songs shared the slow line with the small picture of the seal, and without
the seal nobody knows where to tap. Now the seal comes with the page, and music and game wait for it (test: `troubles.spec.ts`).

| Seconds until the letter with its seal can be seen, one try each | Before | After |
| --- | --- | --- |
| The Song of the Stars | 3.3 | 2.9 |
| Home Before Midnight | 6.3 | 3.0 |
| The Secret Winter Box | 4.8 | 2.2 |

### Earlier the same day

Sharing one echo room and setting up songs in small portions brought The Song of the Stars from 32 to 10 moments that block the page for
more than 50 ms, and from 38 to 45 pictures per second (development server, ten seconds of play).
