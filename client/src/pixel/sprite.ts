import type { Avatar as AvatarSpec } from '@uou-ballon/engine';
import { luminance, shade } from './grid.ts';

export const SPRITE_W = 24;

export type Pose = 'stand' | 'walkA' | 'walkB' | 'cheer' | 'lift' | 'suit';

const HEAD = [
  '........................',
  '........................',
  '........SSSSSSSS........',
  '.......SSSSSSSSSS.......',
  '......SSSSSSSSSSSS......',
  '......SSSSSSSSSSSS......',
  '......SSSSSSSSSSSS......',
  '......SSBBSSSSBBSS......',
  '.....SSSEWSSSSEWSSS.....',
  '.....sSSEESSSSEESSs.....',
  '.....SSRSSSSsSSSRSS.....',
  '......SSSSSMMSSSSS......',
  '.......sSSSSSSSSs.......',
  '........ssSSSSss........',
  '..........ssss..........',
];

const KIT = [
  '.......JJJLLLLJJJ.......',
  '.....JJJJJJLLJJJJJJ.....',
  '....JJJJJCJJJJJJJJJJ....',
  '....LLKJJJJJJJJJJKLL....',
  '....SS.KJJJJJJJJK.SS....',
  '....SS.KJJJJJJJJK.SS....',
  '....SS.KJJJJJJJJK.SS....',
  '....ss.KJJJJJJJJK.ss....',
  '.......KJJJJJJJJK.......',
  '.......PPPPPPPPPP.......',
  '.......PPPPQQPPPP.......',
  '.......PPPP..PPPP.......',
];

const LEGS: Record<'stand' | 'walkA' | 'walkB', string[]> = {
  stand: [
    '........SSS..SSS........',
    '........SsS..SsS........',
    '........LLL..LLL........',
    '........OOO..OOO........',
    '........OOO..OOO........',
    '.......TTTT..TTTT.......',
    '.......XXXX..XXXX.......',
  ],
  walkA: [
    '........SSS..SSS........',
    '........SsS..SsS........',
    '........LLL..LLL........',
    '........OOO..OOO........',
    '.......TTTT..OOO........',
    '.......XXXX.TTTT........',
    '............XXXX........',
  ],
  walkB: [
    '........SSS..SSS........',
    '........SsS..SsS........',
    '........LLL..LLL........',
    '........OOO..OOO........',
    '........OOO..TTTT.......',
    '........TTTT.XXXX.......',
    '........XXXX............',
  ],
};

const SUIT = [
  '.......ZZZwyywZZZ.......',
  '.....ZZZZZzwwzZZZZZ.....',
  '....ZZZZZZzwwzZZZZZZ....',
  '....ZZZZZZZzzZZZZZZZ....',
  '....ZZ.ZZZZZZZZZZZ.ZZ...',
  '.....ZZZZZZZZZZZZZZZ....',
  '......ssZZZZZZZZss......',
  '.......sZZZZzZZZs.......',
  '.......ZZZZZZZZZZ.......',
  '.......ZZZZZZZZZZ.......',
  '.......ZZZZZZZZZZ.......',
  '.......ZZZZ..ZZZZ.......',
  '........ZZZ..ZZZ........',
  '........ZzZ..ZzZ........',
  '........ZZZ..ZZZ........',
  '........ZZZ..ZZZ........',
  '........ZZZ..ZZZ........',
  '.......TTTT..TTTT.......',
  '.......TTwT..TwTT.......',
];

const GOLD_BALL = ['.GGGG.', 'GggGGG', 'GgGGGG', 'GGGGGh', 'GGGGhh', '.hhhh.'];

const TROPHY = [
  '...AAAAAAAA...',
  '.AAaAAAAAAVAA.',
  'A..aAAAAAAV..A',
  'A..aAAAAAAV..A',
  '.A.AAAAAAAV.A.',
  '..AAAAAAAAVV..',
  '....AAAAAV....',
  '.....AAAV.....',
  '......AV......',
  '....AAAAVV....',
  '.AAAAAAAAAAVV.',
];

const HAIRS: string[][] = [
  [
    '........................',
    '........HHHHHHHH........',
    '.......HHIIIHHHHH.......',
    '......HHIIHHHHHHHH......',
    '......HHHHHHHHHHHH......',
    '......HHHHHHHHHHHH......',
    '......HH.HH.HHH.HH......',
    '......D..........D......',
  ],
  [
    '........H...H...H.......',
    '.......HHH.HHH.HHH......',
    '......HHIIHHHHHHHHH.....',
    '......HIIHHHHHHHHHH.....',
    '......HHHHHHHHHHHHH.....',
    '......HHHHHHHHHHHH......',
    '......HH.HH.HH.HHH......',
    '......D..........D......',
  ],
  [
    '........................',
    '........HHHHHHHH........',
    '.......HHHHHHDHHHH......',
    '......HIIIHHHDHHHHH.....',
    '......HHIIHHHHDHHHH.....',
    '......HHHHHHHHH..HHH....',
    '......HHHHHHH.....H.....',
    '......D..........D......',
  ],
  [
    '........................',
    '........................',
    '........HDHDHDHD........',
    '.......DHDHDHDHDH.......',
    '......HDHDHDHDHDHD......',
    '......D..........D......',
  ],
  [
    '.......H.HH.HH.H........',
    '.....HHHHHHHHHHHHH......',
    '....HHHIHHIHHIHHHHH.....',
    '....HHIHHIHHIHHIHHH.....',
    '....HHHHHHHHHHHHHHHH....',
    '....HHHHHHHHHHHHHHHH....',
    '....HHH.HH..HH.HH.HH....',
    '.....HD..........DH.....',
  ],
  [
    '........................',
    '........HHHHHHHH........',
    '.......HHHIIIHHHH.......',
    '......HHHIIHHHHHHH......',
    '.....HHHHHHHHHHHHHH.....',
    '.....HHHHHHHHHHHHHH.....',
    '.....HHH.H....H.HHH.....',
    '.....HH..........HH.....',
    '.....HH..........HH.....',
    '.....HH..........HH.....',
    '.....HD..........DH.....',
    '......D..........D......',
  ],
];

const DIGITS = [
  ['###', '#.#', '#.#', '#.#', '###'],
  ['.#.', '##.', '.#.', '.#.', '###'],
  ['###', '..#', '###', '#..', '###'],
  ['###', '..#', '###', '..#', '###'],
  ['#.#', '#.#', '###', '..#', '..#'],
  ['###', '#..', '###', '..#', '###'],
  ['###', '#..', '###', '#.#', '###'],
  ['###', '..#', '..#', '.#.', '.#.'],
  ['###', '#.#', '###', '#.#', '###'],
  ['###', '#.#', '###', '..#', '###'],
];

export function poseTop(pose: Pose): number {
  return pose === 'lift' ? 11 : 0;
}

type Cells = string[][];

function setCell(g: Cells, x: number, y: number, ch: string): void {
  if (y >= 0 && y < g.length && x >= 0 && x < SPRITE_W) g[y][x] = ch;
}

function overlay(g: Cells, rows: readonly string[], x: number, y: number) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1)
      if (row[dx] !== '.') setCell(g, x + dx, y + dy, row[dx]);
  });
}

const CHEER_ARM: [number, number, string][] = [
  [15, 4, 'J'],
  [15, 5, 'J'],
  [14, 4, 'J'],
  [14, 5, 'J'],
  [13, 3, 'J'],
  [13, 4, 'J'],
  [12, 3, 'L'],
  [12, 4, 'L'],
  [11, 3, 'S'],
  [11, 4, 'S'],
  [10, 2, 'S'],
  [10, 3, 'S'],
  [9, 2, 'S'],
  [9, 3, 'S'],
  [8, 1, 's'],
  [8, 2, 's'],
  [7, 1, 's'],
  [7, 2, 's'],
];

const LIFT_ARM: [number, number, string][] = [
  [15, 4, 'J'],
  [15, 5, 'J'],
  [14, 4, 'J'],
  [14, 5, 'J'],
  [13, 4, 'J'],
  [13, 5, 'J'],
  [12, 4, 'L'],
  [12, 5, 'L'],
  ...[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].flatMap(
    (y) =>
      [
        [y, 4, 'S'],
        [y, 5, 'S'],
      ] as [number, number, string][],
  ),
  [0, 4, 's'],
  [0, 5, 's'],
  [-1, 4, 's'],
  [-1, 5, 's'],
];

export function spriteRows(
  spec: AvatarSpec,
  pose: Pose = 'stand',
  number?: number,
): string[] {
  const top = poseTop(pose);
  const body =
    pose === 'suit'
      ? [...HEAD, ...SUIT]
      : [
          ...HEAD,
          ...KIT,
          ...LEGS[pose === 'walkA' || pose === 'walkB' ? pose : 'stand'],
        ];
  const g: Cells = [
    ...Array.from({ length: top }, () => Array<string>(SPRITE_W).fill('.')),
    ...body.map((r) => r.split('')),
  ];
  overlay(g, HAIRS[spec.hair % HAIRS.length], 0, top);

  if (pose === 'cheer' || pose === 'lift') {
    for (let y = 18; y <= 22; y += 1)
      for (const x of [4, 5, 18, 19]) setCell(g, x, y + top, '.');
    const arm = pose === 'cheer' ? CHEER_ARM : LIFT_ARM;
    for (const [y, x, ch] of arm) {
      setCell(g, x, y + top, ch);
      setCell(g, SPRITE_W - 1 - x, y + top, ch);
    }
    if (pose === 'cheer') {
      setCell(g, 11, 11, 'M');
      setCell(g, 12, 11, 'M');
      setCell(g, 11, 12, 'M');
      setCell(g, 12, 12, 'M');
    } else {
      overlay(g, TROPHY, 5, 0);
    }
  }
  if (pose === 'suit') overlay(g, GOLD_BALL, 9, 18);

  if (number !== undefined && pose !== 'suit' && number >= 0 && number < 100) {
    const ds = String(number).split('').map(Number);
    const xs = ds.length === 1 ? [10] : [9, 13];
    ds.forEach((d, i) =>
      DIGITS[d].forEach((row, dy) => {
        for (let dx = 0; dx < 3; dx += 1)
          if (row[dx] === '#') setCell(g, xs[i] + dx, 19 + dy + top, 'U');
      }),
    );
  }

  const h = g.length;
  const filled = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x < SPRITE_W &&
    y < h &&
    g[y][x] !== '.' &&
    g[y][x] !== 'o';
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < SPRITE_W; x += 1)
      if (
        g[y][x] === '.' &&
        (filled(x - 1, y) ||
          filled(x + 1, y) ||
          filled(x, y - 1) ||
          filled(x, y + 1))
      )
        g[y][x] = 'o';
  return g.map((r) => r.join(''));
}

export const SKINS = ['#F6D3B3', '#E8B48F', '#C98B5E', '#8D5A3B'];
export const HAIR_COLORS = [
  '#1F1A17',
  '#4A3022',
  '#8A5A2B',
  '#D8B05A',
  '#B6462F',
];

export function spritePalette(
  spec: AvatarSpec,
  kit: string,
): Record<string, string> {
  const skinI = spec.skin % SKINS.length;
  const hairI = spec.hairColor % HAIR_COLORS.length;
  const S = SKINS[skinI];
  const H = HAIR_COLORS[hairI];
  const light = luminance(kit) > 0.62;
  const trim = light ? '#2C3D28' : '#F4F1E6';
  return {
    S,
    s: shade(S, -0.16),
    R: skinI < 2 ? '#F2AFA0' : shade(S, -0.08),
    B: hairI === 0 ? '#141110' : shade(H, -0.3),
    E: '#1B1714',
    W: '#FFFFFF',
    M: skinI < 3 ? '#A9483F' : '#6E302B',
    H,
    I: hairI === 0 ? shade(H, 0.5) : shade(H, 0.28),
    D: hairI === 0 ? '#141110' : shade(H, -0.32),
    J: kit,
    K: shade(kit, light ? -0.16 : -0.28),
    L: trim,
    C: '#F9E79B',
    U: trim,
    P: trim,
    Q: light ? '#1E2A1B' : '#D2CCBA',
    O: kit,
    T: '#1B1714',
    X: '#8A9390',
    Z: '#1F232B',
    z: '#3A404C',
    w: '#F4F1E6',
    y: '#1F232B',
    A: '#D5DAE0',
    a: '#FFFFFF',
    V: '#8C949E',
    G: '#E9C048',
    g: '#FFF1B0',
    h: '#B98A1E',
    o: '#22301F',
  };
}
