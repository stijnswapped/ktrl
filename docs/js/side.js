// Blue: choose how many agents run, and click one to make it large.

import { arrange } from './tiles.js';

export function initSide() {
  const area = document.querySelector('.side-tiles');
  const tiles = [...area.querySelectorAll('.tile')];
  const counts = [...document.querySelectorAll('.count button')];
  let count = tiles.filter((tile) => !tile.hidden).length;
  let large = null;

  function show() {
    if (large && tiles.indexOf(large) >= count) large = null;
    arrange(area, tiles.slice(0, count), count > 1 ? large : null);
    counts.forEach((button, i) => button.setAttribute('aria-pressed', String(i + 1 === count)));
    tiles.forEach((tile) => tile.querySelector('.title').setAttribute('aria-pressed', String(tile === large)));
  }

  counts.forEach((button, i) =>
    button.addEventListener('click', () => {
      count = i + 1;
      show();
    }),
  );
  tiles.forEach((tile) =>
    tile.querySelector('.title').addEventListener('click', () => {
      large = large === tile ? null : tile;
      show();
    }),
  );
  let width = area.clientWidth;
  new ResizeObserver(() => {
    if (area.clientWidth === width) return;
    width = area.clientWidth;
    show();
  }).observe(area);
  show();
}
