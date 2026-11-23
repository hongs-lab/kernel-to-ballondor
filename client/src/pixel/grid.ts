export type Grid = string[][];

export interface Run {
  x: number;
  y: number;
  w: number;
  c: string;
}

export function makeGrid(w: number, h: number, fill = ''): Grid {
  return Array.from({ length: h }, () => Array<string>(w).fill(fill));
}

export function put(g: Grid, x: number, y: number, c: string): void {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c;
}

export function rect(
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
): void {
  for (let yy = y; yy < y + h; yy += 1)
    for (let xx = x; xx < x + w; xx += 1) put(g, xx, yy, c);
}

export function stamp(
  g: Grid,
  rows: readonly string[],
  pal: Readonly<Record<string, string>>,
  x: number,
  y: number,
): void {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      const ch = row[dx];
      if (ch === '.' || ch === ' ') continue;
      const c = pal[ch];
      if (c) put(g, x + dx, y + dy, c);
    }
  });
}

export function runs(g: Grid): Run[] {
  const out: Run[] = [];
  g.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (!c) {
        x += 1;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === c) w += 1;
      out.push({ x, y, w, c });
      x += w;
    }
  });
  return out;
}

export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (
    (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) /
    255
  );
}

export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) =>
    Math.max(0, Math.min(255, Math.round(c * (1 + amount))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export interface PixelArt {
  w: number;
  h: number;
  runs: Run[];
}

export const OUTLINE = '#1E2128';

export function outlinedArt(
  rows: readonly string[],
  pal: Readonly<Record<string, string>>,
  pad = 0,
  outline = OUTLINE,
): PixelArt {
  const h = rows.length + pad * 2;
  const w = (rows[0]?.length ?? 0) + pad * 2;
  const color = (x: number, y: number): string | undefined => {
    const ch = rows[y - pad]?.[x - pad];
    return ch && ch !== '.' ? pal[ch] : undefined;
  };
  const g = makeGrid(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = color(x, y);
      if (c) g[y][x] = c;
      else if (
        color(x + 1, y) ||
        color(x - 1, y) ||
        color(x, y + 1) ||
        color(x, y - 1)
      )
        g[y][x] = outline;
    }
  }
  return { w, h, runs: runs(g) };
}

export function rowsToRuns(
  rows: readonly string[],
  pal: Readonly<Record<string, string>>,
): Run[] {
  const out: Run[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !pal[ch]) {
        x += 1;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w += 1;
      out.push({ x, y, w, c: pal[ch] });
      x += w;
    }
  });
  return out;
}
