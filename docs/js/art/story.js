// "From one message to done", as characters. frame(p) is the whole drawing at
// one moment, p from 0 to 1, so scrolling back simply runs it backwards.
// scripts/site-art.mjs puts STILL in the page for visitors without the script.

export const COLS = 46;
export const ROWS = 26;
export const STILL = 0.64; // one works, one asks, one is done

const MIDDLE = 22;
const BAR = 10;
const AGENTS = [
  { at: 0, repo: 'shop', task: 'flaky test', asks: 0.57, answered: 0.7, done: 0.81 },
  { at: 16, repo: 'api', task: 'max logins', done: 0.78 },
  { at: 32, repo: 'web', task: 'dark mode', done: 0.54 },
];
const START = 0.42;

const part = (p, from, to) => Math.min(1, Math.max(0, (p - from) / (to - from)));

function stateOf(agent, p) {
  if (p >= agent.done) return { kind: 'd', word: 'done' };
  if (agent.asks && p >= agent.asks && p < agent.answered) return { kind: 'n', word: 'needs you' };
  return { kind: 'w', word: 'working' };
}

function doneShare(agent, p) {
  if (!agent.asks) return part(p, START, agent.done);
  const beforeAsking = part(p, START, agent.asks) * 0.6;
  return beforeAsking + part(p, agent.answered, agent.done) * 0.4;
}

export function frame(p) {
  const cells = [];
  /** Writes text; between two moments it appears letter by letter. */
  const put = (row, col, text, kind, from, to) => {
    const shown = Math.ceil(text.length * part(p, from, to));
    [...text.slice(0, shown)].forEach((ch, i) => ch !== ' ' && cells.push({ row, col: col + i, ch, kind }));
  };
  const down = (row, cols, from, to, kind = '') => cols.forEach((col) => put(row, col, '|', kind, from, to));

  put(0, 0, '> fix the flaky test in shop, limit log-in', 't', 0.02, 0.1);
  put(1, 0, '  tries in api, and give web a dark mode', 't', 0.1, 0.18);

  down(2, [MIDDLE], 0.24, 0.25);
  down(3, [MIDDLE], 0.25, 0.26);
  put(4, 0, `+${'-'.repeat(MIDDLE - 1)}+${'-'.repeat(COLS - MIDDLE - 2)}+`, '', 0.26, 0.29);
  down(5, [0, COLS - 1], 0.28, 0.29);
  put(5, 2, 'orchestrator', 't', 0.28, 0.3);
  down(6, [0, COLS - 1], 0.29, 0.3);
  put(6, 2, 'three tasks, three repos, three agents', '', 0.3, 0.33);
  put(7, 0, '+-----+---------------+---------------+------+', '', 0.3, 0.33);
  const joints = AGENTS.map((a) => a.at + 6);
  down(8, joints, 0.34, 0.35);
  down(9, joints, 0.35, 0.36);

  AGENTS.forEach((agent, i) => {
    const from = 0.36 + i * 0.015;
    if (p < from) return;
    const { kind, word } = stateOf(agent, p);
    const line = (row, text, textKind = kind) => {
      down(row, [agent.at, agent.at + 13], from, from + 0.02, kind);
      put(row, agent.at + 2, text, textKind, from + 0.01, from + 0.04);
    };
    put(10, agent.at, '+-----+------+', kind, from, from + 0.02);
    line(11, agent.repo, 't');
    line(12, agent.task, '');
    const isAsking = kind === 'n';
    line(13, isAsking ? (p > 0.67 ? '> yes' : 'run 50x?') : '', 't');
    const full = Math.round(doneShare(agent, p) * BAR);
    line(14, '#'.repeat(full) + '.'.repeat(BAR - full));
    line(15, word);
    put(16, agent.at, '+-----+------+', kind, from + 0.01, from + 0.03);
  });

  down(17, joints, 0.83, 0.84, 'd');
  put(18, joints[0], `+${'-'.repeat(15)}`, 'd', 0.84, 0.88);
  [...`+${'-'.repeat(15)}`].forEach((ch, i) => put(18, joints[2] - i, ch, 'd', 0.84 + i * 0.0025, 0.8401 + i * 0.0025));
  put(18, MIDDLE, '+', 'd', 0.88, 0.8801);
  put(20, 0, '> ship it', 't', 0.885, 0.92);
  [19, 20, 21].forEach((row, i) => down(row, [MIDDLE], 0.92 + i * 0.01, 0.921 + i * 0.01, 'd'));
  put(22, MIDDLE, 'v', 'd', 0.95, 0.951);
  put(23, MIDDLE - 8, '+-------+-------+', 'd', 0.955, 0.965);
  put(24, MIDDLE - 8, '| main,  pushed |', 'd', 0.965, 0.98);
  put(25, MIDDLE - 8, '+---------------+', 'd', 0.975, 0.985);
  return cells;
}
