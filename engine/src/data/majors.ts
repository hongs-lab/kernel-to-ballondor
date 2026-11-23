import type { AttrKey } from '../types.ts';

export interface MajorDef {
  id: string;
  name: string;
  college: string;
  perk: string;
  growth?: number;
  injury?: number;
  bigInjury?: number;
  wage?: number;
  shop?: number;
  press?: number;
  moraleGuard?: number;
  reputation?: number;
  offers?: number;
  aging?: number;
  attrGrowth?: Partial<Record<AttrKey, number>>;
  adapt?: string[];
}

// 전공(학과)과 전공마다의 특성. college 는 circles.ts 의 COLLEGES id. 바꾸면 ENGINE_VERSION 을 올린다.
export const MAJORS: MajorDef[] = [
  {
    id: 'sports',
    name: '스포츠과학부',
    college: 'scitech',
    perk: '체계적인 몸 관리로 성장 +4%, 부상 위험 −15%',
    growth: 0.04,
    injury: 0.15,
  },
  {
    id: 'business',
    name: '경영학부',
    college: 'business',
    perk: '연봉 협상에 강해 연봉 제안 +8%',
    wage: 0.08,
  },
  {
    id: 'economics',
    name: '경제학전공',
    college: 'social',
    perk: '시장을 읽어 이적 제안이 조금 더 자주 와요',
    offers: 0.4,
  },
  {
    id: 'accounting',
    name: '회계학과',
    college: 'business',
    perk: '가계부의 힘, 상점 가격 −10%',
    shop: 0.1,
  },
  {
    id: 'ee',
    name: '전기전자공학전공',
    college: 'engineering',
    perk: '경기 데이터 분석으로 패스·위치선정 성장 +12%',
    attrGrowth: { passing: 0.12, positioning: 0.12 },
  },
  {
    id: 'it',
    name: 'ICT융합학부',
    college: 'engineering',
    perk: '영상 분석으로 드리블·반응속도 성장 +12%',
    attrGrowth: { dribbling: 0.12, reflexes: 0.12 },
  },
  {
    id: 'ai',
    name: 'AI융합전공',
    college: 'engineering',
    perk: '경기 영상을 학습시킨 전술 분석, 위치선정·패스 성장 +10%',
    attrGrowth: { positioning: 0.1, passing: 0.1 },
  },
  {
    id: 'ie',
    name: '산업경영공학부',
    college: 'engineering',
    perk: '훈련도 공정처럼 최적화, 성장 +3% · 연봉 +5%',
    growth: 0.03,
    wage: 0.05,
  },
  {
    id: 'mech',
    name: '기계자동차공학전공',
    college: 'engineering',
    perk: '기계처럼 꾸준한 체력, 피지컬·다이빙 성장 +12%',
    attrGrowth: { physical: 0.12, diving: 0.12 },
  },
  {
    id: 'naval',
    name: '조선해양공학부',
    college: 'engineering',
    perk: '거친 파도에도 끄떡없는 멘탈, 사기 하락 −40%',
    moraleGuard: 0.4,
  },
  {
    id: 'nursing',
    name: '간호학과',
    college: 'medicine',
    perk: '몸을 잘 알아 큰 부상 확률 −30%, 일반 부상 −10%',
    injury: 0.1,
    bigInjury: 0.3,
  },
  {
    id: 'aero',
    name: '항공우주공학전공',
    college: 'engineering',
    perk: '탄도 계산으로 슈팅·킥 성장 +12%',
    attrGrowth: { shooting: 0.12, kicking: 0.12 },
  },
  {
    id: 'korean',
    name: '국어국문학부',
    college: 'humanities',
    perk: '말맛이 좋아 기자회견 성공 확률 +10%p',
    press: 0.1,
  },
  {
    id: 'design',
    name: '시각디자인학전공',
    college: 'design',
    perk: 'SNS 감각으로 명성 상승 +20%',
    reputation: 0.2,
  },
  {
    id: 'english',
    name: '영어영문학과',
    college: 'humanities',
    perk: '잉글랜드·스코틀랜드·미국 리그에 바로 적응해요',
    adapt: ['ENG', 'SCO', 'USA'],
  },
  {
    id: 'japanese',
    name: '일본어·일본학과',
    college: 'humanities',
    perk: '일본 리그에 바로 적응해요',
    adapt: ['JPN'],
  },
  {
    id: 'spanish',
    name: '스페인·중남미학과',
    college: 'humanities',
    perk: '스페인 리그에 바로 적응해요',
    adapt: ['ESP'],
  },
  {
    id: 'french',
    name: '프랑스어·프랑스학과',
    college: 'humanities',
    perk: '프랑스·벨기에 리그에 바로 적응해요',
    adapt: ['FRA', 'BEL'],
  },
  {
    id: 'chinese',
    name: '중국어·중국학과',
    college: 'humanities',
    perk: '중국 리그에 바로 적응해요',
    adapt: ['CHN'],
  },
  {
    id: 'police',
    name: '경찰학전공',
    college: 'social',
    perk: '규율이 몸에 배어 노화가 5% 늦어요',
    aging: 0.05,
  },
];

export const MAJOR_BY_ID: Record<string, MajorDef> = Object.fromEntries(
  MAJORS.map((m) => [m.id, m]),
);

export function majorOf(id: string): MajorDef {
  return MAJOR_BY_ID[id] ?? MAJORS[0];
}
