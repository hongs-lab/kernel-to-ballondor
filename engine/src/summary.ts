import { CIRCLE_BY_ID } from './data/circles.ts';
import { ACTION_KEYS } from './data/positions.ts';
import { SANGMU_ID, rivalsOf } from './data/leagues.ts';
import type { Actions, CareerState, CareerSummary } from './types.ts';
import { round2 } from './util.ts';
import { clubName } from './world.ts';

export const AMATEUR_KINDS: ReadonlySet<string> = new Set([
  'uni-cup',
  'uni-league',
  'circle-cup',
  'circle-league',
  'youth-cup',
  'youth-league',
]);

const SENIOR = new Set([
  'a-match',
  'wc',
  'asiancup',
  'euro',
  'copa',
  'goldcup',
]);

export function summarize(s: CareerState, engine: number): CareerSummary {
  const pro = s.history.filter((h) => h.stage === 'pro');
  const uni = s.history.filter((h) => h.stage === 'uni');
  const circle = s.history.filter((h) => h.stage === 'club');
  const youth = s.history.filter(
    (h) => h.stage === 'middle' || h.stage === 'high',
  );
  let apps = 0;
  let goals = 0;
  let assists = 0;
  let saves = 0;
  let cleanSheets = 0;
  let ratingSum = 0;
  let ratingApps = 0;
  const acts: Actions = {
    chances: 0,
    dribbles: 0,
    tackles: 0,
    interceptions: 0,
    blocks: 0,
  };
  const byClub: Record<string, number> = {};
  for (const h of pro) {
    apps += h.apps;
    goals += h.goals;
    assists += h.assists;
    for (const k of ACTION_KEYS) acts[k] += h[k];
    saves += h.saves;
    cleanSheets += h.cleanSheets;
    ratingSum += h.avgRating * h.apps;
    ratingApps += h.apps;
    if (h.clubId) byClub[h.clubId] = (byClub[h.clubId] ?? 0) + h.apps;
  }
  for (const h of s.history) {
    for (const line of h.national) {
      if (!SENIOR.has(line.id)) continue;
      apps += line.apps;
      goals += line.goals;
      assists += line.assists;
      for (const k of ACTION_KEYS) acts[k] += line[k];
      saves += line.saves;
      cleanSheets += line.cleanSheets;
    }
  }
  let club = '';
  let best = -1;
  for (const id of Object.keys(byClub).sort()) {
    if (byClub[id] > best) {
      best = byClub[id];
      club = id;
    }
  }
  const sangmu = pro.some((h) => h.clubId === SANGMU_ID);
  const summary: CareerSummary = {
    name: s.name,
    number: s.number,
    position: s.position,
    nationality: s.nationality,
    major: s.major,
    avatar: s.avatar,
    seasons: pro.length,
    apps,
    goals,
    assists,
    ...acts,
    saves,
    cleanSheets,
    peak: s.peak,
    avgRating: ratingApps > 0 ? round2(ratingSum / ratingApps) : 0,
    titles: s.trophies.filter((t) => !AMATEUR_KINDS.has(t.kind)).length,
    awards: s.awards.length,
    ballon: s.ballon.length,
    clubs: s.clubs.length,
    club,
    clubName: club
      ? clubName(club)
      : uni.length > 0
        ? '울산대학교'
        : (CIRCLE_BY_ID[s.circle]?.name ?? '울산대학교'),
    oneClub:
      s.clubs.length === 1 && s.loans === 0 && !sangmu && pro.length >= 5,
    caps: s.caps,
    circle: s.circle ?? '',
    circleApps: circle.reduce((n, h) => n + h.apps, 0),
    circleGoals: circle.reduce((n, h) => n + h.goals, 0),
    uniApps: uni.reduce((n, h) => n + h.apps, 0),
    uniGoals: uni.reduce((n, h) => n + h.goals, 0),
    youthApps: youth.reduce((n, h) => n + h.apps, 0),
    youthGoals: youth.reduce((n, h) => n + h.goals, 0),
    school: youth.findLast((h) => h.stage === 'high')?.team ?? '',
    earnings: s.earnings,
    runnerUps: s.history.reduce(
      (n, h) =>
        n +
        h.comps.filter(
          (l) =>
            !AMATEUR_KINDS.has(l.kind) &&
            (l.result === '준우승' || l.result === '은메달'),
        ).length,
      0,
    ),
    topFee: s.topFee ?? 0,
    title: '',
    retiredAge: s.age,
    engine,
  };
  summary.title = careerTitle(s, summary);
  return summary;
}

export function careerTitle(s: CareerState, x: CareerSummary): string {
  if (x.ballon >= 3) return '울산대가 낳은 축구의 신';
  if (x.ballon >= 1) return '정말로 발롱까지 간 사람';
  if (x.seasons === 0)
    return x.uniApps > 0
      ? '그라운드를 사랑한 대학 선수'
      : '운동장을 사랑한 동아리 선수';
  if (x.oneClub) return '한 팀만 바라본 원클럽맨';
  if (x.caps >= 80) return '대표팀의 심장';
  if (x.titles >= 10) return '트로피 수집가';
  if (x.clubs >= 7) return '짐가방이 닳도록, 저니맨';
  if (s.hidden.curve === 'late' && x.peak >= 80) return '늦게 핀 꽃';
  if (x.peak >= 85) return '울산대가 배출한 월드클래스';
  if (x.uniApps === 0) return '동아리에서 프로까지';
  if (x.peak < 65) return '축구를 끝까지 사랑한 사람';
  return '꾸준함으로 쓴 커리어';
}

export function legendsOf(
  s: CareerState,
): { clubId: string; name: string; number: number }[] {
  const out: { clubId: string; name: string; number: number }[] = [];
  const order = s.history
    .filter((h) => h.stage === 'pro' && h.clubId)
    .map((h) => h.clubId as string);
  for (const clubId of s.clubs) {
    const seasons = s.history.filter(
      (h) => h.stage === 'pro' && h.clubId === clubId,
    );
    if (seasons.length < 5) continue;
    const name = clubName(clubId);
    const titles = s.trophies.filter((t) => t.team === name).length;
    const ballonThere = seasons.some((h) => s.ballon.includes(h.year));
    const goals = seasons.reduce((n, h) => n + h.goals, 0);
    if (titles < 2 && !ballonThere && goals < 100) continue;
    const lastIdx = order.lastIndexOf(clubId);
    const after = order.slice(lastIdx + 1);
    if (after.some((id) => rivalsOf(clubId).includes(id))) continue;
    out.push({ clubId, name, number: s.number });
  }
  return out;
}
