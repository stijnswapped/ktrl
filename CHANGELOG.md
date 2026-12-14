# Changelog

What changed in each Ktrl release, newest first. Every release is also on
https://github.com/stijnswapped/ktrl/releases, and installed copies show its
notes when they update.

## 0.4.0 — 2026-12-14

### Highlights

- Resize everything: drag any boundary between tiles, or beside the orchestrator. Double-click a boundary to put it back, or press ⌘⇧E to even out all tiles.
- A worker that needs you gets the keyboard, so your next key answers it. If you're busy typing elsewhere, the tile waits and says "Click or ⌘J to answer"; ⌘J jumps to each agent waiting on you.

### New

- Terminal scroll speed, in Settings › Appearance › Terminals and during setup, with a small terminal to try it in.
- Setup and Settings help you give Ktrl Full Disk Access, and Ktrl warns you when your disk runs low on space.
- The comparison line under your usage changes by itself every 5 minutes, drawn from many more books, stretches of time and reading speeds.

### Fixed

- Codex tiles stay readable in light and dark mode, also when you switch between them while Codex runs.
- Worker terminals fill their tiles, without an empty band below or beside them, and small tiles keep a readable font.
- A worker no longer shows as exited when a CLI it started inside itself ends.
- Agents no longer take on the identity of the terminal Ktrl was started from.
- The share card fits every stat you tick, and long values such as your plan shrink instead of being cut off.
- A tile you bring forward with a click or ⌘1–9 takes the keyboard straight away.

### Changed

- The refresh button next to the comparison line is gone; it changes on its own now.

## 0.3.1 — 2026-12-14

### Fixed

- The band along the top of the window is taller, so it's easier to grab when you move the window.

## 0.3.0 — 2026-12-14

### Highlights

- A new look, Modern: soft greys, floating panes and a calmer terminal. It's the new default; Default and Swapped are still in Settings › Appearance.
- Skills Hub: browse, scan and switch on skills for the orchestrator and its agents, with 11 hand-picked skills from Superpowers, Anthropic, Matt Pocock and Addy Osmani.

### New

- A new sidebar: an icon rail and a panel with your agents grouped by state and your repos. ⌘B folds it to the rail, ⌘⇧B hides it.
- ⌘K opens a command palette: start an agent, jump to one, open Settings and more.
- Routing: tell the orchestrator which CLIs it may use and when, and which model each one runs.
- A detailed usage page: daily tokens per CLI, an activity calendar, your busiest hours, streaks, totals per repo, and a few comparisons to put the numbers in perspective.
- Share your usage as an image. Pick the stats; your name, repos and plan stay off unless you tick them.
- Usage and Afterhours open as small popovers from the rail.
- A new logo: the app's panes, quietly drawing a K.
- A new startup screen that builds the logo as Ktrl's checks pass.
- Skills you add are scanned for risky instructions. The scanner downloads once, about 60 MB, the first time you open Skills.

### Fixed

- The sidebar no longer runs into the window's close, minimise and zoom buttons.
- Fields in New agent, Settings and setup all share one height and line up.

### Changed

- Setup has two new steps: Routing and Skills.
- A new install starts with a random avatar colour.

## 0.2.0 — 2026-12-09

### Highlights

- Agents can now run on Codex, Copilot CLI, OpenCode and Gemini CLI as well as Claude Code. Pick a default for the orchestrator and for workers; the orchestrator can choose another one per task, for example when one plan is nearly used up.
- Ktrl reads how much of each plan is used and shows it in Settings and the setup. The orchestrator uses it to send work where there's room.
- A new look: a sidebar with your agents grouped by what they need, a profile menu for theme, usage and settings, and Settings in one big sheet.

### New

- Usage overview: what's left of each plan, and the tokens Ktrl's agents used per CLI, model, day and agent, with what they would cost at API prices.
- The sidebar folds to icons or hides (⌘B, ⌘⇧B).
- A name and colour for your profile, from your Mac's account name. No account needed.
- Settings → Agents: an orchestrator CLI and model, a default worker CLI and model, and long context on or off for the orchestrator and off, on or "orchestrator decides" for workers.
- The setup asks for the same choices, lists the coding CLIs it finds, and skips the Claude Code step when you don't use it.
- New agent dialog: choose which CLI the agent runs on.
- Claude Code's status line in Ktrl shows plan usage and when it resets, or your own status line if you have one.
- A card after an update says what changed.
- Restart orchestrator: one click when its CLI or model no longer matches Settings.
- Connect Gemini CLI once, from Settings or the setup. Ktrl asks before it links its extension into Gemini.
- A tile says so when its CLI waits on a sign-in or has hit its plan's limit, even when the CLI sends no signal.

### Fixed

- Claude Code's colours follow Ktrl's light and dark mode, also while a session runs and with the colour-blind and ANSI themes.

### Changed

- The sidebar replaces the top bar.
- A shorter splash at launch, and a redesigned setup with a "Your name" step.

## 0.1.0 — 2026-12-08

### Highlights

- The first public release. One orchestrator chat starts Claude Code agents
  in the right repos, each in its own git worktree or in place, and keeps an
  eye on all of them.

### New

- Up to eight agents at once (sixteen in Settings → Agents). Tiles turn amber
  and grow when an agent needs you, and green when it's done.
- Alerts that show up above every app, even in a Focus mode. When several
  agents need you, they wait in line.
- Long context for the orchestrator, built on billion-context: old turns fold
  into summaries instead of being compacted away.
- Afterhours: agents keep working with the lid closed, stop at your battery or
  time limit, and pause while the Mac runs hot.
- Signed updates that install in the background. Ktrl restarts only when you
  say so, or once your agents are done.
- Two styles, Default and Swapped, each in light or dark.
- Uninstall from Settings → About, keeping your settings or deleting all of
  Ktrl's data, worktrees included.
