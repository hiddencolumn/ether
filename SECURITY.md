# Security and privacy

The maintained software includes the V2 dashboard, its offline tools, the reference firmware and the [experimental Windows installer](docs/windows.md). The installer is the only page that can replace a device application. Third-party firmware and historical troubleshooting utilities are excluded.

## Reporting a problem

Use **Security → Report a vulnerability** on the project's GitHub page when available. See [GitHub’s private reporting guide](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability). If the button is unavailable, open a public issue asking for a private reporting channel. Omit sensitive details until the channel is established.

Include the affected revision, OS, browser or compiler, expected behavior and a minimal reproduction using synthetic input. Remove personal recordings, account details, USB serials, room names and local paths. Please allow time to investigate before public disclosure.

## Handling devices and data

- Open HTML and run developer scripts only from a source you trust. Review any dashboard that requests USB access. Disconnect unrelated test devices.
- The dashboard expects one input-only collection. The test USB ID is shared and is insufficient to identify a device. Only grant access to the prototype you intend to use.
- CSV and JSON exports can reveal activity and dates. Browser-local storage is accessible to others using the same browser profile. Backups need the same care as the underlying data.
- Use equipment you own or have permission to test. Avoid drawing conclusions about people or device identities from radio activity.
- The installer is limited to the documented stock and updater identities, with two fixed ETHER images. It accepts no user-selected firmware. Distinct devices may have identical identifiers. Only connect the intended spare, even if other devices are absent from the browser picker.
- Check the [file fingerprints](docs/windows.md#file-integrity) against a trusted copy. A checksum inside a modified file cannot establish its origin. The USB transfer has no independent flash readback.
- There is no automatic recovery, factory image or verified Windows rollback. A failed change can permanently disable the receiver. Never sell or distribute hardware using the shared private test ID.
