import { initArt } from './art/index.js';
import { initBoard } from './board.js';
import { initCrew } from './crew.js';
import { initDownload } from './download.js';
import { initHero } from './hero.js';
import { initNeeds } from './needs.js';
import { initNight } from './night.js';
import { initPalette } from './palette.js';
import { initRestart } from './restart.js';
import { initScroll } from './scroll.js';
import { initShots } from './shots.js';
import { initSide } from './side.js';

const THEME_KEY = 'ktrl-site-theme';
const root = document.documentElement;

function initTheme() {
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const button = document.querySelector('.theme-toggle');
  const current = () => root.dataset.theme ?? (systemDark.matches ? 'dark' : 'light');
  const other = () => (current() === 'dark' ? 'light' : 'dark');
  const label = () => button.setAttribute('aria-label', `Switch to ${other()} mode`);
  label();
  systemDark.addEventListener('change', label);
  button.addEventListener('click', () => {
    root.dataset.theme = other();
    try {
      localStorage.setItem(THEME_KEY, root.dataset.theme);
    } catch {
      /* private mode: the choice lasts this visit */
    }
    label();
  });
}

/** The bar gets a line once you scroll, and its logo lights the pane of the section you're in. */
function initBar() {
  const bar = document.querySelector('.bar');
  new IntersectionObserver(([entry]) => bar.classList.toggle('stuck', !entry.isIntersecting)).observe(document.querySelector('#top'));

  const middle = { rootMargin: '-45% 0px -55% 0px' };
  const lit = new IntersectionObserver((entries) => {
    const now = entries.find((e) => e.isIntersecting);
    if (now) bar.dataset.lit = now.target.dataset.lit ?? '';
  }, middle);
  document.querySelectorAll('main > section').forEach((section) => lit.observe(section));

  const menu = document.querySelector('.menu');
  menu.addEventListener('click', (e) => e.target.closest('a') && (menu.open = false));
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });
  document.addEventListener('pointerdown', (e) => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
}

/** A link to one question opens it. */
function initQuestionLinks() {
  const openTarget = () => {
    const qa = location.hash && document.querySelector(`.qa${CSS.escape(location.hash).replace(/^\\#/, '#')}`);
    if (qa) qa.open = true;
  };
  addEventListener('hashchange', openTarget);
  openTarget();
}

/** One sketch that fails must not take the others with it. */
function run(name, start) {
  const failed = (err) => console.warn(`${name}:`, err);
  try {
    Promise.resolve(start()).catch(failed);
  } catch (err) {
    failed(err);
  }
}

run('scroll', initScroll);
run('theme', initTheme);
run('bar', initBar);
run('hero', initHero);
run('side', initSide);
run('needs', initNeeds);
run('night', initNight);
run('board', initBoard);
run('restart', initRestart);
run('crew', initCrew);
run('shots', initShots);
run('art', initArt);
run('questions', initQuestionLinks);
run('palette', initPalette);
run('download', initDownload);
