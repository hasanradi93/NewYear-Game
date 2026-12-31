# Reviews of the 2027 edition

| Review | State |
| --- | --- |
| [Security](security-review.md) | done, one high, four medium and eight low findings, fixes listed in the report |
| [Function](functional-review.md), on phone, tablet and computer | done, four high, three medium and nine low findings, all fixed |
| [Look and feel](design-review.md) | done, two high, six medium and thirteen low findings, all fixed; some matters of taste stay open |
| Speed | first measurements done, see below |

## Speed, first measurements (31 December 2026)

Ten seconds of The Song of the Stars, processor slowed down four times, development server, `testing/performance/measure.mjs`.

| | Before | After sharing one echo room and setting up songs in small portions |
| --- | --- | --- |
| Moments that block the page for more than 50 ms | 32 | 10 |
| Pictures per second | 38 | 45 |

The computer was busy with other work during both measurements, so the direction counts, not the exact numbers. The final measurement
follows on the published version.
