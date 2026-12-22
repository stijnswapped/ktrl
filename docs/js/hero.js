// The first screen: Ktrl with four agents, and the first one waiting for an
// answer. The visitor answers, twice, and says "ship it"; then it starts over.

import { arrange, isStill, toNewest } from './tiles.js';

const CHIP = { working: 'Working', needs: 'Needs you', done: 'Done' };
const ORDER = ['shop', 'login', 'web', 'deps'];
const TITLE = { shop: 'Flaky checkout test', login: 'Login rate limit', web: 'Dark mode', deps: 'Bump dependencies' };

export function initHero() {
  const root = document.querySelector('.hero-app');
  const area = root.querySelector('.hero-tiles');
  const orch = root.querySelector('.js-orch');
  const typed = root.querySelector('.js-typed');
  const send = root.querySelector('.js-send');
  const hint = root.querySelector('.js-hint');
  const live = root.querySelector('.js-live');
  const tiles = Object.fromEntries(ORDER.map((id) => [id, area.querySelector(`[data-agent="${id}"]`)]));
  const rows = Object.fromEntries(ORDER.map((id) => [id, root.querySelector(`[data-row="${id}"]`)]));
  const empty = area.querySelector('.tiles-empty');
  const request = orch.querySelector('.t-you').textContent;
  const firstAsk = tiles.shop.querySelector('.ask').cloneNode(true);
  const placeholder = typed.textContent;
  let run = 0; // a new run makes the waits of the old one stop

  /* ---------- small helpers ---------- */

  const wait = (ms) => {
    const mine = run;
    return new Promise((resolve) => setTimeout(() => mine === run && resolve(), isStill() ? Math.min(ms, 300) : ms));
  };

  function line(parent, kind, text) {
    const p = document.createElement('p');
    p.className = `${kind} t-new`;
    p.textContent = text;
    parent.appendChild(p);
    return p;
  }
  function print(id, kind, text) {
    line(tiles[id].querySelector('.term'), kind, text);
    toNewest(tiles[id]);
  }
  function tell(text) {
    line(orch, 't-say', text);
    orch.scrollTo({ top: orch.scrollHeight, behavior: isStill() ? 'auto' : 'smooth' });
  }
  const say = (text) => (live.textContent = text);

  function setHint(text, tone) {
    hint.textContent = text;
    hint.previousElementSibling.className = `dot ${tone}`;
  }

  function setState(id, state, label = '', text = '') {
    const tile = tiles[id];
    tile.dataset.state = state;
    tile.querySelector('.chip').textContent = CHIP[state];
    const banner = tile.querySelector('.banner');
    banner.replaceChildren(Object.assign(document.createElement('b'), { textContent: label }), Object.assign(document.createElement('span'), { textContent: text }));
    const group = root.querySelector(`[data-group="${state}"]`);
    group.appendChild(rows[id]);
    root.querySelectorAll('.p-group').forEach((g) => (g.querySelector('.n').textContent = g.querySelectorAll('.p-row').length));
  }

  const show = (ids, spot = null) => {
    empty.hidden = ids.length > 0;
    arrange(area, ids.map((id) => tiles[id]), spot && tiles[spot]);
  };

  function ask(id, node, onAnswer) {
    tiles[id].querySelector('.term').appendChild(node);
    node.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const hadFocus = node.contains(document.activeElement);
      node.remove();
      if (hadFocus) root.querySelector('.hero-win').focus({ preventScroll: true });
      onAnswer(button.dataset.answer);
    });
  }

  /** The button beside the message field, with the words it will send. */
  function offer(text, onSend) {
    typed.textContent = text;
    typed.classList.add('has-text');
    send.textContent = 'Send';
    send.hidden = false;
    send.onclick = () => {
      send.hidden = true;
      typed.textContent = placeholder;
      typed.classList.remove('has-text');
      root.querySelector('.hero-win').focus({ preventScroll: true });
      onSend();
    };
  }

  /* ---------- the story ---------- */

  async function shopAnswered(answer) {
    setHint('It goes on right away. The others never stopped.', 'working');
    setState('shop', 'working');
    say('Flaky checkout test goes on working.');
    show(ORDER);
    if (answer === 'no') {
      print('shop', 't-you', 'skip the repeat, explain the fix');
      await wait(1300);
      print('shop', 't-say', 'The total was read after the cart was emptied. It is read first now.');
      await wait(500);
      setState('shop', 'done', 'Done', 'Total is read before the cart empties');
      tell('Flaky checkout test is done. The fix is small, but the test did not run 50 times. Worth a look.');
    } else {
      print('shop', 't-run', 'Bash(pnpm test checkout --repeat 50)');
      await wait(1500);
      print('shop', 't-out', '50 of 50 passed');
      await wait(600);
      setState('shop', 'done', 'Done', 'Fixed the race, 50 of 50 runs pass');
      tell('Flaky checkout test is done: it was a race with the empty cart. 50 of 50 runs pass.');
    }
    await wait(1100);
    loginAsks();
  }

  function loginAsks() {
    setState('login', 'needs', 'Question', 'How many tries before a login is blocked?');
    const node = document.createElement('div');
    node.className = 'ask t-new';
    node.innerHTML =
      '<p>How many tries before a login is blocked?</p><button type="button" data-answer="5">1. 5 tries: safer, a few more resets</button><button type="button" data-answer="10">2. 10 tries: friendlier to typos</button>';
    ask('login', node, loginAnswered);
    show(ORDER, 'login');
    setHint('Now api has a question. Its tile grows.', 'needs');
    say('Login rate limit needs you: How many tries before a login is blocked?');
  }

  async function loginAnswered(tries) {
    setHint('Green is done. Nothing left to answer.', 'working');
    setState('login', 'working');
    print('login', 't-run', `Update(src/auth/limits.ts): ${tries} tries`);
    show(ORDER);
    await wait(1200);
    setState('web', 'done', 'Done', 'Follows the system, or your choice');
    print('web', 't-say', 'Every page has a dark mode now.');
    await wait(900);
    print('login', 't-out', '31 passed');
    setState('login', 'done', 'Done', `Blocks a login after ${tries} tries`);
    await wait(500);
    tell('All four are done and nothing is merged yet. Have a look, or say “ship it”.');
    setHint('All done. Tell the orchestrator to ship it.', 'done');
    say('All four agents are done.');
    offer('ship it', ship);
  }

  async function ship() {
    line(orch, 't-you', 'ship it');
    tell('Merging three branches, and committing the new dependencies in api.');
    setHint('It merges and pushes because you said so.', 'done');
    await wait(1500);
    tell('Merged and pushed. I closed the agents and removed their worktrees.');
    ORDER.forEach((id) => rows[id].remove());
    root.querySelectorAll('.p-group .n').forEach((n) => (n.textContent = '0'));
    show([]);
    say('Everything is merged and pushed.');
    await wait(900);
    setHint('That was one message. Send it again to see how it starts.', 'working');
    offer(request, start);
  }

  async function start() {
    run += 1;
    orch.replaceChildren();
    line(orch, 't-you', request);
    setHint('One message, four agents.', 'working');
    ORDER.forEach((id) => tiles[id].querySelector('.term').replaceChildren());
    await wait(700);
    tell('Four tasks in three repos. I’ll start an agent for each.');
    for (let i = 0; i < ORDER.length; i++) {
      await wait(420);
      setState(ORDER[i], 'working');
      print(ORDER[i], 't-say', `On it: ${TITLE[ORDER[i]].toLowerCase()}.`);
      show(ORDER.slice(0, i + 1));
    }
    say('Four agents are working.');
    await wait(1500);
    print('web', 't-run', 'Update(src/theme.css)');
    print('login', 't-run', 'Read(src/auth/login.ts)');
    await wait(900);
    print('deps', 't-out', '214 passed');
    setState('deps', 'done', 'Done', '14 updated, tests pass');
    tell('Bump dependencies is done: 14 updated, tests pass.');
    await wait(1000);
    shopAsks();
  }

  function shopAsks() {
    print('shop', 't-say', 'The test fails when the cart empties before the total is read. I changed the order.');
    ask('shop', firstAsk.cloneNode(true), shopAnswered);
    setState('shop', 'needs', 'Permission', 'Bash: pnpm test checkout --repeat 50');
    show(ORDER, 'shop');
    setHint('The amber tile is waiting for you. Pick an answer.', 'needs');
    say('Flaky checkout test needs you: may it run a command?');
  }

  /* ---------- begin where the page already is ---------- */

  root.querySelector('.hero-win').tabIndex = -1;
  const first = tiles.shop.querySelector('.ask');
  first.remove();
  ask('shop', first, shopAnswered);
  toNewest(tiles.shop);
  orch.scrollTop = orch.scrollHeight;

  // 1, 2 or 3 picks an answer, as in a terminal, while the sketch is in view.
  let inView = false;
  new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), { threshold: 0.4 }).observe(area);
  document.addEventListener('keydown', (e) => {
    if (!inView || e.metaKey || e.ctrlKey || e.altKey || !/^[1-3]$/.test(e.key)) return;
    if (e.target.closest?.('input, textarea, dialog')) return;
    area.querySelectorAll('.ask button')[Number(e.key) - 1]?.click();
  });

  // Other shapes of the area need other rows: a phone on its side, a resize.
  let width = area.clientWidth;
  new ResizeObserver(() => {
    if (area.clientWidth === width) return;
    width = area.clientWidth;
    const shown = ORDER.filter((id) => !tiles[id].hidden);
    const spot = shown.find((id) => tiles[id].dataset.state === 'needs');
    if (shown.length) show(shown, spot);
  }).observe(area);
}
