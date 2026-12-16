import { initBlobs } from './blobs.js';
import { initDemo } from './demo.js';
import { initNews } from './new.js';
import { diskImage, getReleases, initStats } from './stats.js';

const THEME_KEY = 'ktrl-site-theme';
const STEP_MS = 6000;
const REVEAL_STAGGER_MS = 70;
const REVEAL_MAX_DELAY_MS = 350;
const TYPE_MS = 28;
const THEME_REVEAL_MS = 560;
// How long "control" and "ktrl" each stay before folding into the other.
const MORPH_HOLD_MS = 2600;

const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- theme ---------- */

const systemDark = matchMedia('(prefers-color-scheme: dark)');
const currentTheme = () => root.dataset.theme ?? (systemDark.matches ? 'dark' : 'light');

function labelToggles() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.querySelectorAll('.theme-toggle').forEach((b) => b.setAttribute('aria-label', `Switch to ${next} mode`));
}

/** A circle of the new theme grows out of the button you pressed. */
function initTheme() {
  labelToggles();
  systemDark.addEventListener('change', labelToggles);
  document.querySelectorAll('.theme-toggle').forEach((button) =>
    button.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      const apply = () => {
        root.dataset.theme = next;
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {
          /* private mode: the choice lasts this visit */
        }
        labelToggles();
      };
      if (still || !document.startViewTransition) {
        apply();
        return;
      }
      const box = button.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add('theme-switching');
      const transition = document.startViewTransition(apply);
      transition.ready
        .then(() =>
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
            { duration: THEME_REVEAL_MS, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', pseudoElement: '::view-transition-new(root)' },
          ),
        )
        .catch(() => {});
      transition.finished.finally(() => root.classList.remove('theme-switching'));
    }),
  );
}

/* ---------- the headline: control folds into ktrl and back ---------- */

function initMorph() {
  const word = document.querySelector('.morph');
  if (!word || still) return;
  // Give each part its real width, so the width can animate to and from 0.
  const parts = word.querySelectorAll('.m-drop, .m-grow');
  const measure = () =>
    parts.forEach((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      el.style.setProperty('--w', `${range.getBoundingClientRect().width}px`);
    });
  measure();
  new ResizeObserver(measure).observe(word.closest('h1'));
  let timer = 0;
  let onScreen = true;
  const schedule = () => {
    clearTimeout(timer);
    if (onScreen && !document.hidden) timer = setTimeout(flip, MORPH_HOLD_MS);
  };
  const flip = () => {
    word.classList.toggle('is-ktrl');
    schedule();
  };
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    schedule();
  }).observe(word);
  document.addEventListener('visibilitychange', schedule);
}

/* ---------- the pill takes over from the top bar ---------- */

function initPill() {
  const topbar = document.querySelector('.topbar');
  const pill = document.querySelector('.pill');
  if (!topbar || !pill) return;
  const focusables = pill.querySelectorAll('a, button');
  new IntersectionObserver(([entry]) => {
    const show = !entry.isIntersecting;
    pill.classList.toggle('show', show);
    pill.inert = !show;
    pill.setAttribute('aria-hidden', String(!show));
    focusables.forEach((el) => (show ? el.removeAttribute('tabindex') : el.setAttribute('tabindex', '-1')));
  }).observe(topbar);
}

/* ---------- reveal on scroll ---------- */

function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('revealed'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach((entry, i) => {
          entry.target.style.setProperty('--d', `${Math.min(i * REVEAL_STAGGER_MS, REVEAL_MAX_DELAY_MS)}ms`);
          entry.target.classList.add('revealed');
          io.unobserve(entry.target);
        });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  items.forEach((el) => io.observe(el));
}

/* ---------- how it works: steps that advance by themselves ---------- */

function initSteps() {
  const steps = document.querySelector('.steps');
  if (!steps) return;
  const tabs = [...steps.querySelectorAll('.step')];
  const scenes = [...steps.querySelectorAll('.scene')];
  const view = steps.querySelector('.step-view');
  const ask = steps.querySelector('.scene-ask');
  const askText = ask.querySelector('.ask-text');
  const fullAsk = askText.textContent;
  const ship = steps.querySelector('.scene-ship');
  const shipLabel = ship.querySelector('.ship-label');
  let current = 0;
  let timers = [];

  steps.style.setProperty('--step-ms', `${STEP_MS}ms`);
  steps.classList.toggle('manual', still);

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  const playScene = {
    0() {
      ask.classList.remove('sent');
      if (still) {
        askText.textContent = fullAsk;
        ask.classList.add('sent');
        return;
      }
      askText.textContent = '';
      [...fullAsk].forEach((_, i) => later(() => (askText.textContent = fullAsk.slice(0, i + 1)), 380 + i * TYPE_MS));
      later(() => ask.classList.add('sent'), 380 + fullAsk.length * TYPE_MS + 320);
    },
    1() {},
    2() {
      const phase = (name, label) => {
        ship.dataset.phase = name;
        shipLabel.textContent = label;
      };
      if (still) return phase('done', 'done');
      phase('working', 'working');
      later(() => phase('needs', 'needs you'), 1400);
      later(() => phase('done', 'done'), 3200);
    },
  };

  function select(i, focus = false) {
    current = i;
    timers.forEach(clearTimeout);
    timers = [];
    tabs.forEach((tab, j) => {
      const on = j === i;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      tab.classList.remove('running');
    });
    scenes.forEach((scene, j) => scene.classList.toggle('on', j === i));
    view.setAttribute('aria-labelledby', tabs[i].id);
    if (focus) tabs[i].focus();
    playScene[i]();
    if (still) return;
    void tabs[i].offsetWidth; // restart the progress bar
    tabs[i].classList.add('running');
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.querySelector('.progress b').addEventListener('animationend', (e) => {
      if (e.animationName === 'progress' && i === current) select((i + 1) % tabs.length);
    });
  });
  steps.querySelector('.step-list').addEventListener('keydown', (e) => {
    const n = tabs.length;
    const to = { ArrowDown: current + 1, ArrowRight: current + 1, ArrowUp: current - 1, ArrowLeft: current - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select((to + n) % n, true);
  });

  // Hold still while it's off screen, the tab is hidden, or you're reading it.
  let onScreen = false;
  let hovered = false;
  let focused = false;
  const sync = () => steps.classList.toggle('paused', !onScreen || document.hidden || hovered || focused);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }, { threshold: 0.3 }).observe(steps);
  document.addEventListener('visibilitychange', sync);
  steps.addEventListener('pointerenter', (e) => {
    hovered = e.pointerType === 'mouse';
    sync();
  });
  steps.addEventListener('pointerleave', () => {
    hovered = false;
    sync();
  });
  steps.addEventListener('focusin', () => {
    focused = steps.matches(':focus-visible, :has(:focus-visible)');
    sync();
  });
  steps.addEventListener('focusout', (e) => {
    focused = steps.contains(e.relatedTarget) && focused;
    sync();
  });

  sync();
  select(0);
}

/* ---------- feature art plays only while on screen ---------- */

function initFeatures() {
  const io = new IntersectionObserver((entries) =>
    entries.forEach((e) => e.target.classList.toggle('in-view', e.isIntersecting)),
  );
  document.querySelectorAll('.feature').forEach((el) => io.observe(el));
}

/* ---------- FAQ ---------- */

function initFaq() {
  document.querySelectorAll('.qa').forEach((qa, i) => {
    const button = qa.querySelector('button');
    const answer = qa.querySelector('.answer');
    answer.id = `faq-${i + 1}`;
    button.setAttribute('aria-controls', answer.id);
    button.addEventListener('click', () => {
      const open = !qa.classList.contains('open');
      qa.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
    });
  });
}

/* ---------- footer download menu ---------- */

function initSplitMenu() {
  const more = document.querySelector('.split-more');
  const menu = document.querySelector('.split-menu');
  if (!more || !menu) return;
  const setOpen = (open) => {
    menu.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
  };
  more.addEventListener('click', () => {
    const open = menu.hidden;
    setOpen(open);
    if (open) menu.querySelector('a').focus();
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !more.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || menu.hidden) return;
    setOpen(false);
    more.focus();
  });
  menu.addEventListener('focusout', (e) => {
    if (!menu.contains(e.relatedTarget) && e.relatedTarget !== more) setOpen(false);
  });
}

/* ---------- download links point at the newest disk image ---------- */

async function initDownloads() {
  let releases;
  try {
    releases = await getReleases();
  } catch {
    return; // the links already point at the latest release page
  }
  const latest = releases.find((r) => diskImage(r));
  const dmg = diskImage(latest);
  if (!dmg || !dmg.url.startsWith('https://')) return;
  document.querySelectorAll('.js-download').forEach((a) => (a.href = dmg.url));
  document.querySelectorAll('.js-latest-link').forEach((a) => (a.href = latest.url));
  const mb = (dmg.size / 1_000_000).toFixed(dmg.size < 10_000_000 ? 1 : 0);
  const line = document.querySelector('.js-release-line');
  if (line) line.textContent = `Free · ${latest.tag} · ${mb} MB · macOS 12 or later · Apple Silicon and Intel`;
}

/* ---------- start ---------- */

function run(name, fn) {
  try {
    const result = fn();
    if (result instanceof Promise) result.catch((err) => console.warn(`${name}:`, err));
  } catch (err) {
    console.warn(`${name}:`, err);
  }
}

run('theme', initTheme);
run('morph', initMorph);
run('pill', initPill);
run('reveal', initReveal);
run('blobs', initBlobs);
run('demo', initDemo);
run('steps', initSteps);
run('news', initNews);
run('features', initFeatures);
run('faq', initFaq);
run('menu', initSplitMenu);
run('stats', initStats);
run('downloads', initDownloads);
