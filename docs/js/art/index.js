// Puts the drawings on the page and ties two of them to the scroll position.
import { appear, createArt, readCells } from './engine.js';
import { BLEED, liveCells } from './mark.js';
import { COLS, ROWS, frame } from './story.js';

const clamp = (n) => Math.min(1, Math.max(0, n));

/** Calls back with the scroll position, at most once a frame. */
function onScroll(update) {
  let raf = 0;
  const ask = () => {
    raf ||= requestAnimationFrame(() => {
      raf = 0;
      update();
    });
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
}

function preGrid(el, cols, rows) {
  const pre = el.querySelector('pre');
  return () => ({ cols, rows, width: pre.offsetWidth, height: pre.offsetHeight });
}

function sizeOf(el) {
  const { cols, rows } = el.querySelector('pre').dataset;
  return [Number(cols), Number(rows)];
}

function drawn(name, options) {
  const el = document.querySelector(`[data-art='${name}']`);
  const [cols, rows] = sizeOf(el);
  const cells = readCells(el.querySelector('pre'));
  return { el, art: createArt(el, { frame: options.appears ? appear(cells, cols, rows) : () => cells, grid: preGrid(el, cols, rows), fills: options.fills }) };
}

/** The logo: its canvas is larger than its text, for the characters around it (art.css). */
function initMark() {
  const el = document.querySelector("[data-art='mark']");
  const pre = el.querySelector('pre');
  const { cells, cols, rows } = liveCells(readCells(pre));
  const grid = () => {
    const [width, height] = [pre.offsetWidth, pre.offsetHeight];
    return { cols, rows, width: (width * cols) / (cols - 2 * BLEED.cols), height: (height * rows) / (rows - 2 * BLEED.rows) };
  };
  createArt(el, { frame: () => cells, grid, lights: true });
}

/** What is still to come is there already, very lightly. */
const outline = frame(1).map((cell) => ({ ...cell, kind: '', alpha: 0.22 }));
function withOutline(p) {
  const now = frame(p);
  const taken = new Set(now.map(({ row, col }) => row * COLS + col));
  return [...outline.filter(({ row, col, ch }) => !taken.has(row * COLS + col) && '+-|v'.includes(ch)), ...now];
}

function initStory() {
  const el = document.querySelector("[data-art='story']");
  const list = document.querySelector('.steps');
  const steps = [...list.children];
  const stacked = matchMedia('(max-width: 699px)'); // as in art.css
  const art = createArt(el, { frame: withOutline, grid: preGrid(el, COLS, ROWS) });
  onScroll(() => {
    const box = list.getBoundingClientRect();
    const eye = innerHeight * (stacked.matches ? 0.92 : 0.62);
    const p = clamp((eye - box.top) / box.height);
    art.setProgress(p);
    const now = Math.min(steps.length - 1, Math.floor(p * steps.length));
    steps.forEach((step, i) => step.classList.toggle('on', i === now));
  });
}

/** The big word and the Mac come together as they scroll in. */
function followScroll({ el, art }) {
  onScroll(() => {
    const box = el.getBoundingClientRect();
    if (!box.height) return;
    const end = innerHeight - 40 - box.height; // all of it in view
    art.setProgress(clamp((innerHeight - box.top) / (innerHeight - Math.max(end, innerHeight * 0.2))));
  });
}

export async function initArt() {
  // The finished drawing is already there as text: that is the still version.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  await Promise.all([document.fonts.load("700 16px 'JetBrains Mono'"), document.fonts.load("500 16px 'JetBrains Mono'"), document.fonts.ready]);
  initMark();
  initStory();
  followScroll(drawn('mac', { appears: true }));
  followScroll(drawn('word', { appears: true, fills: true }));
  followScroll(drawn('word-small', { appears: true, fills: true }));
}
