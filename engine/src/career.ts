import { CIRCLE_BY_ID, circleOf, circleTilt } from './data/circles.ts';
import { CLUB_BY_ID, SANGMU_ID } from './data/leagues.ts';
import { MAJORS, majorOf } from './data/majors.ts';
import { NATIONS, NATION_BY_ID, COUNTRY_NAME } from './data/nations.ts';
import {
  ACTION_KEYS,
  ATTR_LABEL,
  POSITIONS,
  STYLES,
  focusCandidates,
  keysFor,
} from './data/positions.ts';
import {
  ROSTER_BY_ID,
  STRENGTH_WORDS,
  rosterAvatar,
  rosterMajor,
  rosterPositions,
  rosterRole,
  strengthAttr,
  type RosterPlayer,
  type Strength,
} from './data/roster.ts';
import {
  SCHOOL_BY_ID,
  SCHOOL_CARE,
  circuitOf,
  schoolOf,
} from './data/schools.ts';
import { AGING_CAP, SHOP, SHOP_BY_ID } from './data/shop.ts';
import {
  TRACK_BY_ID,
  TRACK_MAJOR,
  posTrain,
  trackTrain,
} from './data/tracks.ts';
import {
  GPA_MAX,
  GPA_SD,
  STUDY_PLANS,
  UNI_BY_ID,
  UNI_YEAR_LABEL,
  UOU_ID,
  UOU_NAME,
} from './data/university.ts';
import {
  ballonDor,
  circleAwards,
  nationalAwards,
  proAwards,
  uniAwards,
  yearAwards,
  youthAwards,
} from './awards.ts';
import {
  VARSITY_NAME,
  circleRole,
  circleStrength,
  scoutOption,
  scoutReady,
  tryoutChance,
  tryoutOption,
} from './circle.ts';
import { dln, sigmoid } from './dmath.ts';
import {
  addMorale,
  addRep,
  applyTurningPoint,
  rollTurningPoint,
} from './events.ts';
import {
  isRival,
  makeOffers,
  marketScore,
  offerSubtitle,
  offerTitle,
  renewalOffer,
  valueOf,
  wageFor,
} from './market.ts';
import {
  ROLE_LABEL,
  UNI_ROLE_LABEL,
  START_AGE,
  START_YEAR,
  bump,
  develop,
  ovr,
  rollHidden,
  rollStarter,
  roleFromGap,
  youthAttrs,
} from './player.ts';
import { seasonReactions } from './reactions.ts';
import {
  enrollOption,
  highSchoolOptions,
  isYouth,
  schoolStrength,
  schoolTestChance,
  youthRole,
} from './school.ts';
import { Rng, hashSeed } from './rng.ts';
import {
  CIRCLE_LEAGUE_NAME,
  MONTHS_SPRING,
  circleSeason,
  nationalYear,
  proRole,
  proSeason,
  seasonPart,
  story,
  uniRole,
  uniSeason,
  youthSeason,
  type Ctx,
} from './season.ts';
import { AMATEUR_KINDS, summarize, careerTitle, legendsOf } from './summary.ts';
import type {
  Action,
  AttrKey,
  Candidate,
  CareerState,
  CreationInput,
  Decision,
  NextBoost,
  Offer,
  PathOption,
  Position,
  SeasonRecord,
  Trophy,
} from './types.ts';
import { EngineError, clamp, formatMoney, josa, round2 } from './util.ts';
import {
  FLAT,
  clubName,
  clubStrength,
  leagueOfClub,
  newWorld,
} from './world.ts';

// 경기 결과가 달라지는 수정(규칙·명단·동아리·밸런스 숫자)을 하면 1 올린다.
// 올리면 이전 버전으로 저장된 커리어는 이어 할 수 없다 (첫 화면에 안내가 뜬다).
export const ENGINE_VERSION = 16;

const NATIONALITY = 'KOR';

const SENIOR_IDS = new Set([
  'a-match',
  'wc',
  'asiancup',
  'euro',
  'copa',
  'goldcup',
]);

function freshNext(): NextBoost {
  return {
    growth: 0,
    gpa: 0,
    role: 0,
    offers: 0,
    injury: 0,
    aging: 0,
    rival: false,
  };
}

const NAME_RE = /^[\p{L}\p{N} ._-]{1,12}$/u;

function wordsOk(list: unknown, position: Position, max: number): boolean {
  const keys = keysFor(position);
  return (
    Array.isArray(list) &&
    list.length >= 1 &&
    list.length <= max &&
    new Set(list).size === list.length &&
    list.every(
      (s) =>
        typeof s === 'string' &&
        (s in STRENGTH_WORDS || s in ATTR_LABEL) &&
        keys.includes(strengthAttr(s as Strength)),
    )
  );
}

export function rosterProblem(p: RosterPlayer): string | null {
  if (!/^[a-z0-9-]{1,40}$/.test(p.id))
    return 'id 는 영문 소문자·숫자·하이픈이에요.';
  const team = CIRCLE_BY_ID[p.team];
  if (!team || !team.playable) return '팀은 커널이에요.';
  if (!NAME_RE.test(p.name)) return '이름은 1~12자의 글자·숫자예요.';
  if (
    p.ovr !== undefined &&
    !(Number.isInteger(p.ovr) && p.ovr >= 40 && p.ovr <= 65)
  )
    return '시작 OVR 은 40~65 사이 정수예요.';
  if (p.range !== undefined) {
    const [lo, hi] = Array.isArray(p.range) ? p.range : [NaN, NaN];
    if (
      !(Number.isInteger(lo) && Number.isInteger(hi)) ||
      lo < 24 ||
      hi > 74 ||
      lo >= hi
    )
      return '시작 능력치 범위는 24~74 안의 [하한, 상한] 이에요.';
    const total = 282 + ((p.ovr ?? 50) - 50) * 6;
    if (
      lo * 6 > total ||
      hi * 6 < total ||
      lo > (p.ovr ?? 50) ||
      hi < (p.ovr ?? 50)
    )
      return '시작 능력치 범위로는 그 OVR 을 만들 수 없어요.';
  }
  if (!Number.isInteger(p.number) || p.number < 1 || p.number > 99)
    return '등번호는 1~99 사이예요.';
  if (!POSITIONS.some((x) => x.id === p.position))
    return '포지션이 올바르지 않아요.';
  if (!MAJORS.some((m) => m.id === rosterMajor(p)))
    return '전공이 올바르지 않아요.';
  if (
    p.foot !== undefined &&
    p.foot !== 'right' &&
    p.foot !== 'left' &&
    p.foot !== 'both'
  )
    return '주발이 올바르지 않아요.';
  if (p.strengths !== undefined && !wordsOk(p.strengths, p.position, 3))
    return '강점은 그 포지션에 맞는 능력 1~3개예요.';
  if (p.alt !== undefined) {
    const a = p.alt;
    if (
      !a ||
      typeof a !== 'object' ||
      !POSITIONS.some((x) => x.id === a.position)
    )
      return '두 번째 포지션이 올바르지 않아요.';
    if (a.position === p.position)
      return '두 번째 포지션이 첫 포지션과 같아요.';
    if ((a.position === 'GK') !== (p.position === 'GK'))
      return '골키퍼와 필드 포지션은 함께 둘 수 없어요.';
    if (
      a.style !== undefined &&
      !STYLES[a.position].some((x) => x.id === a.style)
    )
      return '두 번째 포지션에 없는 플레이 스타일이에요.';
    if (a.strengths !== undefined && !wordsOk(a.strengths, a.position, 3))
      return '두 번째 포지션의 강점이 올바르지 않아요.';
  }
  if (p.weaknesses !== undefined) {
    if (!wordsOk(p.weaknesses, p.position, 2))
      return '약점은 그 포지션에 맞는 능력 1~2개예요.';
    const weak = p.weaknesses.map(strengthAttr);
    const strong = [...(p.strengths ?? []), ...(p.alt?.strengths ?? [])].map(
      strengthAttr,
    );
    if (weak.some((k) => strong.includes(k)))
      return '강점과 약점이 같은 능력이에요.';
  }
  if (
    p.style !== undefined &&
    !STYLES[p.position].some((x) => x.id === p.style)
  )
    return '그 포지션에 없는 플레이 스타일이에요.';
  if (p.focus !== undefined) {
    const keys = keysFor(p.position);
    if (
      !Array.isArray(p.focus) ||
      p.focus.length > 2 ||
      new Set(p.focus).size !== p.focus.length ||
      !p.focus.every((k) => keys.includes(k))
    )
      return '집중 육성 능력치가 올바르지 않아요.';
  }
  const a = rosterAvatar(p);
  if (!(
    Number.isInteger(a.skin) &&
    a.skin >= 0 &&
    a.skin < 4 &&
    Number.isInteger(a.hair) &&
    a.hair >= 0 &&
    a.hair < 6 &&
    Number.isInteger(a.hairColor) &&
    a.hairColor >= 0 &&
    a.hairColor < 5
  ))
    return '아바타가 올바르지 않아요.';
  return null;
}

export function validateInput(input: CreationInput): void {
  const fail = (msg: string) => {
    throw new EngineError(msg);
  };
  if (!input || typeof input !== 'object') fail('선수 정보가 없어요.');
  if (
    !Number.isInteger(input.seed) ||
    input.seed < 0 ||
    input.seed > 0xffffffff
  )
    fail('시드가 올바르지 않아요.');
  const p =
    typeof input.player === 'string' ? ROSTER_BY_ID[input.player] : undefined;
  if (!p) fail('명단에 없는 선수예요.');
  const problem = rosterProblem(p as RosterPlayer);
  if (problem) fail(`명단 정보가 올바르지 않아요: ${problem}`);
  if (
    input.position !== undefined &&
    !rosterPositions(p as RosterPlayer).includes(input.position)
  )
    fail('그 선수가 뛰지 않는 포지션이에요.');
  const school =
    typeof input.school === 'string' ? SCHOOL_BY_ID[input.school] : undefined;
  if (!school || school.level !== 'middle') fail('중학교를 골라 주세요.');
  if (input.focus !== undefined) {
    const allowed = focusCandidates(
      input.position ?? (p as RosterPlayer).position,
    );
    const f = input.focus;
    if (
      !Array.isArray(f) ||
      f.length < 1 ||
      f.length > 2 ||
      new Set(f).size !== f.length ||
      !f.every((k) => allowed.includes(k))
    )
      fail('집중 육성 능력치는 후보 가운데 1~2개예요.');
  }
}

function defaultFocus(position: Position): AttrKey[] {
  return focusCandidates(position).slice(0, 2);
}

export function rosterStarter(
  raw: Pick<CreationInput, 'seed' | 'player' | 'position'>,
): Candidate {
  const p = ROSTER_BY_ID[raw.player];
  const position = raw.position ?? p.position;
  const role = rosterRole(p, position);
  const strong = [...new Set((role.strengths ?? []).map(strengthAttr))];
  const weak = [...new Set((p.weaknesses ?? []).map(strengthAttr))];
  return rollStarter(raw.seed, position, {
    style: role.style,
    strengths: strong,
    weaknesses: weak,
    ovr: p.ovr,
    range: p.range,
  });
}

export function createCareer(raw: CreationInput): CareerState {
  validateInput(raw);
  const p = ROSTER_BY_ID[raw.player];
  const position = raw.position ?? p.position;
  const base: CreationInput = {
    seed: raw.seed,
    player: raw.player,
    school: raw.school,
    ...(raw.focus ? { focus: raw.focus.slice() } : {}),
  };
  const input: CreationInput =
    position === p.position ? base : { ...base, position };
  const cand = rosterStarter(input);
  const focus = raw.focus
    ? raw.focus.slice()
    : position === p.position && p.focus
      ? p.focus.slice()
      : defaultFocus(position);
  const rng = new Rng(hashSeed(`career:${input.seed}`));
  const hidden = rollHidden(rng);
  const nation = NATION_BY_ID[NATIONALITY] ?? NATIONS[0];
  const attrs = youthAttrs(cand.attrs, position);
  const school = schoolOf(input.school);
  const s: CareerState = {
    v: ENGINE_VERSION,
    seed: input.seed,
    rng: 0,
    input,
    log: [],
    name: p.name,
    number: p.number,
    position,
    ...(p.alt
      ? { altPosition: position === p.position ? p.alt.position : p.position }
      : {}),
    foot: p.foot === 'left' ? 'left' : 'right',
    nationality: NATIONALITY,
    major: rosterMajor(p),
    circle: p.team,
    avatar: rosterAvatar(p),
    styleId: cand.styleId,
    attrs,
    focus,
    focusChanges: 0,
    hidden,
    year: START_YEAR,
    age: START_AGE,
    morale: 55,
    reputation: 5,
    weakFoot: p.foot === 'both' ? rng.int(75, 90) : rng.int(15, 35),
    weakFootPlan: 0,
    injury: null,
    majorInjuries: 0,
    cash: 0,
    earnings: 0,
    topFee: 0,
    owned: [],
    shop: [],
    shopBought: false,
    mods: { growth: 0, injury: 0, wage: 0, aging: 0 },
    next: freshNext(),
    stage: 'middle',
    uniYear: 1,
    school: school.id,
    track: null,
    study: 'balance',
    graduated: false,
    contract: null,
    parent: null,
    military: nation.service ? 'pending' : 'none',
    adapted: [],
    captainOf: null,
    world: newWorld(),
    phase: 'preseason',
    decision: null,
    tp: null,
    tpResult: null,
    tpSeen: {},
    lastPress: 0,
    history: [],
    trophies: [],
    awards: [],
    ballon: [],
    story: [],
    milestones: {
      debut: null,
      firstGoal: null,
      firstTitle: null,
      firstCap: null,
    },
    caps: 0,
    intlGoals: 0,
    peak: 0,
    clubs: [],
    loans: 0,
    lastDelta: 0,
    retired: null,
  };
  s.rng = rng.s;
  s.peak = ovr(s);
  story(
    s,
    'start',
    school.club
      ? `${school.name}에 입학해 ${clubName(school.club)} U-15 유니폼을 입었다.`
      : `${school.name}에 입학해 축구부에 들어갔다.`,
  );
  return s;
}

function seasonLabel(s: CareerState): string {
  if (s.stage === 'pro' && s.contract) {
    const league = leagueOfClub(s.world, s.contract.clubId);
    if (league.calendar === 'autumn')
      return `${s.year - 1}/${String(s.year % 100).padStart(2, '0')} 시즌`;
  }
  return `${s.year} 시즌`;
}

function stageLabel(s: CareerState): string {
  if (s.stage === 'middle') return `중학교 ${UNI_YEAR_LABEL[s.uniYear] ?? ''}`;
  if (s.stage === 'high') return `고등학교 ${UNI_YEAR_LABEL[s.uniYear] ?? ''}`;
  if (s.stage === 'club') return `동아리 ${UNI_YEAR_LABEL[s.uniYear] ?? ''}`;
  if (s.stage === 'uni') return `대학 ${UNI_YEAR_LABEL[s.uniYear] ?? ''}`;
  if (s.stage === 'military') return '현역 복무';
  if (s.contract?.sangmu) return '상무 복무';
  if (s.contract?.loan) return '임대';
  const proSeasons = s.history.filter((h) => h.stage === 'pro').length;
  return `프로 ${proSeasons + 1}년차`;
}

function simulateSeason(s: CareerState, rng: Rng): SeasonRecord {
  const attrsStart = { ...s.attrs };
  const ovrStart = ovr(s);
  const youth = isYouth(s);
  const school = schoolOf(s.school);
  const rec: SeasonRecord = {
    year: s.year,
    label: seasonLabel(s),
    age: s.age,
    stage: s.stage,
    stageLabel: stageLabel(s),
    team: youth
      ? school.name
      : s.stage === 'club'
        ? circleOf(s.circle).name
        : s.stage === 'uni'
          ? UOU_NAME
          : s.stage === 'military'
            ? '현역 복무'
            : clubName(s.contract?.clubId ?? ''),
    clubId: youth
      ? school.id
      : s.stage === 'pro'
        ? (s.contract?.clubId ?? null)
        : null,
    leagueId:
      s.stage === 'pro' && s.contract
        ? leagueOfClub(s.world, s.contract.clubId).id
        : null,
    leagueName: youth
      ? circuitOf(school).league
      : s.stage === 'pro' && s.contract
        ? leagueOfClub(s.world, s.contract.clubId).name
        : s.stage === 'uni'
          ? 'U리그'
          : s.stage === 'club'
            ? CIRCLE_LEAGUE_NAME
            : '',
    role: null,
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
    avgRating: 0,
    cleanSheets: 0,
    saves: 0,
    ovrStart,
    ovrEnd: ovrStart,
    attrsStart,
    attrsEnd: attrsStart,
    comps: [],
    national: [],
    caps: 0,
    trophies: [],
    awards: [],
    ballonRank: null,
    ballonScore: 0,
    table: null,
    tableName: '',
    reactions: [],
    moments: [],
    months: MONTHS_SPRING.slice(),
    injuries: [],
    wage: 0,
    value: 0,
    notes: [],
  };

  const major = majorOf(s.major);
  let strength = 50;
  let adapt = 0;
  if (youth) {
    strength = schoolStrength(s);
    rec.role = youthRole(s);
  } else if (s.stage === 'club') {
    strength = circleStrength(s);
    rec.role = circleRole(s);
  } else if (s.stage === 'uni') {
    strength = UNI_BY_ID[UOU_ID].s + (s.world.form[UOU_ID] ?? 0);
    rec.role = uniRole(s);
  } else if (s.stage === 'pro' && s.contract) {
    strength = clubStrength(s.world, s.contract.clubId);
    rec.role = proRole(s, s.contract.clubId, s.contract.role);
    const country = leagueOfClub(s.world, s.contract.clubId).country;
    if (country !== s.nationality && !s.adapted.includes(country)) {
      if (major.adapt?.includes(country)) s.adapted.push(country);
      else {
        adapt = 0.15;
        rec.notes.push('adapting');
      }
    }
  }

  const ctx: Ctx = {
    s,
    rng,
    rec,
    team: rec.team,
    teamId: youth
      ? school.id
      : s.stage === 'club'
        ? s.circle
        : s.stage === 'uni'
          ? UOU_ID
          : (s.contract?.clubId ?? ''),
    strength,
    tilt: youth
      ? { atk: school.style.atk, def: school.style.def }
      : s.stage === 'club'
        ? circleTilt(s.circle)
        : FLAT,
    role: rec.role ?? 'backup',
    part: seasonPart(rec.role ?? 'backup'),
    adapt,
    step: 0,
    teamMatches: 0,
    natMatches: 0,
  };

  if (youth) youthSeason(ctx);
  else if (s.stage === 'club') circleSeason(ctx);
  else if (s.stage === 'uni') uniSeason(ctx);
  else if (s.stage === 'pro' && s.contract) proSeason(ctx);
  else {
    rec.months = MONTHS_SPRING.slice();
    ctx.step = 3;
    rec.moments.push({
      step: 3,
      text: '훈련소 입소. 공 대신 총을 잡았다',
      tone: 'info',
    });
    ctx.step = 9;
    rec.moments.push({
      step: 9,
      text: '병장 진급. 전역이 보인다',
      tone: 'info',
    });
  }
  if (!youth) nationalYear(ctx);

  let ratingSum = 0;
  for (const line of rec.comps) {
    rec.apps += line.apps;
    rec.starts += line.starts;
    rec.minutes += line.minutes;
    rec.goals += line.goals;
    rec.assists += line.assists;
    for (const k of ACTION_KEYS) rec[k] += line[k];
    rec.edgeSum += line.edgeSum;
    rec.cleanSheets += line.cleanSheets;
    rec.saves += line.saves;
    ratingSum += line.ratingSum;
  }
  rec.avgRating = rec.apps > 0 ? round2(ratingSum / rec.apps) : 0;

  const trophies: Trophy[] = [];
  for (const line of rec.comps) {
    if (!line.won || line.apps === 0) continue;
    trophies.push({
      year: s.year,
      id: line.id,
      name: line.name,
      team: line.team,
      kind: line.kind,
    });
  }
  for (const line of rec.national) {
    if (line.result === '우승' || line.result === '금메달') {
      trophies.push({
        year: s.year,
        id: line.id,
        name: line.name,
        team: line.team,
        kind: 'national',
      });
    }
  }
  rec.trophies = trophies;

  const awards = [
    ...(youth
      ? youthAwards(s, rng, rec)
      : s.stage === 'club'
        ? circleAwards(s, rng, rec)
        : s.stage === 'uni'
          ? uniAwards(s, rng, rec)
          : s.stage === 'pro'
            ? proAwards(s, rng, rec)
            : []),
    ...nationalAwards(s, rng, rec),
  ];
  if (s.stage === 'pro') {
    const b = ballonDor(s, rng, rec, awards);
    rec.ballonRank = b.rank;
    rec.ballonScore = Math.round(b.score * 10) / 10;
    if (b.rank === 1) {
      s.ballon.push(s.year);
      awards.unshift({
        year: s.year,
        id: 'ballon',
        name: '발롱도르',
        detail: `${s.ballon.length}번째 수상`,
      });
      story(
        s,
        'ballon',
        s.ballon.length === 1
          ? `${s.year} 발롱도르를 들어 올렸다. 커널에서 발롱까지, 정말로.`
          : `${s.ballon.length}번째 발롱도르를 받았다.`,
      );
    }
    awards.push(...yearAwards(s, rng, b.score));
  }
  rec.awards = awards;

  if (s.stage === 'uni') {
    const mean = STUDY_PLANS[s.study].gpa + s.next.gpa;
    rec.gpa = round2(clamp(mean + rng.normal(0, GPA_SD), 0, GPA_MAX));
  }

  const share = ctx.teamMatches > 0 ? rec.minutes / (ctx.teamMatches * 90) : 0;
  develop(
    s,
    rng,
    youth
      ? {
          share,
          avgRating: rec.apps > 0 ? rec.avgRating : 6.3,
          teamStrength: strength,
          ceiling: 99,
          adaptPenalty: 0,
          boost: SCHOOL_CARE[school.kind],
          train: posTrain(school.train, s.position),
          youth: true,
        }
      : {
          share: s.stage === 'military' ? 0 : share,
          avgRating: rec.apps > 0 ? rec.avgRating : 6.3,
          teamStrength: strength,
          ceiling: s.stage === 'club' ? 62 : s.stage === 'uni' ? 70 : 99,
          adaptPenalty: s.stage === 'club' ? 0.5 : adapt > 0 ? 0.1 : 0,
          boost: s.stage === 'uni' ? STUDY_PLANS[s.study].growth : 0,
          train:
            (s.stage === 'club' || s.stage === 'uni') && s.track
              ? trackTrain(s.track, s.position)
              : undefined,
        },
  );
  if (s.stage === 'military') {
    for (const k of keysFor(s.position))
      s.attrs[k] = Math.max(20, s.attrs[k] - rng.float(0.3, 1.2));
  }
  if (s.weakFootPlan > 0) {
    s.weakFoot = clamp(s.weakFoot + rng.int(14, 22), 0, 100);
    s.weakFootPlan -= 1;
    if (s.weakFootPlan === 0) rec.notes.push('weakfoot-done');
  } else s.weakFoot = clamp(s.weakFoot + rng.int(0, 3), 0, 100);

  rec.attrsEnd = { ...s.attrs };
  rec.ovrEnd = ovr(s);
  s.lastDelta = rec.ovrEnd - rec.ovrStart;
  s.peak = Math.max(s.peak, rec.ovrEnd);

  const trophyCount = trophies.length;
  let moraleDelta =
    (rec.apps > 0 ? (rec.avgRating - 6.7) * 12 : -2) + trophyCount * 3;
  if (rec.role === 'backup' && !youth) moraleDelta -= 4;
  if (share < 0.3 && s.stage !== 'military' && !youth) moraleDelta -= 5;
  s.morale = clamp(s.morale * 0.7 + 50 * 0.3, 5, 99);
  addMorale(s, moraleDelta);
  const prestige = rec.leagueId
    ? leagueOfClub(s.world, rec.clubId ?? '').prestige
    : 0.1;
  let repDelta =
    rec.apps > 0 ? (rec.avgRating - 6.7) * 6 * (0.5 + prestige) : 0;
  repDelta +=
    trophyCount * 2 +
    awards.length * 1.5 +
    (rec.caps > 0 ? 2 : 0) +
    (rec.ballonRank === 1 ? 10 : 0);
  if (s.age >= 32) repDelta -= 1.5;
  addRep(s, repDelta);

  let wage = 0;
  if (s.stage === 'club') {
    wage = 2e6;
  } else if (s.stage === 'uni') {
    wage = 3e6;
  } else if (s.stage === 'military') wage = 1.5e7;
  else if (s.contract) wage = s.contract.sangmu ? 2.4e7 : s.contract.wage;
  rec.wage = wage;
  s.earnings += wage;
  s.cash +=
    s.stage === 'uni' || s.stage === 'club'
      ? wage
      : Math.round((wage * 0.55) / 1e4) * 1e4;
  rec.value = youth ? 0 : valueOf(s);

  if (s.contract) {
    s.contract.years -= 1;
    if (rec.role) s.contract.role = rec.role;
  }
  if (s.parent && s.contract?.loan) s.parent.years -= 1;
  for (const note of rec.notes)
    if (note === 'adapting' && s.contract) {
      const country = leagueOfClub(s.world, s.contract.clubId).country;
      if (!s.adapted.includes(country)) s.adapted.push(country);
    }

  const proTrophies = trophies.filter((t) => !AMATEUR_KINDS.has(t.kind));
  if (proTrophies.length > 0 && s.milestones.firstTitle === null) {
    s.milestones.firstTitle = s.year;
    story(
      s,
      'first-title',
      `${proTrophies[0].name} 우승으로 첫 트로피를 들어 올렸다.`,
    );
  }
  for (const t of trophies) {
    if (
      ['wc', 'ucl', 'euro', 'copa', 'asiancup', 'cwc', 'acle', 'lib'].includes(
        t.id,
      )
    ) {
      story(s, 'big-title', `${t.name} 정상에 올랐다.`);
    }
  }
  if (rec.ballonRank !== null && rec.ballonRank > 1 && rec.ballonRank <= 3) {
    story(s, 'ballon-near', `발롱도르 ${rec.ballonRank}위. 아깝게 놓쳤다.`);
  }
  if (s.stage === 'uni' && awards.some((a) => a.id === 'uni-poty')) {
    story(s, 'uni-poty', '대학축구 올해의 선수로 뽑혔다.');
  }
  if (s.stage === 'club' && trophies.some((t) => t.id === 'kusf')) {
    story(
      s,
      'kusf',
      `${circleOf(s.circle).name}와 함께 KUSF 클럽챔피언십 정상에 올랐다.`,
    );
  }

  rec.reactions = seasonReactions(s, rec);
  s.caps += rec.caps;
  for (const line of rec.national)
    if (SENIOR_IDS.has(line.id)) s.intlGoals += line.goals;
  s.trophies.push(...trophies);
  s.awards.push(...awards);

  s.next = { ...freshNext(), offers: s.next.offers, rival: s.next.rival };
  return rec;
}

function rollShop(s: CareerState, rng: Rng): string[] {
  const left = SHOP.filter((i) => !s.owned.includes(i.id));
  if (left.length === 0) return [];
  const discount = 1 - (majorOf(s.major).shop ?? 0);
  const cash = Math.max(s.cash, 5e5);
  const picks: string[] = [];
  const affordable = left.filter((i) => i.price * discount <= s.cash);
  if (affordable.length > 0)
    picks.push(rng.weighted(affordable, (i) => i.price).id);
  while (picks.length < 3 && picks.length < left.length) {
    const rest = left.filter((i) => !picks.includes(i.id));
    const item = rng.weighted(
      rest,
      (i) => 1 / (1 + Math.abs(dln(i.price) - dln(cash))),
    );
    picks.push(item.id);
  }
  return picks.sort((a, b) => SHOP_BY_ID[a].price - SHOP_BY_ID[b].price);
}

function offerOption(s: CareerState, offer: Offer): PathOption {
  return {
    id: offer.id,
    kind: 'offer',
    title: offerTitle(offer),
    subtitle: offerSubtitle(s, offer),
    offer,
  };
}

function offerCount(s: CareerState, rng: Rng, base: number): number {
  return Math.max(
    0,
    base +
      s.next.offers +
      Math.floor((majorOf(s.major).offers ?? 0) + rng.next()),
  );
}

function returnFromService(s: CareerState): void {
  if (s.contract?.loan && s.contract.years <= 0) {
    story(
      s,
      'loan-return',
      `임대를 마치고 ${clubName(s.parent?.clubId ?? '')}로 돌아왔다.`,
    );
    s.contract = s.parent;
    s.parent = null;
  }
  if (s.contract?.sangmu && s.contract.years <= 0) {
    if (s.military !== 'exempt') s.military = 'done';
    story(s, 'discharge', '김천 상무에서 군 복무를 마치고 전역했다.');
    s.contract = s.parent;
    s.parent = null;
  }
  if (s.stage === 'military') {
    if (s.military !== 'exempt') s.military = 'done';
    story(s, 'discharge', '현역 복무를 마치고 전역했다.');
    const proBefore = s.history.some((h) => h.stage === 'pro');
    const before = [...s.history]
      .reverse()
      .find((h) => h.stage === 'club' || h.stage === 'uni');
    if (!proBefore && !s.graduated && s.uniYear <= 4 && before)
      s.stage = before.stage;
    else s.stage = 'pro';
    s.contract = s.parent;
    s.parent = null;
  }
}

function buildDecision(s: CareerState, rng: Rng, last: SeasonRecord): Decision {
  const d: Decision = {
    title: '다음 진로',
    body: '',
    options: [],
    canTransfer: false,
    canLoan: false,
    canRaise: false,
    counterLeft: 0,
    counterTried: [],
    messages: [],
    notice: null,
    advice: null,
  };
  const nation = NATION_BY_ID[s.nationality];
  const servicePending = !!nation?.service && s.military === 'pending';

  if (s.age >= 40) {
    d.body = '마흔. 이제는 작별할 시간이에요.';
    d.notice = '나이 제한으로 은퇴만 고를 수 있어요.';
    d.options.push(retireOption(s));
    return d;
  }

  if (isYouth(s)) {
    const x = schoolOf(s.school);
    if (s.uniYear < 3) {
      d.title = '다음 학년';
      d.body = `${x.name}에서 ${UNI_YEAR_LABEL[s.uniYear]}을 마쳤어요.`;
      d.options.push({
        id: 'stay',
        kind: 'stay',
        title: `${s.uniYear + 1}학년 진급`,
        subtitle: `${x.name}에서 한 시즌 더`,
      });
    } else if (s.stage === 'middle') {
      d.title = '고등학교 진학';
      d.body = `${x.name}에서 3년을 마쳤어요. 중학교 활약을 지켜본 고등학교들이 연락해 왔어요.`;
      d.options.push(...highSchoolOptions(s, rng));
    } else {
      const circle = circleOf(s.circle).name;
      d.title = `졸업 그리고 ${circle}`;
      d.body = `${x.name}에서 3년을 마쳤어요. 울산대학교에 입학해 축구 동아리 ${circle}에서 새 출발을 해요.`;
      d.options.push(enrollOption(s));
    }
    d.options.push(retireOption(s));
    s.next.offers = 0;
    s.next.rival = false;
    return d;
  }

  if (s.stage === 'club') {
    const name = circleOf(s.circle).name;
    const current = circleStrength(s);
    const m = marketScore(s, last);
    const pro = (n: number, cur = current) =>
      n > 0
        ? makeOffers(s, rng, last, {
            count: n,
            kind: 'pro',
            current: cur,
            exclude: [],
          })
        : [];
    if (s.uniYear < 4) {
      d.body = `${name}에서 ${UNI_YEAR_LABEL[s.uniYear]}을 마쳤어요.`;
      d.options.push({
        id: 'stay',
        kind: 'stay',
        title: `${s.uniYear + 1}학년 진급`,
        subtitle: `${name}에서 한 시즌 더`,
      });
      if (scoutReady(s)) {
        d.body = `${VARSITY_NAME} 감독이 동아리 경기를 지켜봤대요. 입단 제안이 왔어요.`;
        d.options.push(scoutOption());
      } else {
        d.body += ` ${VARSITY_NAME} 입단 테스트에 도전할 수 있어요.`;
        d.options.push(tryoutOption());
      }
      const base = s.uniYear === 1 ? 0 : m >= 64 ? 2 : m >= 61 ? 1 : 0;
      for (const offer of pro(
        base > 0 ? offerCount(s, rng, base) : s.next.offers,
      )) {
        d.options.push({
          ...offerOption(s, offer),
          subtitle: `${offerSubtitle(s, offer)} · 동아리에서 곧장 프로로`,
        });
      }
      if (servicePending && s.age >= 20) d.options.push(activeOption());
    } else {
      d.title = '졸업 그리고 다음 길';
      d.body = '4학년이 끝났어요. 동아리 축구도 이제 마지막이에요.';
      let offers = pro(
        m >= 58 ? offerCount(s, rng, 2) : m >= 53 ? offerCount(s, rng, 1) : 0,
      );
      if (offers.length === 0 && m >= 48) offers = pro(1, current + 4);
      if (offers.length === 0)
        d.body += ' 아쉽게도 프로 구단의 연락은 오지 않았어요.';
      for (const offer of offers) d.options.push(offerOption(s, offer));
      if (servicePending) d.options.push(activeOption());
    }
    d.options.push(retireOption(s));
    s.next.offers = 0;
    s.next.rival = false;
    return d;
  }

  if (s.stage === 'uni') {
    const current = UNI_BY_ID[UOU_ID].s;
    const m = marketScore(s, last);
    if (s.uniYear < 4) {
      d.body = '대회 성적과 활약을 지켜본 구단에서 연락이 왔어요.';
      d.options.push({
        id: 'stay',
        kind: 'stay',
        title: `${s.uniYear + 1}학년 진급`,
        subtitle: '울산대 축구부에서 한 시즌 더',
      });
      const base =
        m >= 64
          ? 3
          : m >= 60
            ? 2
            : m >= 57
              ? 1
              : m >= 55 && rng.chance(0.35)
                ? 1
                : 0;
      const n =
        base > 0
          ? offerCount(s, rng, base)
          : s.next.offers > 0
            ? s.next.offers
            : 0;
      for (const offer of makeOffers(s, rng, last, {
        count: n,
        kind: 'pro',
        current,
        exclude: [],
      })) {
        d.options.push({
          ...offerOption(s, offer),
          subtitle: `${offerSubtitle(s, offer)} · 조기 프로 진출`,
        });
      }
      if (n === 0)
        d.body =
          '아직 프로 구단의 연락은 없어요. 대학에서 한 시즌 더 증명해 봐요.';
      if (servicePending && s.age >= 20) d.options.push(activeOption());
    } else {
      d.title = '졸업 그리고 프로';
      d.body = '4학년이 끝났어요. 이제 프로의 문을 두드릴 시간이에요.';
      let offers = makeOffers(s, rng, last, {
        count: offerCount(s, rng, m >= 60 ? 3 : 2),
        kind: 'pro',
        current,
        exclude: [],
      });
      if (offers.length === 0) {
        offers = makeOffers(s, rng, last, {
          count: 2,
          kind: 'pro',
          current: current - 8,
          exclude: [],
        });
      }
      for (const offer of offers) d.options.push(offerOption(s, offer));
      if (servicePending) d.options.push(activeOption());
    }
    d.options.push(retireOption(s));
    s.next.offers = 0;
    s.next.rival = false;
    return d;
  }

  const c = s.contract;
  const current = c ? clubStrength(s.world, c.clubId) : ovr(s) - 4;
  const m = marketScore(s, last);
  const share = last.apps > 0 ? last.minutes / Math.max(1, last.apps * 90) : 0;
  const expiring = !c || c.years <= 0;
  const exclude = c ? [c.clubId] : [];

  if (servicePending) {
    if (s.age >= 28) {
      d.notice = '병역을 더 미룰 수 없어요. 이번 비시즌에 입대해야 해요.';
      d.body = '나이 제한에 걸려 이제는 현역으로 입대해야 해요.';
      d.options.push(activeOption());
      d.options.push(retireOption(s));
      s.next.offers = 0;
      s.next.rival = false;
      return d;
    }
    if (s.age >= 26)
      d.notice = `상무 지원은 만 27세까지예요. 남은 기회가 ${28 - s.age}번이에요.`;
  }

  if (!expiring && c) {
    d.body = '다음 시즌을 어디서 뛸지 정할 차례예요.';
    d.options.push({
      id: 'stay',
      kind: 'stay',
      title: `${clubName(c.clubId)} 잔류`,
      subtitle: `계약 ${c.years}년 남음 · ${ROLE_LABEL[c.role]}`,
    });
    const interest = m - current >= 3 || last.avgRating >= 7.0;
    const base = interest ? rng.int(1, 3) : rng.chance(0.35) ? 1 : 0;
    for (const offer of makeOffers(s, rng, last, {
      count: offerCount(s, rng, base),
      kind: 'transfer',
      current,
      exclude,
    })) {
      d.options.push(offerOption(s, offer));
    }
    if (c.role === 'backup' && share < 0.4 && s.age <= 23) {
      for (const offer of makeOffers(s, rng, last, {
        count: 1,
        kind: 'loan',
        current,
        exclude,
        loan: true,
      })) {
        d.options.push({
          ...offerOption(s, offer),
          subtitle: `${offerSubtitle(s, offer)} · 구단이 권한 임대`,
        });
      }
    }
    d.canTransfer = true;
    d.canLoan = s.age <= 25 && (c.role === 'backup' || c.role === 'rotation');
    d.canRaise = true;
  } else {
    d.title = '계약 만료';
    d.body = c
      ? `${clubName(c.clubId)}와(과)의 계약이 끝났어요. 자유계약(FA)으로 새 팀을 찾을 수 있어요.`
      : '소속팀이 없어요. 새 팀을 찾아야 해요.';
    const renew = renewalOffer(s, rng, last);
    if (renew) d.options.push(offerOption(s, renew));
    const base =
      s.age >= 35
        ? rng.chance(0.5)
          ? 1
          : 0
        : s.age >= 32
          ? rng.int(1, 2)
          : rng.int(2, 4);
    let offers = makeOffers(s, rng, last, {
      count: offerCount(s, rng, base),
      kind: 'transfer',
      current,
      exclude,
    });
    if (offers.length === 0 && !renew && s.age <= 33) {
      offers = makeOffers(s, rng, last, {
        count: 1,
        kind: 'transfer',
        current: current - 6,
        exclude,
      });
    }
    for (const offer of offers) d.options.push(offerOption(s, offer));
    d.counterLeft = 3;
  }

  if (servicePending && s.age >= 20 && s.age <= 27) {
    d.options.push({
      id: 'sangmu',
      kind: 'sangmu',
      title: '김천 상무 지원',
      subtitle: '군 복무를 하면서 계속 경기에 나서요 · 선발 시험 있음',
    });
    d.options.push(activeOption());
  }

  if (
    (s.age >= 33 && (last.ovrEnd - last.ovrStart <= -2 || last.apps < 12)) ||
    s.age >= 36
  ) {
    d.advice = '주변에서 조심스럽게 은퇴 이야기를 꺼내기 시작했어요.';
  }
  d.options.push(retireOption(s));
  s.next.offers = 0;
  s.next.rival = false;
  return d;
}

function activeOption(): PathOption {
  return {
    id: 'active',
    kind: 'active',
    title: '현역 입대',
    subtitle: '한 시즌 동안 공식 경기에 나설 수 없어요',
    warn: true,
  };
}

function retireOption(s: CareerState): PathOption {
  const pro = s.history.some((h) => h.stage === 'pro');
  return {
    id: 'retire',
    kind: 'retire',
    title: pro ? '은퇴' : '축구화를 벗는다',
    subtitle: pro
      ? '선수 생활을 마치고 기록을 남겨요'
      : '프로 무대를 밟지 않고 선수 생활을 마쳐요',
    warn: true,
  };
}

function enterOffseason(s: CareerState, rng: Rng): void {
  const last = s.history[s.history.length - 1];
  returnFromService(s);
  s.phase = 'offseason';
  s.tpResult = null;
  s.tp = rollTurningPoint(s, rng, last);
  s.shop = isYouth(s) ? [] : rollShop(s, rng);
  s.shopBought = false;
  s.decision = buildDecision(s, rng, last);
}

function signOffer(s: CareerState, offer: Offer): void {
  const prev = s.contract?.clubId ?? null;
  const name = clubName(offer.clubId);
  if (offer.kind === 'pro') {
    const circle = circleOf(s.circle).name;
    story(
      s,
      'turn-pro',
      s.stage === 'club'
        ? s.uniYear >= 4
          ? `울산대를 졸업하고 ${name}에 입단했다. ${circle} 출신 프로 선수다.`
          : `${circle}에서 곧장 ${name}로 프로 무대를 밟았다.`
        : s.uniYear >= 4
          ? `울산대를 졸업하고 ${name}에 입단했다.`
          : `울산대 ${UNI_YEAR_LABEL[s.uniYear]}을 마치고 ${name}로 조기 프로 진출했다.`,
    );
    s.graduated = s.uniYear >= 4;
    s.stage = 'pro';
  }
  if (offer.kind === 'loan') {
    s.parent = s.contract;
    s.contract = {
      clubId: offer.clubId,
      role: offer.role,
      wage: s.parent?.wage ?? offer.wage,
      years: 1,
      loan: true,
      sangmu: false,
    };
    s.loans += 1;
    story(s, 'loan', `${name}로 임대를 떠났다.`);
  } else {
    if (offer.kind === 'transfer' || offer.kind === 'counter') {
      if (offer.fee > 0) s.topFee = Math.max(s.topFee ?? 0, offer.fee);
      if (prev && isRival(prev, offer.clubId)) {
        addRep(s, -3);
        story(
          s,
          'rival-move',
          `라이벌 ${name}로 이적해 ${clubName(prev)} 팬들의 원성을 샀다.`,
        );
      } else if (s.clubs.includes(offer.clubId)) {
        story(s, 'homecoming', `친정팀 ${name}로 돌아왔다.`);
      } else {
        const country = leagueOfClub(s.world, offer.clubId).country;
        const abroad = country !== s.nationality;
        const fee = offer.fee > 0 ? ` 이적료는 ${moneyText(offer.fee)}.` : '';
        story(
          s,
          'transfer',
          `${abroad ? `${COUNTRY_NAME[country] ?? ''} ` : ''}${name}로 이적했다.${fee}`,
        );
      }
    }
    if (offer.kind === 'renewal')
      story(s, 'renewal', `${name}와(과) ${offer.years}년 재계약했다.`);
    s.contract = {
      clubId: offer.clubId,
      role: offer.role,
      wage: offer.wage,
      years: offer.years,
      loan: false,
      sangmu: false,
    };
  }
  if (
    prev &&
    prev !== offer.clubId &&
    s.captainOf === prev &&
    offer.kind !== 'loan'
  )
    s.captainOf = null;
  if (!s.clubs.includes(offer.clubId) && offer.clubId !== SANGMU_ID)
    s.clubs.push(offer.clubId);
}

function moneyText(n: number): string {
  return formatMoney(n);
}

function finishOffseason(s: CareerState): void {
  s.year += 1;
  s.age += 1;
  s.phase = 'preseason';
  s.decision = null;
  s.tp = null;
  s.tpResult = null;
  s.shop = [];
}

// 커널 입학 때 명성 = 15 + 고교 명성 (15~35). 예전 시작 명성은 20 이었다.
function enrollRep(rep: number): number {
  return clamp(15 + rep, 15, 35);
}

function retire(s: CareerState, reason: string): void {
  s.phase = 'retired';
  s.decision = null;
  s.tp = null;
  s.shop = [];
  const summary = summarize(s, ENGINE_VERSION);
  const legends = legendsOf(s);
  for (const l of legends)
    story(
      s,
      'legend',
      `${l.name}의 레전드가 되어 ${l.number}번이 영구결번됐다.`,
    );
  story(s, 'retire', `${s.age}세, ${reason}`);
  s.retired = {
    year: s.year,
    age: s.age,
    reason,
    title: careerTitle(s, summary),
    legends,
    summary: { ...summary, title: careerTitle(s, summary) },
  };
}

function need(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new EngineError(msg);
}

export function applyAction(s: CareerState, action: Action): void {
  need(s.phase !== 'retired', '이미 은퇴한 커리어예요.');
  const rng = new Rng(s.rng);
  switch (action.t) {
    case 'play': {
      need(s.phase === 'preseason', '지금은 시즌을 시작할 수 없어요.');
      const rec = simulateSeason(s, rng);
      s.history.push(rec);
      s.phase = 'summary';
      break;
    }
    case 'ack': {
      need(s.phase === 'summary', '확인할 시즌 결과가 없어요.');
      enterOffseason(s, rng);
      break;
    }
    case 'decide': {
      need(
        s.phase === 'offseason' && s.decision,
        '지금은 진로를 정할 수 없어요.',
      );
      const opt = s.decision.options.find((o) => o.id === action.id);
      need(opt, '없는 선택지예요.');
      if (opt.kind === 'retire') {
        retire(
          s,
          s.history.some((h) => h.stage === 'pro')
            ? '스스로 선수 생활을 마무리했다.'
            : '축구화를 벗고 새 길을 찾았다.',
        );
        break;
      }
      need(!trackPending(s), '먼저 2학년 트랙을 골라 주세요.');
      if (opt.kind === 'stay') {
        if (s.stage !== 'pro') s.uniYear += 1;
      } else if (opt.kind === 'school' && opt.school) {
        const x = schoolOf(opt.school);
        if (opt.test && !rng.chance(schoolTestChance(s, x.id))) {
          s.decision.options = s.decision.options.filter(
            (o) => o.id !== opt.id,
          );
          s.decision.messages.push(
            `${x.name} 입단 테스트에서 떨어졌어요. 다른 학교를 골라 주세요.`,
          );
          addMorale(s, -3);
          story(s, 'school-test-fail', `${x.name} 입단 테스트에서 떨어졌다.`);
          break;
        }
        story(
          s,
          'high-school',
          `${josa(schoolOf(s.school).name, '을를')} 졸업하고 ${x.name}에 진학했다.`,
        );
        s.school = x.id;
        s.stage = 'high';
        s.uniYear = 1;
      } else if (opt.kind === 'enroll') {
        story(
          s,
          'kernel',
          `${josa(schoolOf(s.school).name, '을를')} 졸업하고 울산대학교 ${majorOf(s.major).name}에 입학해 축구 동아리 ${circleOf(s.circle).name}에 가입했다.`,
        );
        s.stage = 'club';
        s.uniYear = 1;
        s.morale = 55;
        s.reputation = enrollRep(s.reputation);
      } else if (opt.kind === 'tryout' || opt.kind === 'scout') {
        if (opt.kind === 'tryout' && !rng.chance(tryoutChance(s))) {
          s.decision.options = s.decision.options.filter(
            (o) => o.id !== 'tryout',
          );
          s.decision.messages.push(
            `${VARSITY_NAME} 입단 테스트에서 떨어졌어요. 동아리에서 한 시즌 더 뛰고 내년에 다시 도전할 수 있어요.`,
          );
          addMorale(s, -4);
          story(s, 'tryout-fail', `${VARSITY_NAME} 입단 테스트에서 떨어졌다.`);
          break;
        }
        story(
          s,
          'varsity',
          opt.kind === 'scout'
            ? `${circleOf(s.circle).name}에서의 활약으로 ${VARSITY_NAME}의 부름을 받았다.`
            : `입단 테스트를 통과해 ${VARSITY_NAME}에 들어갔다.`,
        );
        s.stage = 'uni';
        s.uniYear += 1;
      } else if (opt.kind === 'offer' && opt.offer) {
        signOffer(s, opt.offer);
      } else if (opt.kind === 'sangmu') {
        const p = clamp(sigmoid((ovr(s) - 60) / 3), 0.25, 0.92);
        if (!rng.chance(p)) {
          s.decision.options = s.decision.options.filter(
            (o) => o.id !== 'sangmu',
          );
          s.decision.messages.push(
            '상무 선발에서 떨어졌어요. 팀에 남아 내년에 다시 지원하거나 현역으로 입대할 수 있어요.',
          );
          story(s, 'sangmu-fail', '상무 선발 시험에서 떨어졌다.');
          break;
        }
        s.parent = s.contract;
        const role = roleFromGap(ovr(s) - clubStrength(s.world, SANGMU_ID));
        s.contract = {
          clubId: SANGMU_ID,
          role,
          wage: 2.4e7,
          years: 1,
          loan: false,
          sangmu: true,
        };
        s.military = 'sangmu';
        story(s, 'sangmu', '김천 상무에 합격해 군 복무를 시작했다.');
      } else if (opt.kind === 'active') {
        if (s.stage === 'uni' || s.stage === 'club') s.uniYear += 1;
        s.parent = s.contract;
        s.contract = null;
        s.stage = 'military';
        s.military = 'active';
        story(s, 'enlist', '현역으로 입대했다.');
      }
      finishOffseason(s);
      break;
    }
    case 'tp': {
      need(s.phase === 'offseason' && s.tp, '지금은 고를 이야기가 없어요.');
      const tp = s.tp;
      const res = applyTurningPoint(s, rng, tp, action.id);
      s.tpResult = {
        title: tp.title,
        choice: res.label,
        text: res.text,
        good: res.good,
      };
      s.tp = null;
      break;
    }
    case 'track': {
      need(trackPending(s), '지금은 트랙을 고를 수 없어요.');
      const track = TRACK_BY_ID[action.id];
      need(track, '없는 트랙이에요.');
      s.track = track.id;
      story(s, 'track', `ICT융합학부 ${track.name} 트랙을 골랐다.`);
      break;
    }
    case 'study': {
      need(
        s.phase === 'preseason' && s.stage === 'uni',
        '지금은 수업 계획을 바꿀 수 없어요.',
      );
      need(action.plan in STUDY_PLANS, '없는 수업 계획이에요.');
      s.study = action.plan;
      break;
    }
    case 'buy': {
      need(
        s.phase === 'offseason' && !s.shopBought,
        '이번 비시즌에는 더 살 수 없어요.',
      );
      need(
        s.shop.includes(action.id) && !s.owned.includes(action.id),
        '살 수 없는 물건이에요.',
      );
      const item = SHOP_BY_ID[action.id];
      const price =
        Math.round((item.price * (1 - (majorOf(s.major).shop ?? 0))) / 1e4) *
        1e4;
      need(s.cash >= price, '보유 자금이 부족해요.');
      s.cash -= price;
      s.owned.push(item.id);
      s.shopBought = true;
      if (item.attr && item.amount) bump(s, item.attr, item.amount);
      if (item.growth) s.mods.growth += item.growth;
      if (item.injury) s.mods.injury += item.injury;
      if (item.wage) s.mods.wage += item.wage;
      if (item.aging)
        s.mods.aging = Math.min(AGING_CAP, s.mods.aging + item.aging);
      if (item.morale) addMorale(s, item.morale);
      if (item.reputation) addRep(s, item.reputation);
      break;
    }
    case 'request': {
      need(
        s.phase === 'offseason' && s.decision && s.contract,
        '지금은 요청할 수 없어요.',
      );
      const d = s.decision;
      const c = s.contract;
      const last = s.history[s.history.length - 1];
      if (action.kind === 'transfer') {
        need(d.canTransfer, '이번 비시즌에는 이미 이적을 요청했어요.');
        d.canTransfer = false;
        let p =
          0.35 +
          (c.role === 'backup' || c.role === 'rotation' ? 0.25 : 0) +
          (c.years <= 1 ? 0.2 : 0);
        if (s.captainOf === c.clubId) p -= 0.2;
        if (rng.chance(clamp(p, 0.1, 0.9))) {
          const have = d.options
            .map((o) => o.offer?.clubId)
            .filter(Boolean) as string[];
          const offers = makeOffers(s, rng, last, {
            count: rng.int(2, 3),
            kind: 'transfer',
            current: clubStrength(s.world, c.clubId),
            exclude: [c.clubId, ...have],
          });
          insertOffers(s, d, offers);
          d.messages.push(
            offers.length > 0
              ? '이적 요청이 받아들여졌어요. 새 제안이 들어왔어요.'
              : '이적은 허락됐지만 아직 관심 보이는 구단이 없어요.',
          );
        } else {
          addMorale(s, -5);
          d.messages.push('구단이 이적 요청을 거절했어요. 사기 −5');
        }
      } else if (action.kind === 'loan') {
        need(d.canLoan, '지금은 임대를 요청할 수 없어요.');
        d.canLoan = false;
        const have = d.options
          .map((o) => o.offer?.clubId)
          .filter(Boolean) as string[];
        const offers = makeOffers(s, rng, last, {
          count: rng.int(1, 3),
          kind: 'loan',
          current: clubStrength(s.world, c.clubId),
          exclude: [c.clubId, ...have],
          loan: true,
        });
        insertOffers(s, d, offers);
        d.messages.push(
          offers.length > 0
            ? '임대 제안이 들어왔어요.'
            : '임대로 데려가겠다는 구단이 아직 없어요.',
        );
      } else {
        need(d.canRaise, '이번 비시즌에는 이미 연봉 이야기를 꺼냈어요.');
        d.canRaise = false;
        const league = leagueOfClub(s.world, c.clubId);
        const market = wageFor(s, league, c.role);
        if (c.wage >= market * 0.92) {
          addMorale(s, -2);
          d.messages.push('이미 수준에 맞는 대우를 받고 있다는 답이 왔어요.');
        } else {
          const p =
            0.55 + (last.avgRating >= 7 ? 0.2 : 0) - (s.age >= 30 ? 0.15 : 0);
          if (rng.chance(p)) {
            c.wage = market;
            d.messages.push(
              `연봉 인상에 성공했어요. 새 연봉 ${moneyText(market)}`,
            );
            const stay = d.options.find((o) => o.id === 'stay');
            if (stay)
              stay.subtitle = `계약 ${c.years}년 남음 · ${ROLE_LABEL[c.role]} · 연봉 인상`;
          } else {
            addMorale(s, -3);
            d.messages.push('구단이 연봉 인상을 거절했어요. 사기 −3');
          }
        }
      }
      break;
    }
    case 'counter': {
      need(
        s.phase === 'offseason' && s.decision,
        '지금은 역제안을 보낼 수 없어요.',
      );
      const d = s.decision;
      need(d.counterLeft > 0, '이번 비시즌 역제안 기회를 다 썼어요.');
      need(
        CLUB_BY_ID[action.clubId] && action.clubId !== SANGMU_ID,
        '없는 구단이에요.',
      );
      need(
        !d.counterTried.includes(action.clubId),
        '이미 역제안을 보낸 구단이에요.',
      );
      need(
        !d.options.some((o) => o.offer?.clubId === action.clubId),
        '이미 제안이 와 있는 구단이에요.',
      );
      d.counterLeft -= 1;
      d.counterTried.push(action.clubId);
      const last = s.history[s.history.length - 1];
      const m = marketScore(s, last);
      const str = clubStrength(s.world, action.clubId);
      const p = clamp(
        0.8 - (str - m) * 0.09 + (last.avgRating >= 7.2 ? 0.1 : 0),
        0.03,
        0.9,
      );
      if (rng.chance(p)) {
        const league = leagueOfClub(s.world, action.clubId);
        const role = roleFromGap(m - str);
        const offer: Offer = {
          id: `counter-${action.clubId}`,
          kind: 'counter',
          clubId: action.clubId,
          role,
          wage: wageFor(s, league, role),
          years: s.age >= 33 ? 1 : s.age >= 30 ? 2 : 3,
          fee: 0,
        };
        insertOffers(s, d, [offer]);
        d.messages.push(`${clubName(action.clubId)}가 역제안을 받아들였어요!`);
      } else {
        d.messages.push(`${clubName(action.clubId)}가 정중히 거절했어요.`);
      }
      break;
    }
    case 'retire': {
      need(
        s.phase === 'preseason' || s.phase === 'offseason',
        '시즌 중에는 은퇴할 수 없어요.',
      );
      retire(
        s,
        s.history.some((h) => h.stage === 'pro')
          ? '스스로 선수 생활을 마무리했다.'
          : '축구화를 벗고 새 길을 찾았다.',
      );
      break;
    }
    default:
      throw new EngineError('알 수 없는 행동이에요.');
  }
  s.rng = rng.s;
  s.log.push(action);
}

function insertOffers(s: CareerState, d: Decision, offers: Offer[]): void {
  const at = d.options.findIndex(
    (o) => o.kind === 'sangmu' || o.kind === 'active' || o.kind === 'retire',
  );
  const opts = offers.map((o) => offerOption(s, o));
  if (at < 0) d.options.push(...opts);
  else d.options.splice(at, 0, ...opts);
}

export function reduce(s: CareerState, action: Action): CareerState {
  const next = structuredClone(s);
  applyAction(next, action);
  return next;
}

export function trackPending(s: CareerState): boolean {
  return (
    s.phase === 'offseason' &&
    s.track === null &&
    s.major === TRACK_MAJOR &&
    (s.stage === 'club' || s.stage === 'uni')
  );
}

export function canAct(s: CareerState, action: Action): boolean {
  try {
    reduce(s, action);
    return true;
  } catch {
    return false;
  }
}

export function preseasonInfo(s: CareerState): {
  label: string;
  team: string;
  league: string;
  role: string;
  wage: number;
  years: number;
} {
  const label = isYouth(s)
    ? `${stageLabel(s)} 시즌`
    : s.stage === 'club'
      ? `동아리 ${UNI_YEAR_LABEL[s.uniYear] ?? ''} 시즌`
      : s.stage === 'uni'
        ? `대학 ${UNI_YEAR_LABEL[s.uniYear] ?? ''} 시즌`
        : s.stage === 'military'
          ? `${s.year} 군 복무`
          : seasonLabel(s);
  if (isYouth(s)) {
    const x = schoolOf(s.school);
    const c = circuitOf(x);
    return {
      label,
      team: x.name,
      league: [c.spring, c.league].filter(Boolean).join(' · '),
      role: UNI_ROLE_LABEL[youthRole(s)],
      wage: 0,
      years: 0,
    };
  }
  if (s.stage === 'club') {
    return {
      label,
      team: circleOf(s.circle).name,
      league: `${CIRCLE_LEAGUE_NAME} · KUSF 클럽챔피언십`,
      role: UNI_ROLE_LABEL[circleRole(s)],
      wage: 0,
      years: 0,
    };
  }
  if (s.stage === 'uni') {
    return {
      label,
      team: `${UOU_NAME} 축구부`,
      league: 'U리그 · 대학 대회',
      role: UNI_ROLE_LABEL[uniRole(s)],
      wage: 0,
      years: 0,
    };
  }
  if (s.stage === 'military')
    return {
      label,
      team: '현역 복무',
      league: '',
      role: '',
      wage: 0,
      years: 0,
    };
  const c = s.contract;
  if (!c)
    return { label, team: '무소속', league: '', role: '', wage: 0, years: 0 };
  return {
    label,
    team: clubName(c.clubId),
    league: leagueOfClub(s.world, c.clubId).name,
    role: ROLE_LABEL[proRole(s, c.clubId, c.role)],
    wage: c.wage,
    years: c.years,
  };
}

export { moneyText };
