# Native layout and theme contract

Dock adds one History view to the Files/Changes stack in a new personal layout
copy. Its small header tab and collapse control share the same panel; no parallel
history scanner runs in the header. Shipped header files and existing layout
files are preserved. The licensed owned header adapter follows native styling.
Repeated Dock reveals an existing Hub; unsupported custom layouts fall back to
the 440px dialog. Installation uses `place=none`. Latest evidence and boundaries
are in FOLLOWUP_ACCEPTANCE.md. Settings tabs wrap at narrow widths.

The UI follows Herdr's native panel vocabulary: a compact header, semantic
surfaces and borders, retained native text fields, focusable native buttons,
small provider/profile controls and a scrollable history list. There is no web
view, CSS/DOM, external UI framework or fixed light/dark color palette.

- At 760 logical pixels and above, a 340-pixel history column sits beside the
  conversation detail. Below that width, selecting a row opens detail in place
  with a persistent Back control. Pagination and source status stay out of the
  conversation scroll region.
- Session rows prioritize the title, provider/profile and compact recency. Project
  headings use the final folder name; complete source paths stay in Details.
- Selection loads a bounded read-only preview asynchronously. Slow/error results
  are scoped to the selected conversation, so a previous response cannot replace
  another conversation's preview.
- Conversation, Details and Organize separate reading from technical metadata
  and metadata edits. The native continuation action stays at the bottom with
  relevant profile/version/project-trust guidance.
- Settings separates Profiles, Agents, Search and Portability. Profile setup is guided;
  advanced JSON is disclosed explicitly rather than being the primary workflow.
  Secondary list filters and diagnostics are disclosed on demand.

`theme()` is read on every render. `semanticTheme()` resolves missing aliases
through other Herdr tokens; it does not guess a palette from brightness. Text,
backgrounds, hover/selection, borders, warning colors and primary button text all
come from that active semantic theme. Navigation icons use native tinted SVGs. Agent icons use Herdr
`Program.tint` to choose a themed mask or original full-color image. Font family is
inherited from Herdr. Valid community themes get the same semantic projection as
Herdr's built-in panels; controls retain semantic colors while original full-color brand artwork is
preserved, matching Herdr's own agent menu.

Unit/host-mock checks cover dark, light and partial community token maps,
responsive navigation and state isolation. The renewed native pass covered dark,
paper and custom community-format themes, including a 420px pane and a separate
wide pane. Exhaustive control coverage remains a release gate.
No claim of universal contrast for malformed or intentionally low-contrast user
palettes is made; the mod respects the colors Herdr resolves for that theme.

## Renewed native visual checks — 2026-11-12

The visible isolated window confirmed real provider chips/icons, debounced search,
conversation preview, settings navigation and live catalog cards. Native testing
found and fixed the detail column's cross-axis height and a line-height value
interpreted as an 18× multiplier; transcript lines now use `18px`. Scroll cards
retain their intrinsic height. Continue is disabled until profile/version/trust
and SDK prerequisites hold.

`preview.png` is now a real populated dark-theme capture. `screenshots/light.png`
and `screenshots/community.png` are real isolated native renders, using paper and
a custom community-format fixture derived from the installed Atom One Dark
format. They are evidence of tested themes, not a claim that every community
palette has accessible contrast. No user histories appear in them.

The follow-up captures `screenshots/history-tab.jpg` and
`screenshots/history-collapsed.jpg` show the actual native right-panel integration
at 300px with an empty center and synthetic Pi metadata. They are unmodified
app captures; the prior wide `preview.png` remains a genuine separate layout.

The form follow-up replaces the form appended below all profiles with a dedicated
editor and fixed Save/Cancel footer. Guided and multiline JSON modes are separate.
Inputs explicitly focus from their frames, including search padding. Redundant
single-provider profile labels are omitted; meaningful account labels remain.
Conversation/Details/Organize are adjacent text tabs. Genuine final native captures
are `screenshots/content-search.jpg` and `screenshots/organization-form.jpg`.

## Herdr 0.1.21 refresh (0.2.0-rc.1) — 2026-12-12

Herdr 0.1.19 replaced the default layout: tab, header and program form one sheet,
Files/Changes embed bare, and `sheet-tabs` draws the header. 0.1.0's Dock looked
for the old `tabs` header and failed on it. The owned adapter in `tabs.js` is now
the 0.1.21 `sheet-tabs` with one addition: a History button after Changes. Hidden-
tab counts, sheet-colored active tabs, the sidebar rail/hide option and window
controls behave exactly as shipped; the hidden-tab popup is still the shipped mod.

Docked beside bare siblings, History is bare too: no border, corners or own
background, a 32pt header without a rule, the sheet's `background` under rows. The
panel title is **Session Hub**; the conversation count moved onto the History view
chip, so "History" no longer appears three times stacked.

New surfaces, each built from Herdr's semantic tokens:

- **Live** (row) and a running banner (detail): `working` dot plus text, never color
  alone. Go to agent uses `agent.focus`. A conversation is Live only when it is the
  newest one for a running agent's provider and exact folder.
- **Recently closed**: a compact surface card above the list, at most three rows,
  hidden while a search, project or archive filter is active.
- **Project chip**: shows the exact-folder filter and clears it.
- **Activity rhythm**: Monday-first weeks of UTC days, `raised` for empty days and
  `accent` at 0.28/0.5/0.74/1 opacity for quartiles. Every cell has a date/amount
  tooltip and accessibility label. Wide panes put busiest day, active days and
  streak beside the grid; narrow panes summarize them in one line.

Gallery references (herdr.dev/gallery, 2026-12-12) and what differs here:
Herdr Kit and Assembly line browse and resume past sessions for some providers;
Rooms keeps "Lost agents" for Claude; Herdr ADE shows per-pane token usage. Session
Hub joins live state and history across five providers with separate profiles,
keeps closed agents for every provider, refuses duplicate resumes, and is the only
readable gallery entry using the command palette. Its usage view stays offline,
local and encrypted, with unknown prices left unknown.

### Second pass: less chrome above the list

Native captures showed five stacked bands before the first conversation in a
440px docked panel. The refresh keeps Herdr's tokens and changes structure only:

- The History / Usage switch moved into the header and acts as the panel's title.
- Search and View options share one line. Providers sit on one non-wrapping,
  scrollable line: the selected provider is named, the others show Herdr's mark
  with the name as tooltip and accessible label. Until Herdr supplies marks, every
  chip is named, so chips never collapse into identical placeholder glyphs.
- Profile, Archived only, Include removed, content search and sort moved into View
  options; the filter button reads "filters on" while any is active, and active
  project/profile/archive filters stay visible as clearable chips. The old
  archive toggle, labelled "History", is gone.
- Rows are 58px. A live conversation gets a 2px `working` rail on its edge, the
  one emphatic element in the list; Recently closed names the agent beside the
  project.
- Usage labels are sentence case, cards end at their content, and Activity rhythm
  follows the totals with its three stats stacked beside the grid.

Native evidence: `herdr-app check` passed on Herdr 0.1.21. In an isolated 0.1.21 /
core 0.1.23 window with synthetic histories, the Dock-generated layout showed the
sheet header with Files · Changes · History, the bare docked panel, the palette's
Usage tab (`tab.new` with `{view:"usage", bare:true}`) and the Activity rhythm
calendar (`screenshots/docked-history.png`, `screenshots/usage-activity.png`,
`preview.png`, all re-captured after the second pass). In the continuation
acceptance window (see NATIVE_ACCEPTANCE.md), a real Codex agent showed Live on
its conversation, and after it ended the Recently closed shelf listed it; a real
click on Dock produced the bare docked layout. Go to agent and reopening from the
shelf were not clicked natively; host-mock tests cover them.
