// ⌘K, as in the app: jump to a section, or straight to a question.

import { goTo } from './scroll.js';

const ACTIONS_LABEL = 'Go to';

function entries() {
  const sections = [...document.querySelectorAll('main section[id] h2, #how h2')].map((h) => ({
    text: h.textContent,
    kind: ACTIONS_LABEL,
    go: () => goTo(h.closest('section')),
  }));
  const questions = [...document.querySelectorAll('.qa')].map((qa) => ({
    text: qa.querySelector('h3').textContent,
    more: qa.querySelector('p').textContent,
    kind: 'Question',
    go: () => {
      qa.open = true;
      goTo(qa);
      qa.querySelector('summary').focus({ preventScroll: true });
    },
  }));
  return [...new Map([...sections, ...questions].map((e) => [e.text, e])).values()];
}

export function initPalette() {
  const dialog = document.createElement('dialog');
  dialog.className = 'palette';
  dialog.setAttribute('aria-label', 'Search this page');
  dialog.innerHTML =
    '<input type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-label="Search this page" placeholder="Go to a section or find an answer" autocomplete="off" spellcheck="false" /><ul id="palette-list" role="listbox" aria-label="Results"></ul>';
  document.body.appendChild(dialog);
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('ul');
  const all = entries();
  let shown = [];
  let at = 0;

  function mark(i) {
    at = i;
    [...list.children].forEach((li, j) => li.setAttribute('aria-selected', String(i === j)));
    input.setAttribute('aria-activedescendant', shown.length ? `palette-${i}` : '');
    list.children[i]?.scrollIntoView?.({ block: 'nearest' });
  }
  function render() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = (text = '') => words.every((w) => text.toLowerCase().includes(w));
    // a hit in the title comes before one in the answer
    shown = [...all.filter((e) => hits(e.text)), ...all.filter((e) => !hits(e.text) && hits(`${e.text} ${e.more ?? ''}`))];
    list.replaceChildren(
      ...shown.map((e, i) => {
        const li = document.createElement('li');
        li.id = `palette-${i}`;
        li.setAttribute('role', 'option');
        li.append(e.text, Object.assign(document.createElement('small'), { textContent: e.kind }));
        li.addEventListener('pointermove', () => at !== i && mark(i));
        li.addEventListener('click', () => pick(i));
        return li;
      }),
    );
    if (!shown.length) list.append(Object.assign(document.createElement('li'), { className: 'none', textContent: 'Nothing on this page about that.' }));
    mark(0);
  }
  function pick(i) {
    const entry = shown[i];
    if (!entry) return;
    dialog.close();
    entry.go();
  }
  function open() {
    input.value = '';
    dialog.showModal();
    render();
  }

  input.addEventListener('input', render);
  dialog.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && shown.length) {
      e.preventDefault();
      mark((at + step + shown.length) % shown.length);
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      pick(at);
    }
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (dialog.open) dialog.close();
    else open();
  });
  document.querySelector('.js-palette').addEventListener('click', open);
}
