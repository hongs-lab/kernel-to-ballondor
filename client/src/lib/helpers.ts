import {
  CIRCLE_BY_ID,
  CLUB_BY_ID,
  KEY_STATS,
  SCHOOL_BY_ID,
  isYouth,
  NATION_BY_ID,
  STAT_LABEL,
  TOURNAMENTS,
  UOU_COLOR,
  ovr,
  type CareerState,
  type CompLine,
  type MatchLog,
  type Position,
  type SeasonRecord,
  type StatKey,
} from '@uou-ballon/engine';

export function kitColor(s: CareerState): string {
  if (isYouth(s)) return SCHOOL_BY_ID[s.school]?.c ?? UOU_COLOR;
  if (s.stage === 'military') return '#5B6B3A';
  if (s.stage === 'pro' && s.contract)
    return CLUB_BY_ID[s.contract.clubId]?.c ?? UOU_COLOR;
  if (s.stage === 'club') return CIRCLE_BY_ID[s.circle]?.c ?? UOU_COLOR;
  if (s.phase === 'retired') {
    const last = [...s.history].reverse().find((h) => h.clubId);
    if (last?.clubId) return CLUB_BY_ID[last.clubId]?.c ?? UOU_COLOR;
  }
  return UOU_COLOR;
}

export function teamBadge(
  s: CareerState,
): { clubId: string | null; name: string } | null {
  if (isYouth(s))
    return { clubId: s.school, name: SCHOOL_BY_ID[s.school]?.name ?? '' };
  if (s.stage === 'club')
    return { clubId: s.circle, name: CIRCLE_BY_ID[s.circle]?.name ?? '' };
  if (s.stage === 'uni') return { clubId: null, name: '울산대학교' };
  if (s.stage === 'military' && s.military === 'active') return null;
  if (s.contract)
    return {
      clubId: s.contract.clubId,
      name: CLUB_BY_ID[s.contract.clubId]?.name ?? '',
    };
  return null;
}

export const STAT_KEYS = Object.keys(STAT_LABEL) as StatKey[];

export type StatBag = Partial<Record<StatKey, number>>;

export function sumStats(bags: StatBag[]): Record<StatKey, number> {
  const t = Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as Record<
    StatKey,
    number
  >;
  for (const b of bags) for (const k of STAT_KEYS) t[k] += b[k] ?? 0;
  return t;
}

export function statText(k: StatKey, v: number): string {
  if (k === 'goals') return `${v}골`;
  if (k === 'assists') return `${v}도움`;
  return `${STAT_LABEL[k]} ${v}`;
}

export function keyStatText(position: Position, bag: StatBag, n = 3): string {
  const keys = KEY_STATS[position].slice(0, n);
  const parts = keys.map((k) => statText(k, bag[k] ?? 0));
  if (position !== 'GK' && !keys.includes('goals') && (bag.goals ?? 0) > 0)
    parts.push(statText('goals', bag.goals ?? 0));
  return parts.join(' · ');
}

export function proTotals(
  s: CareerState,
): { apps: number } & Record<StatKey, number> {
  const pro = s.history.filter((h) => h.stage === 'pro');
  const t = sumStats(pro);
  return {
    ...t,
    apps: s.caps + pro.reduce((n, h) => n + h.apps, 0),
    goals: t.goals + s.intlGoals,
  };
}

export function avg(line: CompLine): string {
  return line.apps > 0 ? (line.ratingSum / line.apps).toFixed(2) : '-';
}

export function seasonEndTitle(rec: SeasonRecord): string {
  if (rec.stage === 'club' || rec.stage === 'middle' || rec.stage === 'high')
    return `${rec.stageLabel} 시즌이 끝났어요`;
  if (rec.stage === 'uni')
    return `대학 ${rec.stageLabel.replace('대학 ', '')} 시즌이 끝났어요`;
  if (rec.stage === 'military') return '군 복무 한 해가 지났어요';
  return `${rec.stageLabel} 시즌이 끝났어요`;
}

export function nationalSchedule(s: CareerState): string[] {
  const nation = NATION_BY_ID[s.nationality];
  if (!nation) return [];
  const me = ovr(s);
  return TOURNAMENTS.filter(
    (t) =>
      t.year(s.year) &&
      (t.conf === 'ALL' || t.conf === nation.conf) &&
      (t.level !== 'u20' || s.age <= 20) &&
      (t.level !== 'u23' || s.age <= 23 || me >= nation.strength + 1),
  ).map((t) => {
    const age =
      t.level === 'u23'
        ? ' · 만 23세 이하 (와일드카드 3명)'
        : t.level === 'u20'
          ? ' · 만 20세 이하'
          : '';
    return `${s.year} ${t.name}${age}`;
  });
}

export function currentOvr(s: CareerState): number {
  return ovr(s);
}

export function ratingClass(r: number): 'up' | 'down' | '' {
  if (r >= 7.2) return 'up';
  if (r > 0 && r < 6.3) return 'down';
  return '';
}

export function finalGame(line: CompLine): MatchLog | null {
  return line.games?.findLast((g) => g.stage === '결승') ?? null;
}

export function gameWord(g: MatchLog): string {
  if (g.gf > g.ga) return '승';
  if (g.gf < g.ga) return '패';
  return g.pk ? `PK ${g.pk === 'won' ? '승' : '패'}` : '무';
}

export function gameWon(g: MatchLog): boolean {
  return g.gf > g.ga || g.pk === 'won';
}

export function gameMine(g: MatchLog): string {
  if (g.minutes === 0) return '결장';
  return [g.goals > 0 && `${g.goals}골`, g.assists > 0 && `${g.assists}도움`]
    .filter(Boolean)
    .join(' ');
}

export function resultTone(result: string): 'gold' | 'up' | '' {
  if (result === '우승' || result === '금메달') return 'gold';
  if (['준우승', '은메달', '동메달', '1위'].includes(result)) return 'up';
  return '';
}

export const MONTH_STATUS_CLUB = [
  '신입 부원 모집, 동계 훈련 중이에요',
  '교내 동아리 리그가 개막했어요',
  '수업 끝나고 저녁마다 공을 차요',
  'KUSF 클럽챔피언십 예선에 나섰어요',
  '기말고사와 리그를 병행하고 있어요',
  '여름 방학, 아르바이트하며 개인 훈련 중이에요',
  'KUSF 클럽챔피언십 본선 시즌이에요',
  '교내 리그 후반기가 시작됐어요',
  '교내 리그 막바지예요',
  '교내 동아리 축구대회가 열렸어요',
  '대표팀 일정을 소화하고 있어요',
];

export const MONTH_STATUS_UNI = [
  '춘계 대학축구연맹전을 치르고 있어요',
  'U리그 권역리그가 개막했어요',
  'U리그 전반기가 한창이에요',
  '중간고사와 리그를 병행하고 있어요',
  'U리그 전반기 막바지예요',
  '여름 방학, 체력 훈련 중이에요',
  '태백에서 추계연맹전이 한창이에요',
  'U리그 후반기가 시작됐어요',
  '전국체전 대학부에 나섰어요',
  '왕중왕전을 기다리고 있어요',
  '대표팀 일정을 소화하고 있어요',
];

const MONTH_STATUS_YOUTH = [
  '동계 훈련을 마치고 춘계연맹전에 나섰어요',
  '주말리그가 개막했어요',
  '평일엔 수업, 주말엔 리그 경기를 뛰어요',
  '중간고사와 주말리그를 병행하고 있어요',
  '주말리그 전반기 막바지예요',
  '여름 방학, 하루 두 번 훈련해요',
  '여름 전국대회가 한창이에요',
  '주말리그 후반기가 시작됐어요',
  '리그 막바지, 순위 싸움이 치열해요',
  '왕중왕전 시즌이에요',
];

export function monthStatus(rec: SeasonRecord, step: number): string {
  if (rec.months[step] === '여름') return '대표팀 일정을 소화하고 있어요';
  if (rec.stage === 'middle' || rec.stage === 'high')
    return MONTH_STATUS_YOUTH[Math.min(step, MONTH_STATUS_YOUTH.length - 1)];
  if (rec.stage === 'club')
    return MONTH_STATUS_CLUB[Math.min(step, MONTH_STATUS_CLUB.length - 1)];
  if (rec.stage === 'uni')
    return MONTH_STATUS_UNI[Math.min(step, MONTH_STATUS_UNI.length - 1)];
  if (rec.stage === 'military')
    return step < 5
      ? '훈련소에서 구슬땀을 흘리고 있어요'
      : '전역 날짜를 세고 있어요';
  const n = rec.months.filter((m) => m !== '여름').length;
  if (step === 0) return `${rec.leagueName} 개막을 앞두고 있어요`;
  if (step < n * 0.35) return '시즌 초반이에요';
  if (step < n * 0.7) return '시즌 중반, 순위 싸움이 치열해요';
  if (step < n - 1) return '시즌 막바지예요';
  return '마지막 라운드를 치르고 있어요';
}
