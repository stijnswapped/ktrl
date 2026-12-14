// The hero's demo: a scripted sketch of Ktrl at work. It plays only while on
// screen; with reduced motion it shows the finished state without moving.

// The stage is drawn at a fixed size and scaled to fit. CSS sets it (--dw), and a
// narrower one on phones, so the text stays readable there.
const DEFAULT_DESIGN_W = 1120;
const GAP = 10;
const PAD = 12;
const STRIP_H = 92;
const MAX_LINES = 40;
// One slow frame moves the film on by at most this much, so it never jumps.
const MAX_STEP_MS = 250;

const USER_ASK = 'fix the flaky checkout test in shop, and bump deps in api';

/** A clock that only runs while the demo is playing, so pausing freezes the film. */
function makeClock() {
  let playing = false;
  let now = 0;
  let last = 0;
  let raf = 0;
  let waiters = [];

  function tick(ts) {
    raf = 0;
    if (!playing) return;
    if (last) now += Math.min(ts - last, MAX_STEP_MS);
    last = ts;
    const due = waiters.filter((w) => w.at <= now);
    waiters = waiters.filter((w) => w.at > now);
    due.forEach((w) => w.resolve());
    raf = requestAnimationFrame(tick);
  }
  return {
    wait(ms) {
      return new Promise((resolve) => waiters.push({ at: now + ms, resolve }));
    },
    play() {
      if (playing) return;
      playing = true;
      last = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    },
    pause() {
      playing = false;
    },
  };
}

export function initDemo() {
  const demo = document.querySelector('.demo');
  if (!demo) return;
  const stage = demo.querySelector('.demo-stage');
  const tilesEl = demo.querySelector('.tiles');
  const orchTerm = demo.querySelector('.orch-term');
  const alertEl = demo.querySelector('.alert');
  const tiles = {
    shop: demo.querySelector('[data-agent="shop"]'),
    api: demo.querySelector('[data-agent="api"]'),
  };
  const rows = {
    shop: demo.querySelector('[data-row="shop"]'),
    api: demo.querySelector('[data-row="api"]'),
  };
  const groups = {
    needs: demo.querySelector('[data-group="needs"] .rows'),
    working: demo.querySelector('[data-group="working"] .rows'),
    done: demo.querySelector('[data-group="done"] .rows'),
  };
  const counts = {
    working: demo.querySelector('.c-working'),
    needs: demo.querySelector('.c-needs'),
    done: demo.querySelector('.c-done'),
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scale the fixed-size stage to the column width.
  const designWidth = () => parseFloat(getComputedStyle(stage).getPropertyValue('--dw')) || DEFAULT_DESIGN_W;
  new ResizeObserver(() => {
    stage.style.setProperty('--s', String(demo.clientWidth / designWidth()));
    // The tiles are sized in pixels, so a new stage size needs them placed again.
    if (tilesEl.dataset.layout && tilesEl.dataset.layout !== 'empty') layout(tilesEl.dataset.layout);
  }).observe(demo);

  /* ---- drawing helpers ---- */

  function line(term, text, cls = '') {
    const el = document.createElement('div');
    el.className = `ln ${cls}`.trim();
    el.textContent = text;
    term.appendChild(el);
    while (term.children.length > MAX_LINES) term.firstElementChild.remove();
    term.scrollTop = term.scrollHeight;
    return el;
  }
  function gap(term) {
    line(term, '', 'gap');
  }
  function termOf(name) {
    return tiles[name].querySelector('.term');
  }
  // What a fresh session prints first, so a new tile doesn't start blank.
  const SESSIONS = {
    shop: ['✻ Claude Code · ~/code/shop', '  worktree on ktrl/fix-flaky-checkout'],
    api: ['✻ Claude Code · ~/code/api', '  in place on main'],
  };
  function startSession(name) {
    tiles[name].classList.add('on');
    rows[name].classList.add('on');
    tiles[name].querySelector('.ago').textContent = '0m';
    for (const text of SESSIONS[name]) line(termOf(name), text, 'dim');
    gap(termOf(name));
  }
  function setCount(name, value) {
    const el = counts[name];
    const b = el.querySelector('b');
    if (b.textContent === String(value)) return;
    b.textContent = String(value);
    el.classList.toggle('on', value > 0);
    b.classList.remove('bump');
    void b.offsetWidth;
    b.classList.add('bump');
  }
  function setCounts(working, needs, done) {
    setCount('working', working);
    setCount('needs', needs);
    setCount('done', done);
  }
  // What each state's chip says, and how long the agent has been at it.
  const CHIPS = { working: ['Working', '1m'], needs: ['Needs you', '2m'], done: ['Done', '3m'] };
  function setState(name, state) {
    const [label, ago] = CHIPS[state] ?? ['', '0m'];
    tiles[name].dataset.state = state;
    tiles[name].querySelector('.state').textContent = label;
    if (state) tiles[name].querySelector('.ago').textContent = ago;
    // The sidebar row follows its agent into the matching group.
    const row = rows[name];
    row.dataset.state = state;
    if (state && row.parentElement !== groups[state]) {
      groups[state].appendChild(row);
      row.classList.remove('on');
      void row.offsetWidth;
      row.classList.add('on');
    }
  }

  // The app's tiler, cut down to the two layouts the film uses.
  function layout(kind) {
    tilesEl.dataset.layout = kind;
    const w = tilesEl.offsetWidth;
    const h = tilesEl.offsetHeight;
    const place = (tile, left, top, width, height) =>
      Object.assign(tile.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    if (kind === 'spot-shop') {
      place(tiles.shop, PAD, PAD, w - 2 * PAD, h - 2 * PAD - STRIP_H - GAP);
      place(tiles.api, PAD, h - PAD - STRIP_H, w - 2 * PAD, STRIP_H);
    } else {
      const half = (w - 2 * PAD - GAP) / 2;
      place(tiles.shop, PAD, PAD, half, h - 2 * PAD);
      place(tiles.api, PAD + half + GAP, PAD, half, h - 2 * PAD);
    }
  }

  function reset() {
    orchTerm.replaceChildren();
    line(orchTerm, '✻ Orchestrator · knows shop, api and web', 'dim');
    gap(orchTerm);
    for (const name of Object.keys(tiles)) {
      termOf(name).replaceChildren();
      tiles[name].classList.remove('on');
      rows[name].classList.remove('on');
      setState(name, '');
    }
    alertEl.classList.remove('on');
    setCounts(0, 0, 0);
    layout('empty');
    layout('two');
    tilesEl.dataset.layout = 'empty';
  }

  /* ---- the film ---- */

  const clock = makeClock();
  const wait = (ms) => clock.wait(ms);

  async function typeInto(el, text, perChar) {
    el.classList.add('cur');
    for (const ch of text) {
      el.textContent += ch;
      await wait(perChar);
    }
    el.classList.remove('cur');
  }

  async function film() {
    reset();
    await wait(900);
    const ask = line(orchTerm, '', 'you');
    await typeInto(ask, USER_ASK, 34);
    await wait(500);
    line(orchTerm, '⏺ On it. Two agents, one per repo:', 'tool');
    await wait(420);
    line(orchTerm, '  ⎿ spawn_agent  shop · fix-flaky-checkout  (worktree)', 'dim');
    tilesEl.dataset.layout = 'two';
    startSession('shop');
    setState('shop', 'working');
    setCounts(1, 0, 0);
    await wait(380);
    line(orchTerm, '  ⎿ spawn_agent  api · bump-deps  (in place)', 'dim');
    startSession('api');
    setState('api', 'working');
    setCounts(2, 0, 0);
    await wait(700);

    const shop = termOf('shop');
    const api = termOf('api');
    line(shop, '⏺ Read(tests/checkout.spec.ts)', 'blue');
    await wait(420);
    line(api, '⏺ Bash(pnpm outdated)', 'tool');
    await wait(380);
    line(api, '  ⎿ 16 packages behind', 'dim');
    await wait(360);
    line(shop, '⏺ Bash(pnpm test checkout --repeat 20)', 'tool');
    await wait(620);
    line(shop, '  ⎿ 3 failed · 17 passed', 'dim');
    await wait(340);
    line(api, '⏺ Bash(pnpm up --latest)', 'tool');
    await wait(520);
    line(shop, '⏺ The test races the payment mock.', 'blue');
    line(shop, '  Waiting for the intent instead.', '');
    await wait(560);
    line(shop, '⏺ Update(tests/checkout.spec.ts)', 'tool');
    line(shop, '  ⎿ +4 −2', 'dim');
    await wait(500);
    line(api, '  ⎿ 14 updated · 2 majors held back', 'dim');
    await wait(600);

    // shop needs you: its tile grows into the spotlight, an alert slides in.
    setState('shop', 'needs');
    setCounts(1, 1, 0);
    layout('spot-shop');
    gap(shop);
    const prompt = document.createElement('div');
    prompt.className = 'ln prompt';
    prompt.innerHTML =
      '<b>Bash command</b>\n  pnpm test checkout --repeat 50\n\nDo you want to proceed?\n<span class="pick">❯ 1. Yes</span>\n  2. Yes, and don’t ask again for pnpm test\n  3. No, tell Claude what to do differently';
    shop.appendChild(prompt);
    await wait(700);
    alertEl.classList.add('on');
    await wait(2600);

    // You answer: back to two tiles.
    alertEl.classList.remove('on');
    prompt.remove();
    line(shop, '⏺ Bash(pnpm test checkout --repeat 50)', 'tool');
    setState('shop', 'working');
    setCounts(2, 0, 0);
    layout('two');
    await wait(900);
    line(api, '⏺ Bash(pnpm test)', 'tool');
    await wait(700);
    line(api, '  ⎿ 212 passed', 'dim');
    await wait(500);
    line(api, '✓ Bumped 14 deps. Tests pass; 2 majors skipped.', 'summary');
    setState('api', 'done');
    setCounts(1, 0, 1);
    gap(orchTerm);
    line(orchTerm, '[ktrl] ✓ api · bump-deps finished: “Bumped 14 deps, tests pass, 2 majors skipped”', 'ktrl');
    await wait(1400);
    line(shop, '  ⎿ 50 passed', 'dim');
    await wait(500);
    line(shop, '✓ Fixed the race in the checkout test. 50/50 runs pass.', 'summary');
    setState('shop', 'done');
    setCounts(0, 0, 2);
    line(orchTerm, '[ktrl] ✓ shop · fix-flaky-checkout finished: “50/50 runs pass”', 'ktrl');
    await wait(900);
    gap(orchTerm);
    line(orchTerm, '⏺ Both done. The fix is on its own branch,', 'tool');
    line(orchTerm, '  and api is up to date. Merge and push?', '');
    await wait(5200);
  }

  // The finished state, for reduced motion.
  function finished() {
    reset();
    layout('two');
    tilesEl.dataset.layout = 'two';
    line(orchTerm, USER_ASK, 'you');
    line(orchTerm, '⏺ On it. Two agents, one per repo:', 'tool');
    line(orchTerm, '  ⎿ spawn_agent  shop · fix-flaky-checkout  (worktree)', 'dim');
    line(orchTerm, '  ⎿ spawn_agent  api · bump-deps  (in place)', 'dim');
    gap(orchTerm);
    line(orchTerm, '[ktrl] ✓ api · bump-deps finished', 'ktrl');
    line(orchTerm, '[ktrl] ✓ shop · fix-flaky-checkout finished', 'ktrl');
    gap(orchTerm);
    line(orchTerm, '⏺ Both done. Merge the fix and push?', 'tool');
    for (const [name, summary] of [
      ['shop', '✓ Fixed the race in the checkout test. 50/50 runs pass.'],
      ['api', '✓ Bumped 14 deps. Tests pass; 2 majors skipped.'],
    ]) {
      startSession(name);
      setState(name, 'done');
      line(termOf(name), summary, 'summary');
    }
    setCounts(0, 0, 2);
  }

  if (still) {
    finished();
    return;
  }

  let running = false;
  async function run() {
    if (running) return;
    running = true;
    for (;;) await film();
  }

  let onScreen = false;
  const sync = () => (onScreen && !document.hidden ? clock.play() : clock.pause());
  new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) void run();
      sync();
    },
    { threshold: 0.25 },
  ).observe(demo);
  document.addEventListener('visibilitychange', sync);
  reset();
}
