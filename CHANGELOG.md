# Changelog

## 0.2.1 - 2026-12-12

- Accept Pi 1.10.0 for continuation, alongside 1.1.0: `--session`, its
  environment variables and session format 3 are unchanged. Pi 1.10.0 passed
  native continuation acceptance on Herdr 0.1.21.

## 0.2.0 - 2026-12-12

- Stable release of 0.2.0-rc.1 for Windows 11 x64 and Herdr 0.1.21.
- Accept Claude Code 2.1.346 for continuation, alongside 2.1.322: `--resume`,
  `CLAUDE_CONFIG_DIR` and the transcript format are unchanged.
- Claude Code 2.1.346 and Pi 1.1.0 passed native continuation acceptance on
  Herdr 0.1.21, joining Codex and OpenCode. Gemini remains unverified on Windows.

## 0.2.0-rc.1 - 2026-12-12 (candidate)

- Target Herdr 0.1.21. Continuation is gated to `herdr-app 0.1.21`; other versions
  keep browsing with continuation disabled. Native continuation acceptance on
  0.1.21 is required before 0.2.0 is marked stable.
- Rebase the owned header adapter on Herdr 0.1.21's `sheet-tabs` (Apache-2.0).
  Dock now recognizes the 0.1.19 layout, keeps its sheet header, hidden-tab
  counts, Settings › Look options and window controls, and adds one History
  button beside Files and Changes. 0.1.0's Dock failed on this layout.
- History docks as a **bare** panel, like Files and Changes: no own border or
  corners, a 32pt header, the layout's sheet showing through. The panel title is
  now Session Hub, and the conversation count sits on the History view.
- **Live**: conversations running in a Herdr pane (matched by provider, exact
  project folder and newest conversation) show Live and offer Go to agent
  (`agent.focus`) instead of Continue. The match is a heuristic: the helper's
  active-process check remains what refuses a duplicate continuation. Older
  conversations in a busy folder get a softer warning.
- **Recently closed**: agents that exit are kept for a day (up to eight, one per
  provider and folder) in Herdr's shared value `session-hub.agents`: provider,
  folder and time only, never during `herdr-app check` or while a machine is
  loading. Every Hub copy diffs against the shared live snapshot, so a copy that
  was hidden cannot replay cleared closures. Clicking one filters to that exact
  project (new helper `project` filter and `newestInProject` flag), scans first if
  the index predates the close, and opens the most recent conversation regardless
  of sort order.
- **Command palette**: Search history (dialog), Open newest conversation and
  Usage dashboard (full-width bare tabs via `tab.new`).
- Pre-0.1.19 personal layouts docked by 0.1.0 keep a chrome header row.
- Panel refresh: the History / Usage switch is the header's title; search and View
  options share a line; providers fit one line (named when selected, by mark
  otherwise); profile, archived and sort live in View options with clearable chips
  for active filters; 58px rows with a `working` rail for live conversations;
  sentence-case Usage labels with Activity rhythm right after the totals.
- Native acceptance on Herdr 0.1.21: Codex 0.164.0 and OpenCode 1.3.17 continuity
  passed; Live, Recently closed and Dock observed with a real agent and click.
  Claude 2.1.346 (not researched) and Pi (conservative Node check) were refused.
- **Activity rhythm**: a Monday-first calendar of daily tokens or known cost,
  in theme accent quartiles, with busiest day, active days and current streak.
  Each cell is labelled with its date and amount. Hourly ranges skip it.

## 0.1.0 - 2026-11-12

- Publish the first stable release for Windows 11 x64, Herdr 0.1.15 and the five
  exact provider versions in the compatibility matrix. Runtime compatibility,
  active-session and source-read-only safeguards remain unchanged.
- Separate platform release metadata: Linux x64/macOS arm64 are
  0.1.0-experimental.1, releaseReady=false, with continuation disabled.
- Reject experimental-to-stable promotion or enabled POSIX continuation in the
  package verifier, even with a regenerated manifest. Record Windows-only scope
  in source metadata and keep offline, allowlisted target bundles.
- Complete stable release notes, install/upgrade/rollback documentation and
  release receipts. The verified Windows ZIP and checksum/notes assets are
  published under v0.1.0; no production configuration was installed or modified.

## 0.1.0-rc.1 - 2026-11-12 (unpublished)

- Refresh the README with official artwork, genuine History/Usage captures,
  compatibility badges, install snippets and a gallery-style agent prompt.
- Expand the recipe and agent guide with actual helper/runtime installation,
  access disclosures, layout preservation, name conflicts and capability guards.
- Make install bundles lean and platform-specific through one shared allowlist;
  keep tests, audit history, build tools and archived starter prompts in source.

## Earlier development work

- Add experimental Linux x64 and Apple Silicon macOS ports: native Keychain /
  Secret Service encryption, private state, portable locks, cooperative read-only
  SQLite snapshots, names-only ownership and offline transactional installers.
- Add hash-locked platform bundles and one essential test job per target, with
  real native key-store checks. POSIX continuation remains disabled until actual
  Herdr GUI/provider acceptance; production readiness remains gated on that evidence.

- Verify complete bounded package manifests before installation and check fresh
  archive extraction during builds; reject linked/private/unlisted payloads.
- Keep separate runtimes for upgrades, serialize installers, restore the prior
  mod on ordinary swap failure and retain interrupted-install recovery receipts.
- Reconcile stale security/release notes with completed native acceptance and
  document remaining external evidence and guarded capability limits.

- Add switchable native History/Usage views with themed graphs, profile/provider
  and UTC period filters, token/cache totals, model/day/project breakdowns,
  per-session averages, explicit local model rates and timestamped recorded limits.
- Add bounded encrypted numeric accounting, provider-specific token normalization,
  billing deduplication, separate local-store/project identities and visible
  incomplete coverage. Preserve Gemini billing across journal rewinds and qualify
  Pi/OpenCode model prices by upstream backend. No credential or network access.

- Simplify profile editing with dedicated guided/multiline JSON views, persistent
  Save/Cancel controls, required-field guidance, draft cancellation and fixed IDs.
- Focus native input frames and search padding explicitly; add original-name reset.
- Replace completed batch progress with a clear refresh/index completion message.
- Remove repeated provider/profile labels while retaining meaningful account
  labels and disambiguating multiple targets. Simplify conversation tabs.

- Added a native GPUI history panel with explicit profiles, filters, project
  grouping, search, previews, archive, aliases and reversible Hub removal.
- Added independent read-only Claude, Codex (including bounded zstd), Pi and
  quiescent OpenCode SQLite adapters, plus incremental/cancellable refresh.
- Added opt-in local FTS5, DPAPI state, atomic backups/recovery, version guards
  and argument-vector native resume requests with unverified outcomes.
- Added encrypted offline metadata bundles, dry-run import, preserved conflicts
  and explicit local annotation linking.
- Added Windows synthetic regression tests, native GUI smoke evidence,
  offline installation, uninstall and development packaging with checksums.
- Kept original deletion, native migration and remote sync unavailable.
- Production release remains blocked on cloud-account isolation, exhaustive
  native controls, broader active-ownership coverage and independent review.

### Quality and catalog follow-up

- Added Copilot root-event history and bounded Gemini JSON/JSONL replay, with
  rewind/patch/removal handling and explicit unsupported states.
- Added the live Herdr agent catalog, official sheep artwork with retained
  license, and native provider icons/chips respecting full-color/tint rules.
- Fixed profile-specific FTS privacy, terms across chunks, dropped/stale search
  results (including startup/refresh), focus shortcuts, atomic recovery and
  keep-local import choices.
- Fixed native conversation height/typography and gated Continue prerequisites.
- Added pinned correctness lint and reduced CI to relevant Windows checks and
  one main-branch CodeQL job, with stale-run cancellation.

### Native acceptance and sidebar

- Added explicit native sidebar docking through a personal layout copy.
- Verified actual Herdr 0.1.14→0.1.15 update, rollback and re-update in an
  isolated installation, preserving mod/config/layout/encrypted-state hashes.
- Verified four primary CLIs restore context through the actual Hub button
  using disposable native sessions and a loopback model fixture.
- Fixed Codex Herdr launch with `--no-daemon`, native exec-root discovery,
  injected context filtering and the cooperative per-thread writer-lock probe.
- Added bounded committed SQLite WAL projection with simultaneous Windows
  deny-write source handles; OpenCode never opens originals through SQLite.
- Distinguished the selected Claude CLI image from Claude Desktop and made
  process-enumeration failures block continuation rather than imply idle state.

### Collapsible panel and manual security follow-up

- Added one History tab beside native Files/Changes, with toggle/collapse and
  preserved per-space native panel behavior. The owned Apache-2.0 header adapter
  is scoped to a new personal layout; shipped mods/layouts are never replaced.
- Added narrow settings-tab wrapping and corrupt header-preference fallback.
- Corrected Gemini to native `--resume UUID`; excluded transport context blocks;
  verified fresh native context responses and duplicate-ID refusal in the GUI lab.
- Hardened atomic hard-linked backups, bundle paths/schema/alias filtering,
  uninstall ancestor checks and explicit profile trust/content consent.
- Added isolated real-account/manual Gemini harnesses. Available real-account
  coverage uses two stores with one identity; no distinct company claim is made.
