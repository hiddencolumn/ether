# Maintaining ETHER

[Try the dashboard](../README.md#try-it-in-a-minute) · [Run the checks](../CONTRIBUTING.md#checks) · [Collect an independent build report](replication.md#independent-physical-check)

## Before a release

1. Review the changes and [changelog](../CHANGELOG.md). The package uses semantic versions. The A-series names refer to firmware. Preserve the distinction between archived builds and the reconstructed C reference.
2. Run the [contributor checks](../CONTRIBUTING.md#checks) from a clean checkout. Rebuild the demo before the browser tests. Verify the [HTML fingerprints](windows.md#file-integrity) against the extracted files. Record the results of simulations, compiler checks and physical tests separately.
3. Inspect the changed files, example data and screenshots for private paths, timestamps, secrets and identifying details. Confirm the [license](../LICENSE) and attribution. Keep personal exports, vendor firmware, local build outputs and temporary tools out of the package.
4. Open the README as a visitor. Check the receiver links and warning, the [Windows instructions](windows.md), the [compiler download](../firmware/README.md#what-to-install-on-windows) and both examples. The online replay serves only the generated `dist/index.html`. Keep the installer and personal recordings off the demo site.

## Versioned downloads

Use a fresh tag such as `v2.1.1` at the reviewed commit. Keep published tags fixed. Include the version, changes, hardware requirements and known limitations in [the GitHub release](https://github.com/jimiplouffe/ether/releases). Keep both HTML files together in the source ZIP.

The [checks workflow](../.github/workflows/checks.yml) runs read-only tests. The one-time job that published v2.1.1 has been retired. Publish future releases from the reviewed commit in [jimiplouffe/ether](https://github.com/jimiplouffe/ether).

After publishing, download the ZIP without signing in. Follow the [replication checklist](replication.md) from the extracted directory. Verify the real recording and the synthetic alert. A successful replay cannot establish receiver compatibility. Use [build reports](replication.md#share-the-result) to document any independent physical results.
