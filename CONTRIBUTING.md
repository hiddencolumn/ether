# Contributing to ETHER

The easiest first contribution is something you can demonstrate with the two [example recordings](examples/README.md). A receiver is optional. For larger changes, explain the user problem, the behavior you expect and how someone else can verify the result.

## Work locally

1. Fork the repository on GitHub, clone your fork and create a focused branch with `git switch -c improve-sweep-labels` or another descriptive name.
2. Open `ETHER-v2.html` directly. The HTML, CSS and JavaScript live in that file. Keep it usable offline.
3. Make one change at a time. Use [the code map](docs/protocol.md#code-map) to find the feature.
4. After editing dashboard JavaScript, run `node tools/update-csp.mjs`. For setup changes, use `node tools/update-csp.mjs --installer`. Update the [file digest](docs/windows.md#file-integrity) after changing either HTML file. The browser checks the script hash at startup. Review the resulting diff and keep the policy strict.
5. Run the relevant checks below. Commit your changes and open a pull request with reproduction steps, results and any remaining hardware uncertainty.

## Checks

Run from the repository root with [Node.js](https://nodejs.org/en/download) 22 or newer. The first four commands need only Node. Installer tests run against a simulated receiver with no USB access. The native simulations use a C99 compiler. The final command uses [SDCC](firmware/README.md).

```sh
node --test
node tools/summarize.mjs examples/first-session.csv
node tools/top-frequencies.mjs examples/first-session.csv
node tools/build-demo.mjs
node tools/firmware.mjs
node tools/firmware.mjs --sdcc
```

The CLI and tests use the inline scripts in the local checkout. Review code from untrusted branches before executing it. If you move model definitions, update [the module boundaries](tools/model.mjs) with the same change.

The replay builder writes `dist/index.html` using both published examples. Keep this generated file out of Git. If you change the dashboard, rebuild it before the browser checks. See [AGENTS.md](AGENTS.md) for sample outputs.

### Optional browser checks

Use a Python virtual environment with [Playwright for Python](https://playwright.dev/python/docs/intro) installed. The smoke test works offline once Chromium is installed.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Set `ETHER_CHROMIUM` to the browser executable to use an existing local Chromium. The test supplies an in-memory WebHID device before loading the app. It checks desktop and phone-width layouts, both example replays, CSV error handling, duplicate sequences, gaps, invalid reports, export and re-import. When `dist/index.html` is present, the same check exercises the replay and switches between samples. Phone-width layout tests do not establish mobile WebHID support.

### Before sending a change

- Verify that the real example still has 593 hits and zero gaps. Open the synthetic example at 1:17 and check the 2452 MHz increase. Explain any deliberate change to detector output.
- For UI edits, include a focused screenshot, use the keyboard and check a narrow phone window. Avoid remote fonts and dependencies.
- For a new sensor, describe the units, tolerances, timing and sample window. Keep threshold counts separate from power readings. Document which checks used real hardware.
- Keep setup separate from the dashboard. Retain the exact allowlist, image checks, trial measurement gate and explicit confirmations. Document any new evidence from physical devices. Keep the dashboard input-only.
- Keep contributions focused on aggregate RF energy. Preserve input-only USB, local operation, strict report validation and separation of training from replay.
- Use synthetic fixtures or reviewed relative-time data. Leave out raw personal recordings, USB instance paths, private labels, credentials, recovery files and device images.

See the [conduct guidelines](CODE_OF_CONDUCT.md), [security policy](SECURITY.md) and [MIT license](LICENSE).
