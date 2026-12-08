# Changelog

What changed in each Ktrl release, newest first. Every release is also on
https://github.com/stijnswapped/ktrl/releases, and installed copies show its
notes when they update.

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
