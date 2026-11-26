import { LEAGUE_BY_ID } from './data/leagues.ts';
import { NATION_BY_ID } from './data/nations.ts';
import { POSITION_BY_ID } from './data/positions.ts';
import { sigmoid } from './dmath.ts';
import type { Rng } from './rng.ts';
import type { Award, CareerState, CompLine, SeasonRecord } from './types.ts';
import { clamp } from './util.ts';

const EDGE_MVP = 34;
const EDGE_BALLON = 40;

export function actionEdge(x: { edgeSum: number; apps: number }): number {
  return x.apps > 0 ? x.edgeSum / x.apps : 0;
}

function avg(line: CompLine): number {
  return line.apps > 0 ? line.ratingSum / line.apps : 0;
}

function award(year: number, id: string, name: string, detail: string): Award {
  return { year, id, name, detail };
}

function rivalGoals(rng: Rng, games: number, level: number): number {
  return Math.round(games * rng.normal(0.62 + level * 0.04, 0.07));
}

function rivalAssists(rng: Rng, games: number): number {
  return Math.round(games * rng.normal(0.36, 0.05));
}

export function circleAwards(
  s: CareerState,
  rng: Rng,
  rec: SeasonRecord,
): Award[] {
  const out: Award[] = [];
  const league = rec.comps.find((l) => l.kind === 'circle-league');
  if (league && league.apps >= 5) {
    if (league.goals >= Math.max(5, rivalGoals(rng, 9, -1))) {
      out.push(
        award(
          s.year,
          'circle-scorer',
          '교내 동아리 리그 득점왕',
          `${league.goals}골`,
        ),
      );
    }
    if (league.assists >= Math.max(4, rivalAssists(rng, 9))) {
      out.push(
        award(
          s.year,
          'circle-assist',
          '교내 동아리 리그 도움왕',
          `${league.assists}도움`,
        ),
      );
    }
  }
  const kusf = rec.comps.find((l) => l.id === 'kusf');
  if (kusf && kusf.won && kusf.apps >= 4 && avg(kusf) >= 7.0) {
    if (rng.chance(0.6))
      out.push(
        award(
          s.year,
          'circle-kusf-mvp',
          `${kusf.name} 최우수선수`,
          kusf.final ?? '',
        ),
      );
  }
  return out;
}

export function youthAwards(
  s: CareerState,
  rng: Rng,
  rec: SeasonRecord,
): Award[] {
  const out: Award[] = [];
  const league = rec.comps.find((l) => l.kind === 'youth-league');
  if (league && league.apps >= 6) {
    if (league.goals >= Math.max(5, rivalGoals(rng, 12, -1))) {
      out.push(
        award(
          s.year,
          'youth-scorer',
          `${league.name} 득점왕`,
          `${league.goals}골`,
        ),
      );
    }
    if (league.assists >= Math.max(4, rivalAssists(rng, 12))) {
      out.push(
        award(
          s.year,
          'youth-assist',
          `${league.name} 도움왕`,
          `${league.assists}도움`,
        ),
      );
    }
  }
  for (const line of rec.comps) {
    if (
      line.kind === 'youth-cup' &&
      line.won &&
      line.apps >= 3 &&
      avg(line) >= 7.0 &&
      rng.chance(0.6)
    )
      out.push(
        award(
          s.year,
          `${line.id}-mvp`,
          `${line.name} 최우수선수`,
          line.final ?? '',
        ),
      );
  }
  return out;
}

export function uniAwards(
  s: CareerState,
  rng: Rng,
  rec: SeasonRecord,
): Award[] {
  const out: Award[] = [];
  const league = rec.comps.find((l) => l.kind === 'uni-league');
  if (league && league.apps >= 6) {
    if (league.goals >= Math.max(5, rivalGoals(rng, 14, -2))) {
      out.push(
        award(s.year, 'uni-scorer', 'U리그 권역 득점왕', `${league.goals}골`),
      );
    }
    if (league.assists >= Math.max(4, rivalAssists(rng, 14))) {
      out.push(
        award(
          s.year,
          'uni-assist',
          'U리그 권역 도움왕',
          `${league.assists}도움`,
        ),
      );
    }
  }
  for (const line of rec.comps) {
    if (
      line.kind === 'uni-cup' &&
      line.won &&
      line.apps >= 3 &&
      avg(line) >= 7.1
    ) {
      if (rng.chance(0.6))
        out.push(
          award(
            s.year,
            `${line.id}-mvp`,
            `${line.name} 최우수선수`,
            line.final ?? '',
          ),
        );
    }
  }
  const total = rec.apps;
  if (
    total >= 15 &&
    rec.avgRating >= 7.25 &&
    rng.chance(sigmoid((rec.avgRating - 7.4) * 6))
  ) {
    out.push(
      award(
        s.year,
        'uni-poty',
        '대학축구 올해의 선수',
        `평점 ${rec.avgRating.toFixed(2)}`,
      ),
    );
  }
  return out;
}

export function proAwards(
  s: CareerState,
  rng: Rng,
  rec: SeasonRecord,
): Award[] {
  const out: Award[] = [];
  const line = rec.comps.find((l) => l.kind === 'league');
  if (!line || !rec.leagueId) return out;
  const league = LEAGUE_BY_ID[rec.leagueId];
  const games = rec.table ? rec.table[0].p : 30;
  const rank = rec.table
    ? rec.table.findIndex((r) => r.id === rec.clubId) + 1
    : 10;
  const a = avg(line);
  const level = league.tier === 1 ? 0 : -1;
  const short = league.name;

  if (line.apps >= games * 0.4) {
    const rg = rivalGoals(rng, games, level);
    if (line.goals > rg || (line.goals === rg && rng.chance(0.5))) {
      out.push(
        award(s.year, 'league-scorer', `${short} 득점왕`, `${line.goals}골`),
      );
    }
    const ra = rivalAssists(rng, games);
    if (line.assists > ra || (line.assists === ra && rng.chance(0.5))) {
      out.push(
        award(
          s.year,
          'league-assist',
          `${short} 도움왕`,
          `${line.assists}도움`,
        ),
      );
    }
    const group = POSITION_BY_ID[s.position].group;
    const contrib =
      group === 'keeper'
        ? (line.cleanSheets / Math.max(1, line.apps)) * 24
        : group === 'defense' || s.position === 'CDM'
          ? ((line.goals + line.assists) / Math.max(1, line.apps)) * 18 +
            (line.cleanSheets / Math.max(1, line.apps)) * 8
          : ((line.goals + line.assists * 0.8) / Math.max(1, line.apps)) * 18;
    const mvpScore =
      (a - 6.8) * 22 +
      contrib +
      actionEdge(line) * EDGE_MVP +
      (rank === 1 ? 12 : rank <= 3 ? 5 : 0);
    if (mvpScore > rng.normal(27, 4)) {
      out.push(
        award(s.year, 'league-mvp', `${short} MVP`, `평점 ${a.toFixed(2)}`),
      );
    }
    if (s.age <= 23 && a >= 6.9 && rng.chance(sigmoid((a - 7.05) * 7))) {
      out.push(
        award(s.year, 'league-young', `${short} 영플레이어상`, `${s.age}세`),
      );
    }
    if (a >= 7.0 && rng.chance(sigmoid((a - 7.15) * 8))) {
      out.push(
        award(
          s.year,
          'league-best11',
          `${short} 베스트 11`,
          POSITION_BY_ID[s.position].name,
        ),
      );
    }
  }

  const cont = rec.comps.find((l) => l.kind === 'continental');
  if (cont && cont.apps >= 4) {
    if (cont.goals >= Math.max(6, Math.round(rng.normal(10, 2)))) {
      out.push(
        award(
          s.year,
          `${cont.id}-scorer`,
          `${cont.name} 득점왕`,
          `${cont.goals}골`,
        ),
      );
    }
    if (cont.won && avg(cont) >= 7.25 && rng.chance(0.55)) {
      out.push(
        award(
          s.year,
          `${cont.id}-mvp`,
          `${cont.name} 최우수 선수`,
          cont.final ?? '',
        ),
      );
    }
  }
  return out;
}

export function nationalAwards(
  s: CareerState,
  rng: Rng,
  rec: SeasonRecord,
): Award[] {
  const out: Award[] = [];
  for (const line of rec.national) {
    if (line.id === 'a-match' || line.apps < 3) continue;
    const a = avg(line);
    const deep = ['우승', '금메달', '준우승', '은메달'].includes(line.result);
    if (
      deep &&
      a >= 7.3 &&
      rng.chance(line.result === '우승' || line.result === '금메달' ? 0.6 : 0.3)
    ) {
      out.push(
        award(
          s.year,
          `${line.id}-ball`,
          `${line.name} 골든볼`,
          `평점 ${a.toFixed(2)}`,
        ),
      );
    }
    if (line.goals >= Math.max(4, Math.round(rng.normal(6, 1.2)))) {
      out.push(
        award(
          s.year,
          `${line.id}-boot`,
          `${line.name} 득점왕`,
          `${line.goals}골`,
        ),
      );
    }
  }
  return out;
}

const BIG_TROPHY: Record<string, number> = {
  wc: 42,
  euro: 30,
  copa: 30,
  ucl: 30,
  asiancup: 12,
  goldcup: 8,
  uel: 10,
  uecl: 5,
  acle: 9,
  acl2: 4,
  ccc: 7,
  lib: 10,
  sud: 4,
  cwc: 8,
  olympics: 4,
  asiangames: 3,
};

export interface BallonResult {
  rank: number | null;
  score: number;
}

export function ballonDor(
  s: CareerState,
  rng: Rng,
  rec: SeasonRecord,
  awards: Award[],
): BallonResult {
  if (rec.stage !== 'pro' || rec.apps < 15) return { rank: null, score: 0 };
  const league = rec.leagueId ? LEAGUE_BY_ID[rec.leagueId] : null;
  const prestige = league ? league.prestige : 0.2;
  const group = POSITION_BY_ID[s.position].group;
  const apps = rec.apps + rec.national.reduce((n, l) => n + l.apps, 0);
  const perApp = (x: number) => x / Math.max(1, rec.apps);
  let contrib: number;
  let ratingAdj = 0;
  if (group === 'keeper') {
    contrib = perApp(rec.cleanSheets) * 38 + perApp(rec.saves) * 2;
    ratingAdj = 0.3;
  } else if (group === 'defense') {
    contrib =
      perApp(rec.cleanSheets) * 30 + perApp(rec.goals + rec.assists) * 32;
    ratingAdj = 0.3;
  } else if (group === 'midfield') {
    contrib = perApp(rec.goals + rec.assists * 0.9) * 34;
    if (s.position === 'CDM') contrib += perApp(rec.cleanSheets) * 20;
    ratingAdj = s.position === 'CDM' ? 0.3 : s.position === 'CM' ? 0.1 : 0;
  } else contrib = perApp(rec.goals + rec.assists * 0.8) * 21;
  const perf =
    ((rec.avgRating + ratingAdj - 6.5) * 30 +
      contrib +
      actionEdge(rec) * EDGE_BALLON) *
    clamp(apps / 42, 0.4, 1);
  let trophies = 0;
  let major = false;
  for (const t of rec.trophies) {
    const id = t.kind === 'league' ? 'league' : t.id;
    if (t.kind === 'league') trophies += 6 + prestige * 10;
    else if (t.kind === 'cup') trophies += 2 + prestige * 3;
    else trophies += BIG_TROPHY[id] ?? 3;
    if (['wc', 'euro', 'copa', 'ucl'].includes(id)) major = true;
    if (t.kind === 'league' && prestige >= 0.9) major = true;
  }
  let indiv = 0;
  for (const a of awards) {
    if (a.id === 'league-mvp') indiv += 6 + prestige * 6;
    else if (a.id.endsWith('-ball')) indiv += 9;
    else if (a.id.endsWith('scorer') || a.id.endsWith('-boot'))
      indiv += 3 + prestige * 3;
    else if (a.id.endsWith('-mvp')) indiv += 5;
    else indiv += 1;
  }
  const score =
    perf * (0.5 + prestige * 0.5) + trophies + indiv + (s.reputation - 50) / 6;
  const top = rng.normal(118, 6);
  let rank: number | null;
  if (score >= top) rank = 1;
  else if (score >= top - 14 && major)
    rank = 2 + Math.min(2, Math.floor((top - score) / 5));
  else if (score >= top - 60)
    rank = 5 + Math.floor(((top - 14 - Math.min(score, top - 14)) / 46) * 25);
  else rank = null;
  if (rank !== null) rank = clamp(rank, 1, 30);
  return { rank, score };
}

export function yearAwards(s: CareerState, rng: Rng, score: number): Award[] {
  const out: Award[] = [];
  const nation = NATION_BY_ID[s.nationality];
  if (!nation) return out;
  if (s.nationality === 'KOR' && score > rng.normal(52, 6)) {
    out.push(
      award(s.year, 'kfa-poty', '대한축구협회 올해의 선수', `${s.year}`),
    );
  }
  if (nation.conf === 'AFC' && score > rng.normal(62, 6)) {
    out.push(award(s.year, 'afc-poty', 'AFC 올해의 아시아 선수', `${s.year}`));
  }
  return out;
}
