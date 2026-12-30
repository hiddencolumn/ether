# ETHER firmware reference

This directory contains a continuous, receive-only C reference for the Nordic nRF24LU1+. It pairs the original meter and USB implementation with a source-level reconstruction of the working radio changes. It is useful for studying the protocol, testing new detection logic and porting ETHER to boards you control.

**This is a compile and link project. It does not convert a factory receiver.** The build script uses a temporary directory, reports memory use and removes the output. It has no USB, flash or update operation. A device that cannot start its new application may be permanently unusable.

For the archived images used on the prototype, see the separate [experimental Windows installer](../docs/windows.md). It needs neither of the developer tools below. Do not substitute the output of this reference build.

## What to install on Windows

| Tool | Purpose |
| --- | --- |
| [SDCC 4.6.0 for Windows x64](https://sourceforge.net/projects/sdcc/files/sdcc-win64/4.6.0/sdcc-4.6.0-x64-setup.exe/download) | The Small Device C Compiler used in the original Windows build. Choose `sdcc-4.6.0-x64-setup.exe`. [Release directory](https://sourceforge.net/projects/sdcc/files/sdcc-win64/4.6.0/) · [Project site](https://sdcc.sourceforge.net/) |
| [Node.js LTS](https://nodejs.org/en/download) | Version 22 or newer runs the portable check script and dashboard tests. No npm dependencies. |

You can open the dashboard and replay the examples without either tool.

1. Install SDCC with the MCS-51 target and standard libraries. Choose the PATH option if offered. Install Node.js if needed. Open a fresh PowerShell window.
2. Extract the project. In File Explorer, open the folder containing `ETHER-v2.html` and choose **Open in Terminal**.
3. Run the following commands. The final command is the build check.

```powershell
node --version
sdcc --version
node tools/firmware.mjs --sdcc
```

If `sdcc` is missing from PATH, the script also checks the standard Windows installation folders. For a custom install, set the path to the compiler executable for this PowerShell session.

```powershell
$env:SDCC = 'C:\Program Files\SDCC\bin\sdcc.exe'
& $env:SDCC --version
node tools/firmware.mjs --sdcc
```

Check that `mcs51` appears in the compiler output. If the link fails, make sure the matching linker and small-model libraries came from the same installation. The [script](../tools/firmware.mjs) shows every compile flag and verifies that the expected modules linked.

## Linux and macOS

Install Node.js and SDCC with 8051 support from your package manager or the [SDCC release archive](https://sourceforge.net/projects/sdcc/files/). On Debian or Ubuntu, the compiler package is `sdcc`. Use a host C compiler such as GCC or Clang for the simulations.

```sh
node tools/firmware.mjs
node tools/firmware.mjs --sdcc
```

The first command uses `cc` or the executable specified by `CC`. It runs checks for count bounds, wraparound, sensor faults, the simulated USB controller, backpressure and suspend/resume. The second builds for `mcs51` using SDCC's small model. Both commands run from the project root without a connected device.

## What the original unit ran

| Stage | Application bytes before padding | Evidence |
| --- | ---: | --- |
| A2 | 3,557 | The archived Windows link report was reproduced byte for byte with SDCC 4.6.0 build 16555 on Linux. The actual unit returned a radio error on A2. |
| A2.1 trial | 3,602 | The saved application included post-link changes for radio timing and readback. A real receiver returned valid measurements. |
| Dedicated meter | 3,630 | The later bench application continued measuring beyond 90 seconds. The reliable return path to update mode remains unresolved. |
| Public C reference | 3,411 | Cross-compiled and linked with SDCC 4.6.0 build 16555 on Linux. 106 bytes of external RAM allocated. Host simulations passed. Hardware testing is outstanding. |

Those byte counts apply to particular builds. The reference also linked under SDCC 4.5.0 with 3,424 code bytes. Different compiler versions can change layout.

**Why the difference?** The original timing and timer edits were made after compilation. This version expresses the radio changes in C and implements continuous operation directly. The board code retains the short startup clock and watchdog servicing. It omits the private trial timeout, updater handoff and board-specific restart path. This source directory contains no installer or ready-to-flash binary. The separate setup page embeds the two archived ETHER builds. The public reference is a separate implementation of that behavior, with no claim of binary equivalence or safe deployment on the original dongle.

## Read the source in this order

1. [main.c](main.c) polls USB, starts the clocked warmup, reports faults and holds a complete measurement while the endpoint is busy.
2. [board/clock.c](board/clock.c) maintains a wrapping tick for short waits. The warmup is 42 nominal ticks of 49.152 ms, roughly 2 seconds.
3. [radio/energy.c](radio/energy.c) leaves acknowledgments and data pipes disabled. It verifies register settings and reads the received power detector. A failed check stops sampling.
4. [meter/ether_meter.c](meter/ether_meter.c) counts 16 passes over 42 points and creates a 48-byte report.
5. [usb/ether_usb.c](usb/ether_usb.c) implements one input-only HID collection. See the [wire format](../docs/protocol.md).
6. [tests/test_cycle.c](tests/test_cycle.c) demonstrates how to run the entire loop against simulated peripherals.

### Porting checklist

- Verify the target's processor, oscillator, timer configuration, memory placement, reset behavior and recovery procedure against its own documentation. The example layout budgets 256 bytes of internal RAM, 2 KiB of external RAM at `0x8000` and 26,622 bytes of code.
- **USB identity**. [1209:0001](https://pid.codes/1209/0001/) is a shared, private test allocation. Never distribute hardware using it. For another authorized ID, review the build definitions and the dashboard's `filter` together. Keep the report shape checks. Refresh the script hash and tests when making changes.
- First validate report framing and failure behavior with simulations. Check real USB enumeration, power and suspend behavior, timing and known RF sources on a recoverable development board before claiming hardware support.
- Document failures as well as successes. In particular, a successful link cannot establish that radio readings are accurate.

### Primary references

- [Nordic nRF24LU1+ product specification v1.1](https://docs.nordicsemi.com/r/bundle/pdf_ps_nrf24lu1p/) — radio and RPD in chapter 6, USB in chapter 7, timers in chapter 11.
- [SDCC project and manuals](https://sdcc.sourceforge.net/)
- [Chrome WebHID guide](https://developer.chrome.com/docs/capabilities/hid)
- [Project history and the exact prototype](../docs/build-story.md)
