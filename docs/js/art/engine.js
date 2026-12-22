// Draws a grid of characters on a canvas, and lets it answer the pointer: in a
// soft circle around it the cells fill up (darker on light, brighter on dark),
// and the trail behind it fades out. It only runs while something changes.

const LEVELS = 10; // steps between a cell at rest and one right under the pointer
const RISE_MS = 60;
const FADE_MS = 420;
const RADIUS = { word: 0.13, min: 64, max: 150 };
const CORE = 1.45; // the middle of the circle is fully filled, its edge is soft
const STILL_BELOW = 0.004;
const LINE = { up: 1.02, all: 1.32 }; // JetBrains Mono, in em: where a line has its baseline
const MAX_DPR = 3;
const LIT_SIZE = 0.8; // a lit character is smaller than one at rest
const LIT = '--lit'; // a drawing that lights up has a second colour per kind: --lit, --lit-w …
const FIELD = 'f'; // cells of this kind only show near the pointer
const SHAPES = 'ktrl>/+=?#';

const KINDS = { '': '--art', t: '--text', i: '--a-i', f: '--a-f', w: '--a-w', n: '--a-n', d: '--a-d' };

/* ---------- one pointer for every drawing ---------- */

const pointer = { x: 0, y: 0, isHere: false };
const arts = new Set();
const wakeAll = () => arts.forEach((art) => art.wake());

function listen() {
  const to = (x, y) => {
    Object.assign(pointer, { x, y, isHere: true });
    wakeAll();
  };
  const gone = () => {
    pointer.isHere = false;
    wakeAll();
  };
  // Touch has its own events: they keep coming while the page scrolls, and
  // passive listeners never hold that scroll up.
  const mouse = (e) => e.pointerType !== 'touch' && to(e.clientX, e.clientY);
  addEventListener('pointermove', mouse, { passive: true });
  document.documentElement.addEventListener('pointerleave', (e) => e.pointerType !== 'touch' && gone());
  const touch = (e) => to(e.touches[0].clientX, e.touches[0].clientY);
  addEventListener('touchstart', touch, { passive: true });
  addEventListener('touchmove', touch, { passive: true });
  addEventListener('touchend', gone, { passive: true });
  addEventListener('touchcancel', gone, { passive: true });
  addEventListener('scroll', () => pointer.isHere && wakeAll(), { passive: true });
  // the colours come from the page, so a new theme means new cells
  const recolour = () => arts.forEach((art) => art.recolour());
  new MutationObserver(recolour).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour);
}

/* ---------- helpers ---------- */

const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const part = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c, alpha = 1) => `rgb(${c.join(' ')} / ${alpha})`;

function readColour(el, name) {
  const probe = document.createElement('i');
  probe.style.cssText = `position:absolute;color:var(${name})`;
  el.append(probe);
  const colour = getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number);
  probe.remove();
  return colour;
}

/** The cells of a drawing that is already in the page. */
export function readCells(pre) {
  const cells = [];
  let row = 0;
  let col = 0;
  pre.childNodes.forEach((node) => {
    const kind = node.className ?? '';
    [...node.textContent].forEach((ch) => {
      if (ch === '\n') {
        row += 1;
        col = 0;
        return;
      }
      if (ch !== ' ') cells.push({ row, col, ch, kind });
      col += 1;
    });
  });
  return cells;
}

/* ---------- a drawing ---------- */

/**
 * @param {HTMLElement} el the .art element
 * @param {object} options
 * @param {(p: number) => object[]} options.frame the cells at progress p
 * @param {() => object} options.grid cols, rows and the size of the drawing
 * @param {boolean} [options.fills] cells become solid blocks near the pointer
 * @param {boolean} [options.lights] cells get lighter and smaller near the pointer, and show their `lit` character
 */
export function createArt(el, { frame, grid, fills = false, lights = false }) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  el.append(canvas);

  let size = null;
  let colours = {};
  let sprites = new Map();
  let heat = new Float32Array(0);
  let cells = [];
  let progress = 1;
  let isVisible = false;
  let raf = 0;
  let last = 0;

  function recolour() {
    colours = Object.fromEntries(Object.entries(KINDS).map(([kind, name]) => [kind, readColour(el, name)]));
    colours.hot = readColour(el, '--art-hot');
    if (lights) Object.keys(KINDS).forEach((kind) => (colours[`lit${kind}`] = readColour(el, kind ? `${LIT}-${kind}` : LIT)));
    colours.paper = readColour(el, '--ground');
    sprites = new Map();
    wake();
  }

  function resize() {
    const next = grid();
    if (!next.width || !next.height) return;
    const dpr = Math.min(MAX_DPR, devicePixelRatio || 1);
    size = { ...next, dpr, cw: next.width / next.cols, rh: next.height / next.rows };
    canvas.width = Math.round(next.width * dpr);
    canvas.height = Math.round(next.height * dpr);
    if (heat.length !== next.cols * next.rows) heat = new Float32Array(next.cols * next.rows);
    cells = frame(progress);
    sprites = new Map();
    draw();
  }

  /** One character at one level, drawn once and then copied. */
  function sprite(ch, kind, level) {
    const key = `${ch}|${kind}|${level}`;
    if (sprites.has(key)) return sprites.get(key);
    const { cw, rh, dpr } = size;
    const t = level / LEVELS;
    const cell = document.createElement('canvas');
    cell.width = Math.ceil(cw * dpr);
    cell.height = Math.ceil(rh * dpr);
    const c = cell.getContext('2d');
    c.scale(dpr, dpr);
    const rest = colours[kind];
    const own = kind && kind !== 't' ? rest : colours.hot;
    const hot = lights ? colours[`lit${kind}`] : own;
    const blockShare = fills ? smooth(part(t, 0.2, 0.85)) : 0;
    if (blockShare) {
      const gap = Math.max(0.5, cw * 0.07);
      c.fillStyle = rgb(hot, blockShare);
      c.beginPath();
      c.roundRect(gap, gap, cw - 2 * gap, rh - 2 * gap, cw * 0.2);
      c.fill();
    }
    // on a block that is half full, the character turns to paper: in one step,
    // because halfway there it would have the colour of its block
    const isOnBlock = fills && blockShare > 0.5;
    const ink = isOnBlock ? colours.paper : mix(rest, hot, fills ? part(t, 0, 0.4) : t);
    c.fillStyle = rgb(ink);
    const em = cw / 0.6;
    const scale = lights ? 1 - (1 - LIT_SIZE) * t : 1;
    const baseline = (rh - LINE.all * em) / 2 + LINE.up * em;
    c.globalAlpha = kind === FIELD ? smooth(t) : 1;
    c.font = `${fills || lights ? 700 : 500} ${em * scale}px 'JetBrains Mono', monospace`;
    c.textAlign = 'center';
    // it shrinks towards its own middle
    c.fillText(ch, cw / 2, baseline - (1 - scale) * em * 0.36);
    sprites.set(key, cell);
    return cell;
  }

  function draw() {
    if (!size) return;
    const { cols, cw, rh, dpr } = size;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    cells.forEach(({ row, col, ch, lit, kind, alpha = 1 }) => {
      const level = Math.round(heat[row * cols + col] * LEVELS);
      if (alpha <= 0 || (kind === FIELD && !level)) return;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite(lit && level > LEVELS / 2 ? lit : ch, kind, level), Math.round(col * cw * dpr), Math.round(row * rh * dpr));
    });
  }

  /** Warms the cells near the pointer and cools the rest; true while it moves. */
  function warm(ms) {
    const { cols, cw, rh, width } = size;
    const box = canvas.getBoundingClientRect();
    const px = pointer.x - box.left;
    const py = pointer.y - box.top;
    const radius = Math.min(RADIUS.max, Math.max(RADIUS.min, width * RADIUS.word));
    const up = 1 - Math.exp(-ms / RISE_MS);
    const cool = 1 - Math.exp(-ms / FADE_MS);
    let isMoving = false;
    cells.forEach(({ row, col }) => {
      const i = row * cols + col;
      const far = pointer.isHere ? Math.hypot((col + 0.5) * cw - px, (row + 0.5) * rh - py) / radius : 1;
      const target = far < 1 ? smooth(Math.min(1, (1 - far) * CORE)) : 0;
      const gap = target - heat[i];
      if (Math.abs(gap) < STILL_BELOW) {
        heat[i] = target;
        return;
      }
      heat[i] += gap * (gap > 0 ? up : cool);
      isMoving = true;
    });
    return isMoving;
  }

  function tick(now) {
    raf = 0;
    if (!size || !isVisible || document.hidden) return;
    const isMoving = warm(Math.min(50, now - last || 16));
    last = now;
    draw();
    if (isMoving) raf = requestAnimationFrame(tick);
  }

  function wake() {
    if (raf || !size || !isVisible) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  const art = {
    wake,
    recolour,
    setProgress(p) {
      if (p === progress) return;
      progress = p;
      if (!size) return;
      cells = frame(p);
      wake();
    },
  };

  recolour();
  new ResizeObserver(resize).observe(el);
  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    wake();
  }).observe(el);
  document.addEventListener('visibilitychange', wake);
  if (!arts.size) listen();
  arts.add(art);
  el.classList.add('live');
  return art;
}

/** Cells that come in one after the other as p goes from 0 to 1, and leave the same way. */
export function appear(cells, cols, rows) {
  const SPREAD = 0.24;
  const timed = cells.map((cell, i) => ({
    ...cell,
    seed: i,
    from: (0.52 * (cell.col / cols) + 0.2 * (1 - cell.row / rows) + 0.28 * hash(i + 1)) * (1 - SPREAD),
  }));
  return (p) =>
    timed.map((cell) => {
      const alpha = Math.min(1, Math.max(0, (p - cell.from) / SPREAD));
      const ch = alpha < 0.7 ? SHAPES[(cell.seed + Math.floor(alpha * 8)) % SHAPES.length] : cell.ch;
      return { ...cell, ch, alpha };
    });
}
