import type { Tilt } from '../types.ts';

export interface CollegeDef {
  id: string;
  name: string;
}

export const COLLEGES: CollegeDef[] = [
  { id: 'humanities', name: '인문대학' },
  { id: 'social', name: '사회과학대학' },
  { id: 'business', name: '경영대학' },
  { id: 'scitech', name: '과학기술융합대학' },
  { id: 'ecology', name: '생활과학대학' },
  { id: 'engineering', name: '공과대학' },
  { id: 'design', name: '디자인·건축융합대학' },
  { id: 'arts', name: '예술대학' },
  { id: 'medicine', name: '의과대학' },
];

export const COLLEGE_BY_ID: Record<string, CollegeDef> = Object.fromEntries(
  COLLEGES.map((c) => [c.id, c]),
);

export type CircleLevel = 'dept' | 'college' | 'central';

export interface TeamStyle extends Tilt {
  name: string;
  desc: string;
  basis: string;
}

export interface CircleDef {
  id: string;
  name: string;
  desc: string;
  level: CircleLevel;
  college: string | null;
  majors: string[];
  s: number;
  c: string;
  source: string;
  playable?: boolean;
  style?: TeamStyle;
}

const NAMU = 'https://namu.wiki/w/울산대학교/동아리';

// 교내 동아리. 다른 학교·동아리 버전은 여기와 roster.ts·majors.ts·university.ts 를 바꾼다.
// playable 인 팀만 고를 수 있다. s 는 팀 전력, c 는 유니폼 색, style 은 내 팀의 경기 색깔.
// id 는 저장 파일에 남으니 바꾸지 않는다. 동아리나 전력을 바꾸면 ENGINE_VERSION 을 올린다.
// 로고 파일은 client/src/lib/circleLogos.ts.
export const CIRCLES: CircleDef[] = [
  {
    id: 'circle-kernel',
    name: '커널',
    desc: 'ICT융합학부 축구 동아리',
    level: 'dept',
    college: 'engineering',
    majors: ['it'],
    s: 44,
    c: '#212F3D',
    source: 'https://cicweb.ulsan.ac.kr/cicweb/1039',
    playable: true,
    style: {
      name: '화력 축구',
      desc: '많이 넣고 많이 먹어요',
      basis: '2026 공대리그 조별 두 경기 6골',
      atk: 5,
      def: -4,
    },
  },
  {
    id: 'circle-optima',
    name: 'OPTIMA',
    desc: '산업경영공학부·ICT융합학부 축구 동아리',
    level: 'dept',
    college: 'engineering',
    majors: ['ie'],
    s: 42,
    c: '#8E5BA8',
    source: 'https://ie.ulsan.ac.kr/ie/897',
    style: {
      name: '조직 축구',
      desc: '덜 넣고 덜 먹어요',
      basis: '매주 친선경기와 풋살로 맞춘 팀워크',
      atk: -3,
      def: 4,
    },
  },
  {
    id: 'circle-pau',
    name: '파우FC',
    desc: '인문대학 축구 동아리',
    level: 'college',
    college: 'humanities',
    majors: [],
    s: 43,
    c: '#7B52B8',
    source: NAMU,
  },
  {
    id: 'circle-machine',
    name: '머신',
    desc: '기계자동차공학전공 축구 동아리',
    level: 'dept',
    college: 'engineering',
    majors: ['mech'],
    s: 45,
    c: '#34495E',
    source: 'https://meuou.ulsan.ac.kr/meuou/1801',
  },
  {
    id: 'circle-roadstar',
    name: '로드스타',
    desc: '기계자동차공학전공 축구 동아리',
    level: 'dept',
    college: 'engineering',
    majors: ['mech'],
    s: 44,
    c: '#B03A2E',
    source: 'https://meuou.ulsan.ac.kr/meuou/1801',
  },
  {
    id: 'circle-manometer',
    name: '마노메타',
    desc: '화학공학부 축구 동아리',
    level: 'dept',
    college: 'engineering',
    majors: [],
    s: 44,
    c: '#A04000',
    source: 'https://che.ulsan.ac.kr/che/670',
  },
  {
    id: 'circle-poleman',
    name: '폴맨',
    desc: '건설환경공학부 축구 동아리',
    level: 'dept',
    college: 'engineering',
    majors: [],
    s: 44,
    c: '#D35400',
    source: 'https://ce.ulsan.ac.kr/ce/2205',
  },
];

export const CIRCLE_BY_ID: Record<string, CircleDef> = Object.fromEntries(
  CIRCLES.map((c) => [c.id, c]),
);

export const CIRCLE_IDS = CIRCLES.map((c) => c.id);

export function circleOf(id: string): CircleDef {
  return CIRCLE_BY_ID[id] ?? CIRCLES[0];
}

export function circleTilt(id: string): Tilt {
  const st = CIRCLE_BY_ID[id]?.style;
  return { atk: st?.atk ?? 0, def: st?.def ?? 0 };
}

export function circleLabel(c: CircleDef): string {
  return c.desc;
}

export const PLAYABLE_CIRCLES = CIRCLES.filter((c) => c.playable);

// 라이벌전 이름과 두 동아리 id
export const DERBY_NAME = 'ICT 더비';
export const DERBY: [string, string] = ['circle-kernel', 'circle-optima'];

export function isDerby(a: string, b: string): boolean {
  return a !== b && DERBY.includes(a) && DERBY.includes(b);
}

export interface AmateurOpp {
  name: string;
  s: number;
}

export const KUSF_REGION_NAME = '남부권';
export const KUSF_SOUTH: AmateurOpp[] = [
  { name: '부산대 축구 동아리', s: 47 },
  { name: '경북대 축구 동아리', s: 47 },
  { name: '영남대 축구 동아리', s: 46 },
  { name: '동아대 축구 동아리', s: 45 },
  { name: '부경대 축구 동아리', s: 45 },
  { name: '한국해양대 축구 동아리', s: 44 },
  { name: '계명대 축구 동아리', s: 44 },
  { name: '경상국립대 축구 동아리', s: 44 },
  { name: '창원대 축구 동아리', s: 43 },
  { name: 'UNIST 축구 동아리', s: 43 },
  { name: '인제대 축구 동아리', s: 42 },
  { name: '포스텍 축구 동아리', s: 42 },
];

export const KUSF_NATIONAL: AmateurOpp[] = [
  { name: '고려대 축구 동아리', s: 49 },
  { name: '연세대 축구 동아리', s: 49 },
  { name: '한양대 축구 동아리', s: 48 },
  { name: '서울대 축구 동아리', s: 47 },
  { name: '성균관대 축구 동아리', s: 47 },
  { name: '인하대 축구 동아리', s: 47 },
  { name: '전남대 축구 동아리', s: 47 },
  { name: '강원대 축구 동아리', s: 46 },
  { name: '충남대 축구 동아리', s: 46 },
  { name: '전북대 축구 동아리', s: 46 },
  { name: 'KAIST 축구 동아리', s: 45 },
  { name: '제주대 축구 동아리', s: 44 },
];
