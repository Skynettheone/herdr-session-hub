# Native continuation and updater acceptance — 2026-11-12

These checks used real installed provider CLIs and the real Herdr GUI on Windows,
with repository-local histories, configuration, app binaries and a dedicated
`HC_SESSION`. No production installation, real histories or cloud credentials
were test targets. The model server was a deterministic loopback fixture.

## Continuation

Each CLI created its own native session outside Herdr, in a project path containing
spaces and `é`. Its first assistant response contained a synthetic nonce. Hub
discovered that store without copying it. The actual **Continue in Herdr** button
opened a native terminal through Herdr's `tab.new` command and the normal audited
helper, with no injected active-probe bypass. A new `VERIFY_CONTEXT` request
contained no nonce. The fixture returned `CONTINUITY_OK` only when the native
request included the earlier nonce in conversation history.

| CLI | Version | Native ID retained | Original cwd / selected wrapper | Prior context and new response | Live guard |
|---|---|---|---|---|---|
| Claude Code | 2.1.322 | Yes | Yes | Passed | Selected CLI image detected |
| Codex | 0.164.0 | Yes | Yes | Passed | Native thread-writer lock detected |
| Pi | 1.1.0 | Yes | Yes | Passed | Native Node launcher detected |
| OpenCode | 1.3.17 | Yes | Yes | Passed | Selected CLI image detected |

Claude/Pi required their ordinary first-launch project trust; Claude also asked
to use the synthetic loopback API key. These were confined to disposable profiles.
Codex's Windows sandbox setup was dismissed; no Windows sandbox/security setting
was changed. No tools were requested by the fixture. Herdr's terminal API was
used for synthetic prompts and output inspection; GUI automation clicked Hub
controls. Native model requests were observed on the loopback server without
logging their bodies. Provider CLIs may independently check for updates.

OpenCode can leave committed frames in `opencode.db-wal` after the CLI exits.
Hub now captures DB and WAL under simultaneous Windows deny-write/delete handles,
validates SQLite salts/checksums/commits and projects a bounded in-memory image.
It never connects SQLite to the original DB or touches its SHM. Existing writers,
oversized/corrupt snapshots and changed fingerprints fail closed.

These checks establish native file/session continuity, Unicode cwd and the tested
launch chain. They do **not** establish real personal/company cloud-account
isolation, provider service availability, arbitrary hooks/extensions, all versions
or every authentication flow. Gemini continuation remains unverified; Copilot
continuation remains disabled because no working installed CLI was found.

## Herdr 0.1.21 (0.2.0) — 2026-12-12

Same method as above, with the installed Herdr 0.1.21 / core 0.1.23 under a new
`HERDR_APP_HOME` (`.dev/a21`), `HC_SESSION=hub-native-0121`, the disposable
`.dev/native-lab` profiles and the loopback fixture. The Hub state was a copy of
the lab state, refreshed through the helper first; stale fingerprints were refused
before that refresh, as designed.

The launch request was the one **Continue** sends: helper `resume` RPC, then
`launchArgs`, then `tab.new` into the window. Posted mouse messages do not reach
GPUI, and real pointer clicks would have taken focus from the person using the
computer, so the button itself was not clicked; its wiring to `tab.new` is covered
by `tests/panel.test.mjs`. The audited wrapper revalidated and started each CLI.

| CLI | Version | Result on 0.1.21 | Fixture request |
|---|---|---|---|
| Codex | 0.164.0 | Native thread resumed in the recorded cwd; `CONTINUITY_OK` | `/v1/responses`, 13 messages, history loaded |
| OpenCode | 1.3.17 | Native session resumed; `CONTINUITY_OK` | `/v1/chat/completions`, 8 messages, history loaded |
| Claude Code | 2.1.346 | Native session resumed in the recorded cwd; `CONTINUITY_OK` | `/v1/messages`, 11 messages, history loaded |
| Pi | 1.1.0 | Native session resumed; `CONTINUITY_OK` | `/v1/chat/completions`, 8 messages, history loaded |
| Pi | 1.10.0 | Same session resumed after `pi update`; `CONTINUITY_OK` | `/v1/chat/completions`, 10 messages, history loaded |
| Gemini | — | Not attempted; Windows continuation remains unverified | — |

Claude and Pi were first refused, as designed: Claude because the installed
executable had changed to 2.1.346, outside the researched 2.1.322, and Pi because
the conservative Node check saw a Node process it could not rule out. Claude 2.1.346 was then researched: `--resume <session-id>` and
`CLAUDE_CONFIG_DIR` are unchanged, and its transcripts keep the 2.x format. Hub
now accepts 2.1.322 and 2.1.346 only. Running Claude Code sessions on the test
machine use the installed `claude.exe`, which the ownership check rightly treats
as a possible owner, so the disposable profile used a byte-identical copy of the
2.1.346 binary in `.dev/native-lab/bin`; `verify-version` stamped that copy. After
the resume, Hub re-read the transcript 2.1.346 had appended to (source version
2.1.346, format supported). When Pi was rerun, no running Node process matched the check. With
each agent still running, a second resume request was refused by the
active-process check. Claude showed its own autocompact notice and Pi its update
notice; neither was applied.

Pi was later updated to 1.10.0 with its own `pi update --self`; its managed install
keeps 1.1.0 beside it. `--session <path|id>`, `PI_CODING_AGENT_DIR`,
`PI_CODING_AGENT_SESSION_DIR`, `PI_OFFLINE` and the launcher are unchanged, and
session files stay at format version 3, so Hub now accepts 1.1.0 and 1.10.0 only.
The same disposable session resumed under 1.10.0 with its history, Hub re-read it
afterwards (format 3, supported), and a second resume was refused while Pi ran.

Codex also sent its usual 4-message side request without history, as in the
0.1.15 run. OpenCode raised its own update prompt despite the disable flag; it was
dismissed with Skip.

With Codex running, Herdr listed it as an agent (`app: codex`) and History showed
**Live** on exactly the resumed conversation. After the agent ended, the shared
ledger moved it from `live` to `closed` (provider, folder and time only) and
**Recently closed** listed it. A real pointer click on **Dock**, made before
pointer clicking was abandoned, created `session-hub-workspace` from 0.1.21
`main`: header `{role:"tabs"}`, History `{panel, bare:true}` beside bare Files and
Changes, layout options kept, `main.json` unchanged. Only processes started for
the test were stopped afterwards.

## Real updater and backup rollback

Official archives were checked against their published manifests before execution:

| Version | Official archive SHA-256 |
|---|---|
| 0.1.14 | `c8a9da0e1b7c8ec85e2e131006797ba0fe0fc7793f3ab80e482f7622a5516b01` |
| 0.1.15 | `62ddf27ee9acc13d9b3421389817d1cabdc906c23f9ff1363f6cdbc8af3da39c` |

Sources: [0.1.14 manifest](https://releases.herdr.dev/app/0.1.14/manifest.json),
[current app manifest at test time](https://releases.herdr.dev/app/latest.json).
The [pinned native updater](https://github.com/herdrdev/herdr-app/blob/b22936225403f38f0e6f38dd2f2fe4b444a85988/src/update.rs)
supports `HERDR_RELEASES_URL`; only the disposable app used the loopback mirror.
Archive bytes/checksums were unchanged. Core binaries were physically copied
before testing, so the updater could not replace the production core executable.

1. Opened actual 0.1.14 with Hub in its personal namespace. Browsing worked and
   continuation was disabled with an unsupported-SDK warning.
2. Used actual `app.check_updates` / `app.update` to stage, verify and restart into
   0.1.15. All 39 checked personal mod/runtime/config/layout hashes survived.
3. Completed the four native continuation checks on 0.1.15.
4. Closed only the disposable workspace/app and restored the verified 0.1.14
   installation backup. An initial rename hit a Windows file-handle release
   delay; the harness now stops only its confined copied image and retries.
5. Reopened 0.1.14: selected sidebar layout persisted, browsing/preview/refresh
   worked, continuation was disabled, and native status had `errors: []`.
   All 42 checked files, including three encrypted Hub state files, retained
   their pre-rollback hashes before further user-invoked refresh.
6. Repeated the real updater to return to 0.1.15; selected layout persisted and
   native status again reported `errors: []`.

Backup rollback was tested; Herdr has no claimed automatic downgrade button.
This does not establish compatibility with future API changes. The exact 0.1.15
launch gate remains, and unknown state schemas are refused.

## Sidebar and reproduction

History's Dock button uses supported `layout()`, compare-and-create
`writeTextFile`, `layout.switch/show/select` and `closeOverlay`. It creates a new
personal layout around the complete original tree. Existing layout files and
shipped mods remain unchanged. An existing Hub is revealed rather than duplicated.
The default install remains `place=none`, requiring explicit user docking.

Genuine unmodified captures: [native sidebar](screenshots/sidebar.png) and
[rolled-back disabled continuation](screenshots/rollback-disabled.png). They show
only disposable synthetic histories. Existing light/community-theme captures
remain separate visual evidence; theme coverage is not exhaustive.

Manual harnesses are `tests/native_lab_server.py`, `native_lab_runner.py`,
`native_lab_observe.py` and `herdr_update_lab.py`. They are excluded from ordinary
CI execution. Use a new `.dev` test root, checksum-verified official binaries,
explicit disposable profiles and separate `HERDR_APP_HOME`/`HC_SESSION`/HOME/XDG
directories. The updater harness deliberately refuses an existing prepare target.
It expects the prepared fixture under `.dev/native-lab`; it is an acceptance
harness, not a production installer or turnkey cloud-authentication test.
