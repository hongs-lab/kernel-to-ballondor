import {
  CLUB_BY_ID,
  HOME_LEAGUE,
  LEAGUES,
  LEAGUE_BY_ID,
  type ClubDef,
  type LeagueDef,
} from './data/leagues.ts';
import { UNI_BY_ID } from './data/university.ts';
import type { Rng } from './rng.ts';
import type { TableRow, Tilt, World } from './types.ts';
import { clamp } from './util.ts';

export function newWorld(): World {
  return { moved: {}, form: {}, tables: {}, champions: [] };
}

export function leagueOfClub(world: World, clubId: string): LeagueDef {
  return LEAGUE_BY_ID[world.moved[clubId] ?? HOME_LEAGUE[clubId]];
}

export function clubStrength(world: World, clubId: string): number {
  const base = CLUB_BY_ID[clubId]?.s ?? UNI_BY_ID[clubId]?.s ?? 60;
  return base + (world.form[clubId] ?? 0);
}

export function clubName(clubId: string): string {
  return CLUB_BY_ID[clubId]?.name ?? UNI_BY_ID[clubId]?.name ?? clubId;
}

export function clubsIn(world: World, leagueId: string): ClubDef[] {
  const out: ClubDef[] = [];
  for (const league of LEAGUES) {
    for (const club of league.clubs) {
      if ((world.moved[club.id] ?? league.id) === leagueId) out.push(club);
    }
  }
  return out;
}

export function allClubs(): ClubDef[] {
  return LEAGUES.flatMap((l) => l.clubs);
}

export function driftForm(world: World, rng: Rng, clubIds: string[]): void {
  for (const id of clubIds) {
    const cur = world.form[id] ?? 0;
    const next = clamp(cur * 0.6 + rng.normal(0, 1.1), -4, 4);
    world.form[id] = Math.round(next * 10) / 10;
  }
}

export function roundRobin(
  n: number,
  double: boolean,
): Array<Array<[number, number]>> {
  const teams = Array.from({ length: n % 2 === 0 ? n : n + 1 }, (_, i) =>
    i < n ? i : -1,
  );
  const m = teams.length;
  const rounds: Array<Array<[number, number]>> = [];
  const arr = teams.slice();
  for (let r = 0; r < m - 1; r += 1) {
    const pairs: Array<[number, number]> = [];
    for (let i = 0; i < m / 2; i += 1) {
      const a = arr[i];
      const b = arr[m - 1 - i];
      if (a < 0 || b < 0) continue;
      pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    const last = arr.pop() as number;
    arr.splice(1, 0, last);
  }
  if (!double) return rounds;
  return rounds.concat(
    rounds.map((pairs) => pairs.map(([a, b]) => [b, a] as [number, number])),
  );
}

export const FLAT: Tilt = { atk: 0, def: 0 };

export function scoreline(
  rng: Rng,
  a: number,
  b: number,
  homeAdv: number,
  ta: Tilt = FLAT,
  tb: Tilt = FLAT,
): [number, number] {
  const diff = a - b + homeAdv;
  const la = clamp(1.32 + (diff + ta.atk - tb.def) * 0.06, 0.18, 4.2);
  const lb = clamp(1.32 - (diff - tb.atk + ta.def) * 0.06, 0.18, 4.2);
  return [rng.poisson(la), rng.poisson(lb)];
}

export function shootout(rng: Rng, a: number, b: number): boolean {
  return rng.chance(clamp(0.5 + (a - b) * 0.015, 0.25, 0.75));
}

export function emptyRow(id: string, name: string): TableRow {
  return { id, name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, mark: '' };
}

export function record(row: TableRow, gf: number, ga: number): void {
  row.p += 1;
  row.gf += gf;
  row.ga += ga;
  if (gf > ga) {
    row.w += 1;
    row.pts += 3;
  } else if (gf === ga) {
    row.d += 1;
    row.pts += 1;
  } else row.l += 1;
}

export function sortTable(rows: TableRow[]): TableRow[] {
  return rows
    .slice()
    .sort(
      (x, y) =>
        y.pts - x.pts ||
        y.gf - y.ga - (x.gf - x.ga) ||
        y.gf - x.gf ||
        (x.id < y.id ? -1 : 1),
    );
}

export function quickTable(
  world: World,
  rng: Rng,
  leagueId: string,
): TableRow[] {
  const clubs = clubsIn(world, leagueId);
  const rows = clubs.map((c) => emptyRow(c.id, c.name));
  const str = clubs.map((c) => clubStrength(world, c.id));
  for (const round of roundRobin(clubs.length, true)) {
    for (const [h, a] of round) {
      const [gh, ga] = scoreline(rng, str[h], str[a], 1.2);
      record(rows[h], gh, ga);
      record(rows[a], ga, gh);
    }
  }
  return sortTable(rows);
}

export function markTable(league: LeagueDef, rows: TableRow[]): TableRow[] {
  const cont =
    (league.slots.ucl ?? 0) +
    (league.slots.acle ?? 0) +
    (league.slots.ccc ?? 0) +
    (league.slots.uel ?? 0) +
    (league.slots.uecl ?? 0) +
    (league.slots.acl2 ?? 0);
  return rows.map((row, i) => {
    let mark: TableRow['mark'] = '';
    if (i === 0) mark = 'champion';
    else if (league.up && i < league.up.n) mark = 'promotion';
    else if (i < cont) mark = 'continental';
    if (league.down && i >= rows.length - league.down.n) mark = 'relegation';
    return { ...row, mark };
  });
}

export function continentalFor(
  world: World,
  clubId: string,
): { comp: 'ucl' | 'uel' | 'uecl' | 'acle' | 'acl2' | 'ccc' } | null {
  const league = leagueOfClub(world, clubId);
  if (!league || league.tier !== 1) return null;
  let pos: number;
  const table = world.tables[league.id];
  if (table && table.some((r) => r.id === clubId)) {
    pos = table.findIndex((r) => r.id === clubId);
  } else {
    const ranked = clubsIn(world, league.id)
      .map((c) => ({ id: c.id, s: clubStrength(world, c.id) }))
      .sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
    pos = ranked.findIndex((c) => c.id === clubId);
  }
  const order: Array<'ucl' | 'uel' | 'uecl' | 'acle' | 'acl2' | 'ccc'> = [
    'ucl',
    'acle',
    'ccc',
    'uel',
    'uecl',
    'acl2',
  ];
  let start = 0;
  for (const comp of order) {
    const n = league.slots[comp] ?? 0;
    if (pos < start + n) return { comp };
    start += n;
  }
  return null;
}
