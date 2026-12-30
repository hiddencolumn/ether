# How an old mouse receiver became ETHER

I was cleaning up my office when I found a handful of USB receivers. I wanted to see how much I could do with one of them, a Windows PC and some help from AI. By the end of the day I had a live view of radio activity on my desk. The office took a little longer.

<img src="images/receivers.png" alt="The original group of seven spare receivers. One Logitech C-U0007 was selected for the project." width="540">

The group photo shows the candidates. The case alone cannot tell you which chip or firmware is inside.

## Identifying the spare

I used PowerShell to compare Windows USB and HID entries, checked the stock firmware fields, then watched Windows recognize the update interface and return to normal. That last round trip was useful evidence before committing the spare. It only tested the original application.

| What I checked | What this one receiver reported |
| --- | --- |
| Model | Logitech Unifying Receiver C-U0007 |
| Factory USB identity | `046D:C52B`, revision `1203` |
| Factory application | `12.03 B0025` |
| Update interface | `046D:AAAA` |
| Loader string | `BOT01.02_B0015` |
| Radio and processor | Nordic nRF24LU1+ revision A, an 8051-compatible MCU with USB and a 2.4 GHz transceiver |
| Prototype meter | `1209:0001`, HID usage page `FF45`, usage `0001` |

The short bootloader field from the original status report and the loader string came from different interfaces. Treat the values as observations from this receiver. A matching model number, USB ID or plastic shell does not establish compatibility.

## Getting to the first measurement

I used AI to help write the C and JavaScript, interpret Windows logs and narrow down failures. Real USB observations kept the project moving when a build passed but the hardware did something unexpected.

1. **Build first.** I installed the [Small Device C Compiler for Windows](https://sourceforge.net/projects/sdcc/files/sdcc-win64/4.6.0/sdcc-4.6.0-x64-setup.exe/download). The first checks compiled the modules separately. The next linked them and checked the memory layout. Neither operation touched the receiver.
2. **Follow the USB identities.** The A1.1 transfer was acknowledged. Windows briefly saw the meter and recorded a startup failure, then showed the updater again. That explained the empty browser picker. An acknowledged transfer alone tells you very little about startup.
3. **Make failures visible.** A2 brought up USB before it tried to sample the radio. The meter connected and reported a configuration error. It expected `0x71` and read `0x38`. Those values differ by a one-bit right shift, which gave me a timing hypothesis to test.
4. **Check the radio path.** A2.1 changed the internal transfer clock, the order of reading and clearing the ready flag, and the read filler byte. It checked several known channel values before sampling. The first valid sweep recorded 2 hits in 672 checks. Ten sweeps recorded 7 in 6,720.
5. **Run continuously.** The early trial had a 90-second timeout. A later dedicated application removed the normal measurement deadline. That application was 3,630 bytes before padding. The PC handled plotting, history, model updates and sound.
6. **Keep the working meter.** Later attempts to return the dedicated unit to update mode from Windows did not yield a stable updater. I kept the existing firmware and improved the dashboard. V2 here refers to that dashboard. This repository does not claim an A3 installation.

No soldering or extra radio board was needed for that particular spare. Dedicating the unit meant giving up its original receiver function. Firmware changes can leave a device unusable.

## The result you can check

Open [the real recording](../examples/first-session.csv) using the [dashboard](../ETHER-v2.html). In 342.834 seconds it recorded 593 threshold hits in 1,030,848 checks. The three most active centers were 2402, 2426 and 2480 MHz. The data does not say who sent those signals.

The most useful lesson came from a later session. I walked into the office with my phone and moved the mouse. Several previously quiet frequencies became active for about 18 seconds. That gave me a hypothesis for another experiment. I had changed several variables at once, so assigning the burst to my mouse would have been premature.

## What someone else can reproduce

You can reproduce the dashboard, replay both examples and test the C meter using a simulated radio and USB controller. The [reference source](../firmware/README.md) explains the changes made when turning the bench work into readable C. The [Windows installer](windows.md) combines the original stock check with the two working ETHER images. It skips A1.1 and A2, which were debugging steps. I tested the individual stages on one spare. The new combined path from stock directly to A2.1 has only been simulated. The [installer notes](windows.md#what-the-installer-contains) identify exactly which applications it carries. Logitech firmware is excluded.

[Run your own comparison](using-ether.md#try-a-controlled-comparison) · [Return to the project](../README.md)
