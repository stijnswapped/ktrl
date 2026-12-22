// Lays tiles out the way Ktrl does (ui/src/lib/layout.ts), and moves them
// from one layout to the next. Places are shares of the area, so they hold at
// every width; a move starts from where a tile is on screen right now, so a
// click halfway never jumps.

const ASPECT = 1.6;
const SPOTLIGHT = 0.64;
const SIDE_BY_SIDE = 1.7; // wider than this, the large tile goes beside the others
const GAP = 8; // px; app.css gives each tile half of it as its margin
const MOVE_MS = 340;
const MOVE_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const isStill = () => motion.matches;

/** How many of `n` tiles go in each row of a `w` by `h` area. */
export function gridShape(n, w, h) {
  if (n <= 0) return [];
  const scored = Array.from({ length: n }, (_, i) => {
    const cols = i + 1;
    const side = Math.min(w / cols / ASPECT, h / Math.ceil(n / cols));
    return { cols, side };
  });
  const { cols } = scored.reduce((best, now) => (now.side > best.side + 1e-6 ? now : best));
  const rows = Math.ceil(n / cols);
  return Array.from({ length: rows }, (_, r) => (r === rows - 1 ? n - cols * (rows - 1) : cols));
}

/** Scrolls a tile's terminal to its last line. */
export function toNewest(tile) {
  const term = tile.querySelector('.term');
  if (term) term.scrollTop = term.scrollHeight;
}

/** The large tile's place, and what is left for the others. */
function splitArea(w, h) {
  const rest = 1 - SPOTLIGHT;
  return w > h * SIDE_BY_SIDE
    ? [{ x: 0, y: 0, w: SPOTLIGHT, h: 1 }, { x: SPOTLIGHT, y: 0, w: rest, h: 1 }]
    : [{ x: 0, y: 0, w: 1, h: SPOTLIGHT }, { x: 0, y: SPOTLIGHT, w: 1, h: rest }];
}

/** A place for each of `count` tiles, as shares of a `w` by `h` area. The first is the large one, if there is one. */
export function places(count, w, h, hasSpot = false) {
  const isSplit = hasSpot && count > 1;
  const [spot, area] = isSplit ? splitArea(w, h) : [null, { x: 0, y: 0, w: 1, h: 1 }];
  const perRow = gridShape(isSplit ? count - 1 : count, area.w * w, area.h * h);
  const cells = perRow.flatMap((n, row) =>
    Array.from({ length: n }, (_, col) => ({
      x: area.x + (col / n) * area.w,
      y: area.y + (row / perRow.length) * area.h,
      w: area.w / n,
      h: area.h / perRow.length,
    })),
  );
  return spot ? [spot, ...cells] : cells;
}

const share = (n) => `${(n * 100).toFixed(3)}%`;

function place(area, tiles, spot) {
  const ordered = spot ? [spot, ...tiles.filter((tile) => tile !== spot)] : tiles;
  const at = places(ordered.length, area.clientWidth, area.clientHeight, Boolean(spot));
  area.classList.add('placed');
  ordered.forEach((tile, i) => {
    const { x, y, w, h } = at[i];
    Object.assign(tile.style, {
      left: share(x),
      top: share(y),
      width: `calc(${share(w)} - ${GAP}px)`,
      height: `calc(${share(h)} - ${GAP}px)`,
    });
  });
}

/** Shows `tiles` in `area`, with `spot` large if given. Other tiles are hidden. */
export function arrange(area, tiles, spot = null) {
  const all = [...area.querySelectorAll(':scope > .tile')];
  const before = new Map(all.filter((t) => !t.hidden).map((t) => [t, t.getBoundingClientRect()]));
  all.forEach((t) => {
    t.getAnimations().filter((a) => a.id === 'move').forEach((a) => a.cancel());
    t.hidden = !tiles.includes(t);
  });
  place(area, tiles, spot);
  tiles.forEach(toNewest);
  if (isStill()) return;

  tiles.forEach((tile) => {
    const from = before.get(tile);
    const to = tile.getBoundingClientRect();
    const start = from
      ? {
          transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
        }
      : { transform: `translate(${to.width * 0.02}px, ${to.height * 0.02}px) scale(0.96)`, opacity: 0 };
    tile.animate([start, { transform: 'none', opacity: 1 }], { id: 'move', duration: MOVE_MS, easing: MOVE_EASE });
  });
}
