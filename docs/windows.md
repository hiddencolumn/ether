# Turn a spare C-U0007 into an ETHER meter

[Download the project ZIP](https://github.com/hiddencolumn/ether/archive/refs/heads/main.zip) · [Use an existing meter](using-ether.md#connect-a-working-meter) · [See the original build](build-story.md)

You need one matching spare, a Windows PC and desktop Chrome or Edge with WebHID enabled. The ZIP includes both meter applications. You can do this offline after downloading it. There is no compiler, driver installer, administrator prompt, PowerShell script or soldering step.

> [!WARNING]
> **Only use a spare you can afford to lose.** Installing the trial erases the Logitech application. Devices paired to it will stop working. Pairings may be lost. A write failure can permanently disable the receiver. The timer does **not** restore Logitech. There is no backup or verified Windows rollback. The continuous build may require external equipment to replace.

The separate steps worked on **one** physical receiver. This combined installer has only been tested with simulated USB devices. Its direct transition from stock firmware to A2.1 skips the two unsuccessful development builds. That shortcut still needs a physical test.

[Find a spare](#finding-a-receiver) · [Read the stock version](#check-the-receiver) · [Trial](#install-and-observe-the-trial) · [Continuous mode](#make-it-continuous) · [Troubleshooting](#if-something-stops)

## Finding a receiver

Look through spare mouse and keyboard receivers first. With the spare unplugged, check both sides of the metal USB plug and the housing. Use a phone camera to magnify the tiny model marking. Look for **C-U0007**. [Logitech’s identification guide](https://support.logi.com/hc/en-001/articles/7565042135959-USB-Wireless-Receiver-Pairing-and-Troubleshooting) shows that the **C-U0008** also carries the orange Unifying logo. C-U0008, Bolt and generic 2.4 GHz receivers are outside this project’s tested profile.

- **Shopping in the US?** [Search eBay for the C-U0007](https://www.ebay.com/sch/i.html?_nkw=Logitech+%22C-U0007%22+Unifying+receiver) or [see an example listing](https://www.ebay.com/itm/362954955524). Listings can change. The example names the model but gives no firmware guarantee.
- **Before ordering**, ask for a photo of the actual unit’s model marking. If the seller knows the firmware, look for **12.03 B0025** and bootloader field **02.15**. A Windows hardware ID ending in `REV_1203` is only a clue. It cannot confirm the build, bootloader or chip.
- **Once you have it**, the first three steps below let you check the stock version without writing or entering update mode. Stop there if you only want to check compatibility. A passing stock check still leaves separate updater checks before any erase.

<details>
<summary>Optional Windows check before using the installer</summary>

Open Device Manager and look for the spare under **Universal Serial Bus controllers**. Right-click its entry and select **Properties → Details → Hardware Ids**. The original spare showed `USB\VID_046D&PID_C52B&REV_1203`. This is only a preliminary check. If you cannot tell which entry belongs to the spare, skip this step. [Microsoft’s hardware ID guide](https://learn.microsoft.com/en-us/windows-hardware/drivers/install/hardware-ids) explains where to find the field.

</details>

Already have a working ETHER meter? [Open the dashboard directly](using-ether.md#connect-a-working-meter).

## Check the receiver

1. Read the model printed on the receiver. Use a **Logitech Unifying C-U0007** you own. Set up a separate keyboard and pointer first. Unplug all other receivers and test devices. Keep your PC plugged into power and awake. Close other receiver software, updaters and ETHER tabs after any ongoing operations finish.
2. Right-click the ZIP and choose **Extract All**. Keep both HTML files in the same folder. Open **Install-ETHER.html** from that folder in desktop Chrome or Edge. The GitHub preview cannot run it. Only use an unmodified copy from a trusted source.
3. Plug the spare directly into the PC. Choose **Check receiver** and select the spare. This step reads the stock version. You can stop here without changing anything.
4. **Only if you intend to continue** and the version matches, confirm the setup and choose **Enter update mode**. Anything paired to this receiver will stop responding. Keep it in the same port. Choose **Check updater** and select the Logitech updater. The name changes because Windows sees a different USB interface. No firmware has been erased yet.

| What to check | Original spare | How it is checked |
| --- | --- | --- |
| Printed model | C-U0007 | You check the case |
| Stock USB | `046D:C52B` | USB picker and HID reports |
| Stock application | `12.03 B0025` | Read twice before switching |
| Short bootloader field | `02.15` | Read from the stock receiver |
| Update interface | `046D:AAAA` | Separate USB picker |
| Updater version | `BOT01.02_B0015` | Read from the updater |
| Controller | Nordic `nRF24LU1+ rev. A` | Read from the updater |
| Application area | `0000–67FF`, 512-byte blocks | Read from the updater |

WebHID checks the actual firmware fields. The two bootloader strings come from different interfaces. If the profile differs, **stop**. Do not downgrade a receiver, change a driver or override a check. The installer cannot distinguish physically identical units. It only knows about devices the browser is allowed to see.

## Install and observe the trial

1. At **Replace Logitech with the trial?** you can still cancel and request a stock restart. To commit the spare, read the warning, check the box, type `INSTALL TRIAL` and click **Erase Logitech & install trial**. This is the first destructive step.
2. Keep the same tab visible and the receiver connected. Do not refresh, switch tabs or let Windows sleep. Wait for all 188 operations. Acknowledgements indicate that the updater responded. They cannot confirm flash contents or startup.
3. Choose **Connect ETHER Meter** promptly. Select **ETHER Meter** in the picker. The 90 seconds run from device startup. The page looks for three consecutive measurement reports. Zero hits in a valid sweep are fine. A sensor error or malformed report stops the process.
4. Watch the sweep count and leave the receiver plugged in. It should disconnect on its own at about 90 seconds. Wait for **Check the returning updater**. If it never returns, stop and save the log.

**Keep this tab open through both stages.** Setup keeps the evidence of the stock checks and the completed trial in memory. A new session cannot continue from an updater alone. Choosing to stop after the trial leaves the trial installed and may leave the receiver in update mode.

## Make it continuous

1. Choose **Check returning updater**. Select the same spare. The installer checks the updater version, controller and application range again. If they all match and the trial delivered measurements, you can choose continuous mode.
2. Read the warning. **Treat this as permanent.** The original dedicated receiver could not reliably re-enter update mode from Windows. If you accept that, check the box, type `DEDICATE METER` and click **Erase trial & install continuous mode**. Wait for all 189 operations.
3. Choose **Verify ETHER Meter** and select the meter. After three consecutive reports, setup releases the device. Click **Open ETHER V2**. Choose **Connect meter** if needed.
4. Check that **Live** appears and that the sweep counter continues rising for at least two minutes. That takes you past the trial deadline. Allow about a minute of normal activity for the dashboard to learn a baseline. [Try a controlled comparison](using-ether.md#try-a-controlled-comparison).

On future runs, open **ETHER-v2.html** directly. The dashboard has no firmware-writing code.

## If something stops

| What you see | What to do |
| --- | --- |
| No compatible devices | Cancel the picker. Wait ten seconds and retry only the expected connection. The stock receiver, updater and meter appear in different pickers. [Check the current Windows identity](using-ether.md#if-the-picker-is-empty) if needed. |
| The first check shows a different version | Stop. The project has no tested conversion path for another profile. You can still use CSV replay. |
| You missed the trial connection | Only after a fully acknowledged trial, use **Missed the trial?** in that same tab. Wait for the updater and choose **Restart completed trial** once. This requests a restart without writing. |
| Transfer interrupted or incomplete | Keep the receiver connected and the PC awake. Do **not** restart, reflash, unplug or run another updater. Use **Session log → Save log** and stop. Recovery is unverified. |
| Sensor fault, early disconnect or no returning updater | Save the log. A matching USB name alone cannot prove that measurements worked. Do not repeat a completed write. |
| Setup tab closed after flashing | If an ETHER meter appears, try the read-only dashboard. An updater alone cannot prove the prior transfer succeeded. Do not restart a partial application. |

For an [independent build report](replication.md#independent-physical-check), include the failed step, browser version, Windows version and the last few status lines. Remove timestamps, serial numbers, USB instance paths, personal names and unrelated device information before sharing. See [security reporting](../SECURITY.md).

## What the installer contains

[Install-ETHER.html](../Install-ETHER.html) contains two fixed, receive-only ETHER applications from the original experiment. It accepts no external firmware and contains no Logitech firmware. It uses the existing updater on this specific profile. It leaves the bootloader and data outside the application range alone. A separate typed confirmation is required before each erase.

| Build | Application bytes before padding | SHA-256 of the complete application area including checksum |
| --- | ---: | --- |
| A2.1 trial | 3,602 | `8365c9c776509506096de392019c8e81759a7183ddc2d14a9144dad77e3b6f90` |
| Continuous | 3,630 | `887fd3eaa5c331f24fc3f4021b46ea97ab69ab253e6a49a046dffd149d0873b9` |

These are the archived bench builds. The [readable C reference](../firmware/README.md) was reconstructed later and produces a different binary. SDCC is only needed to work on that reference. The [simulated USB tests](../tests/installer.test.mjs) independently check both payloads, transfer order, memory boundaries, target checks and failure handling. They do not establish physical compatibility, flash readback, recovery or RF accuracy.

The meter exposes one input-only 48-byte HID report. It uses **1209:0001**, a [shared test ID](https://pid.codes/1209/0001/) for private evaluation. Never distribute, sell or manufacture devices using this identity. The installer is an independent experiment. The project is independent of Logitech and Nordic.

## File integrity

These fingerprints apply to the extracted, unmodified HTML files in this revision. Compare them with a trusted copy of the repository. If you want to verify them in PowerShell, open the extracted folder in Terminal and run the following optional command.

```powershell
Get-FileHash -Algorithm SHA256 -Path .\Install-ETHER.html, .\ETHER-v2.html | Format-List Path,Hash
```

| File | SHA-256 |
| --- | --- |
| `Install-ETHER.html` | `5fb31c6cd12b6064a21813f4f2d7e0e1dd838fdd5c974bc1ec4370b48874b924` |
| `ETHER-v2.html` | `3431ca5881cd276a1729b6dbce8b8aa33f46935096c38c7ace6949c06cd6330a` |

[Project home](../README.md) · [Measurement format](protocol.md) · [WebHID overview](https://developer.chrome.com/docs/capabilities/hid)
