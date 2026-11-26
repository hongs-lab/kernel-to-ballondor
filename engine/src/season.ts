import {
  CLUB_BY_ID,
  CONTINENTAL,
  LEAGUES,
  isClubWorldCupYear,
  type LeagueDef,
} from './data/leagues.ts';
import {
  CIRCLES,
  CIRCLE_IDS,
  KUSF_NATIONAL,
  KUSF_REGION_NAME,
  KUSF_SOUTH,
  DERBY_NAME,
  circleOf,
  circleTilt,
  isDerby,
  type AmateurOpp,
} from './data/circles.ts';
import { majorOf } from './data/majors.ts';
import {
  SCHOOLS,
  SCHOOL_OPPS,
  circuitOf,
  schoolOf,
  type SchoolKind,
  type SchoolLevel,
} from './data/schools.ts';
import { NATIONS, NATION_BY_ID, TOURNAMENTS } from './data/nations.ts';
import {
  ACTION_ATTR,
  ACTION_KEYS,
  ACTION_RATE,
  ACTION_WEIGHT,
  POSITION_BY_ID,
  SHARE,
  STAT_LABEL,
  styleOf,
} from './data/positions.ts';
import {
  UNI_BY_ID,
  UNI_REGION,
  UNI_REGION_NAME,
  UNIVERSITIES,
  UOU_ID,
  UOU_NAME,
  c0Banned,
} from './data/university.ts';
import { sigmoid } from './dmath.ts';
import { mapAttr, ovr, ovrExact, roleFromGap, shiftRole } from './player.ts';
import type { Rng } from './rng.ts';
import type {
  ActionKey,
  CareerState,
  CompKind,
  CompLine,
  ContinentalId,
  MatchLog,
  Role,
  SeasonRecord,
  TableRow,
  Tilt,
} from './types.ts';
import { clamp, round1 } from './util.ts';
import {
  FLAT,
  clubName,
  clubStrength,
  clubsIn,
  continentalFor,
  driftForm,
  emptyRow,
  leagueOfClub,
  markTable,
  quickTable,
  record,
  roundRobin,
  scoreline,
  shootout,
  sortTable,
} from './world.ts';

interface Opp {
  name: string;
  s: number;
  tilt?: Tilt;
}

interface Part {
  start: number;
  sub: number;
}

type Kind = 'uni' | 'club' | 'nat';

export interface Ctx {
  s: CareerState;
  rng: Rng;
  rec: SeasonRecord;
  team: string;
  teamId: string;
  strength: number;
  tilt: Tilt;
  role: Role;
  part: Part;
  adapt: number;
  step: number;
  teamMatches: number;
  natMatches: number;
}

const ROLE_PART: Record<Role, Part> = {
  key: { start: 0.92, sub: 0.05 },
  starter: { start: 0.78, sub: 0.13 },
  rotation: { start: 0.4, sub: 0.36 },
  backup: { start: 0.1, sub: 0.3 },
};

const BENCHED: Part = { start: 0, sub: 0 };

const CUP_PART: Record<Role, Part> = {
  key: { start: 0.8, sub: 0.12 },
  starter: { start: 0.75, sub: 0.15 },
  rotation: { start: 0.62, sub: 0.25 },
  backup: { start: 0.38, sub: 0.35 },
};

export const MONTHS_SPRING = [
  '2월',
  '3월',
  '4월',
  '5월',
  '6월',
  '7월',
  '8월',
  '9월',
  '10월',
  '11월',
];
export const MONTHS_AUTUMN = [
  '8월',
  '9월',
  '10월',
  '11월',
  '12월',
  '1월',
  '2월',
  '3월',
  '4월',
  '5월',
];

export function newLine(
  id: string,
  name: string,
  kind: CompKind,
  team: string,
): CompLine {
  return {
    id,
    name,
    kind,
    team,
    apps: 0,
    starts: 0,
    minutes: 0,
    goals: 0,
    assists: 0,
    chances: 0,
    dribbles: 0,
    tackles: 0,
    interceptions: 0,
    blocks: 0,
    edgeSum: 0,
    ratingSum: 0,
    cleanSheets: 0,
    saves: 0,
    result: '',
    won: false,
    final: null,
  };
}

function moment(
  c: Ctx,
  text: string,
  tone: 'good' | 'bad' | 'info' | 'gold',
): void {
  c.rec.moments.push({ step: c.step, text, tone });
}

function snap(line: CompLine): {
  goals: number;
  assists: number;
  minutes: number;
} {
  return { goals: line.goals, assists: line.assists, minutes: line.minutes };
}

function logGame(
  line: CompLine,
  stage: string,
  opp: string,
  gf: number,
  ga: number,
  before: ReturnType<typeof snap>,
  extra: Pick<MatchLog, 'agg' | 'pk'> = {},
): void {
  (line.games ??= []).push({
    stage,
    opp,
    gf,
    ga,
    ...extra,
    goals: line.goals - before.goals,
    assists: line.assists - before.assists,
    minutes: line.minutes - before.minutes,
  });
}

function finalMoment(
  c: Ctx,
  name: string,
  opp: string,
  gf: number,
  ga: number,
  win: boolean,
): void {
  moment(
    c,
    `${name} 결승 ${opp}전 ${gf}-${ga}${gf === ga ? ' 승부차기' : ''} ${win ? '승리' : '패배'}`,
    win ? 'good' : 'bad',
  );
}

const BIG_ACTION: Record<ActionKey, number> = {
  chances: 4,
  dribbles: 5,
  tackles: 6,
  interceptions: 5,
  blocks: 3,
};

function play(
  c: Ctx,
  line: CompLine,
  team: number,
  opp: number,
  home: boolean,
  part: Part,
  kind: Kind,
  oppName = '',
  oppTilt: Tilt = FLAT,
): [number, number] {
  const { s, rng } = c;
  if (kind === 'nat') c.natMatches += 1;
  else c.teamMatches += 1;

  let minutes = 0;
  let started = false;
  if (s.injury && s.injury.matches > 0 && kind !== 'nat') {
    s.injury.matches -= 1;
    if (s.injury.matches <= 0) s.injury = null;
  } else if (!s.injury) {
    const r = rng.next();
    if (r < part.start) {
      started = true;
      minutes = rng.chance(0.22) ? rng.int(58, 85) : 90;
    } else if (r < part.start + part.sub) minutes = rng.int(10, 34);
  }
  const share = minutes / 90;
  const me = ovrExact(s.attrs, s.position);
  const teamStr = team + (minutes > 0 ? (me - team) * 0.09 * share : 0);
  const [gf, ga] = scoreline(
    rng,
    teamStr,
    opp,
    home ? 1.2 : -0.5,
    c.tilt,
    oppTilt,
  );
  if (minutes === 0) return [gf, ga];

  const pos = s.position;
  const style = styleOf(pos, s.styleId);
  const shoot = s.attrs[mapAttr(pos, 'shooting')];
  const pass = s.attrs[mapAttr(pos, 'passing')];
  const gShare =
    pos === 'GK'
      ? 0
      : clamp(
          SHARE[pos].goal * style.goal * (1 + (shoot - team) / 45),
          0.005,
          0.62,
        ) * share;
  const aShare =
    clamp(
      SHARE[pos].assist * style.assist * (1 + (pass - team) / 50),
      0.003,
      0.4,
    ) * share;
  let goals = 0;
  let assists = 0;
  for (let i = 0; i < gf; i += 1) {
    const r = rng.next();
    if (r < gShare) goals += 1;
    else if (r < gShare + aShare) assists += 1;
  }

  const group = POSITION_BY_ID[pos].group;
  const base = group === 'attack' ? 6.2 : group === 'keeper' ? 6.3 : 6.36;
  let rating =
    base +
    (me - opp) * 0.034 +
    (gf > ga ? 0.3 : gf < ga ? -0.3 : 0) +
    goals * 0.85 +
    assists * 0.5 -
    c.adapt +
    ((s.morale - 55) / 100) * 0.4 +
    (s.weakFoot - 40) / 600 +
    rng.normal(0, 0.42);
  const acts: Record<ActionKey, number> = {
    chances: 0,
    dribbles: 0,
    tackles: 0,
    interceptions: 0,
    blocks: 0,
  };
  let edge = 0;
  if (group !== 'keeper') {
    const atk = clamp(1 + (team - opp) / 40, 0.6, 1.6);
    const def = clamp(1 + (opp - team) / 40, 0.6, 1.6);
    for (const k of ACTION_KEYS) {
      const [a1, a2] = ACTION_ATTR[k];
      const skill = s.attrs[a1] * 0.7 + s.attrs[a2] * 0.3;
      const expected =
        ACTION_RATE[pos][k] *
        (k === 'chances' || k === 'dribbles' ? atk : def) *
        share;
      acts[k] = rng.poisson(
        expected * clamp(1 + (skill - team) / 45, 0.3, 2.5),
      );
      edge += (ACTION_WEIGHT[pos][k] ?? 0) * (acts[k] - expected);
    }
    rating += edge;
  }
  let saves = 0;
  if (group === 'keeper') {
    saves = rng.poisson(1.5 + ga * 0.55 + Math.max(0, opp - team) * 0.05);
    rating += saves * 0.1 - ga * 0.28 + (ga === 0 ? 0.5 : 0);
  } else if (group === 'defense') {
    rating += (ga === 0 ? 0.35 : 0) - ga * 0.1;
  }
  if (!started) rating = 6.3 + (rating - 6.3) * 0.55;
  rating = clamp(round1(rating), 4, 10);

  line.apps += 1;
  if (started) line.starts += 1;
  line.minutes += minutes;
  line.goals += goals;
  line.assists += assists;
  for (const k of ACTION_KEYS) line[k] += acts[k];
  line.edgeSum += edge;
  line.ratingSum += rating;
  line.saves += saves;
  if (ga === 0 && minutes >= 60) line.cleanSheets += 1;

  const m = s.milestones;
  if (kind === 'club' && m.debut === null) {
    m.debut = s.year;
    moment(c, `${c.team} 데뷔전${oppName ? ` (vs ${oppName})` : ''}`, 'good');
    story(s, 'debut', `${c.team}에서 프로 데뷔전을 치렀다.`);
  }
  if (kind === 'club' && goals > 0 && m.firstGoal === null) {
    m.firstGoal = s.year;
    moment(c, '프로 첫 골!', 'gold');
    story(s, 'first-goal', `${c.team} 유니폼을 입고 프로 첫 골을 넣었다.`);
  }
  const big = ACTION_KEYS.find(
    (k) => (ACTION_WEIGHT[pos][k] ?? 0) >= 0.1 && acts[k] >= BIG_ACTION[k],
  );
  if (goals >= 3) moment(c, `${oppName || '상대'}전 해트트릭`, 'gold');
  else if (goals === 2 && oppName) moment(c, `${oppName}전 멀티골`, 'good');
  else if (big && oppName)
    moment(c, `${oppName}전 ${STAT_LABEL[big]} ${acts[big]}개`, 'good');
  else if (rating >= 8.4 && oppName)
    moment(c, `${oppName}전 평점 ${rating.toFixed(1)}`, 'good');

  const major = majorOf(s.major);
  const risk =
    0.0042 *
    (1.6 - s.hidden.durability) *
    (s.age >= 30 ? 1.3 : 1) *
    clamp(1 - s.mods.injury - s.next.injury - (major.injury ?? 0), 0.3, 1);
  if (kind !== 'nat' && rng.chance(risk)) {
    const big = rng.chance(0.07 * (1 - (major.bigInjury ?? 0)));
    if (big) {
      s.injury = { matches: rng.int(24, 38), major: true };
      s.majorInjuries += 1;
      s.attrs.pace = Math.max(20, s.attrs.pace - rng.float(1.5, 3.5));
      c.rec.injuries.push('십자인대 파열');
      moment(c, '십자인대 파열… 긴 재활이 시작됐다', 'bad');
      story(s, 'injury', '십자인대가 끊어져 1년 가까이 재활했다.');
    } else {
      const n = rng.int(1, 5);
      s.injury = { matches: n, major: false };
      c.rec.injuries.push(`가벼운 부상 (${n}경기 결장)`);
    }
  }
  return [gf, ga];
}

export function story(s: CareerState, kind: string, text: string): void {
  s.story.push({ year: s.year, age: s.age, kind, text });
}

function groupStage(
  c: Ctx,
  line: CompLine,
  opps: Opp[],
  team: number,
  part: Part,
  kind: Kind,
  passAt: number,
): boolean {
  let pts = 0;
  opps.forEach((o, i) => {
    const before = snap(line);
    const [gf, ga] = play(
      c,
      line,
      team,
      o.s,
      i % 2 === 0,
      part,
      kind,
      o.name,
      o.tilt,
    );
    logGame(line, '조별리그', o.name, gf, ga, before);
    pts += gf > ga ? 3 : gf === ga ? 1 : 0;
  });
  if (pts > passAt) return true;
  if (pts === passAt) return c.rng.chance(0.55);
  return false;
}

function knockout(
  c: Ctx,
  line: CompLine,
  rounds: string[],
  oppFor: (i: number) => Opp,
  team: number,
  part: Part,
  kind: Kind,
  twoLegs: (i: number) => boolean,
): boolean {
  for (let i = 0; i < rounds.length; i += 1) {
    const o = oppFor(i);
    const isFinal = i === rounds.length - 1;
    const before = snap(line);
    let my = 0;
    let their = 0;
    let lastGoals = line.goals;
    const legs = twoLegs(i) ? 2 : 1;
    for (let leg = 0; leg < legs; leg += 1) {
      lastGoals = line.goals;
      const [gf, ga] = play(
        c,
        line,
        team,
        o.s,
        leg === 0 ? !isFinal : false,
        part,
        kind,
        o.name,
        o.tilt,
      );
      my += gf;
      their += ga;
    }
    let win = my > their;
    if (my === their) win = shootout(c.rng, team, o.s);
    logGame(line, rounds[i], o.name, my, their, before, {
      ...(legs === 2 ? { agg: true } : {}),
      ...(my === their ? { pk: win ? 'won' : 'lost' } : {}),
    });
    if (isFinal) {
      finalMoment(c, line.name, o.name, my, their, win);
      const scored = line.goals - lastGoals;
      line.final = `${o.name} ${my}-${their}${my === their ? ' (승부차기)' : ''}${scored > 0 ? ` · ${scored}골` : ''}`;
      if (win) {
        line.result = '우승';
        line.won = true;
        return true;
      }
      line.result = '준우승';
      return false;
    }
    if (!win) {
      line.result = rounds[i];
      return false;
    }
  }
  return false;
}

function roundNames(n: number): string[] {
  const all = ['64강', '32강', '16강', '8강', '4강', '결승'];
  return all.slice(all.length - n);
}

function pickUni(c: Ctx, exclude: string[], bias: number): Opp {
  const pool = UNIVERSITIES.filter((u) => !exclude.includes(u.id));
  const target = 55 + bias;
  const u = c.rng.weighted(pool, (x) => 1 / (1 + Math.abs(x.s - target)));
  return {
    name: u.name,
    s: u.s + (c.s.world.form[u.id] ?? 0) + c.rng.normal(0, 0.8),
  };
}

export const CIRCLE_LEAGUE_NAME = '교내 동아리 리그';
export const KUSF_NAME = 'KUSF 클럽챔피언십';

function pickAmateur(
  c: Ctx,
  pool: AmateurOpp[],
  target: number,
  used: Set<string>,
): Opp {
  const left = pool.filter((o) => !used.has(o.name));
  const o = c.rng.weighted(
    left.length > 0 ? left : pool,
    (x) => 1 / (1 + Math.abs(x.s - target)),
  );
  used.add(o.name);
  return { name: o.name, s: o.s + c.rng.normal(0, 0.8) };
}

export function circleSeason(c: Ctx): void {
  const { s, rng, rec } = c;
  const team = c.strength;
  const part = c.part;
  const mine = circleOf(s.circle);
  rec.months = MONTHS_SPRING.slice();

  c.step = 0;
  if (!s.history.some((h) => h.stage === 'club'))
    moment(c, `${mine.name} 신입 부원 환영회`, 'info');

  const league = newLine(
    'circle-league',
    CIRCLE_LEAGUE_NAME,
    'circle-league',
    mine.name,
  );
  const withForm = (x: (typeof CIRCLES)[number]) => ({
    id: x.id,
    name: x.name,
    s: x.s + (s.world.form[x.id] ?? 0),
    tilt: circleTilt(x.id),
  });
  const rivals = CIRCLES.filter((x) => x.id !== mine.id);
  const sameCollege = rivals.filter(
    (x) => mine.college !== null && x.college === mine.college,
  );
  const teams = [
    mine,
    ...rng.shuffle(sameCollege),
    ...rng.shuffle(rivals.filter((x) => !sameCollege.includes(x))),
  ]
    .slice(0, 10)
    .map(withForm);
  const rows = teams.map((t) => emptyRow(t.id, t.name));
  const me = teams.findIndex((t) => t.id === mine.id);
  const kusf = newLine('kusf', KUSF_NAME, 'circle-cup', mine.name);

  const kusfRegional = (): boolean => {
    c.step = 3;
    const used = new Set<string>();
    const passed = groupStage(
      c,
      kusf,
      [
        pickAmateur(c, KUSF_SOUTH, 43, used),
        pickAmateur(c, KUSF_SOUTH, 45, used),
        pickAmateur(c, KUSF_SOUTH, 46, used),
      ],
      team,
      part,
      'uni',
      4,
    );
    if (passed) moment(c, `${KUSF_NAME} ${KUSF_REGION_NAME} 예선 통과`, 'good');
    else kusf.result = `${KUSF_REGION_NAME} 예선 탈락`;
    return passed;
  };
  const kusfFinals = (): void => {
    c.step = 6;
    const used = new Set<string>();
    const advanced = groupStage(
      c,
      kusf,
      [
        pickAmateur(c, KUSF_NATIONAL, 45, used),
        pickAmateur(c, KUSF_NATIONAL, 46, used),
        pickAmateur(c, KUSF_NATIONAL, 47, used),
      ],
      team,
      part,
      'uni',
      4,
    );
    if (!advanced) {
      kusf.result = '본선 조별리그 탈락';
      return;
    }
    knockout(
      c,
      kusf,
      roundNames(3),
      (i) => pickAmateur(c, KUSF_NATIONAL, 47 + i, used),
      team,
      CUP_PART[c.role],
      'uni',
      () => false,
    );
    if (kusf.won) moment(c, `${KUSF_NAME} 우승! 전국 최강 동아리`, 'gold');
  };

  let toFinals = false;
  const plan = roundRobin(teams.length, teams.length < 8);
  const half = Math.ceil(plan.length / 2);
  plan.forEach((pairs, r) => {
    if (r === 3) toFinals = kusfRegional();
    if (r === half && toFinals) kusfFinals();
    c.step =
      r < half
        ? 1 + Math.floor((r / half) * 4)
        : 7 + Math.floor(((r - half) / (plan.length - half)) * 2);
    for (const [h, a] of pairs) {
      if (h === me || a === me) {
        const oppIdx = h === me ? a : h;
        const opp = teams[oppIdx];
        const [gf, ga] = play(
          c,
          league,
          team,
          opp.s,
          h === me,
          part,
          'uni',
          opp.name,
          opp.tilt,
        );
        record(rows[me], gf, ga);
        record(rows[oppIdx], ga, gf);
        if (isDerby(mine.id, opp.id)) {
          (rec.derby ??= []).push({
            oppId: opp.id,
            opp: opp.name,
            home: h === me,
            gf,
            ga,
          });
          moment(
            c,
            gf > ga
              ? `${DERBY_NAME} 승리! ${opp.name} 상대 ${gf}:${ga}`
              : gf < ga
                ? `${DERBY_NAME} 패배, ${opp.name} 상대 ${gf}:${ga}`
                : `${DERBY_NAME} 무승부, ${opp.name} 상대 ${gf}:${ga}`,
            gf > ga ? 'good' : gf < ga ? 'bad' : 'info',
          );
        }
      } else {
        const [gh, ga] = scoreline(
          rng,
          teams[h].s,
          teams[a].s,
          0.3,
          teams[h].tilt,
          teams[a].tilt,
        );
        record(rows[h], gh, ga);
        record(rows[a], ga, gh);
      }
    }
  });
  const table = sortTable(rows).map((row, i) => ({
    ...row,
    mark: (i === 0 ? 'champion' : '') as TableRow['mark'],
  }));
  const rank = table.findIndex((r) => r.id === mine.id) + 1;
  league.result = `${rank}위`;
  if (rank === 1) {
    league.won = true;
    moment(c, '교내 동아리 리그 우승!', 'gold');
  }

  c.step = 9;
  const cup = newLine(
    'circle-cup',
    '교내 동아리 축구대회',
    'circle-cup',
    mine.name,
  );
  const others = rivals.map(withForm);
  const met = new Set<string>();
  knockout(
    c,
    cup,
    roundNames(3),
    (i) => {
      const left = others.filter((t) => !met.has(t.id));
      const o = rng.weighted(
        left.length > 0 ? left : others,
        (x) => 1 / (1 + Math.abs(x.s - (42.5 + i * 1.8))),
      );
      met.add(o.id);
      return { name: o.name, s: o.s + rng.normal(0, 0.8), tilt: o.tilt };
    },
    team,
    CUP_PART[c.role],
    'uni',
    () => false,
  );
  if (cup.won) moment(c, '교내 동아리 축구대회 우승!', 'gold');

  rec.comps.push(league, kusf, cup);
  rec.table = table;
  rec.tableName = CIRCLE_LEAGUE_NAME;
  driftForm(s.world, rng, CIRCLE_IDS);
}

export function uniSeason(c: Ctx): void {
  const { s, rng, rec } = c;
  const team = c.strength;
  const part = c.part;
  rec.months = MONTHS_SPRING.slice();
  const banned = c0Banned(s);
  if (banned) rec.c0Ban = true;

  c.step = 0;
  const spring = newLine(
    'uni-spring',
    '춘계 대학축구연맹전',
    'uni-cup',
    UOU_NAME,
  );
  if (
    groupStage(
      c,
      spring,
      [
        pickUni(c, [UOU_ID], -2),
        pickUni(c, [UOU_ID], 0),
        pickUni(c, [UOU_ID], 1),
      ],
      team,
      part,
      'uni',
      4,
    )
  ) {
    c.step = 1;
    knockout(
      c,
      spring,
      roundNames(4),
      (i) => pickUni(c, [UOU_ID], i * 1.2),
      team,
      CUP_PART[c.role],
      'uni',
      () => false,
    );
    if (spring.won) moment(c, '춘계연맹전 우승!', 'gold');
  } else spring.result = '조별리그 탈락';
  rec.comps.push(spring);
  if (banned) {
    c.step = 1;
    moment(
      c,
      '학점 C0 미만으로 U리그 출전 정지. 연맹전·전국체전만 뛴다',
      'bad',
    );
  }

  const league = newLine('uni-league', UNI_REGION_NAME, 'uni-league', UOU_NAME);
  const teams = UNI_REGION.map((id) => ({
    id,
    name: UNI_BY_ID[id].name,
    s: UNI_BY_ID[id].s + (s.world.form[id] ?? 0),
  }));
  const rows = teams.map((t) => emptyRow(t.id, t.name));
  const me = teams.findIndex((t) => t.id === UOU_ID);
  const rounds = roundRobin(teams.length, true);
  const autumnCup = newLine(
    'uni-autumn',
    '추계 대학축구연맹전',
    'uni-cup',
    UOU_NAME,
  );
  rounds.forEach((pairs, r) => {
    c.step =
      r < 7 ? 1 + Math.floor((r / 7) * 4) : 7 + Math.floor(((r - 7) / 7) * 2);
    if (r === 7) {
      c.step = 6;
      if (
        groupStage(
          c,
          autumnCup,
          [
            pickUni(c, [UOU_ID], -2),
            pickUni(c, [UOU_ID], 0),
            pickUni(c, [UOU_ID], 1),
          ],
          team,
          part,
          'uni',
          4,
        )
      ) {
        knockout(
          c,
          autumnCup,
          roundNames(4),
          (i) => pickUni(c, [UOU_ID], i * 1.2),
          team,
          CUP_PART[c.role],
          'uni',
          () => false,
        );
        if (autumnCup.won) moment(c, '추계연맹전 우승!', 'gold');
      } else autumnCup.result = '조별리그 탈락';
      c.step = 7;
    }
    for (const [h, a] of pairs) {
      if (h === me || a === me) {
        const oppIdx = h === me ? a : h;
        const [gf, ga] = play(
          c,
          league,
          team,
          teams[oppIdx].s,
          h === me,
          banned ? BENCHED : part,
          'uni',
          teams[oppIdx].name,
        );
        if (banned) c.teamMatches -= 1;
        record(rows[me], gf, ga);
        record(rows[oppIdx], ga, gf);
      } else {
        const [gh, ga] = scoreline(rng, teams[h].s, teams[a].s, 0.8);
        record(rows[h], gh, ga);
        record(rows[a], ga, gh);
      }
    }
  });
  const table = sortTable(rows).map((row, i) => ({
    ...row,
    mark: (i === 0
      ? 'champion'
      : i < 2
        ? 'continental'
        : '') as TableRow['mark'],
  }));
  const rank = table.findIndex((r) => r.id === UOU_ID) + 1;
  league.result = `${rank}위`;
  if (rank === 1) {
    league.won = true;
    moment(c, '권역리그 1위!', 'gold');
  }
  rec.comps.push(league);
  rec.comps.push(autumnCup);
  rec.table = table;
  rec.tableName = UNI_REGION_NAME;

  c.step = 8;
  const festival = newLine(
    'uni-festival',
    '전국체육대회 대학부',
    'uni-cup',
    UOU_NAME,
  );
  knockout(
    c,
    festival,
    roundNames(4),
    (i) => pickUni(c, [UOU_ID], i),
    team,
    CUP_PART[c.role],
    'uni',
    () => false,
  );
  if (festival.won) moment(c, '전국체전 금메달! 울산에 금메달을', 'gold');
  rec.comps.push(festival);

  c.step = 9;
  const kings = newLine('uni-kings', 'U리그 왕중왕전', 'uni-cup', UOU_NAME);
  if (rank <= 2) {
    const matchesBefore = c.teamMatches;
    knockout(
      c,
      kings,
      roundNames(5),
      (i) => pickUni(c, [UOU_ID], 1 + i * 1.3),
      team,
      banned ? BENCHED : CUP_PART[c.role],
      'uni',
      () => false,
    );
    if (banned) c.teamMatches = matchesBefore;
    if (kings.won && kings.apps === 0) {
      moment(c, '울산대 왕중왕전 우승. 이번엔 밖에서 지켜봤다', 'info');
    } else if (kings.won && !s.trophies.some((t) => t.id === 'uni-kings')) {
      moment(
        c,
        '왕중왕전 우승! 결승에서 번번이 울던 울산대가 대학 최강에',
        'gold',
      );
      story(
        s,
        'kings',
        '울산대를 이끌고 U리그 왕중왕전 정상에 올랐다. 2024·2025 결승에서 연달아 졌던 그 대회다.',
      );
    } else if (kings.won) moment(c, '왕중왕전 우승! 대학 최강', 'gold');
    else if (kings.result === '준우승' && kings.apps > 0)
      moment(c, '왕중왕전 준우승… 울산대의 결승 징크스가 또 이어졌다', 'bad');
  } else kings.result = '권역 성적으로 출전권 미획득';
  rec.comps.push(kings);

  driftForm(s.world, rng, UNI_REGION);
}

interface Side extends Opp {
  id: string;
  tilt: Tilt;
}

function schoolSides(
  s: CareerState,
  level: SchoolLevel,
  kinds: SchoolKind[],
): Side[] {
  const form = (id: string) => s.world.form[id] ?? 0;
  return [
    ...SCHOOLS.filter((x) => x.level === level && kinds.includes(x.kind)).map(
      (x) => ({
        id: x.id,
        name: x.name,
        s: x.s + form(x.id),
        tilt: { atk: x.style.atk, def: x.style.def },
      }),
    ),
    ...kinds
      .flatMap((k) => SCHOOL_OPPS[level][k])
      .map((o) => ({
        id: o.name,
        name: o.name,
        s: o.s + form(o.name),
        tilt: FLAT,
      })),
  ];
}

function pickSide(
  c: Ctx,
  pool: Side[],
  target: number,
  used: Set<string>,
): Opp {
  const left = pool.filter((o) => !used.has(o.id));
  const o = c.rng.weighted(
    left.length > 0 ? left : pool,
    (x) => 1 / (1 + Math.abs(x.s - target)),
  );
  used.add(o.id);
  return { name: o.name, s: o.s + c.rng.normal(0, 0.8), tilt: o.tilt };
}

export function youthSeason(c: Ctx): void {
  const { s, rng, rec } = c;
  const me = schoolOf(s.school);
  const names = circuitOf(me);
  const team = c.strength;
  const part = c.part;
  const cupPart = CUP_PART[c.role];
  const normal = me.kind === 'normal';
  rec.months = MONTHS_SPRING.slice();
  const circuit = schoolSides(s, me.level, [me.kind]).filter(
    (x) => x.id !== me.id,
  );
  const open = normal
    ? circuit
    : schoolSides(s, me.level, ['youth', 'elite']).filter(
        (x) => x.id !== me.id,
      );
  const center = open.reduce((n, x) => n + x.s, 0) / open.length;
  const group = (line: CompLine, pool: Side[], used: Set<string>) =>
    groupStage(
      c,
      line,
      [
        pickSide(c, pool, center - 2, used),
        pickSide(c, pool, center, used),
        pickSide(c, pool, center + 1, used),
      ],
      team,
      part,
      'uni',
      4,
    );
  const cup = (line: CompLine, pool: Side[], used: Set<string>, n: number) =>
    knockout(
      c,
      line,
      roundNames(n),
      (i) => pickSide(c, pool, center + 1 + i * 1.2, used),
      team,
      cupPart,
      'uni',
      () => false,
    );

  c.step = 0;
  if (!s.history.some((h) => h.clubId === me.id))
    moment(
      c,
      normal ? `${me.name} 학교스포츠클럽 가입` : `${me.name} 축구부 입단`,
      'info',
    );

  if (names.spring) {
    const spring = newLine('youth-spring', names.spring, 'youth-cup', me.name);
    const used = new Set<string>();
    if (group(spring, open, used)) {
      c.step = 1;
      cup(spring, open, used, 4);
      if (spring.won) moment(c, `${names.spring} 우승!`, 'gold');
    } else spring.result = '조별리그 탈락';
    rec.comps.push(spring);
  }

  const league = newLine('youth-league', names.league, 'youth-league', me.name);
  const mid = newLine('youth-mid', names.mid, 'youth-cup', me.name);
  const teams: Side[] = [
    { id: me.id, name: me.name, s: team, tilt: c.tilt },
    ...rng.shuffle(circuit).slice(0, 7),
  ];
  const rows = teams.map((x) => emptyRow(x.id, x.name));
  const rounds = roundRobin(teams.length, true);
  const half = Math.ceil(rounds.length / 2);
  rounds.forEach((pairs, r) => {
    c.step =
      r < half
        ? 1 + Math.floor((r / half) * 4)
        : 7 + Math.floor(((r - half) / (rounds.length - half)) * 2);
    if (r === half) {
      c.step = 6;
      const used = new Set<string>();
      if (normal) cup(mid, circuit, used, 3);
      else if (group(mid, circuit, used)) cup(mid, circuit, used, 4);
      else mid.result = '조별리그 탈락';
      if (mid.won) moment(c, `${names.mid} 우승!`, 'gold');
      c.step = 7;
    }
    for (const [h, a] of pairs) {
      if (h === 0 || a === 0) {
        const o = h === 0 ? a : h;
        const [gf, ga] = play(
          c,
          league,
          team,
          teams[o].s,
          h === 0,
          part,
          'uni',
          teams[o].name,
          teams[o].tilt,
        );
        record(rows[0], gf, ga);
        record(rows[o], ga, gf);
      } else {
        const [gh, ga] = scoreline(
          rng,
          teams[h].s,
          teams[a].s,
          0.3,
          teams[h].tilt,
          teams[a].tilt,
        );
        record(rows[h], gh, ga);
        record(rows[a], ga, gh);
      }
    }
  });
  const spots = normal ? 1 : 2;
  const table = sortTable(rows).map((row, i) => ({
    ...row,
    mark: (i === 0
      ? 'champion'
      : i < spots
        ? 'continental'
        : '') as TableRow['mark'],
  }));
  const rank = table.findIndex((x) => x.id === me.id) + 1;
  league.result = `${rank}위`;
  if (rank === 1) {
    league.won = true;
    moment(c, `${names.league} 1위!`, 'gold');
  }
  rec.comps.push(league, mid);
  rec.table = table;
  rec.tableName = names.league;

  c.step = 9;
  const kings = newLine('youth-kings', names.kings, 'youth-cup', me.name);
  if (rank <= spots) {
    cup(kings, open, new Set<string>(), normal ? 3 : 4);
    if (kings.won) {
      moment(c, `${names.kings} 우승!`, 'gold');
      story(s, 'youth-kings', `${me.name}의 ${names.kings} 우승을 이끌었다.`);
    }
  } else kings.result = '리그 성적으로 출전권 미획득';
  rec.comps.push(kings);
  driftForm(
    s.world,
    rng,
    teams.map((x) => x.id),
  );
}

const EXTRA_AFC: Opp[] = [
  { name: '알사드', s: 72 },
  { name: '알두하일', s: 70 },
  { name: '알아인', s: 71 },
  { name: '샤바브 알아흘리', s: 70 },
  { name: '페르세폴리스', s: 69 },
  { name: '부리람 유나이티드', s: 68 },
  { name: '조호르 다룰 탁짐', s: 68 },
  { name: '멜버른 시티', s: 67 },
];

type ClubConf = 'UEFA' | 'AFC' | 'CONCACAF' | 'CONMEBOL';

function poolFor(c: Ctx, conf: ClubConf, excludeLeague: string): Opp[] {
  const out: Opp[] = [];
  for (const league of LEAGUES) {
    if (league.conf !== conf || league.tier !== 1) continue;
    if (league.id === excludeLeague) continue;
    for (const club of league.clubs) {
      if (club.id === c.teamId) continue;
      out.push({ name: club.name, s: clubStrength(c.s.world, club.id) });
    }
  }
  if (conf === 'AFC') out.push(...EXTRA_AFC);
  return out;
}

function pickOpp(c: Ctx, pool: Opp[], target: number): Opp {
  const o = c.rng.weighted(pool, (x) => 1 / (0.8 + Math.abs(x.s - target)));
  return { name: o.name, s: o.s + c.rng.normal(0, 0.8) };
}

export function proSeason(c: Ctx): void {
  const { s, rng, rec } = c;
  const league = leagueOfClub(s.world, c.teamId);
  const months = league.calendar === 'autumn' ? MONTHS_AUTUMN : MONTHS_SPRING;
  rec.months = months.slice();
  const team = c.strength;
  const part = c.part;

  const clubs = clubsIn(s.world, league.id);
  const str = clubs.map((cl) => clubStrength(s.world, cl.id));
  const rows = clubs.map((cl) => emptyRow(cl.id, cl.name));
  const me = clubs.findIndex((cl) => cl.id === c.teamId);
  const leagueLine = newLine(league.id, league.name, 'league', c.team);
  const rounds = roundRobin(clubs.length, clubs.length <= 24);

  const cupLine = league.cup
    ? newLine(`cup-${league.country}`, league.cup, 'cup', c.team)
    : null;
  const cupRounds = league.tier >= 3 ? roundNames(6) : roundNames(5);
  let cupAlive = !!cupLine;
  let cupRound = 0;
  const domestic: Opp[] = LEAGUES.filter(
    (l) => l.country === league.country,
  ).flatMap((l) =>
    clubsIn(s.world, l.id)
      .filter((cl) => cl.id !== c.teamId)
      .map((cl) => ({ name: cl.name, s: clubStrength(s.world, cl.id) })),
  );

  const cont = continentalFor(s.world, c.teamId);
  const contLine = cont
    ? newLine(cont.comp, CONTINENTAL[cont.comp].name, 'continental', c.team)
    : null;
  let contStage = 0;
  const contPool = cont
    ? poolFor(c, CONTINENTAL[cont.comp].conf as ClubConf, league.id)
    : [];

  const cupAt = new Set(
    [4, 9, 15, 22, 28, 32].map((x) => Math.floor((x / 34) * rounds.length)),
  );
  const contPhaseAt = Math.floor(rounds.length * 0.3);
  const contKoAt = Math.floor(rounds.length * 0.62);

  rounds.forEach((pairs, r) => {
    c.step = Math.min(
      months.length - 1,
      Math.floor((r / rounds.length) * months.length),
    );
    for (const [h, a] of pairs) {
      if (h === me || a === me) {
        const o = h === me ? a : h;
        const [gf, ga] = play(
          c,
          leagueLine,
          team,
          str[o],
          h === me,
          part,
          'club',
          clubs[o].name,
        );
        record(rows[me], gf, ga);
        record(rows[o], ga, gf);
      } else {
        const [gh, ga] = scoreline(rng, str[h], str[a], 1.2);
        record(rows[h], gh, ga);
        record(rows[a], ga, gh);
      }
    }

    if (cupLine && cupAlive && cupAt.has(r)) {
      const i = cupRound;
      const name = cupRounds[i];
      const isFinal = i === cupRounds.length - 1;
      const o = pickOpp(c, domestic, team - 6 + i * 2.2);
      const before = snap(cupLine);
      const [gf, ga] = play(
        c,
        cupLine,
        team,
        o.s,
        !isFinal && rng.chance(0.5),
        CUP_PART[c.role],
        'club',
        o.name,
      );
      let win = gf > ga;
      if (gf === ga) win = shootout(rng, team, o.s);
      logGame(cupLine, name, o.name, gf, ga, before, {
        ...(gf === ga ? { pk: win ? 'won' : 'lost' } : {}),
      });
      if (isFinal) {
        finalMoment(c, cupLine.name, o.name, gf, ga, win);
        cupLine.final = `${o.name} ${gf}-${ga}${gf === ga ? ' (승부차기)' : ''}`;
        cupLine.result = win ? '우승' : '준우승';
        cupLine.won = win;
        if (win) moment(c, `${league.cup} 우승!`, 'gold');
        cupAlive = false;
      } else if (!win) {
        cupLine.result = name;
        cupAlive = false;
      }
      cupRound += 1;
    }

    if (contLine && cont && r === contPhaseAt && contStage === 0) {
      const base = CONTINENTAL[cont.comp].base;
      const isUefa = CONTINENTAL[cont.comp].conf === 'UEFA';
      const groups = CONTINENTAL[cont.comp].conf === 'CONMEBOL';
      let pts = 0;
      const games = cont.comp === 'ccc' ? 0 : groups ? 6 : 8;
      for (let g = 0; g < games; g += 1) {
        const o = pickOpp(c, contPool, base + rng.normal(0, 3));
        const before = snap(contLine);
        const [gf, ga] = play(
          c,
          contLine,
          team,
          o.s,
          g % 2 === 0,
          part,
          'club',
          o.name,
        );
        logGame(
          contLine,
          groups ? '조별리그' : '리그 페이즈',
          o.name,
          gf,
          ga,
          before,
        );
        pts += gf > ga ? 3 : gf === ga ? 1 : 0;
      }
      if (games === 0 || pts >= (isUefa ? 15 : groups ? 10 : 12)) contStage = 1;
      else if (isUefa && pts >= 10) {
        const o = pickOpp(c, contPool, base + 1);
        const before = snap(contLine);
        let my = 0;
        let their = 0;
        for (let leg = 0; leg < 2; leg += 1) {
          const [gf, ga] = play(
            c,
            contLine,
            team,
            o.s,
            leg === 0,
            part,
            'club',
            o.name,
          );
          my += gf;
          their += ga;
        }
        const win = my > their || (my === their && shootout(rng, team, o.s));
        logGame(contLine, '플레이오프', o.name, my, their, before, {
          agg: true,
          ...(my === their ? { pk: win ? 'won' : 'lost' } : {}),
        });
        if (win) contStage = 1;
        else {
          contLine.result = '플레이오프';
          contStage = 2;
        }
      } else {
        contLine.result = '리그 페이즈 탈락';
        contStage = 2;
      }
    }
    if (contLine && cont && r === contKoAt && contStage === 1) {
      const base = CONTINENTAL[cont.comp].base;
      const won = knockout(
        c,
        contLine,
        roundNames(4),
        (i) => pickOpp(c, contPool, base + 2 + i * 1.8),
        team,
        part,
        'club',
        (i) => i < 3,
      );
      if (won) {
        moment(c, `${CONTINENTAL[cont.comp].name} 우승!`, 'gold');
        if (CONTINENTAL[cont.comp].top) {
          s.world.champions.push({
            year: s.year,
            comp: cont.comp,
            clubId: c.teamId,
          });
        }
      }
      contStage = 2;
    }
  });

  if (cupLine && !cupLine.result)
    cupLine.result = cupRounds[Math.min(cupRound, cupRounds.length - 1)];
  const table = markTable(league, sortTable(rows));
  const rank = table.findIndex((row) => row.id === c.teamId) + 1;
  leagueLine.result = `${rank}위`;
  c.step = months.length - 1;
  if (rank === 1) {
    leagueLine.won = true;
    moment(c, `${league.name} 우승!`, 'gold');
  } else moment(c, `${league.name} ${rank}위로 시즌 마감`, 'info');
  rec.comps.push(leagueLine);
  if (cupLine) rec.comps.push(cupLine);
  if (contLine) rec.comps.push(contLine);
  rec.table = table;
  rec.tableName = league.name;
  s.world.tables[league.id] = table;

  if (isClubWorldCupYear(s.year) && clubWorldCupEligible(c, league)) {
    c.step = months.length - 1;
    const line = newLine('cwc', 'FIFA 클럽 월드컵', 'cwc', c.team);
    const pool = [
      ...poolFor(c, 'UEFA', '').filter((o) => o.s >= 80),
      ...poolFor(c, 'CONMEBOL', '').filter((o) => o.s >= 75),
      ...poolFor(c, 'CONCACAF', '').filter((o) => o.s >= 74),
      ...poolFor(c, 'AFC', '').filter((o) => o.s >= 74),
    ];
    if (
      groupStage(
        c,
        line,
        [pickOpp(c, pool, 74), pickOpp(c, pool, 77), pickOpp(c, pool, 80)],
        team,
        part,
        'club',
        4,
      )
    ) {
      const won = knockout(
        c,
        line,
        roundNames(4),
        (i) => pickOpp(c, pool, 80 + i * 2),
        team,
        part,
        'club',
        () => false,
      );
      if (won) moment(c, '클럽 월드컵 우승! 세계 최고의 클럽', 'gold');
    } else line.result = '조별리그 탈락';
    rec.comps.push(line);
  }

  promotion(c, league, table);
  driftForm(
    s.world,
    rng,
    clubs.map((cl) => cl.id),
  );
}

function clubWorldCupEligible(c: Ctx, league: LeagueDef): boolean {
  const won = c.s.world.champions.some(
    (x) => x.clubId === c.teamId && x.year > c.s.year - 4,
  );
  if (won) return true;
  if (league.tier !== 1) return false;
  const s = clubStrength(c.s.world, c.teamId);
  if (league.conf === 'UEFA') return s >= 85;
  if (league.conf === 'AFC') return s >= 78;
  if (league.conf === 'CONCACAF') return s >= 75;
  if (league.conf === 'CONMEBOL') return s >= 76;
  return false;
}

function setLeague(c: Ctx, clubId: string, leagueId: string): void {
  const home = CLUB_BY_ID[clubId]
    ? LEAGUES.find((l) => l.clubs.some((x) => x.id === clubId))?.id
    : null;
  if (home === leagueId) delete c.s.world.moved[clubId];
  else c.s.world.moved[clubId] = leagueId;
}

function promotion(c: Ctx, league: LeagueDef, table: TableRow[]): void {
  const { rng, s } = c;
  if (league.down) {
    const lower = quickTable(s.world, rng, league.down.to);
    const down = table.slice(table.length - league.down.n);
    const up = lower.slice(0, league.down.n);
    for (const row of down) setLeague(c, row.id, league.down.to);
    for (const row of up) setLeague(c, row.id, league.id);
    if (down.some((r) => r.id === c.teamId)) {
      moment(
        c,
        `${league.name} 강등… 다음 시즌은 ${LEAGUE_NAME(league.down.to)}`,
        'bad',
      );
      c.rec.notes.push('relegated');
      story(s, 'relegated', `${c.team}가 강등되는 아픔을 겪었다.`);
    }
    driftForm(
      s.world,
      rng,
      lower.map((r) => r.id),
    );
  }
  if (league.up) {
    const upper = quickTable(s.world, rng, league.up.to);
    const up = table.slice(0, league.up.n);
    const down = upper.slice(upper.length - league.up.n);
    for (const row of down) setLeague(c, row.id, league.id);
    for (const row of up) setLeague(c, row.id, league.up.to);
    if (up.some((r) => r.id === c.teamId)) {
      moment(c, `${LEAGUE_NAME(league.up.to)} 승격!`, 'gold');
      c.rec.notes.push('promoted');
      story(s, 'promoted', `${c.team}의 승격을 이끌었다.`);
    }
    driftForm(
      s.world,
      rng,
      upper.map((r) => r.id),
    );
  }
}

function LEAGUE_NAME(id: string): string {
  return LEAGUES.find((l) => l.id === id)?.name ?? id;
}

export function nationalYear(c: Ctx): void {
  const { s, rng, rec } = c;
  if (s.stage === 'military' && s.military === 'active') return;
  const nation = NATION_BY_ID[s.nationality] ?? NATIONS[0];
  const me = ovr(s);
  const repBonus = (s.reputation - 50) / 25;
  const seniorLine = nation.strength + 1;
  const callSenior = sigmoid((me - seniorLine + repBonus) / 1.8);
  const calledSenior = s.age >= 18 && rng.chance(callSenior);
  const natStep = rec.months.length;
  let usedStep = false;

  const natPart = (threshold: number): Part => {
    const role = roleFromGap(me - threshold - 1);
    return ROLE_PART[role];
  };

  if (calledSenior) {
    const line = newLine(
      'a-match',
      `${nation.name} 대표팀 평가전·예선`,
      'national',
      nation.name,
    );
    const n = rng.int(4, 7);
    for (let i = 0; i < n; i += 1) {
      const opp = nation.strength - 5 + rng.normal(0, 5);
      play(
        c,
        line,
        nation.strength,
        opp,
        i % 2 === 0,
        natPart(seniorLine),
        'nat',
        '',
      );
    }
    line.result = `${line.apps}경기`;
    if (line.apps > 0) {
      rec.national.push(line);
      rec.caps += line.apps;
      if (s.milestones.firstCap === null) {
        s.milestones.firstCap = s.year;
        moment(c, `${nation.name} 국가대표 첫 발탁`, 'gold');
        story(s, 'first-cap', `${nation.name} 국가대표로 처음 A매치에 나섰다.`);
      }
    }
  }

  for (const t of TOURNAMENTS) {
    if (!t.year(s.year)) continue;
    if (t.conf !== 'ALL' && t.conf !== nation.conf) continue;
    let eligible = true;
    let wildcard = false;
    if (t.level === 'u20') eligible = s.age <= 20;
    if (t.level === 'u23' && s.age > 23) {
      eligible = false;
      if (me >= seniorLine + 1) {
        const want = nation.service && s.military === 'pending' ? 0.75 : 0.25;
        if (rng.chance(want)) {
          eligible = true;
          wildcard = true;
        }
      }
    }
    if (!eligible) continue;

    let qualified = true;
    if (t.id === 'wc') qualified = rng.chance(nation.wcQual);
    else if (t.id === 'olympics')
      qualified = rng.chance(clamp((nation.strength - 58) / 22, 0.15, 0.85));
    else if (t.id === 'u20wc')
      qualified = rng.chance(clamp((nation.strength - 50) / 30, 0.3, 0.9));
    if (!qualified) continue;

    const offset = t.level === 'senior' ? 0 : t.level === 'u23' ? -8 : -13;
    const threshold = seniorLine + offset;
    const called =
      t.level === 'senior'
        ? calledSenior
        : wildcard || rng.chance(sigmoid((me - threshold + repBonus) / 1.8));
    if (!called) continue;

    c.step = natStep;
    usedStep = true;
    moment(
      c,
      `${t.name} ${nation.name} 대표팀 발탁${wildcard ? ' (와일드카드)' : ''}`,
      'good',
    );
    const teamStr = nation.strength + offset * 0.8;
    const line = newLine(t.id, t.name, 'national', nation.name);
    const opps = NATIONS.filter(
      (n) => n.id !== nation.id && (t.conf === 'ALL' || n.conf === t.conf),
    );
    const faced: string[] = [];
    const oppFor = (bias: number): Opp => {
      const target = t.base + offset * 0.8 + bias;
      const left = opps.filter((n) => !faced.includes(n.name));
      const n = rng.weighted(
        left.length > 0 ? left : opps,
        (x) => 1 / (1 + Math.abs(x.strength + offset * 0.8 - target)),
      );
      faced.push(n.name);
      return { name: n.name, s: target + rng.normal(0, 1.5) };
    };
    const part = natPart(threshold);
    const advanced = groupStage(
      c,
      line,
      [oppFor(-6), oppFor(-2), oppFor(1)],
      teamStr,
      part,
      'nat',
      3,
    );
    if (advanced) {
      const rounds = roundNames(t.rounds);
      const won = knockout(
        c,
        line,
        rounds,
        (i) => oppFor(2 + i * 2),
        teamStr,
        part,
        'nat',
        () => false,
      );
      if (t.id === 'olympics' && line.result === '4강') {
        const o = oppFor(3);
        const before = snap(line);
        const [gf, ga] = play(
          c,
          line,
          teamStr,
          o.s,
          false,
          part,
          'nat',
          o.name,
        );
        const win = gf > ga || (gf === ga && shootout(rng, teamStr, o.s));
        logGame(line, '3·4위전', o.name, gf, ga, before, {
          ...(gf === ga ? { pk: win ? 'won' : 'lost' } : {}),
        });
        line.result = win ? '동메달' : '4위';
      }
      if (won) moment(c, `${t.name} 우승!`, 'gold');
      if (t.id === 'olympics' || t.id === 'asiangames') {
        if (line.result === '우승') line.result = '금메달';
        if (line.result === '준우승') line.result = '은메달';
      }
    } else line.result = '조별리그 탈락';
    if (line.apps === 0) continue;
    rec.national.push(line);
    if (t.level === 'senior') rec.caps += line.apps;

    const medal = ['금메달', '은메달', '동메달'].includes(line.result);
    if (
      nation.service &&
      (s.military === 'pending' ||
        s.military === 'sangmu' ||
        s.military === 'active') &&
      ((t.exempt === 'gold' && line.result === '금메달') ||
        (t.exempt === 'medal' && medal))
    ) {
      s.military = 'exempt';
      moment(c, '병역 특례! 군 문제를 해결했다', 'gold');
      story(s, 'exempt', `${t.name} ${line.result}으로 병역 특례를 받았다.`);
      rec.notes.push('exempt');
    }
  }
  if (usedStep) rec.months.push('여름');
}

export function seasonPart(role: Role): Part {
  return ROLE_PART[role];
}

export function uniRole(s: CareerState): Role {
  const gap = ovr(s) - (UNI_BY_ID[UOU_ID].s + (s.world.form[UOU_ID] ?? 0));
  const first = !s.history.some((h) => h.stage === 'uni');
  let role = roleFromGap(gap - (first ? (s.uniYear === 1 ? 3 : 2) : 0));
  role = shiftRole(role, s.next.role);
  return role;
}

export function proRole(
  s: CareerState,
  clubId: string,
  promised: Role | null,
): Role {
  const gap = ovr(s) - clubStrength(s.world, clubId);
  let role = roleFromGap(gap);
  if (promised) {
    const order: Role[] = ['backup', 'rotation', 'starter', 'key'];
    const a = order.indexOf(role);
    const b = order.indexOf(promised);
    role = order[clamp(a + Math.sign(b - a), 0, 3)];
  }
  if (s.captainOf === clubId) role = shiftRole(role, 1);
  role = shiftRole(role, s.next.role);
  return role;
}

export function teamLabel(s: CareerState): string {
  if (s.stage === 'middle' || s.stage === 'high')
    return schoolOf(s.school).name;
  if (s.stage === 'club') return circleOf(s.circle).name;
  if (s.stage === 'uni') return UOU_NAME;
  if (s.stage === 'military' && s.military === 'active') return '현역 복무';
  return s.contract ? clubName(s.contract.clubId) : '무소속';
}

export function leagueLabel(s: CareerState): string {
  if (s.stage === 'middle' || s.stage === 'high')
    return circuitOf(schoolOf(s.school)).league;
  if (s.stage === 'club') return CIRCLE_LEAGUE_NAME;
  if (s.stage === 'uni') return 'U리그';
  if (!s.contract) return '';
  return leagueOfClub(s.world, s.contract.clubId)?.name ?? '';
}

export function contName(id: ContinentalId): string {
  return CONTINENTAL[id].name;
}
