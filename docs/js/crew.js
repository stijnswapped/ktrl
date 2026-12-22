// Routing: a plan that fills up, and which CLI the next agent starts on. The
// limit is the app's own (crates/ktrl-core/src/usage/rank.rs), and the
// sentence is the one the orchestrator is told to use (prompts/orchestrator.md).

const NEARLY_FULL = 90;
const CLAUDE = { id: 'claude', name: 'Claude Code' };
const CODEX = { id: 'codex', name: 'Codex' };

export function initCrew() {
  const root = document.querySelector('.route');
  const $ = (sel) => root.querySelector(sel);
  const range = $('#plan-range');
  const says = $('.js-route');
  const live = $('.js-route-live');
  const own = says.textContent;
  let now = null;

  function show() {
    const used = Number(range.value);
    const cli = used >= NEARLY_FULL ? CODEX : CLAUDE;
    range.style.setProperty('--p', (used - range.min) / (range.max - range.min));
    range.setAttribute('aria-valuetext', `${used}%: the next agent runs on ${cli.name}`);
    $('.js-plan').textContent = `${used}%`;
    says.textContent = cli === CODEX ? `Claude Code is at ${used}% until 15:00, so this one runs on Codex.` : own;
    if (cli === now) return;

    // a screen reader hears the switch once, not every step of the slider
    if (now) live.textContent = `The next agent now runs on ${cli.name}.`;
    now = cli;
    root.dataset.cli = cli.id;
    $('.js-next').textContent = cli.name;
    root.querySelectorAll('.route-tile').forEach((tile) => (tile.inert = tile.dataset.cli !== cli.id));
  }
  range.addEventListener('input', show);
  show();
}
