# Publishing and maintaining ETHER

Use this guide to publish a new GitHub repository. If you only want to try the monitor, go to [Quick start](../README.md#try-it-in-a-minute).

## Repository details

| GitHub field | Suggested value |
| --- | --- |
| Name | `ether` |
| About | A local 2.4 GHz radio activity monitor built from a spare Logitech receiver. Single-file WebHID dashboard, CSV replay and an 8051 C firmware reference. |
| Topics | `webhid`, `radio-frequency`, `embedded-c`, `nrf24lu1p`, `8051`, `sdcc`, `usb-hid`, `data-visualization`, `hardware-hacking` |
| Default branch | `main` |
| Suggested release | `v2.1.0` · ETHER V2 with experimental Windows setup |
| License | MIT, with the notice in [LICENSE](../LICENSE) |

A website is optional. GitHub's file view displays the HTML source. Point first-time users to the downloadable release and the **Open CSV** walkthrough. The original receiver photo is in [the build story](build-story.md).

## 1. Start from one package

Install [Git for Windows](https://git-scm.com/downloads/win) and, for the CLI route, [GitHub CLI](https://cli.github.com/). Open PowerShell in the directory where you downloaded the package. Choose one route.

### Git bundle

The original bundle preserves the initial source-only dashboard release. It predates Windows setup. For the installer, use the current project ZIP or clone the public repository.

```powershell
git clone .\ETHER-v2.bundle ether
Set-Location ether
git remote remove origin
git status
git log --oneline
git tag --list
```

The removed remote pointed at the local bundle. The commands assume a new clone in a fresh directory. Leave remotes in existing projects alone.

### Source ZIP

Extract `ETHER-v2-source.zip`. Enter the folder that directly contains `README.md` and `ETHER-v2.html`. Keep the hidden `.github` directory and dotfiles. For a new repository with your own history, run the following after checking your Git author settings.

```powershell
git init -b main
git add --all
git diff --cached --stat
git diff --cached --check
git commit -m "Release ETHER V2 dashboard and firmware reference"
git tag -a v2.1.0 -m "ETHER V2 with experimental Windows setup"
```

## 2. Review before sharing

- Confirm the license and attribution, including permission for the hardware photo and the example measurements. The license covers the material you have rights to share. Third-party brands, tools and vendor software remain separate.
- Check `git status`, `git ls-files` and `git log --stat`. Review examples, screenshots and commit identities. Never publish personal exports, access tokens, firmware dumps or private installers.
- Follow [the contributor checks](../CONTRIBUTING.md#checks). Keep the distinction between replay, previously working hardware and the reconstructed source visible.
- Make sure you have permission to create a repository under the selected account. Pick an unused name. If the destination exists, review it before pushing. Avoid force pushes.

## 3. Create a private preview

Authenticate with GitHub CLI if needed. Confirm the active account and edit the owner below for a fork. These commands create a **private** repository and upload the local branch and tag. They do not change an existing repository's visibility.

```powershell
gh auth login
gh auth status
gh repo create hiddencolumn/ether --private --source=. --remote=origin --push --description "A local 2.4 GHz radio activity monitor built from a spare Logitech receiver. Single-file WebHID dashboard, CSV replay and an 8051 C firmware reference."
git push origin v2.1.0
gh repo view --web
```

**Using the GitHub website instead?** Create an empty repository at [github.com/new](https://github.com/new). Choose the owner, name and visibility. Leave the README, license and ignore-file options unselected because these files already exist. Use the HTTPS URL shown on the new page, substituting it in the command below. You only need this route if you skipped `gh repo create`.

```powershell
git remote add origin https://github.com/hiddencolumn/ether.git
git push -u origin main
git push origin v2.1.0
```

## 4. Review the rendered repository and release

1. Confirm both screenshots load, the SDCC download opens, the ZIP plays locally and **Actions** shows both checks passing. The workflow uses read-only repository permissions and does not talk to any receiver. The hosted workflow is separate from local verification.
2. Add the topics in **About**. Enable issues and decide whether to enable Discussions for build questions. Enable private vulnerability reporting and secret protection where available. Dependabot is configured for monthly GitHub Actions updates.
3. For a public launch, review collaborators, history and Actions logs. Change visibility in **Settings → General → Danger Zone** only when you intend to share every tracked revision publicly. GitHub settings vary by account and plan.
4. Apply a ruleset on `main` when available. Block force pushes and branch deletion. Require passing **Dashboard and host simulations** and **SDCC link check** after the workflow has run. For a solo project, avoid requiring a second reviewer until one is available. Protect release tags from accidental changes.
5. Draft a release from the reviewed tag. Confirm that its commit contains the Windows setup page before using the text below. Use the [changelog](../CHANGELOG.md) and the text below. GitHub generates a source ZIP. An additional `ETHER-v2.html` asset is convenient for existing meter owners. Include the two example CSVs alongside it. Review the files before publishing. For Windows setup, keep the installer and dashboard together, publish the matching file digests and include the same experimental hardware warning as the [Windows guide](windows.md). Never attach raw firmware dumps, older debugging installers or third-party firmware.

### Suggested release text

> ETHER V2 brings a 2.4 GHz radio activity meter into a single local HTML file. Download the source ZIP, extract it, open ETHER-v2.html and choose Open CSV to replay the included recordings.
>
> The real sample contains 1,534 sweeps from the original receiver. The synthetic sample lets you trigger a known alert. Live mode requires an existing ETHER Meter. The C reference is provided for development and offline verification. For one exact C-U0007 profile the ZIP also includes an experimental, two-stage installer. Both builds worked on one device. The combined wizard has been simulated only. Even the trial can permanently disable a receiver.

## Future versions

Use distinct versions for dashboard releases and firmware revisions. Keep `CHANGELOG.md` current and avoid moving an existing release tag. Separate evidence from hardware, simulation and replay. Document any CSV or USB format changes and retain a known-good capture for regression tests.

[GitHub’s repository guidance](https://docs.github.com/en/repositories/creating-and-managing-repositories/best-practices-for-repositories) · [Import a local project](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github) · [GitHub CLI creation options](https://cli.github.com/manual/gh_repo_create) · [Actions security](https://docs.github.com/en/actions/reference/security/secure-use)
