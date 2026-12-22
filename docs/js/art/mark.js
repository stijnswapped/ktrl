// The Ktrl mark in characters. Its box is 64 by 44 units (site/favicon.svg);
// a cell is 2/3 by 1 unit, so every pane, gap and margin lands on whole cells.
// The dense stem and the three lit panes draw the K; idle panes stay quiet.

export const COLS = 96;
export const ROWS = 44;
/** Room around it, in cells, for the characters that show near the pointer. */
export const BLEED = { cols: 12, rows: 6 };

// x, y, width and height in cells
const PANES = [
  { box: [0, 0, 30, 44], kind: '' },
  { box: [36, 0, 24, 12], kind: 'i' },
  { box: [36, 32, 24, 12], kind: 'i' },
  { box: [72, 16, 24, 12], kind: 'i' },
  { box: [36, 16, 30, 12], kind: 'w' },
  { box: [66, 0, 30, 12], kind: 'd' },
  { box: [66, 32, 30, 12], kind: 'n' },
];
// Round corners the way old terminal lettering made them, from the outside in.
// Each line is one row; the right side is its mirror image.
const SOLID = { fill: '8', top: ['  .od', ' d', 'd'], bottom: ['Y', ' Y', '  \'Y'] };
const QUIET = { fill: ':', top: ['  .', ' .', '.'], bottom: ['.', ' .', '  .'] };
const MIRROR = { d: 'b', Y: 'P' };

// What a pane says where the pointer lights it up.
const SAYS = { '': 'KTRL ', i: 'IDLE ', w: 'WORKING ', d: 'DONE ', n: 'NEEDS YOU ' };
const SAYS_SHIFT = 3; // each row starts a little further, like bricks

const FIELD = '.:+';
const FIELD_SHARE = 0.4;

const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function paneCells({ box: [x, y, width, height], kind }) {
  const { fill, top, bottom } = kind === 'i' ? QUIET : SOLID;
  return Array.from({ length: width * height }, (_, i) => {
    const row = Math.floor(i / width);
    const col = i % width;
    const edge = top[row] ?? bottom[row - (height - bottom.length)] ?? '';
    const left = edge[col];
    const right = edge[width - 1 - col];
    return { row: y + row, col: x + col, ch: left ?? MIRROR[right] ?? right ?? fill, kind };
  }).filter(({ ch }) => ch !== ' ');
}

export const markCells = () => PANES.flatMap(paneCells);

/** The same cells with room around them, what each one says when lit, and the faint characters in between. */
export function liveCells(cells) {
  const cols = COLS + 2 * BLEED.cols;
  const rows = ROWS + 2 * BLEED.rows;
  const own = cells.map((cell) => {
    const word = SAYS[cell.kind];
    return { ...cell, row: cell.row + BLEED.rows, col: cell.col + BLEED.cols, lit: word[(cell.col + cell.row * SAYS_SHIFT) % word.length] };
  });
  const taken = new Set(own.map(({ row, col }) => row * cols + col));
  const field = Array.from({ length: cols * rows }, (_, i) => i)
    .filter((i) => !taken.has(i) && hash(i + 7) < FIELD_SHARE)
    .map((i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      // it fades out towards the border, so the drawing has no visible edge
      const alpha = Math.min(1, (Math.min(col, cols - 1 - col) + 1) / BLEED.cols, (Math.min(row, rows - 1 - row) + 1) / BLEED.rows);
      return { row, col, alpha, ch: FIELD[Math.floor(hash(i) * FIELD.length)], kind: 'f' };
    });
  return { cells: [...field, ...own], cols, rows };
}
