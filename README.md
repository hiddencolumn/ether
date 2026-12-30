# ETHER V2

**See when the 2.4 GHz band around your desk gets busy.** ETHER pairs a small, receive-only radio meter with a single HTML dashboard. It plots activity by frequency, learns a local baseline and highlights changes that persist.

[Try the interactive replay](https://ether-radio-replay.plouffe11.chatgpt.site) · [Download ZIP](https://github.com/hiddencolumn/ether/archive/refs/heads/main.zip) · [Find a receiver](docs/windows.md#finding-a-receiver) · [Windows setup](docs/windows.md) · [Agent guide](AGENTS.md)

## Which file should I open?

For the local version, extract the ZIP first. Keep both HTML files together.

| What you have | Where to start |
| --- | --- |
| A spare **Logitech Unifying C-U0007** and a Windows PC | Check the [model and firmware requirements](docs/windows.md#check-the-receiver). Open `Install-ETHER.html` in desktop Chrome or Edge and choose **Check receiver**. This first check only reads the version. No compiler, driver installation or soldering is needed. |
| An existing ETHER Meter | Skip the installer. Open `ETHER-v2.html` in desktop Chrome or Edge on Windows and choose **Connect meter**. [Live instructions](docs/using-ether.md#connect-a-working-meter) |
| No receiver | [Open the demo](https://ether-radio-replay.plouffe11.chatgpt.site) on your phone or computer. You can also [replay both examples offline](#try-it-in-a-minute). |

**Before buying a receiver**, look for **C-U0007** printed on the receiver. The only tested spare ran **12.03 B0025** with bootloader field **02.15**. The orange logo alone cannot tell you this. [Where to look and what to ask the seller](docs/windows.md#finding-a-receiver).

> [!WARNING]
> **Experimental conversion for one specific revision.** The first write erases the Logitech application, even for the 90-second trial. You can permanently lose the receiver and its pairings. There is no automatic restore. Both meter builds ran on one spare. The combined Windows installer has been tested with simulated USB devices only.

![The V2 sweep explorer showing 593 threshold hits across 1,534 real sweeps](docs/images/sweeps.png)

*The original hardware recording. Each column covers one sweep or a group of sweeps. Select a mark to see the counts behind it.*

## Try it in a minute

1. Use **Code → Download ZIP** on GitHub, then extract the entire folder. A GitHub file preview cannot run the dashboard.
2. Open [ETHER-v2.html](ETHER-v2.html) from the extracted folder in a desktop browser. Everything needed for replay is in the file.
3. Select **Open CSV** and choose [examples/first-session.csv](examples/first-session.csv). ETHER opens at the end so you can inspect the full recording immediately.
4. Select **Sweeps → All saved**. Expect **1,534 sweeps, 593 hits and 0 gaps**. Choose **Peak sweep** to inspect sweep 1,304, which recorded seven hits.
5. Return to **Monitor** and press **Play** to watch from the beginning. Try **16×** to see the full session in about 22 seconds.

Replay needs no receiver, compiler, driver, account or server. [Learn how to read the graphs](docs/using-ether.md#replay-first).

## Make an alert happen

In the online demo, select **Try alert example**. In the downloaded dashboard, choose **End replay**, open [examples/step-change.csv](examples/step-change.csv) and drag the time slider to **1:17**. This **synthetic** recording adds a repeatable signal at 2452 MHz. Look for the amber bar and the change in the room indicator. Scrub back to 1:00 to see the quiet period.

![Standard sensitivity showing an increase at 2452 MHz in the synthetic example](docs/images/change.png)

## What works with hardware?

The [original build](docs/build-story.md) used a **Nordic nRF24LU1+ rev. A** inside one Logitech C-U0007. The [Windows installer](docs/windows.md) checks the receiver, installs the A2.1 trial after confirmation and requires valid sweeps and a returning updater before offering continuous mode. An installed meter can stream to the dashboard, train activity patterns and export CSVs.

The [C reference](firmware/README.md) reconstructs the measurement path for developers. It compiles offline and produces a different binary from the two archived builds in the installer. The reference build has only been tested in software. For another board, start with the [report format](docs/protocol.md). The prototype uses the shared [1209:0001 test ID](https://pid.codes/1209/0001/) for private tests. Hardware distributed to others needs its own authorized ID and matching dashboard filter.

## What a hit means

The radio checks **42 frequencies from 2400 to 2482 MHz**, 2 MHz apart. It walks the band 16 times per sweep. A hit means the radio's detector reported energy above its threshold during one check. The PC gets 42 counts, each between 0 and 16.

That gives you a way to compare receiver positions, investigate a mouse dropout or see whether a change repeats when you run the same experiment. A hit rate is a fraction of sampled checks. You cannot infer packet contents, device identity, calibrated signal strength, room occupancy or available Wi-Fi capacity from it.

## Build on it

Start with [AGENTS.md](AGENTS.md) for a code map and expected outputs. The [replication checklist](docs/replication.md) includes a task you can give an AI coding agent and a separate checklist for a person testing a receiver.

| File or directory | Start here to… |
| --- | --- |
| [Install-ETHER.html](Install-ETHER.html) | Inspect the separate Windows setup wizard, its two fixed builds and the [simulated USB tests](tests/installer.test.mjs). |
| [ETHER-v2.html](ETHER-v2.html) | Change the UI, detector, pattern scoring or sound. The HTML file is the source. |
| [examples](examples/README.md) | Understand the recordings and reproduce a result. |
| [firmware](firmware/README.md) | Build the C reference with SDCC or run it against simulated peripherals. |
| [docs/protocol.md](docs/protocol.md) | Write a compatible CSV exporter or interpret an input report. |
| [summarize.mjs](tools/summarize.mjs) | Analyze either recording from a terminal using the dashboard’s own model. |
| [top-frequencies.mjs](tools/top-frequencies.mjs) | Rank frequencies by total hits. The top three in the real sample account for 316 of 593 hits. |
| [build-demo.mjs](tools/build-demo.mjs) | Generate a standalone replay with the two samples and no device access. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Change the code, refresh the script hash and run the tests. |

With [Node.js](https://nodejs.org/en/download) 22 or newer, run these from the repository root. No npm install is needed.

```sh
node tools/summarize.mjs examples/first-session.csv
node tools/top-frequencies.mjs examples/first-session.csv
node --test
```

## Privacy and license

Both files run locally. Only the separate, opt-in installer can replace receiver firmware. The dashboard reads the meter. It can store room preferences, learned patterns, alerts and activity summaries in the browser. Exports can contain timestamps. Read [the data guide](docs/using-ether.md#what-stays-on-the-computer) before sharing a recording.

[MIT license](LICENSE) · [Security reporting](SECURITY.md) · [Changes](CHANGELOG.md) · [Maintainer checklist](docs/maintaining.md)

An independent project. Product names identify the hardware used in the experiment. No affiliation with Logitech or Nordic Semiconductor is implied.
