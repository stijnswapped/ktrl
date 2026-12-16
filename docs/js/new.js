// "What's new": four small films, drawn in HTML like the rest of the page.
// The island at the notch, the Away cover, a question on a phone and the
// urgent card. With reduced motion each keeps the state its markup starts with.

import { loopOnScreen, makeClock } from './film.js';

const WORD_MS = 210;
const SAID_WORD_MS = 150;
const LETTER_MS = 58;
// You are this far into your sentence when the urgent card comes up.
const URGENT_AT = 24;
// The notch itself, and how far the island grows out of it (css/new.css).
const NOTCH = { w: 168, h: 32, r: 11 };
const OPEN_RADIUS = 28;

/* ---------- voice: ask, say yes, hear the answer ---------- */

function splitWords(text) {
  const words = text.textContent.split(' ').map((word) => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  });
  // the spaces stay between the words, so the line wraps as it did
  text.replaceChildren(...words.flatMap((span, i) => (i ? [' ', span] : [span])));
  return words;
}

function initVoice(art, still) {
  const isl = art.querySelector('.isl');
  const views = Object.fromEntries([...art.querySelectorAll('.isl-view')].map((el) => [el.dataset.view, el]));
  const yes = art.querySelector('.isl-yes');
  // While Ktrl thinks, your own words stay.
  const viewOf = { ask: 'ask', think: 'ask', confirm: 'confirm', said: 'said' };

  function fit() {
    const view = views[viewOf[art.dataset.show]];
    const shape = view ? { w: view.offsetWidth, h: NOTCH.h + view.offsetHeight, r: OPEN_RADIUS } : NOTCH;
    for (const [name, px] of Object.entries(shape)) art.style.setProperty(`--${name}`, `${px}px`);
  }
  function show(name) {
    art.dataset.show = name;
    Object.entries(views).forEach(([key, el]) => el.classList.toggle('on', key === viewOf[name]));
    fit();
  }
  show(art.dataset.show);
  new ResizeObserver(fit).observe(isl);
  if (still) return;

  const words = Object.fromEntries(Object.entries(views).map(([key, el]) => [key, splitWords(el.querySelector('.isl-text'))]));
  const clock = makeClock();
  const wait = (ms) => clock.wait(ms);
  const hold = (isHeld) => art.classList.toggle('held', isHeld);

  async function say(key, ms) {
    for (const word of words[key]) {
      word.classList.add('on');
      await wait(ms);
    }
  }
  async function film() {
    Object.values(words).flat().forEach((word) => word.classList.remove('on'));
    yes.classList.remove('picked');
    show('rest');
    await wait(1100);
    hold(true);
    await wait(260);
    show('ask');
    await wait(420);
    await say('ask', WORD_MS);
    await wait(260);
    hold(false);
    show('think');
    await wait(1300);
    show('confirm');
    await wait(200);
    await say('confirm', SAID_WORD_MS);
    await wait(900);
    hold(true);
    await wait(700);
    yes.classList.add('picked');
    await wait(240);
    hold(false);
    await wait(500);
    show('said');
    await wait(160);
    await say('said', SAID_WORD_MS);
    await wait(1900);
  }
  loopOnScreen(art, clock, film);
}

/* ---------- Away: agents carry on, then what you missed ---------- */

function initAway(art, still) {
  if (still) return;
  const tiles = [...art.querySelectorAll('.cover-mark [data-state]')];
  const working = art.querySelector('.js-cover-working');
  const parked = art.querySelector('.js-cover-parked');
  const clock = makeClock();
  const wait = (ms) => clock.wait(ms);

  function setTiles(states) {
    tiles.forEach((tile, i) => (tile.dataset.state = states[i]));
    working.textContent = String(states.filter((state) => state === 'working').length);
    parked.classList.toggle('off', !states.includes('needs'));
  }
  async function film() {
    art.dataset.scene = 'cover';
    setTiles(['working', 'working', 'working', 'working', 'working']);
    await wait(1900);
    setTiles(['done', 'working', 'working', 'working', 'working']);
    await wait(1500);
    setTiles(['done', 'working', 'working', 'needs', 'working']);
    await wait(1500);
    setTiles(['done', 'working', 'working', 'needs', 'done']);
    await wait(1900);
    art.classList.add('pressed');
    await wait(180);
    art.classList.remove('pressed');
    await wait(120);
    art.dataset.scene = 'report';
    await wait(5200);
  }
  loopOnScreen(art, clock, film);
}

/* ---------- the phone: a notification, a question, an answer ---------- */

function initPhone(art, still) {
  if (still) return;
  const options = [...art.querySelectorAll('.ask-option')];
  const title = art.querySelector('.js-app-title');
  const asking = title.textContent;
  const clock = makeClock();
  const wait = (ms) => clock.wait(ms);
  const pick = (value) => options.forEach((el) => el.classList.toggle('is-picked', el.dataset.option === value));
  async function press(name) {
    art.classList.add(name);
    await wait(170);
    art.classList.remove(name);
  }

  async function film() {
    pick('');
    title.textContent = asking;
    art.classList.remove('notified');
    art.dataset.scene = 'lock';
    await wait(1300);
    art.classList.add('notified');
    await wait(2300);
    await press('tap-push');
    await wait(80);
    art.dataset.scene = 'ask';
    await wait(2100);
    pick('10');
    await wait(1100);
    await press('tap-send');
    await wait(260);
    art.dataset.scene = 'sent';
    title.textContent = 'No questions';
    await wait(3600);
  }
  loopOnScreen(art, clock, film);
}

/* ---------- the urgent card: it comes up, and you type on ---------- */

function initUrgent(art, still) {
  if (still) return;
  const line = art.querySelector('.doc-text');
  const sentence = line.textContent;
  const clock = makeClock();
  const wait = (ms) => clock.wait(ms);

  async function film() {
    line.textContent = '';
    art.classList.remove('up');
    await wait(700);
    for (let i = 1; i <= sentence.length; i++) {
      line.textContent = sentence.slice(0, i);
      if (i === URGENT_AT) art.classList.add('up');
      await wait(LETTER_MS);
    }
    await wait(4200);
    art.classList.remove('up');
    await wait(900);
  }
  art.classList.remove('up');
  loopOnScreen(art, clock, film);
}

export function initNews() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const films = { '.voice-art': initVoice, '.away-art': initAway, '.phone-art': initPhone, '.urgent-art': initUrgent };
  for (const [selector, init] of Object.entries(films)) {
    const art = document.querySelector(selector);
    if (art) init(art, still);
  }
}
