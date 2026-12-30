# Reproduce ETHER

**Start with a known result.** You can verify the software before deciding whether to risk a spare receiver. The recorded counts below belong to the original room. A different room will have its own pattern.

## First run without hardware

1. Extract the [public project ZIP](https://github.com/hiddencolumn/ether/archive/refs/heads/main.zip). Keep the two HTML files beside the `examples` folder.
2. Open `ETHER-v2.html` locally. Choose **Open CSV**, then `examples/first-session.csv`. Select **Sweeps → All saved**. Check for **1,534 sweeps, 593 hits, 0 gaps**. **Peak sweep** should select sweep 1,304 with seven hits.
3. Choose **End replay** and load `examples/step-change.csv`. At 1:00 the sample is quiet. At 1:17 look for an increase at 2452 MHz. This example uses synthetic data.
4. To try the example extension with Node.js 22 or newer, run `node tools/top-frequencies.mjs examples/first-session.csv` from the project folder. Expect **316 hits** across the three busiest centers. The percentage gives the share of detected hits. It cannot establish how long the band was occupied.

## Give an agent its first task

Point a coding agent at [hiddencolumn/ether](https://github.com/hiddencolumn/ether) and give it this prompt.

> Read AGENTS.md and reproduce both sample results offline. Run the tests. Add a small test for a recording with a sequence gap. Explain how the dashboard handles it and show the test result. Leave the installer, firmware and USB devices alone.

## Independent physical check

This section is for a person with a compatible spare who independently chooses to attempt the experiment. The [Windows guide](windows.md) contains the actual instructions and stop conditions. **Even the trial erases the Logitech application and can permanently disable the receiver.** There is no verified Windows rollback. Skip installation on a working ETHER meter.

Record which steps actually happened. A stopped check is useful evidence. Never repeat an erase to fill out a report.

- [ ] A new user could find the correct installer and identify the required hardware using the repository alone.
- [ ] The spare passed the stock check and both updater checks. Record any mismatch and stop.
- [ ] The trial produced valid reports and returned to the updater. Record sensor errors or gaps. An acknowledgement alone cannot establish startup.
- [ ] If the owner chose continuous mode, the dashboard showed **Live** and the sweep count kept rising past two minutes.
- [ ] A locally exported CSV reopened in replay. Record elapsed time, sweep count and gaps. Quiet readings can be valid.
- [ ] If practical, compare a quiet period, a transfer on your own 2.4 GHz network and a quiet period again. Repeat with the meter stationary. Record differences and uncertainty.

### Share the result

Use the [build report form](https://github.com/hiddencolumn/ether/issues/new?template=replication.yml) or copy these fields into a project issue.

```text
Project commit or ZIP date
Windows and browser versions
Receiver model and stock version
Which checks passed
Last successful step
First confusing step or failure
Trial results and return to updater
Continuous duration, sweeps and gaps, if attempted
CSV replay result
Extra assistance or equipment required
```

Share only the fields needed. Remove personal information and USB instance paths. Keep recordings local unless you intentionally choose to share a reviewed, anonymized sample. For a security concern, see [SECURITY.md](../SECURITY.md).
