import { hashSeed } from '@uou-ballon/engine';
import { CREST_ART } from './crestArt';
import {
  luminance,
  makeGrid,
  outlinedArt,
  rowsToRuns,
  runs,
  shade,
  type Run,
} from './grid';

export const CREST_SIZE = 16;

const SHAPES: readonly (readonly string[])[] = [
  [
    '................',
    '..############..',
    '..############..',
    '..############..',
    '..############..',
    '..############..',
    '..############..',
    '..############..',
    '..############..',
    '..############..',
    '...##########...',
    '...##########...',
    '....########....',
    '.....######.....',
    '......####......',
    '................',
  ],
  [
    '................',
    '.....######.....',
    '...##########...',
    '..############..',
    '..############..',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '..############..',
    '..############..',
    '...##########...',
    '.....######.....',
    '................',
  ],
  [
    '................',
    '...##########...',
    '..############..',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '..############..',
    '...##########...',
    '................',
  ],
  [
    '................',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '.##############.',
    '..############..',
    '..############..',
    '...##########...',
    '...##########...',
    '....########....',
    '.....######.....',
    '......####......',
    '.......##.......',
    '................',
  ],
];

type Pattern =
  | 'solid'
  | 'trim'
  | 'chief'
  | 'vstripes'
  | 'hoops'
  | 'halves'
  | 'sash'
  | 'quarters'
  | 'chevron';

const PATTERNS: readonly Pattern[] = [
  'solid',
  'trim',
  'chief',
  'vstripes',
  'hoops',
  'halves',
  'sash',
  'quarters',
  'chevron',
  'solid',
  'trim',
  'chief',
];

const ICONS: readonly (readonly string[])[] = [
  ['..#..', '.###.', '#####', '.###.', '.#.#.'],
  ['..#..', '.###.', '#####', '.###.', '..#..'],
  ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  ['...#.', '..##.', '.###.', '.##..', '.#...'],
  ['#.#.#', '#####', '#####', '.###.', '.....'],
];

function inside(shape: readonly string[], x: number, y: number): boolean {
  return shape[y]?.[x] === '#';
}

function fillOf(
  pattern: Pattern,
  x: number,
  y: number,
  p: string,
  s: string,
): string {
  switch (pattern) {
    case 'vstripes':
      return Math.floor(x / 2) % 2 === 1 ? s : p;
    case 'hoops':
      return Math.floor((y - 1) / 2) % 2 === 1 ? s : p;
    case 'halves':
      return x < 8 ? p : s;
    case 'sash':
      return Math.abs(x - y) <= 1 ? s : p;
    case 'quarters':
      return x < 8 !== y < 8 ? s : p;
    case 'chevron': {
      const v = y + Math.abs(x - 7.5) - 0.5;
      return v >= 8 && v < 10 ? s : p;
    }
    case 'chief':
      return y <= 4 ? s : p;
    default:
      return p;
  }
}

const cache = new Map<string, Run[]>();

export function crestRuns(key: string, p: string, s: string): Run[] {
  const art = CREST_ART[key];
  const id = art ? key : `${key}|${p}|${s}`;
  const hit = cache.get(id);
  if (hit) return hit;
  if (art) {
    const out = art.outline
      ? outlinedArt(art.rows, art.pal, 0, art.outline).runs
      : rowsToRuns(art.rows, art.pal);
    cache.set(id, out);
    return out;
  }
  const h = hashSeed(`crest:${key}`);
  const shape = SHAPES[h % SHAPES.length];
  const pattern = PATTERNS[(h >>> 3) % PATTERNS.length];
  const lp = luminance(p);
  const outline = lp < 0.12 ? '#0B0D0C' : shade(p, -0.62);
  const g = makeGrid(CREST_SIZE, CREST_SIZE);
  const edge = (x: number, y: number) =>
    inside(shape, x, y) &&
    (!inside(shape, x - 1, y) ||
      !inside(shape, x + 1, y) ||
      !inside(shape, x, y - 1) ||
      !inside(shape, x, y + 1));

  for (let y = 0; y < CREST_SIZE; y += 1) {
    for (let x = 0; x < CREST_SIZE; x += 1) {
      if (inside(shape, x, y)) {
        let c = fillOf(pattern, x, y, p, s);
        if (pattern === 'trim' && !edge(x, y)) {
          const nearEdge =
            edge(x - 1, y) ||
            edge(x + 1, y) ||
            edge(x, y - 1) ||
            edge(x, y + 1);
          if (nearEdge) c = s;
        }
        if (!inside(shape, x, y - 1) || !inside(shape, x - 1, y))
          c = shade(c, 0.2);
        else if (!inside(shape, x, y + 1) || !inside(shape, x + 1, y))
          c = shade(c, -0.22);
        g[y][x] = c;
      } else if (
        inside(shape, x - 1, y) ||
        inside(shape, x + 1, y) ||
        inside(shape, x, y - 1) ||
        inside(shape, x, y + 1)
      ) {
        g[y][x] = outline;
      }
    }
  }

  if (pattern === 'solid' || pattern === 'trim' || pattern === 'chief') {
    const icon = ICONS[(h >>> 11) % ICONS.length];
    const ink =
      Math.abs(luminance(s) - lp) >= 0.3
        ? s
        : lp > 0.6
          ? shade(p, -0.7)
          : '#F7F5EC';
    const top = pattern === 'chief' ? 7 : 5;
    icon.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx += 1) {
        if (row[dx] === '#' && inside(shape, 5 + dx, top + dy))
          g[top + dy][5 + dx] = ink;
      }
    });
  }

  const out = runs(g);
  cache.set(id, out);
  return out;
}
