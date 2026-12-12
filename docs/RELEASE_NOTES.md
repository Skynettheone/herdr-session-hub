# Herdr Session Hub 0.2.1

A stable update to 0.2.0 for **Windows 11 x64** with **Herdr 0.1.21**, **Python 3.14 x64** and **PowerShell 7**. For Herdr 0.1.15, stay on 0.1.0.

## What's new

- **Pi 1.10.0.** Hub now continues Pi conversations with Pi 1.10.0, alongside 1.1.0. Pi's `--session` option, its environment variables and its session format are unchanged, and Pi 1.10.0 passed native continuation acceptance on Herdr 0.1.21.

Nothing else changed: the panel, your settings and your Hub metadata carry over from 0.2.0.

## Continuation on Herdr 0.1.21

| Provider | Status |
|---|---|
| Claude Code 2.1.346 (and 2.1.322) | Accepted |
| Codex 0.164.0 | Accepted |
| OpenCode 1.3.17 | Accepted |
| Pi 1.10.0 (and 1.1.0) | Accepted |
| Gemini | Unverified on Windows |

Other CLI versions keep browsing with continuation disabled until they are checked.

## Install or upgrade on Windows

1. Download the **Windows ZIP** and **SHA256SUMS.txt** from this release's Assets.
2. Check the ZIP's SHA-256, extract it and open PowerShell 7 in the extracted bundle folder.
3. Close Herdr and run:

```powershell
pwsh -NoProfile -File scripts/install.ps1 -AppHome "$HOME/.config/herdr-app" -InstallProduction
```

4. Reopen Herdr and open Session Hub from the command palette (**Session Hub: Search history**), or run `herdr-app do mod.open --name session-hub`.

[Full setup, upgrade and uninstall guide](https://github.com/Skynettheone/herdr-session-hub/blob/main/docs/USER_GUIDE.md)

## Known limits

The known limits of 0.2.0 still apply; see its notes below.

---

# Herdr Session Hub 0.2.0

The stable release for **Windows 11 x64** with **Herdr 0.1.21**, **Python 3.14 x64** and **PowerShell 7**. For Herdr 0.1.15, stay on 0.1.0.

## What's new

- **Herdr 0.1.21 layout.** Dock works with the new layout Herdr introduced in 0.1.19. History joins Files and Changes as a bare panel, in a new personal copy of the layout that keeps Herdr's header, Settings › Look options and window controls.
- **Live.** A conversation running in a Herdr pane shows Live, and **Go to agent** takes you to it instead of offering Continue.
- **Recently closed.** Agents that exit stay on a shelf for a day. One click filters to that project and opens its newest conversation.
- **Command palette.** Session Hub: Search history, Open newest conversation, Usage dashboard.
- **Activity rhythm.** A daily calendar in Usage, with your busiest day, active days and current streak.
- **A calmer panel.** The History / Usage switch is the header. Search and View options share one line, providers fit on one line, and active filters stay visible as chips.

## Continuation on Herdr 0.1.21

| Provider | Status |
|---|---|
| Claude Code 2.1.346 (and 2.1.322) | Accepted |
| Codex 0.164.0 | Accepted |
| OpenCode 1.3.17 | Accepted |
| Pi 1.1.0 | Accepted |
| Gemini | Unverified on Windows |

Other CLI versions keep browsing with continuation disabled until they are checked.

Browsing, search, previews and Usage work for every supported provider. Other Herdr versions keep browsing with continuation disabled.

## Install on Windows

1. Download the **Windows ZIP** and **SHA256SUMS.txt** from this release's Assets.
2. Check the ZIP's SHA-256, extract it and open PowerShell 7 in the extracted bundle folder.
3. Close Herdr and run:

```powershell
pwsh -NoProfile -File scripts/install.ps1 -AppHome "$HOME/.config/herdr-app" -InstallProduction
```

4. Reopen Herdr and open Session Hub from the command palette (**Session Hub: Search history**), or run `herdr-app do mod.open --name session-hub`.

Upgrading from 0.1.0: if you docked History, switch back to the **Herdr** layout and click **Dock** again for the new look. Your old personal layout copy is left untouched.

[Full setup, upgrade and uninstall guide](https://github.com/Skynettheone/herdr-session-hub/blob/main/docs/USER_GUIDE.md)

## Known limits

- macOS and Linux remain experimental; no macOS/Linux ZIP is included.
- Hub will not resume a conversation while it might already be open. It refuses Claude while any Claude Code CLI from the same install is running, and Pi while a Node process it cannot rule out is running. Close those first.
- Live is a heuristic (provider, exact folder, newest conversation). The helper's active-process check is what refuses a second continuation.
- The Recently closed shelf is stored in Herdr's `shared.json` as provider, folder and time. Use **Clear recently closed** to empty it.
- Usage shows recorded local activity and known API-equivalent costs, not bills or live quotas.

---

# Herdr Session Hub 0.1.0

The first stable release for **Windows 11 x64**. Requires **Herdr 0.1.15**, **Python 3.14 x64** and **PowerShell 7**.

## What's included

- A collapsible **History / Usage** panel beside **Files** and **Changes**, using Herdr's icons and theme colors.
- Local history discovery, search and previews for Claude Code, Codex, Pi, OpenCode and Gemini.
- Native continuation with the selected profile and original project folder.
- Token and cache charts, recorded cost estimates, date filters and model/project breakdowns.
- Reversible names, archive and removal stored in Hub metadata. Original histories stay untouched.

## Install on Windows

1. Download the **Windows ZIP** and **SHA256SUMS.txt** from this release's Assets.
2. Check the ZIP's SHA-256, extract it and open PowerShell 7 in the extracted bundle folder.
3. When you are ready to install, close Herdr and run:

```powershell
pwsh -NoProfile -File scripts/install.ps1 -AppHome "$HOME/.config/herdr-app" -InstallProduction
```

4. Reopen Herdr, then open the panel:

```powershell
herdr-app do mod.open --name session-hub
```

Click **Dock** to add History beside Files and Changes in a new personal layout copy. In **Settings > Profiles**, add the history folders you want to browse, then **Refresh**. Switch between **History** and **Usage** in the same panel. Conversation indexing starts Off.

[Full setup, upgrade and uninstall guide](https://github.com/Skynettheone/herdr-session-hub/blob/main/docs/USER_GUIDE.md)

## Support and known limits

- Stable support covers Windows x64 and the [verified provider versions](https://github.com/Skynettheone/herdr-session-hub#compatibility). Unknown versions, active sessions and ambiguous histories cannot continue.
- macOS and Linux remain **experimental**, with native continuation disabled. No macOS/Linux ZIP is included in this release.
- Usage shows recorded local activity and known API-equivalent costs. It does not provide subscription bills or live account quotas; missing data and unknown prices stay visible.
- Duplicate Gemini snapshots cannot continue. Copilot history is experimental, and its continuation and persisted Usage are unavailable.
- Remote sync, native transcript restore, original-history deletion and network/WSL history roots are unavailable. Distinct company-account isolation remains unverified.

[Compatibility and privacy](https://github.com/Skynettheone/herdr-session-hub#compatibility) | [Tests and security review](https://github.com/Skynettheone/herdr-session-hub/blob/main/docs/RELEASE_REPORT.md)

## Verified download

Windows ZIP SHA-256:

```text
bb9bd3e13794165d1fb6d29540f782ff20f00bbe6c8ecf7a2a27f8083c9f2309
```

The ZIP is unchanged from the verified release build. Attached checksum files and downloadable notes preserve the original publication snapshot; this page contains the current wording and installation guidance.
