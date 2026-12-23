# Changelog

What changed in each Ktrl release, newest first. Every release is also on
https://github.com/stijnswapped/ktrl/releases, and installed copies show its
notes when they update.

## 0.7.0 — 2026-12-23

### Highlights

- Do you use long context with Claude Code? Then update: auto mode's safety check was skipped, and every action it should have checked was allowed. Claude does the check again.
- A full conversation is no longer a dead end: one button continues it in a new one, which knows your workers and what waits for you.
- Choose the model and effort for each card, and sort several cards at once by asking.

### New

- Sort several cards at once by asking the orchestrator: "put 54, 55 and 58 in Ready", "those three are done". It can now move cards to Ready and Done when you ask for it, and the card says that the orchestrator did it. Nothing starts by itself.
- Choose the CLI, model and effort for a card's worker, on the card or on its start screen, or ask the orchestrator to set them. Leave them empty for your default from Settings.
- Effort (how hard an agent thinks) can be set for workers on Claude Code, Codex and Copilot CLI. Ktrl only offers the levels it knows a CLI or model takes. For OpenCode and Gemini CLI it can't be set.
- When the orchestrator's conversation is full, its pane says so, with one button: "Continue in a new conversation". The new one knows what was said last, which workers there are and what waits for you, also when the old one can't answer anymore. The old conversation is kept, and the orchestrator can search it. You can do the same at any time from the ⋯ menu.

### Fixed

- Only the orchestrator itself can use its tools. A worker that said it was the orchestrator, or didn't say who it was, got them too. A worker can no longer act as another worker either.
- The orchestrator no longer moves a card while its worker is still open.
- "While you were away" no longer calls a worker finished when its session ended halfway or with an error, when it hit its usage limit, or when something it started in the background was cut off.
- Questions that workers asked before you left, or at the end of a message, stay in "While you were away" until you answer them or the worker says it has none left. A later question no longer replaces an earlier one.
- Ktrl no longer closes a finished worker by itself while something it started still runs.
- Closing a worker that was started in a subfolder can now remove its worktree too.
- When the orchestrator closes a worker and removes its worktree, the worktree now stays when Ktrl is not certain that nothing gets lost: with uncommitted changes, an unfinished merge or bisect, commits outside the worker's branch, another repo or a file such as `.env` in it, or something still running there. The branch then stays too, and the orchestrator hears where the worktree is and why. Build output such as `node_modules` goes along. Worktrees made by an older Ktrl always stay.
- News of a finished worker no longer gets lost when you interrupt the orchestrator, when the worker is closed or when Ktrl restarts. It is not typed into a line with text or an image in it, also not with "Send them now", and a line you deleted no longer holds it back. Ktrl reads that line from the screen in Claude Code, Codex and Copilot CLI; in OpenCode and Gemini CLI it goes by the keys you type. The orchestrator's header says what updates wait for.
- The work of a closed worker can be reviewed after its worktree is gone.
- With long context on, the orchestrator could stop with "Prompt is too long" after it used subagents, and subagents could see parts of its conversation. They are now kept apart.
- With long context on, auto mode's safety check was answered by billion-context, which always allowed the action. Now Claude does the check again. This uses some extra tokens.

### Changed

- "While you were away" shows in one look what happened: what needs you, what failed and why, what is ready to review, and what finished, also when something it started still runs. Every line opens its worker, or its card when that waits for your review. The summary stays at hand while you go through it, until you close it.
- With long context on, `/compact` in the orchestrator didn't make room. Ktrl now stops it and points to the new button.

## 0.6.0 — 2026-12-22

### Highlights

- Coming from 0.5.0 or older? Let your workers finish before you restart into this version, for example with "Restart when agents are done". The old version doesn't save them, so this one time no worker comes back, not even one that is done. Their worktrees and branches stay, and the orchestrator picks up where it was.
- From this version on, your agents survive a restart. Update Ktrl, and Claude Code and Codex agents come back in their own tile, in the same conversation: one that was busy checks how far it got and carries on, an open question is asked again. After you quit, or if Ktrl stops unexpectedly, a card asks whether to bring them back. Copilot CLI, OpenCode and Gemini CLI agents don't come back yet; their worktrees and branches stay. Dev servers and other background tasks stop with a restart. If Ktrl can't save them, it doesn't restart but asks; and if an agent's folder is on another branch by then, it asks before the agent goes on there.

### New

- Task boards: every repo has a board with your ideas, bugs, questions and work to do. Say "park: …" to the orchestrator and it becomes a card, such as ktrlc#54; "do this next: …" puts it in the Inbox, and you move it to Ready: only you approve work, take a card off the board or change what you wrote. The sidebar shows what is on each board, and ⌘T opens the one you had open last. Nothing is ever deleted: an archived card can come back.
- What your agents find doesn't get lost: a worker that runs into a bug outside its task, an idea or an open question puts it in the Inbox of its repo's board, with files or a screenshot if it has them, and the card says which worker it was. At most five per worker, and not when there is a card like it already.
- Start a worker from a card in Ready. You first see where it runs and everything Ktrl tells it, your rules for the repo included. Tell the orchestrator "start 54" and it opens that screen for you; only you press the button. The card then follows the work: Running with the worker's question on it if it has one, Review when it finishes or stops, and Done once you approve it or its branch is merged. A click takes you from the card to its tile and back, and the link survives a restart.
- Drag a card to another column, or to another place in its column. With the keyboard: ⌥ and an arrow key. Every move has an Undo.
- Click beside an open card to close it, or on another card to go to that one. What you typed is saved, and a note you had not finished is there again when you open the card.
- Keep things with a card: paste or drop an image or a file on it, write a note, or refer to a link, a file in the repo, another card or an agent. Ktrl keeps its own copy of files up to 50 MB, so they're still there when the original moves. The orchestrator and your workers can leave things on a card too, and each one says who added it.

### Fixed

- Opening Ktrl a second time brings the window you have to the front. Two copies could overwrite each other's work. If the other one is version 0.5.0 or older, the new one doesn't start and asks you to quit that first.
- If something can't be saved as you quit, for example because the disk is full, Ktrl stays open and asks what to do.
- "It left running" lists only what an agent really left behind, such as a dev server. MCP servers and other helpers of the CLI itself are no longer in it, and a command shows as you would type it. One exception: a hook of your own that runs longer than two seconds at the end of a Codex turn can still be listed.
- Claude Code workers get the skills you switched on in the Skills panel again.
- In a narrow tile the name of the repo stays readable.
- Ktrl could hang while closing if Afterhours couldn't let the Mac sleep again. It now closes, and tries again at the next start.

## 0.5.0 — 2026-12-16

### Highlights

- Away mode, for lunch and short breaks. Press ⌘⇧A, or tell the orchestrator "going to lunch": your agents keep going and park their questions, and the window is covered until you press "I'm back". The cover shows in large type when you're back, with a tile per agent in the colour of its state. Then you see what happened while you were away, and who waits for you.
- Answer your agents' questions from your phone. Switch it on in Settings › Phone, scan the code with your iPhone or Android phone, and you get a notification when an agent has a question while you're away. Notifications reach you anywhere; answering works on your own Wi-Fi. A phone can only answer questions: approving commands stays at your Mac. The phone app looks like Ktrl itself, with your agents as tiles, in light and dark.
- Voice: talk with the orchestrator and hear a short answer. Hold ⌃⌥V in any app and say what you want, or press ⌃⌥⇧V for Conversation mode and run Ktrl hands-free: then you also hear it when a worker is done or asks you something. Talk through it, say "wait" or press Esc, and it is silent; say "no no, forget that" and it drops what you asked. An island at the notch shows, word by word, what Ktrl hears and says. Your voice is turned into text on your Mac; no sound leaves it. Needs macOS 26, English only for now; switch it on in Settings › Voice or in the setup.
- Urgent notifications: when an agent asks you something, needs permission or has a plan to approve, a card comes up in the middle of the screen your pointer is on, above every app, and stays until you open or close it or the agent no longer waits. It never takes the keyboard.

### New

- The setup asks for the macOS permissions Ktrl really uses, says what each one is for, and shows where it stands. Switch one on in System Settings and Ktrl sees it right away. Settings › Permissions shows the same.
- Turn on macOS notifications and Ktrl asks macOS right then. If macOS hides them, Settings › Notifications says so and opens the right page.
- Quit halfway through the setup, or let macOS restart Ktrl for Full Disk Access, and the setup goes on where you were.
- Away can start by itself at lunch, when the screen locks, or after some minutes without typing or the mouse. All three are off until you switch them on in Settings › Away.
- Settings › Phone shows at a glance whether your phone and this Mac are linked, takes you through adding a phone in two numbered steps, and lists your phones, each with a Revoke button, the Wi-Fi networks you allowed, and everything a phone did. One switch stops all phone access.
- Asked by voice, Ktrl gets a "yes" from you, spoken or clicked, before it sends, deletes, publishes, buys, merges or pushes anything.
- Voice knows the names of your repos, what you call them, and your workers, also when they come out wrong: "Audie" becomes autie. If it isn't sure, it asks "Autie?".
- Settings › Voice: choose Ktrl's voice from the ones on your Mac, hear each one first, set the speed, and record your own keys. Ktrl warns when another app uses them.
- Only a small app inside Ktrl, "Ktrl Voice", gets the microphone. Your agents can't use it.
- Settings › Notifications › Urgent notifications: choose which events are urgent, make a repo always or never urgent, switch the sound off, or show a test card.
- Drop files on a worker or the orchestrator to put their paths in its prompt, like in Terminal. Claude Code, Codex and OpenCode attach dropped images. Nothing is sent until you press Enter. Dragged text works too.
- Edit what you type to an agent with the Mac's text keys: ⌘⌫ deletes to the start of the line and ⌥⌫ the previous word, ⌘← and ⌘→ go to the start and end of the line, ⌥← and ⌥→ a word at a time. They work in Claude Code, Codex, Gemini CLI, Copilot CLI, OpenCode and a plain shell. Selecting with ⇧ and the arrows works in OpenCode; the other CLIs can't select in their prompt.

### Fixed

- The orchestrator starts when you finish the setup. Before, Ktrl opened with "The orchestrator is not running".
- macOS no longer asks for your Desktop, Documents and Downloads folders while Ktrl is still starting. The question comes when you press Allow in the setup, after Ktrl has said why.
- The startup screens fit. Slow checks no longer overlap or make the card grow, long steps of the setup fit their window, and a failed start says what went wrong instead of "Nothing to show".
- A worker that needs you takes the big tile also when another tile is pinned there, or the full view when one tile fills the area. Once you've answered, the tile you had is back. Before, it stayed small as soon as you had picked a tile yourself, with a click in the sidebar or ⌘1–9.
- An agent stops showing as waiting once you press Escape at its question, plan or permission prompt: the big tile, the urgent card and the count on the Dock icon let go of it. Before, it kept waiting until you sent it something. For Claude Code 2.1.335 or later, Codex, and Gemini CLI (unless you switched off its Dynamic Window Title setting).
- A Gemini worker shows as idle after you press Escape or choose "No" at its permission prompt. Before, it showed as working until you sent it something. If it has another prompt open, it stays waiting.
- When Claude asks several questions at once, its tile keeps the big place and the keyboard until you've answered them all. Before, both could go back to the orchestrator after the first answer.
- Shift+Enter makes a new line in an agent's prompt without also sending it.
- Ktrl no longer types an update into a message to the orchestrator that you deleted only part of with ⌃U.

### Changed

- Afterhours quits your chosen apps without needing permission to control them, and uninstalling Ktrl no longer needs permission to control Finder.
- Clicking an alert card puts the keyboard in that agent's terminal, the way ⌘J does, and closes Settings if it was in the way.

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
