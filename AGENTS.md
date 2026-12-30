# Working on ETHER

ETHER measures how often a 2.4 GHz energy detector crosses a threshold. Counts tell us about activity at sampled frequencies. They cannot identify devices, decode packets or measure power in dBm.

Read [README.md](README.md) and [CONTRIBUTING.md](CONTRIBUTING.md). For a first run, reproduce both samples offline. Keep the receiver disconnected. Use the same paths and commands on Windows, macOS and Linux from the repository root.

## First run

Use Node.js 22 or newer. There is no dependency installation step for these checks.

```sh
node --version
node --test
node tools/summarize.mjs examples/first-session.csv
node tools/summarize.mjs examples/step-change.csv
node tools/top-frequencies.mjs examples/first-session.csv
```

| Recording | Expected result with default settings |
| --- | --- |
| Real first session | 1,534 sweeps, 593 hits in 1,030,848 checks, 0 gaps, no alerts |
| Real frequency ranking | 2402 MHz with 121 hits, 2426 with 105, 2480 with 90. Together these account for 53.29% of all hits. |
| Synthetic step | 396 sweeps, 122 hits, a 2452 MHz alert at 72,352 ms that clears at 88,480 ms |

If a result differs, show the command, observed result and relevant code path. Keep the fixtures intact while investigating. See [the replication checklist](docs/replication.md) for an independent browser check.

## Find the right file

| Goal | Starting point |
| --- | --- |
| Analyze CSVs | Import `decodeRecording`, `mhz` or `summarize` from `tools/model.mjs`. See `tools/top-frequencies.mjs` for a small extension. |
| Change the monitor | Search `ETHER-v2.html` for `EtherModel`, `PatternModel`, `decodeRecording`, `jumpTo` or `function receive(e)`. Keep the single-file dashboard local and input-only. |
| Add a sensor or exporter | Read `docs/protocol.md`. Validate 42 bins, 16 samples per bin, the sequence wrap and gaps. Preserve the distinction between replay and live data. |
| Rebuild the replay | Run `node tools/build-demo.mjs`. It generates `dist/index.html` from the V2 dashboard and two public samples. Keep the result free of device access. |
| Check the embedded reference | Read `firmware/README.md`. With a native C compiler, run `node tools/firmware.mjs`. Use `node tools/firmware.mjs --sdcc` to check the target link. |
| Review installer behavior | Read `docs/windows.md` and `tests/installer.test.mjs`. Use the simulated USB tests. |

## Boundaries

- Keep routine development offline. Leave receiver selection, consent, update mode and firmware writes to the owner. Never automate a real installation as a test.
- The installer holds two archived builds. The C reference builds a separate program. Do not substitute it for either archived application. Preserve the compatibility checks, trial and explicit confirmations.
- Keep test fixtures anonymous. Do not publish private captures, device paths, serials, local settings or personal timestamps.
- Use the repository's own license and contribution policy. Review any code you run from outside the project.

## Before handing back a change

1. Add a focused check. Run `node --test` again. For a command-line feature, test quiet data and malformed input as well as the real sample.
2. The Node model extracts code by matching text in the dashboard. If model boundaries move, check `tools/model.mjs`. After dashboard script edits, run `node tools/update-csp.mjs`. Refresh the extracted file fingerprint in `docs/windows.md` after HTML edits.
3. For dashboard changes, run `node tools/build-demo.mjs` and then `python tests/browser.py` with Playwright and Chromium available, following [CONTRIBUTING.md](CONTRIBUTING.md). The browser tests use simulated hardware.
4. Report changed files, commands, results and what remains unverified. Describe recordings, simulations and physical observations separately.
