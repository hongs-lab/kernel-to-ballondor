import type { CareerState } from '../types.ts';

export interface UniDef {
  id: string;
  name: string;
  s: number;
  c: string;
}

// 내 학교. 다른 학교 버전은 이 세 값과 UNIVERSITIES·UNI_REGION(같은 권역 대학)을 바꾼다.
export const UOU_ID = 'uni-ulsan';
export const UOU_NAME = '울산대학교';
export const UOU_COLOR = '#00A05A';

export const UNIVERSITIES: UniDef[] = [
  { id: 'uni-ulsan', name: '울산대학교', s: 55, c: UOU_COLOR },
  { id: 'uni-korea', name: '고려대학교', s: 60, c: '#8B0029' },
  { id: 'uni-yonsei', name: '연세대학교', s: 59, c: '#0F3B82' },
  { id: 'uni-yongin', name: '용인대학교', s: 60, c: '#1D4F91' },
  { id: 'uni-dankook', name: '단국대학교', s: 58, c: '#0B4EA2' },
  { id: 'uni-sunmoon', name: '선문대학교', s: 57, c: '#1D4F91' },
  { id: 'uni-kwangwoon', name: '광운대학교', s: 56, c: '#7A1F3D' },
  { id: 'uni-chungang', name: '중앙대학교', s: 56, c: '#1D4F91' },
  { id: 'uni-dongguk', name: '동국대학교', s: 55, c: '#F37021' },
  { id: 'uni-konkuk', name: '건국대학교', s: 56, c: '#0B6E4F' },
  { id: 'uni-ajou', name: '아주대학교', s: 55, c: '#1D4F91' },
  { id: 'uni-hanyang', name: '한양대학교', s: 55, c: '#0E4C92' },
  { id: 'uni-kyunghee', name: '경희대학교', s: 54, c: '#7A1F3D' },
  { id: 'uni-soongsil', name: '숭실대학교', s: 56, c: '#3B82C4' },
  { id: 'uni-jeonju', name: '전주대학교', s: 55, c: '#0B6E4F' },
  { id: 'uni-honam', name: '호남대학교', s: 54, c: '#1D4F91' },
  { id: 'uni-chosun', name: '조선대학교', s: 53, c: '#0B6E4F' },
  { id: 'uni-hongik', name: '홍익대학교', s: 53, c: '#1D4F91' },
  { id: 'uni-skku', name: '성균관대학교', s: 53, c: '#0B6E4F' },
  { id: 'uni-sangji', name: '상지대학교', s: 52, c: '#1D4F91' },
  { id: 'uni-kwandong', name: '가톨릭관동대학교', s: 53, c: '#1D4F91' },
  { id: 'uni-hannam', name: '한남대학교', s: 53, c: '#1D4F91' },
  { id: 'uni-cheongju', name: '청주대학교', s: 52, c: '#C8102E' },
  { id: 'uni-donga', name: '동아대학교', s: 55, c: '#1D4F91' },
  { id: 'uni-yeungnam', name: '영남대학교', s: 56, c: '#1D4F91' },
  { id: 'uni-daegu', name: '대구대학교', s: 53, c: '#0B6E4F' },
  { id: 'uni-dongeui', name: '동의대학교', s: 53, c: '#1D4F91' },
  { id: 'uni-kyungil', name: '경일대학교', s: 52, c: '#1D4F91' },
  { id: 'uni-pknu', name: '부경대학교', s: 51, c: '#1D4F91' },
  { id: 'uni-changwon', name: '창원대학교', s: 50, c: '#1D4F91' },
];

export const UNI_BY_ID: Record<string, UniDef> = Object.fromEntries(
  UNIVERSITIES.map((u) => [u.id, u]),
);

export const UNI_REGION_NAME = 'U리그 동남권역';
export const UNI_REGION = [
  'uni-ulsan',
  'uni-donga',
  'uni-yeungnam',
  'uni-dongeui',
  'uni-daegu',
  'uni-kyungil',
  'uni-pknu',
  'uni-changwon',
];

export const UNI_YEAR_LABEL = ['', '1학년', '2학년', '3학년', '4학년'];

// 축구부 수업 계획과 학점 규정 (학점이 C0 아래면 다음 시즌 U리그 출전 정지). 바꾸면 ENGINE_VERSION 을 올린다.
export const STUDY_PLANS = {
  balance: {
    label: '학업 병행',
    desc: '수업도 챙겨요. 학점이 안정적이에요',
    gpa: 3.1,
    growth: 0,
  },
  train: {
    label: '훈련 올인',
    desc: '성장 +10% · 학점이 C0 아래로 떨어지면 다음 시즌 U리그에 못 나가요',
    gpa: 2.25,
    growth: 0.1,
  },
} as const;

export const GPA_SD = 0.35;
export const GPA_MAX = 4.5;
export const C0 = 2.0;

export function gradeLetter(gpa: number): string {
  const steps: [number, string][] = [
    [4.5, 'A+'],
    [4.0, 'A0'],
    [3.5, 'B+'],
    [3.0, 'B0'],
    [2.5, 'C+'],
    [2.0, 'C0'],
    [1.5, 'D+'],
    [1.0, 'D0'],
  ];
  return steps.find(([min]) => gpa >= min)?.[1] ?? 'F';
}

export function c0Banned(s: CareerState): boolean {
  const last = s.history[s.history.length - 1];
  return (
    s.stage === 'uni' &&
    last?.stage === 'uni' &&
    last.gpa !== undefined &&
    last.gpa < C0
  );
}
