# Using ETHER

## Replay first

Extract the ZIP and open `ETHER-v2.html` locally. If your browser displays source text, use **Open with** and choose a desktop browser. Click **Open CSV**, choose `examples/first-session.csv` and press **Play**. At the end, Play restarts the recording. **End replay** restores the previous live view.

The replay starts at the final sweep. Drag the playback slider to move through time. Choose **1×**, **4×** or **16×**. Long gaps play back in a shortened interval. Timestamps in the recording stay unchanged. A new replay starts a fresh baseline at the selected sensitivity. Live training and desktop notifications are disabled during replay.

| View | How to read it |
| --- | --- |
| **Monitor** | Compare the last 5, 15 or 60 seconds. The outlined column marks the selection. Its height does not represent signal power. The history strip places the newest data at the top. |
| **Sweeps** | Select **All saved** to count the entire loaded recording. Use **Peak sweep** to inspect the busiest sweep, then step through nearby readings. |
| **Patterns** | Train on repeated periods of rest and activity with a live meter. A match is a similarity score. Several devices can produce similar scores. |
| **History** | Review minute and hour summaries. Relative-time example files lack wall-clock dates, so this view is hidden for those files. |

The graph’s selected time window, the baseline’s recent comparison and the complete recording cover different periods. Expect different percentages.

## Connect a working meter

If the spare still runs Logitech firmware, check the [experimental Windows setup](windows.md) first. Skip that step on an existing meter.

1. Use desktop Chrome or Edge on Windows with the PC awake. Plug in a receiver that **already runs ETHER**. Keep other ETHER tabs closed.
2. Open `ETHER-v2.html`. If it does not reconnect, select **Connect meter**, choose **ETHER Meter** and confirm. Grant access only to the intended prototype.
3. Watch for **Live** and an increasing sweep count. Allow roughly a minute of normal activity for a new baseline. Keep the receiver in one position.
4. Choose a time window and a frequency, or use **Track peak**. Adjust sensitivity in **Settings**. Enable sound or desktop notifications only if useful.
5. Use **Export CSV** while the session is available. The dashboard keeps the most recent 4,096 readings. At the observed rate, that is about 15 minutes. Save before closing the tab.

A sleep or disconnect interrupts sampling. Alert timings depend on the arrival of valid sweeps. A background tab is not a guaranteed continuous monitoring service.

## If the picker is empty

First verify that the real example replays. Check the browser, close other meter tabs, and confirm the meter is connected. To inspect matching devices, this optional PowerShell command on Windows only reads the current Plug and Play list. It omits instance paths.

```powershell
Get-PnpDevice -PresentOnly |
  Where-Object { $_.InstanceId -match '^(USB|HID)\\VID_(1209&PID_0001|046D&PID_(AAAA|C52B))' } |
  ForEach-Object { '{0} {1}' -f (($_.InstanceId -split '\\')[1]), $_.Status }
```

| Windows result | Meaning |
| --- | --- |
| `046D:C52B` | Stock receiver identity. Check [Windows compatibility](windows.md#check-the-receiver) for a spare. The dashboard cannot read it yet. |
| `046D:AAAA` | Update interface observed in the original project. It cannot provide measurements. Leave any active update undisturbed. |
| `1209:0001` | Shared private test ID. Check for the intended HID collection and valid measurements. A match alone cannot identify the device. |
| No match | Check the cable or port and Device Manager. A USB error or missing interface needs separate diagnosis. |

The browser needs [WebHID](https://developer.chrome.com/docs/capabilities/hid) in a secure context. If local files are restricted, run `python -m http.server 8000 --bind 127.0.0.1` **from the extracted project folder only**, then open `http://127.0.0.1:8000/ETHER-v2.html`. Stop the local server with Ctrl+C. Browser permissions and storage may differ by origin.

A **Sensor fault** is a diagnostic. Record the displayed message. Zero hits in a valid sweep simply means no check crossed the threshold. Never use a firmware write as a connectivity test.

## Try a controlled comparison

Keep the receiver, router and computer in the same place. Leave your phone stationary outside the room. Record 30 seconds with the mouse still, 30 seconds moving it, then 30 seconds still again. Repeat three times. Write down the transition times and compare equal windows.

For a guided version, select **Patterns → + Train**. Give the activity a neutral name such as “mouse movement at desk.” Follow all three rest and use rounds with the tab visible. Check the saved pattern against a separate session. Try a different action as a negative control. If both actions match, the pattern is ambiguous.

## What stays on the computer

- Browser storage can contain the room name, preferences, learned baseline, recent alerts, trained examples, match history and summaries. Live summaries cover up to 60 recent minutes and up to 30 days of hourly bins, subject to browser storage limits.
- CSV readings and USB report exports can reveal times of activity. Pattern backups may contain your labels. Use the supplied relative-time example to report issues whenever possible.
- **Export CSV** creates input for replay. Hourly summaries, USB reports and pattern backups use different formats. Their filenames or extensions alone do not make them replayable.
- Use the relevant clear or reset controls for each data type. To remove everything, clear the relevant browser storage and separately delete any downloaded files. Review browser USB permissions if you retire the meter.

[Dashboard](../ETHER-v2.html) · [Report format](protocol.md) · [Privacy and reporting](../SECURITY.md)
