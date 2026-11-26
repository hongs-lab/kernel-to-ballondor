import {
  ARTICLE_SOURCES,
  COMMENTS,
  COMMENT_SOURCES,
  FAN_TAGS,
  FAREWELL_COMMENTS,
  HANDLE_PARTS,
  HEADLINES,
  PROFILE_PICS,
  RETIRE_NEWS,
  SPECIAL_COMMENTS,
  SPECIAL_HEADLINES,
  TAGS,
  type RetireKind,
  type Side,
  type Tone,
} from './data/reactions.ts';
import { KEY_STATS, POSITION_BY_ID, STAT_LABEL } from './data/positions.ts';
import { Rng, hashSeed } from './rng.ts';
import type {
  CareerState,
  CareerSummary,
  Reaction,
  SeasonRecord,
} from './types.ts';

function toneOf(rec: SeasonRecord): Tone {
  if (rec.stage === 'military') return 'military';
  const share = rec.minutes / Math.max(1, rec.apps * 90);
  if (rec.injuries.some((i) => i.includes('십자인대'))) return 'injury';
  if (rec.apps < 8 || (rec.role === 'backup' && share < 0.5)) return 'bench';
  if (rec.avgRating >= 7.25) return 'great';
  if (rec.avgRating >= 6.85) return 'good';
  if (rec.avgRating >= 6.45) return 'ok';
  return 'poor';
}

function best(s: CareerState, rec: SeasonRecord): string {
  const k = KEY_STATS[s.position][0];
  if (k === 'goals') return `${rec.goals}골`;
  if (k === 'assists') return `${rec.assists}도움`;
  return `${STAT_LABEL[k]} ${rec[k]}개`;
}

const WEAK = {
  attack: '결정력이 아쉽다',
  midfield: '마지막 패스가 아쉽다',
  defense: '뒷공간 커버가 아쉽다',
  keeper: '선방 하나가 아쉽다',
} as const;

function fill(text: string, s: CareerState, rec: SeasonRecord): string {
  return text
    .replaceAll('{best}', best(s, rec))
    .replaceAll('{weak}', WEAK[POSITION_BY_ID[s.position].group])
    .replaceAll('{name}', s.name)
    .replaceAll('{team}', rec.team)
    .replaceAll('{goals}', String(rec.goals))
    .replaceAll('{assists}', String(rec.assists))
    .replaceAll('{league}', rec.leagueName || '리그')
    .replaceAll('{rating}', rec.avgRating.toFixed(2));
}

function teamWord(team: string): string {
  if (team === '울산대학교') return '울산대';
  const [a, b] = team.split(' ');
  return (a.length <= 2 && b ? a + b : a).slice(0, 7);
}

function handle(rng: Rng, team?: string, taken?: Set<string>): string {
  const num = (p: number) => (rng.chance(p) ? String(rng.int(1, 99)) : '');
  if (team) {
    let name = '';
    for (let i = 0; i < 4; i += 1) {
      name = `${teamWord(team)}${rng.pick(HANDLE_PARTS.fanTail)}`;
      if (!taken?.has(name)) break;
    }
    taken?.add(name);
    return `${name}${num(0.35)}`;
  }
  const r = rng.next();
  if (r < 0.14) return `ㅇㅇ(${rng.int(1, 223)}.${rng.int(1, 254)})`;
  if (r < 0.36) return `${rng.pick(HANDLE_PARTS.phrase)}${num(0.25)}`;
  if (r < 0.58) return `${rng.pick(HANDLE_PARTS.latin)}${num(0.5)}`;
  return `${rng.pick(HANDLE_PARTS.head)}${rng.pick(HANDLE_PARTS.tail)}${num(0.35)}`;
}

function author(
  rng: Rng,
  tag: string,
  team: string | null,
  taken?: Set<string>,
): Pick<Reaction, 'user' | 'fan' | 'pic'> {
  const fan = team !== null && rng.chance(FAN_TAGS.includes(tag) ? 0.65 : 0.15);
  return fan
    ? { user: handle(rng, team, taken), fan: true }
    : { user: handle(rng), pic: rng.pick(PROFILE_PICS) };
}

export function seasonReactions(s: CareerState, rec: SeasonRecord): Reaction[] {
  const rng = new Rng(
    hashSeed(`reactions:${s.seed}:${s.input.player}:${rec.year}:${rec.label}`),
  );
  const side: Side =
    rec.stage === 'middle' || rec.stage === 'high'
      ? 'youth'
      : rec.stage === 'club'
        ? 'club'
        : rec.stage === 'uni'
          ? 'uni'
          : 'pro';
  const tone = toneOf(rec);
  let headline = rng.pick(HEADLINES[side][tone]);
  const ballon = rec.ballonRank === 1;
  const title = rec.trophies.some((t) => t.kind !== 'national');
  if (ballon) headline = rng.pick(SPECIAL_HEADLINES.ballon);
  else if (title && rng.chance(0.7))
    headline = rng.pick(
      side === 'pro' ? SPECIAL_HEADLINES.title : SPECIAL_HEADLINES.amateurTitle,
    );
  else if (rec.notes.includes('relegated'))
    headline = rng.pick(SPECIAL_HEADLINES.relegated);
  else if (rec.notes.includes('promoted'))
    headline = rng.pick(SPECIAL_HEADLINES.promoted);

  const out: Reaction[] = [
    {
      kind: 'article',
      source: rng.pick(ARTICLE_SOURCES[side]),
      user: '',
      text: fill(headline, s, rec),
      tag: '기사',
      likes: 0,
      ago: '',
    },
  ];
  const pool = COMMENTS[side][tone].slice();
  if (ballon) pool.unshift(...SPECIAL_COMMENTS.ballon);
  else if (title) pool.unshift(...SPECIAL_COMMENTS.title);
  const picked = rng.shuffle(pool).slice(0, 5);
  const team = rec.stage === 'military' ? null : rec.team;
  let minutes = rng.int(1, 6);
  const used = new Set<string>();
  const fanNames = new Set<string>();
  for (const text of picked) {
    const tag = rng.pick(TAGS[tone]);
    const who = author(rng, tag, team, fanNames);
    if (used.has(who.user)) who.user += String(rng.int(2, 99));
    used.add(who.user);
    out.push({
      kind: 'comment',
      source: rng.pick(COMMENT_SOURCES[side]),
      ...who,
      text: fill(text, s, rec),
      tag,
      likes: rng.int(12, 480) * (ballon ? 9 : title ? 3 : 1),
      ago: `${minutes}분 전`,
    });
    minutes += rng.int(3, 15);
  }
  return out;
}

export interface RetireNews {
  kind: RetireKind;
  source: string;
  headline: string;
  lead: string;
  comments: Reaction[];
}

function retireKind(x: CareerSummary, legends: number): RetireKind {
  if (x.ballon > 0) return 'ballon';
  if (legends > 0) return 'legend';
  if (x.oneClub) return 'oneClub';
  if (
    x.goals >= 200 ||
    (POSITION_BY_ID[x.position].group === 'attack' && x.goals >= 150)
  )
    return 'scorer';
  if (x.caps >= 60) return 'national';
  if (x.clubs >= 6) return 'journeyman';
  if (x.seasons === 0) return 'amateur';
  if (x.seasons <= 3) return 'short';
  return 'steady';
}

export function retireNews(x: CareerSummary, legends = 0): RetireNews {
  const rng = new Rng(
    hashSeed(
      `retire-news:${x.name}:${x.apps}:${x.goals}:${x.peak}:${x.retiredAge}`,
    ),
  );
  const kind = retireKind(x, legends);
  const def = RETIRE_NEWS[kind];
  const k = KEY_STATS[x.position][0];
  const best =
    k === 'goals'
      ? `${x.goals}골`
      : k === 'assists'
        ? `${x.assists}도움`
        : `${STAT_LABEL[k]} ${x[k] ?? 0}개`;
  const put = (t: string) =>
    t
      .replaceAll('{name}', x.name)
      .replaceAll('{age}', String(x.retiredAge))
      .replaceAll('{seasons}', String(x.seasons))
      .replaceAll('{apps}', String(x.apps))
      .replaceAll('{goals}', String(x.goals))
      .replaceAll('{assists}', String(x.assists))
      .replaceAll('{best}', best)
      .replaceAll('{club}', x.clubName)
      .replaceAll('{clubs}', String(x.clubs))
      .replaceAll('{titles}', String(x.titles))
      .replaceAll('{ballon}', String(x.ballon))
      .replaceAll('{caps}', String(x.caps));
  const source = rng.pick(ARTICLE_SOURCES[x.seasons > 0 ? 'pro' : 'uni']);
  const headline = put(rng.pick(def.headlines));
  const lead = put(rng.pick(def.leads));
  const texts = [
    ...rng.shuffle(def.comments).slice(0, 3),
    rng.pick(FAREWELL_COMMENTS),
  ];
  const big = kind === 'ballon' || kind === 'legend';
  let minutes = rng.int(1, 6);
  const comments = texts.map((text): Reaction => {
    const tag = rng.pick(def.tags);
    const c: Reaction = {
      kind: 'comment',
      source: rng.pick(COMMENT_SOURCES.pro),
      ...author(rng, tag, x.clubName || null),
      text: put(text),
      tag,
      likes: rng.int(40, 900) * (big ? 6 : 1),
      ago: `${minutes}분 전`,
    };
    minutes += rng.int(3, 15);
    return c;
  });
  return { kind, source, headline, lead, comments };
}
