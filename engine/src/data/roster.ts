import { hashSeed } from '../rng.ts';
import type { StatRange } from '../player.ts';
import type { AttrKey, Avatar, Foot, Position } from '../types.ts';
import { CIRCLE_BY_ID } from './circles.ts';
import { ATTR_LABEL } from './positions.ts';

export type RosterFoot = Foot | 'both';

export const STRENGTH_WORDS = {
  stamina: { attr: 'physical', label: '체력' },
  heading: { attr: 'physical', label: '헤더' },
  duel: { attr: 'physical', label: '몸싸움' },
  touch: { attr: 'dribbling', label: '발밑' },
  keep: { attr: 'dribbling', label: '볼 키핑' },
  kick: { attr: 'shooting', label: '킥력' },
} as const satisfies Record<string, { attr: AttrKey; label: string }>;

export type Strength = AttrKey | keyof typeof STRENGTH_WORDS;

export function strengthAttr(s: Strength): AttrKey {
  return s in STRENGTH_WORDS
    ? STRENGTH_WORDS[s as keyof typeof STRENGTH_WORDS].attr
    : (s as AttrKey);
}

export function strengthLabel(s: Strength): string {
  return s in STRENGTH_WORDS
    ? STRENGTH_WORDS[s as keyof typeof STRENGTH_WORDS].label
    : (ATTR_LABEL[s as AttrKey] ?? s);
}

export interface RosterRole {
  position: Position;
  style?: string;
  strengths?: Strength[];
}

export interface RosterPlayer {
  id: string;
  team: string;
  name: string;
  number: number;
  position: Position;
  ovr?: number;
  range?: StatRange;
  major?: string;
  foot?: RosterFoot;
  style?: string;
  strengths?: Strength[];
  weaknesses?: Strength[];
  alt?: RosterRole;
  focus?: AttrKey[];
  avatar?: Avatar;
  intro?: string;
  example?: boolean;
}

/*
 * 고를 수 있는 선수 명단. 한 사람에 한 칸.
 *   id         영문 소문자·숫자·하이픈. 저장 파일에 남으니 정한 뒤 바꾸지 않는다
 *   team       고를 수 있는 동아리 id (circles.ts 의 playable)
 *   name       1~12자 · number 1~99 · position ST LW RW CAM CM CDM LB CB RB GK
 * 아래는 비워도 된다
 *   ovr        시작 OVR 40~65 (기본 50) · range 시작 능력치 [하한, 상한]
 *   major      전공 id (majors.ts) · foot 'right' | 'left' | 'both'
 *   style      그 포지션의 플레이 스타일 id · strengths 강점 1~3 · weaknesses 약점 1~2
 *   alt        두 번째 포지션 · focus 집중 육성 0~2 · avatar 그림이 없을 때의 도트 외모 · intro 한 줄 소개
 * 그림은 client/src/assets/players/<id>.webp (앞모습), back/<id>.webp, ballon/<id>.webp.
 * 이미 있는 선수의 내용을 바꾸면 ENGINE_VERSION(career.ts)을 올린다. pnpm check 가 명단을 검사한다.
 */
export const ROSTER: RosterPlayer[] = [
  {
    id: 'kernel-shin-seungmin',
    team: 'circle-kernel',
    name: '신승민',
    number: 18,
    position: 'CAM',
    range: [24, 57],
    foot: 'left',
    style: 'shadow',
    strengths: ['heading', 'shooting'],
    intro: '2선에서 뛰어들어 머리로도, 왼발로도 골을 넣어요',
  },
  {
    id: 'kernel-seong-hongje',
    team: 'circle-kernel',
    name: '성홍제',
    number: 26,
    position: 'RB',
    range: [24, 57],
    style: 'attacking',
    strengths: ['pace'],
    intro: '빠른 발로 90분 내내 측면을 오르내려요',
  },
  {
    id: 'kernel-im-wonjun',
    team: 'circle-kernel',
    name: '임원준',
    number: 79,
    position: 'ST',
    ovr: 54,
    foot: 'both',
    style: 'target',
    strengths: ['duel', 'touch', 'shooting'],
    intro: '등지고 공을 지켜 내다가 어느 발로든 마무리해요',
  },
  {
    id: 'kernel-kim-gibaek',
    team: 'circle-kernel',
    name: '김기백',
    number: 77,
    position: 'CB',
    range: [24, 57],
    style: 'stopper',
    strengths: ['physical', 'defending'],
    weaknesses: ['pace'],
    intro: '뒤에서 몸으로 버티며 공격수를 막아 내요',
  },
  {
    id: 'kernel-son-hyeon',
    team: 'circle-kernel',
    name: '손 현',
    number: 33,
    position: 'LB',
    ovr: 65,
    range: [58, 74],
    foot: 'left',
    style: 'attacking',
    strengths: ['pace', 'passing'],
    intro: '공격 땐 측면을 끝까지 파고들고, 수비 땐 어느새 돌아와 막아 내요',
  },
  {
    id: 'kernel-yong-hwanbi',
    team: 'circle-kernel',
    name: '용환비',
    number: 69,
    position: 'CM',
    range: [24, 57],
    style: 'b2b',
    strengths: ['duel', 'passing'],
    intro: '몸싸움으로 공을 따내고 정확한 패스로 공격을 풀어 줘요',
  },
  {
    id: 'kernel-kim-gihun',
    team: 'circle-kernel',
    name: '김기훈',
    number: 5,
    position: 'RB',
    range: [24, 57],
    style: 'stopper',
    strengths: ['pace', 'defending'],
    weaknesses: ['physical'],
    intro: '몸싸움은 밀려도 빠른 발로 먼저 가서 공을 끊어 내요',
  },
  {
    id: 'kernel-lee-seunghoon',
    team: 'circle-kernel',
    name: '이승훈',
    number: 12,
    position: 'CDM',
    range: [24, 57],
    style: 'winner',
    strengths: ['defending', 'pace'],
    weaknesses: ['duel'],
    intro: '넓게 뛰어다니며 상대 패스 길을 먼저 읽고 끊어 내요',
  },
];

export const ROSTER_BY_ID: Record<string, RosterPlayer> = Object.fromEntries(
  ROSTER.map((p) => [p.id, p]),
);

export function rosterPositions(p: RosterPlayer): Position[] {
  return p.alt ? [p.position, p.alt.position] : [p.position];
}

export function rosterRole(p: RosterPlayer, position?: Position): RosterRole {
  if (p.alt && position === p.alt.position) return p.alt;
  return { position: p.position, style: p.style, strengths: p.strengths };
}

export function rosterOf(team: string): RosterPlayer[] {
  return ROSTER.filter((p) => p.team === team).sort(
    (a, b) => a.number - b.number || a.id.localeCompare(b.id),
  );
}

export function rosterMajor(p: RosterPlayer): string {
  return p.major ?? CIRCLE_BY_ID[p.team]?.majors[0] ?? 'it';
}

export function rosterAvatar(p: RosterPlayer): Avatar {
  if (p.avatar) return { ...p.avatar };
  const h = hashSeed(`avatar:${p.id}`);
  return { skin: h % 2, hair: (h >>> 4) % 6, hairColor: (h >>> 8) % 2 };
}
