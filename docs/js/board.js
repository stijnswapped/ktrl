// The task board: drag a card, or move it with ⌥ and an arrow key. Ready to
// Running asks first, with everything the agent is told, as in the app.

import { isStill } from './tiles.js';

const DRAG_FROM = 5; // px, so a click stays a click
const WORK_MS = 4200;
const MOVE = { duration: 300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
const FINISHED = 'Claude Code finished';
const SAYS = {
  inbox: 'New things land here. You decide: Ideas, Ready, or off the board.',
  ideas: 'An idea waits here until you move it to Ready.',
  running: 'In Ktrl, one click takes you to the tile of its agent.',
  review: 'Look at the work. When you approve it, the card goes to Done.',
  done: 'Done. The card stays, so you can find it later.',
};

const nameOf = (card) => card.querySelector('.b-id').textContent;
const listOf = (column) => column.querySelector('ul');

/** Moves cards by running `change`, and lets each glide from where it was. */
function glide(root, change) {
  const cards = [...root.querySelectorAll('.b-card')];
  const before = new Map(cards.map((card) => [card, card.getBoundingClientRect()]));
  change();
  if (isStill()) return;
  cards.forEach((card) => {
    const from = before.get(card);
    const to = card.getBoundingClientRect();
    if (!from.width || !to.width || (from.left === to.left && from.top === to.top)) return;
    card.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }], MOVE);
  });
}

/** Mouse only: a finger scrolls the page, and has the button instead. */
function initDrag(root, columns, drop) {
  let drag = null;
  const columnAt = (x, y) =>
    columns.find((column) => {
      const r = column.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  const mark = (at) => columns.forEach((column) => column.classList.toggle('over', column === at));

  function end() {
    const { card } = drag;
    drag = null;
    mark(null);
    card.classList.remove('dragged');
    return card;
  }
  root.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.b-card');
    if (!card || e.button !== 0 || e.pointerType === 'touch') return;
    drag = { card, id: e.pointerId, x: e.clientX, y: e.clientY, isMoving: false };
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const x = e.clientX - drag.x;
    const y = e.clientY - drag.y;
    if (!drag.isMoving) {
      if (Math.hypot(x, y) < DRAG_FROM) return;
      drag.isMoving = true;
      drag.card.setPointerCapture(drag.id);
      drag.card.classList.add('dragged');
    }
    drag.card.style.transform = `translate(${x}px, ${y}px)`;
    mark(columnAt(e.clientX, e.clientY));
  });
  root.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const wasMoving = drag.isMoving;
    const card = end();
    if (!wasMoving) return;
    card.dataset.dropped = ''; // the click that follows is not a click
    setTimeout(() => delete card.dataset.dropped);
    const column = columnAt(e.clientX, e.clientY);
    const others = column ? [...listOf(column).children].filter((other) => other !== card) : [];
    const above = others.find((other) => {
      const r = other.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    drop(card, column, above ?? null);
  });
  const giveUp = () => {
    if (!drag) return;
    const card = end();
    glide(root, () => card.style.removeProperty('transform'));
  };
  root.addEventListener('pointercancel', giveUp);
  addEventListener('keydown', (e) => e.key === 'Escape' && giveUp());
}

/** The screen before a start. `open` gets the card and what to do with each answer. */
function initSheet(root) {
  const cover = root.querySelector('.b-cover');
  const sheet = cover.querySelector('.b-sheet');
  let now = null;

  function close(answer) {
    if (!now) return;
    const { card, back, answers } = now;
    now = null;
    cover.classList.remove('open');
    cover.inert = true;
    answers[answer]?.();
    (back?.isConnected && !back.disabled ? back : card.querySelector('.title')).focus({ preventScroll: true });
  }
  cover.addEventListener('click', (e) => {
    const button = e.target.closest('[data-answer]');
    if (button || e.target === cover) close(button?.dataset.answer ?? 'cancel');
  });
  cover.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close('cancel');
    if (e.key === 'Enter' && e.metaKey) {
      e.preventDefault();
      close('start');
    }
  });

  return function open(card, answers) {
    const id = nameOf(card);
    sheet.querySelectorAll('.js-b-id').forEach((el) => (el.textContent = id));
    sheet.querySelector('.js-b-title').textContent = card.querySelector('.title').textContent;
    sheet.querySelector('.js-b-brief').textContent = card.dataset.brief;
    // beside the card it is about, also when the board is taller than the screen
    const room = cover.clientHeight - sheet.offsetHeight;
    const wanted = card.getBoundingClientRect().top - cover.getBoundingClientRect().top - 40;
    sheet.style.marginTop = `${Math.max(12, Math.min(wanted, room - 12))}px`;
    now = { card, back: document.activeElement, answers };
    cover.inert = false;
    cover.classList.add('open');
    sheet.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' });
    sheet.querySelector('[data-answer="start"]').focus({ preventScroll: true });
  };
}

export function initBoard() {
  const root = document.querySelector('.board');
  const columns = [...root.querySelectorAll('.b-col')];
  const startButton = root.querySelector('.js-b-start');
  const line = root.querySelector('.js-b-says');
  const undoButton = root.querySelector('.js-b-undo');
  const ask = initSheet(root);
  const columnOf = (card) => card.closest('.b-col');
  const column = (name) => columns.find((c) => c.dataset.col === name);
  let undo = null;

  function say(text, back = null) {
    line.textContent = text;
    undo = back;
    undoButton.hidden = !back;
  }
  function count() {
    columns.forEach((c) => (c.querySelector('h3 span').textContent = listOf(c).children.length));
    startButton.disabled = !listOf(column('ready')).children.length;
  }
  function put(card, to, above = null) {
    const hadFocus = card.contains(document.activeElement);
    glide(root, () => {
      card.style.removeProperty('transform');
      listOf(to).insertBefore(card, above);
    });
    if (hadFocus) card.querySelector('.title').focus({ preventScroll: true });
    count();
  }
  function setRun(card, tone, text) {
    const run = card.querySelector('.b-run') ?? card.querySelector('.b-foot').insertAdjacentElement('beforebegin', document.createElement('p'));
    run.className = `b-run ${tone}`;
    run.textContent = text;
  }
  function move(card, to, above) {
    const from = { column: columnOf(card), above: card.nextElementSibling };
    put(card, to, above);
    if (from.column === to) return;
    say(`${nameOf(card)} is in ${to.dataset.name}.`, () => {
      put(card, from.column, from.above?.parentElement === listOf(from.column) ? from.above : null);
      say(`${nameOf(card)} is back in ${from.column.dataset.name}.`);
    });
  }
  function start(card, above) {
    put(card, column('running'), above);
    setRun(card, 'busy', 'Claude Code is working');
    say(`An agent is working on ${nameOf(card)}, in a tile of its own.`);
    setTimeout(() => {
      setRun(card, 'finished', FINISHED);
      // a place you gave the card yourself stays
      if (columnOf(card) !== column('running')) return;
      put(card, column('review'));
      say(`${nameOf(card)} is finished, and waits in Review for you.`);
    }, WORK_MS);
  }
  function askToStart(card, above = null) {
    ask(card, { start: () => start(card, above), move: () => move(card, column('running'), above) });
  }
  function drop(card, to, above) {
    const from = columnOf(card);
    if (to && from === column('ready') && to === column('running')) {
      glide(root, () => card.style.removeProperty('transform'));
      askToStart(card, above);
    } else if (to) move(card, to, above);
    else glide(root, () => card.style.removeProperty('transform'));
  }

  if (matchMedia('(pointer: coarse)').matches) say('Press the button to start work on a card in Ready.');
  initDrag(root, columns, drop);
  root.addEventListener('click', (e) => {
    const card = e.target.closest('.b-card');
    if (!card || 'dropped' in card.dataset) return;
    const at = columnOf(card).dataset.col;
    if (at === 'ready') askToStart(card);
    else say(SAYS[at]);
  });
  root.addEventListener('keydown', (e) => {
    const card = e.target.closest('.b-card');
    if (!card || !e.altKey || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (side) {
      const to = columns[columns.indexOf(columnOf(card)) + side];
      if (to) drop(card, to, null);
    } else if (e.key === 'ArrowUp' && card.previousElementSibling) put(card, columnOf(card), card.previousElementSibling);
    else if (e.key === 'ArrowDown' && card.nextElementSibling) put(card, columnOf(card), card.nextElementSibling.nextElementSibling);
  });
  startButton.addEventListener('click', () => askToStart(listOf(column('ready')).firstElementChild));
  undoButton.addEventListener('click', () => undo?.());
}
