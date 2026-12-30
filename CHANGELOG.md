# Changelog

## 2.1.1 · 2026-12-30

- Added [receiver identification and shopping guidance](docs/windows.md#finding-a-receiver), including what the read-only stock check can verify.
- Published a [replay-only demo](https://ether-radio-replay.plouffe11.chatgpt.site) with the original recording and a clearly labeled synthetic alert. Build it locally with `node tools/build-demo.mjs`.
- Added [agent instructions](AGENTS.md), a [replication checklist](docs/replication.md), a build report form and a tested frequency-ranking example.
- Extended offline checks for the demo and analysis tools. The downloadable dashboard, installer, archived images and C reference are unchanged.

## 2.1.0 · 2026-12-30

- Added an experimental Windows setup page for the original C-U0007 profile. The setup checks the stock version, verifies the update interface, installs the archived A2.1 trial and requires valid measurements before offering the dedicated build.
- Added [setup instructions and image fingerprints](docs/windows.md), plus offline installer regression tests. The combined setup has only been simulated. Firmware replacement may permanently disable a receiver.
- The V2 dashboard and the C reference are unchanged. The package version is separate from the A2.1 trial firmware.

## 2.0.0 · 2026-12-30

First packaged source release of the ETHER V2 dashboard. Version numbers here track the repository. The prototype firmware used its own A-series names.

- Standalone local HTML dashboard with live WebHID input, spectrum view, sweep inspection, adaptive alerts, sound, pattern training and history.
- CSV replay, relative-time sample data from the original hardware, and a synthetic example with a known alert.
- C reference for aggregate energy sampling and USB input reports, with host simulations and SDCC link checks.
- Command-line summaries, browser smoke tests, contribution guidelines and a GitHub workflow.

### Hardware status

The public reference is reconstructed from the prototype work. It omits the original trial and update path. Its cross-build and simulated behavior have been checked. No claim of physical compatibility or recovery is made for the reference build.
