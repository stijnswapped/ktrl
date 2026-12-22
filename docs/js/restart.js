// Ktrl restarts and its agents come back. The words on the card and in the
// terminals are the app's own (ui/src/lib/restart.ts, crates/ktrl-core/src/restart/).

import { isStill, toNewest } from './tiles.js';

const CLOSED_MS = 1100;
const SECOND_AFTER_MS = 450; // the second agent comes a little later
const ANSWER_AFTER_MS = 900;

const SAYS = {
  update: 'After an update they come back by themselves.',
  ask: 'After you quit, or after a crash, Ktrl asks first.',
  notNow: 'Ktrl asks again the next time it starts. Their work is still in its folder and on its branch.',
  back: 'Both agents are back, in the same conversation.',
};

export function initRestart() {
  const root = document.querySelector('.restart');
  const says = root.querySelector('.js-rs-says');
  const card = root.querySelector('.rs-card');
  const tiles = [...root.querySelectorAll('.tile')];
  let run = 0; // pressing a button again takes over from what was going on

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, isStill() ? 0 : ms));
  const setNow = (now) => {
    root.dataset.now = now;
    card.inert = now !== 'ask';
  };
  const show = (tile, lines) => {
    tile.querySelectorAll('.t-back').forEach((line, i) => (line.hidden = i >= lines));
    toNewest(tile);
  };

  async function bringBack(id, words) {
    tiles.forEach((tile) => {
      show(tile, 1);
      tile.classList.add('gone');
    });
    setNow('open');
    says.textContent = words;
    for (const tile of tiles) {
      tile.classList.remove('gone');
      await wait(SECOND_AFTER_MS);
      if (id !== run) return;
    }
    await wait(ANSWER_AFTER_MS);
    if (id === run) tiles.forEach((tile) => show(tile, 2));
  }

  async function restart(isUpdate) {
    const id = ++run;
    setNow('closed');
    says.textContent = '';
    await wait(CLOSED_MS);
    if (id !== run) return;
    if (isUpdate) return bringBack(id, SAYS.update);
    setNow('ask');
    says.textContent = SAYS.ask;
  }

  root.querySelector('.js-rs-update').addEventListener('click', () => restart(true));
  root.querySelector('.js-rs-quit').addEventListener('click', () => restart(false));
  root.querySelector('.js-rs-bring').addEventListener('click', () => {
    root.querySelector('.js-rs-quit').focus({ preventScroll: true });
    bringBack(++run, SAYS.back);
  });
  root.querySelector('.js-rs-later').addEventListener('click', () => {
    root.querySelector('.js-rs-quit').focus({ preventScroll: true });
    setNow('closed');
    says.textContent = SAYS.notNow;
  });

  // without this script the page shows how it ends; with it, how it begins
  tiles.forEach((tile) => show(tile, 0));
}
