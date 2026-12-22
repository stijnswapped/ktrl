// Amber: the same question, wherever you are. Four scenes behind four tabs.

import { isStill, toNewest } from './tiles.js';

const WORD_MS = 190;
const KEYS = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

const swap = (hide, show) => {
  hide.hidden = true;
  show.hidden = false;
};

/** Tells the live region what changed, for who can't see it. */
let announce = () => {};

/* ---------- which place ---------- */

function initPlaces(root) {
  const list = root.querySelector('.js-places');
  const tabs = [...list.querySelectorAll('button')];
  const scenes = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  // On a phone the words of the chosen place go under the four buttons.
  const text = document.createElement('p');
  text.className = 'place-text';
  text.setAttribute('aria-hidden', 'true');
  list.after(text);

  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Where you are');
  list.setAttribute('aria-orientation', 'vertical');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    scenes[i].setAttribute('role', 'tabpanel');
    scenes[i].setAttribute('aria-labelledby', tab.id);
  });

  function select(i, focus = false) {
    tabs.forEach((tab, j) => {
      tab.setAttribute('aria-selected', String(i === j));
      tab.tabIndex = i === j ? 0 : -1;
      scenes[j].classList.toggle('on', i === j);
    });
    text.replaceChildren(...tabs[i].querySelector('span').cloneNode(true).childNodes);
    if (focus) tabs[i].focus();
  }
  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
  list.addEventListener('keydown', (e) => {
    const now = tabs.indexOf(document.activeElement);
    if (now < 0) return;
    const n = tabs.length;
    const to = { Home: 0, End: n - 1 }[e.key] ?? (KEYS[e.key] ? (now + KEYS[e.key] + n) % n : null);
    if (to === null) return;
    e.preventDefault();
    select(to, true);
  });
  select(0);
  return select;
}

/* ---------- in Ktrl ---------- */

function initTile(scene) {
  const tile = scene.querySelector('.tile');
  const ask = tile.querySelector('.ask');
  const term = tile.querySelector('.term');
  const banner = tile.querySelector('.banner');
  toNewest(tile);
  ask.addEventListener('click', (e) => {
    const tries = e.target.closest('button')?.dataset.tries;
    if (!tries) return;
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'a-btn';
    again.style.alignSelf = 'flex-start';
    again.textContent = 'Ask me again';
    const said = document.createElement('p');
    said.className = 't-say t-new';
    said.textContent = `${tries} tries it is. A login is blocked for 15 minutes after that. The tests pass.`;
    ask.replaceWith(said);
    term.append(again);
    toNewest(tile);
    tile.dataset.state = 'done';
    tile.querySelector('.chip').textContent = 'Done';
    banner.innerHTML = '<b>Done</b><span></span>';
    banner.lastChild.textContent = `Blocks a login after ${tries} tries`;
    announce('Answered. The agent is done.');
    again.focus({ preventScroll: true });
    again.addEventListener('click', () => {
      said.replaceWith(ask);
      again.remove();
      toNewest(tile);
      tile.dataset.state = 'needs';
      tile.querySelector('.chip').textContent = 'Needs you';
      banner.innerHTML = '<b>Question</b><span>How many tries before a login is blocked?</span>';
      ask.querySelector('button').focus({ preventScroll: true });
    });
  });
}

/* ---------- in another app ---------- */

function initUrgent(scene, goToKtrl) {
  const card = scene.querySelector('.urgent');
  const again = scene.querySelector('.js-u-again');
  const close = scene.querySelector('.js-u-close');
  const setOpen = (open) => {
    card.classList.toggle('gone', !open);
    again.hidden = open;
  };
  close.addEventListener('click', () => {
    setOpen(false);
    again.focus({ preventScroll: true });
  });
  again.addEventListener('click', () => {
    setOpen(true);
    close.focus({ preventScroll: true });
  });
  scene.querySelector('.js-u-open').addEventListener('click', goToKtrl);
}

/* ---------- at lunch, with a phone ---------- */

function initPhone(scene) {
  const lock = scene.querySelector('.ph-lock');
  const app = scene.querySelector('.ph-app');
  const card = scene.querySelector('.js-ph-card');
  const sent = scene.querySelector('.js-ph-sent');
  scene.querySelector('.js-push').addEventListener('click', () => {
    swap(lock, app);
    card.querySelector('button').focus({ preventScroll: true });
  });
  card.addEventListener('click', (e) => {
    const tries = e.target.closest('button')?.dataset.tries;
    if (!tries) return;
    scene.querySelector('.js-ph-answer').textContent = `${tries} tries`;
    scene.querySelector('.js-ph-title').textContent = 'No questions';
    swap(card, sent);
    scene.querySelector('.js-c-tile').className = 'working js-c-tile';
    scene.querySelector('.js-c-working').textContent = '3 working';
    scene.querySelector('.js-c-parked').style.opacity = 0;
    announce('Sent. The agent goes on working.');
  });
}

/* ---------- talking ---------- */

function initVoice(scene) {
  const island = scene.querySelector('.island');
  const text = scene.querySelector('.js-is-text');
  const row = scene.querySelector('.js-is-row');
  const talk = scene.querySelector('.js-talk');
  const label = scene.querySelector('.js-talk-label');
  const request = text.textContent;
  let run = 0;

  /** Shows a sentence word by word; false when something newer took over. */
  async function speak(sentence) {
    const mine = ++run;
    const words = sentence.split(' ').map((word) => Object.assign(document.createElement('i'), { textContent: word }));
    text.replaceChildren(...words.flatMap((w, i) => (i ? [' ', w] : [w])));
    for (const word of words) {
      if (!isStill()) await new Promise((resolve) => setTimeout(resolve, WORD_MS));
      if (mine !== run) return false;
      word.classList.add('on');
    }
    return true;
  }

  talk.addEventListener('click', async () => {
    row.hidden = true;
    talk.classList.add('held');
    island.classList.add('is-listening');
    const heard = await speak(request);
    if (!heard) return;
    talk.classList.remove('held');
    island.classList.remove('is-listening');
    label.textContent = 'Press to say it again';
    if (!(await speak('Push the login fix in shop to main?'))) return;
    row.hidden = false;
    announce('Ktrl asks: Push the login fix in shop to main?');
  });
  row.addEventListener('click', (e) => {
    const said = e.target.closest('button')?.dataset.say;
    if (!said) return;
    row.hidden = true;
    talk.focus({ preventScroll: true });
    const answer = said === 'yes' ? 'Pushed. The login fix is on main.' : 'Okay, I left it where it is.';
    speak(answer);
    announce(answer);
  });
}

export function initNeeds() {
  const root = document.querySelector('.slab-needs');
  const live = root.querySelector('.js-needs-live');
  announce = (message) => (live.textContent = message);
  const select = initPlaces(root);
  initTile(root.querySelector('#scene-ktrl'));
  initUrgent(root.querySelector('#scene-other'), () => {
    select(0);
    root.querySelector('#scene-ktrl button')?.focus({ preventScroll: true });
  });
  initPhone(root.querySelector('#scene-lunch'));
  initVoice(root.querySelector('#scene-voice'));
}
