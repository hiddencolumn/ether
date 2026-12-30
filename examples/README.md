# Example recordings

Both files use [elapsed time](../docs/protocol.md#csv-replay). The sample clock starts at zero. Neither file includes the room name, the original time of day, a USB path, a device identifier or packet contents.

| Recording | Duration | Sweeps | Hits / checks | Standard baseline replay |
| --- | ---: | ---: | ---: | --- |
| [first-session.csv](first-session.csv) · real | 342.834 s | 1,534 | 593 / 1,030,848 | No alert |
| [step-change.csv](step-change.csv) · synthetic | 88.480 s | 396 | 122 / 266,112 | One increase, then clear |

The real capture retains the original counts and sequences, including six sequence wraps. Sweep 1,304 has seven hits. A single busy sweep is insufficient to confirm a sustained change. The three busiest centers are 2402 MHz (121), 2426 MHz (105) and 2480 MHz (90).

The synthetic file is a deterministic fixture. Using zero-based row `k`, time is `224 × k` milliseconds, sweep is `k + 1` and sequence is `k mod 256`. Every eighth row adds one hit, rotating among 2402, 2426 and 2480 MHz. Rows 288 through 359 inclusive also add one hit at 2452 MHz. The first alert appears at 72.352 seconds and clears at 88.480 seconds. Scrub to 77 seconds to see it active.

From the project root, run either command to get a JSON summary with a fresh Standard baseline.

```sh
node tools/summarize.mjs examples/first-session.csv
node tools/summarize.mjs examples/step-change.csv
```

These recordings have different purposes. Use the first for an example of sparse real measurements and the second to verify a known outcome. The examples make no claims about which devices produced the real signals.
