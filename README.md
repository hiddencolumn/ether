# ETHER V2

**See when the 2.4 GHz band around your desk gets busy.** ETHER pairs a small, receive-only radio meter with a single HTML dashboard. It plots activity by frequency, learns a local baseline and highlights changes that persist.

[Try a recording](#try-it-in-a-minute) · [Connect a meter](docs/using-ether.md) · [Read the build story](docs/build-story.md) · [Explore the C source](firmware/README.md) · [Contribute](CONTRIBUTING.md)

![The V2 sweep explorer showing 593 threshold hits across 1,534 real sweeps](docs/images/sweeps.png)

*The original hardware recording. Each column covers one sweep or a group of sweeps. Select a mark to see the counts behind it.*

## Try it in a minute

1. Use **Code → Download ZIP** on GitHub, then extract the entire folder. A GitHub file preview cannot run the dashboard.
2. Open [ETHER-v2.html](ETHER-v2.html) from the extracted folder in a desktop browser. Everything needed for replay is in the file.
3. Select **Open CSV** and choose [examples/first-session.csv](examples/first-session.csv). ETHER opens at the end so you can inspect the full recording immediately.
4. Select **Sweeps → All saved**. Expect **1,534 sweeps, 593 hits and 0 gaps**. Choose **Peak sweep** to inspect sweep 1,304, which recorded seven hits.
5. Return to **Monitor** and press **Play** to watch from the beginning. Try **16×** to see the full session in about 22 seconds.

You can do all of this offline without a receiver, compiler, driver, account or server.

## Make an alert happen

Choose **End replay**, open [examples/step-change.csv](examples/step-change.csv) and drag the time slider to **1:17**. This **synthetic** recording adds a repeatable signal at 2452 MHz. Look for the amber bar and the change in the room indicator. Scrub back to 1:00 to see the quiet period.

![Standard sensitivity showing an increase at 2452 MHz in the synthetic example](docs/images/change.png)

## What works with hardware?

| Starting point | What you can do |
| --- | --- |
| Just a computer | Replay both examples, explore the graphs and change the analysis code. |
| An existing ETHER Meter | Use **Connect meter** in desktop Chrome or Edge on Windows. Train activity patterns, inspect live reports, set alerts and export data. |
| A stock Logitech receiver | Read the [hardware history](docs/build-story.md) first. A stock mouse receiver does not send ETHER measurements. This package contains no installer. |
| A compatible development board | Study and build the [firmware reference](firmware/README.md) and implement the [report format](docs/protocol.md). Validate the board and its recovery path independently. |

The original build used one spare **Logitech Unifying C-U0007** with a **Nordic nRF24LU1+ rev. A**. Replacing its application ended its normal mouse and keyboard function. The public C reference reconstructs the measurement path. It has been checked offline and has not been installed on that receiver.

> **Hardware caution**
>
> Reprogramming can permanently disable a receiver. There is no verified general recovery path for the dedicated unit. The dashboard recognizes the prototype’s shared [1209:0001 test ID](https://pid.codes/1209/0001/). Use that ID only for private tests. Hardware distributed to others needs its own authorized ID and a matching dashboard filter.

## What a hit means

The radio checks **42 frequencies from 2400 to 2482 MHz**, 2 MHz apart. It walks the band 16 times per sweep. A hit means the radio's detector reported energy above its threshold during one check. The PC gets 42 counts, each between 0 and 16.

That gives you a way to compare receiver positions, investigate a mouse dropout or see whether a change repeats when you run the same experiment. A hit rate is a fraction of sampled checks. You cannot infer packet contents, device identity, calibrated signal strength, room occupancy or available Wi-Fi capacity from it.

## Build on it

| File or directory | Start here to… |
| --- | --- |
| [ETHER-v2.html](ETHER-v2.html) | Change the UI, detector, pattern scoring or sound. The HTML file is the source. |
| [examples](examples/README.md) | Understand the recordings and reproduce a result. |
| [firmware](firmware/README.md) | Build the C reference with SDCC or run it against simulated peripherals. |
| [docs/protocol.md](docs/protocol.md) | Write a compatible CSV exporter or interpret an input report. |
| [tools](tools/summarize.mjs) | Analyze either recording from a terminal using the dashboard’s own model. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Change the code, refresh the script hash and run the tests. |

With [Node.js](https://nodejs.org/en/download) 22 or newer, run these from the repository root. No npm install is needed.

```sh
node tools/summarize.mjs examples/first-session.csv
node --test tests/dashboard.test.mjs
```

## Privacy and license

The dashboard runs locally. It can store room preferences, learned patterns, alerts and activity summaries in the browser. Exports can contain timestamps. Read [the data guide](docs/using-ether.md#what-stays-on-the-computer) before sharing a recording.

[MIT license](LICENSE) · [Security reporting](SECURITY.md) · [Changes](CHANGELOG.md) · [GitHub setup and releases](docs/maintaining.md)

An independent project. Product names identify the hardware used in the experiment. No affiliation with Logitech or Nordic Semiconductor is implied.
