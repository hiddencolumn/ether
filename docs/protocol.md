# Measurement format

A sweep is 16 passes over 42 center frequencies. For zero-based index `i`, the center in MHz is `2400 + 2 × i`. Each point is sampled once per pass. Its count ranges from 0 to 16. The device reports one completed sweep at a time.

## USB HID

The bench device exposes one top-level application collection, usage page `0xFF45` and usage `0x0001`. One 384-bit input report has no report ID prefix. WebHID reports `reportId = 0` separately. There are no feature reports, output reports or child collections. The browser also checks the vendor and product ID. See the [prototype ID restrictions](../firmware/README.md#porting-checklist).

| Zero-based byte | Measurement | Status |
| --- | --- | --- |
| 0 | `0x45` (E) | `0x45` (E) |
| 1 | `0x54` (T) | `0x53` (S) |
| 2 | Format version `1` | Format version `1` |
| 3 | Sequence 0–255 | Status code 0–4 |
| 4 | `16` passes | Register |
| 5 | `42` bins | Expected value |
| 6 | 2400 MHz hit count | Observed value |
| 7–47 | Remaining 41 counts through 2482 MHz | All zero |

For `ET`, read `report[6 + i]`. For example, 2452 MHz is index 26 at offset 32. A value of 1 is a hit rate of 1/16 or 6.25% at that point for that sweep. The corresponding whole-band denominator is 672. Report sequences roll from 255 to 0. The browser suppresses immediate duplicate sequence numbers and marks discontinuities on a sequence jump, a backwards clock or over 2.5 seconds between readings.

For `ES`, 0 means starting and requires all remaining fields to be zero. Codes 1–4 indicate a timer failure, radio transfer timeout, register mismatch or invalid sensor value respectively. Status frames never add samples. Invalid or unexpected reports pause live monitoring.

## CSV replay

The first row must match one of the following prefixes, followed immediately by 42 comma-separated count fields named `2400_MHz_hits`, `2402_MHz_hits`, …, `2482_MHz_hits` in ascending order. Use plain, unquoted numbers and the literal header. A UTF-8 BOM and CRLF are accepted.

- **Relative time** — `elapsed_ms,sweep,sequence,gap_before,checks_per_frequency,`
- **Live export** — `source,received_utc,sweep,sequence,gap_before,samples_per_point,`

The [real example](../examples/first-session.csv) is a working relative-time template. All fields are required. The file picker accepts up to 1,600,000 bytes and 1 to 4,096 rows plus the header.

| Field | Meaning |
| --- | --- |
| `elapsed_ms` | Nonnegative integer milliseconds. Using zero for the first entry avoids publishing a wall-clock time. |
| `source` | Literal `meter` for the live format. |
| `received_utc` | Host receipt time, e.g. `2026-01-01T00:00:00.000Z`. Milliseconds and Z are required. |
| `sweep` | Positive, strictly increasing host number. A rolling export may start above one. |
| `sequence` | Unsigned byte. The first number may be any value. |
| `gap_before` | `0` or `1`. Explicit gaps and inferred discontinuities both count. |
| `checks_per_frequency` or `samples_per_point` | Exactly `16`. |
| Frequency fields | 42 whole numbers, 0–16 inclusive. Zero counts are valid readings. |

A missing host sweep index also marks a gap on replay. The detector discards partial comparisons across gaps. Arrival time is measured at the PC, so within-sweep timing and the 16 individual binary samples per frequency are unavailable.

## Calculations and models

- **Selected frequency** — sum its counts and divide by `16 × sweeps`.
- **Whole band** — sum all counts and divide by `672 × sweeps`. Multiply either fraction by 100 for a percentage.
- **Room baseline** — 15 groups of 18 sweeps for initial learning. A change needs two consecutive qualifying groups in the same direction at the same frequency or for the band overall. The baseline then adapts over time. A gap interrupts confirmation. Live pattern training temporarily excludes its samples from baseline learning.
- **Pattern training** — three rest and activity pairs of 54 sweeps per phase. Each pair is checked against a template learned from the other two. The resulting score measures resemblance to the training examples. It is neither an identity nor a calibrated likelihood.

To adapt another sensor, start with a CSV export that preserves these semantics. If the hardware reports a different quantity such as dBm, define a separate format or a documented detector conversion. Never silently substitute those values for hit counts.

## Code map

The single HTML script defines `EtherModel`, `PatternModel`, `matches`, `receive`, `decodeRecording` and `jumpTo`. The `meterReports` block manages report inspection and JSON export. `trends` manages browser-local history. [tools/model.mjs](../tools/model.mjs) extracts the pure model and parser from the local dashboard source for the tests and CLI. A CSV file is passed to the parser as data.

[Return to the project](../README.md)
